using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Text.RegularExpressions;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;

namespace TOEIC.Exams.Parsing;

/// <summary>
/// Đọc file Word theo thẻ [MSSV_TÊN], theo từng đoạn (paragraph). Gom TOÀN BỘ lỗi rồi mới trả kết quả;
/// chỉ khi không có lỗi mới sinh JSON đúng định dạng dbo.NhapDe. Lớp này không đụng tới CSDL.
/// </summary>
public class DocxExamParser
{
    private const int FirstQuestion = 101;
    private const int LastQuestion = 200;

    // Chỉ nhận đúng mẫu [MSSV_TÊN]; [1]..[4] trong bài đọc không có dấu gạch dưới nên không khớp.
    private static readonly Regex TagRx = new(@"\[(\d+)_([A-Za-z_]+)\]", RegexOptions.Compiled);
    private static readonly Regex RangeRx = new(@"(\d+)\s*[-–—]\s*(\d+)", RegexOptions.Compiled);

    private static readonly HashSet<string> KnownTags = new()
    {
        "BEGIN", "TIME", "INSTRUCTIONS", "PART", "DIRECTIONS", "GROUP", "END_GROUP", "PASSAGE",
        "Q", "TEXT", "A", "B", "C", "D", "KEY", "HINT", "SHUFFLE_Q", "SHUFFLE_A", "STOP", "END",
    };

    private static readonly string[] OptionCodes = { "A", "B", "C", "D" };

    // ---------- cấu trúc trung gian ----------
    private class Seg
    {
        public string Tag;
        public string Mssv;
        public int Para;
        public List<string> Lines = new();

        public string Value() => string.Join("\n", Trimmed());

        public List<string> Trimmed()
        {
            var l = Lines.Select(s => s.Trim()).ToList();
            while (l.Count > 0 && l[0].Length == 0) l.RemoveAt(0);
            while (l.Count > 0 && l[^1].Length == 0) l.RemoveAt(l.Count - 1);
            return l;
        }
    }

    private class PartInfo
    {
        public int No;
        public int Para;
        public string Directions;
    }

    private class GroupInfo
    {
        public int Part, First, Last, Para;
        public string Label;
        public List<DocInfo> Docs = new();
        public List<QInfo> Questions = new();
    }

    private class DocInfo
    {
        public int Idx, Para;
        public string Kind, Body;
    }

    private class QInfo
    {
        public int Number, Part, Para;
        public int? Group;
        public Dictionary<string, Seg> Tags = new();
        public string Stem, Hint, Key;
        public int Mix, Opt;
        public Dictionary<string, string> Options = new();
    }

    // ---------- API ----------
    public ParseResult Parse(Stream docx, string fileName)
    {
        var result = new ParseResult();
        List<string> paragraphs;
        try
        {
            paragraphs = ReadParagraphs(docx);
        }
        catch (Exception ex) when (ex is OpenXmlPackageException or InvalidDataException or IOException
                                      or System.Xml.XmlException or ArgumentException or System.IO.FileFormatException)
        {
            Add(result, "Toàn bộ tệp", ErrorTypes.File, "Không đọc được tệp Word (.docx): tệp hỏng hoặc không đúng định dạng.", null);
            return result;
        }

        return ParseParagraphs(paragraphs, fileName);
    }

    public ParseResult ParseParagraphs(IReadOnlyList<string> paragraphs, string fileName)
    {
        var r = new ParseResult();
        new Run(r, paragraphs, fileName).Execute();
        return r;
    }

    // ---------- đọc Word ----------
    private static List<string> ReadParagraphs(Stream docx)
    {
        using var doc = WordprocessingDocument.Open(docx, false);
        var body = doc.MainDocumentPart?.Document?.Body
                   ?? throw new InvalidDataException("Không có nội dung văn bản.");
        var list = new List<string>();
        foreach (var p in body.Descendants<Paragraph>())
        {
            var sb = new System.Text.StringBuilder();
            foreach (var e in p.Descendants())
            {
                switch (e)
                {
                    case Text t: sb.Append(t.Text); break;
                    case TabChar: sb.Append('\t'); break;
                    case Break or CarriageReturn: sb.Append('\n'); break;
                }
            }
            list.Add(sb.ToString());
        }
        return list;
    }

    private static void Add(ParseResult r, string pos, string type, string msg, int? para)
    {
        r.Errors.Add(new ExamError { Position = pos, Type = type, Message = msg, Paragraph = para });
    }

    private static string Norm(string s) => (s ?? "").Trim().ToLowerInvariant();

    // ---------- một lượt phân tích ----------
    private class Run
    {
        private readonly ParseResult _r;
        private readonly IReadOnlyList<string> _paras;
        private readonly string _file;

        private readonly List<Seg> _segs = new();
        private readonly Dictionary<int, PartInfo> _parts = new();
        private readonly List<GroupInfo> _groups = new();
        private readonly List<QInfo> _questions = new();

        private PartInfo _part;
        private GroupInfo _group;
        private QInfo _q;
        private int _expected = FirstQuestion;
        private int _prevNumber;
        private string _title, _intro, _ending, _mssv;
        private int? _minutes;

        public Run(ParseResult r, IReadOnlyList<string> paras, string file)
        {
            _r = r;
            _paras = paras;
            _file = file;
        }

        private void Err(string pos, string type, string msg, int? para = null) => Add(_r, pos, type, msg, para);

        public void Execute()
        {
            if (string.IsNullOrWhiteSpace(_file) || !_file.EndsWith(".docx", StringComparison.OrdinalIgnoreCase))
                Err("Toàn bộ tệp", ErrorTypes.File, "Tên tệp phải có đuôi .docx.");
            else if (_file.Length > 260)
                Err("Toàn bộ tệp", ErrorTypes.File, "Tên tệp dài quá 260 ký tự.");

            if (!Tokenize()) return;
            CheckMssv();
            foreach (var s in _segs) Handle(s);
            FinishQuestion();
            if (_group != null) CloseGroupMissingEnd();
            FinalChecks();

            if (_r.Errors.Count == 0)
            {
                _r.Json = BuildJson();
                _r.Summary = BuildSummary();
            }
        }

        // 1) chia thành các đoạn thẻ theo từng paragraph
        private bool Tokenize()
        {
            Seg cur = null;
            var started = false;
            for (var i = 0; i < _paras.Count; i++)
            {
                var text = _paras[i] ?? "";
                var ms = TagRx.Matches(text);
                if (ms.Count == 0)
                {
                    if (started && cur != null) cur.Lines.Add(text);
                    continue;
                }

                if (started && cur != null) cur.Lines.Add(text[..ms[0].Index]);

                for (var k = 0; k < ms.Count; k++)
                {
                    var m = ms[k];
                    var name = m.Groups[2].Value.ToUpperInvariant();
                    if (!started)
                    {
                        if (name != "BEGIN") continue; // nội dung giới thiệu trước thẻ BEGIN bị bỏ qua
                        started = true;
                    }

                    var end = k + 1 < ms.Count ? ms[k + 1].Index : text.Length;
                    var seg = new Seg { Tag = name, Mssv = m.Groups[1].Value, Para = i + 1 };
                    seg.Lines.Add(text[(m.Index + m.Length)..end]);
                    _segs.Add(seg);
                    cur = seg;
                    if (name == "END") return Finish();
                }
            }
            return Finish();

            bool Finish()
            {
                if (_segs.Count == 0)
                {
                    Err("Toàn bộ tệp", ErrorTypes.MissingTag,
                        "Không tìm thấy thẻ BEGIN (dạng [MãSV_BEGIN]). Hãy kiểm tra file Word theo đúng mẫu.");
                    return false;
                }
                if (_segs.All(s => s.Tag != "END"))
                    Err("Toàn bộ tệp", ErrorTypes.MissingTag, "Thiếu thẻ END ở cuối đề.");
                return true;
            }
        }

        // 2) mã sinh viên trong thẻ phải nhất quán, đủ 10 chữ số
        private void CheckMssv()
        {
            _mssv = _segs[0].Mssv;
            if (_mssv.Length != 10)
                Err("Thẻ BEGIN", ErrorTypes.MssvMismatch, $"Mã sinh viên trong thẻ phải gồm đúng 10 chữ số (đang là \"{_mssv}\").", _segs[0].Para);
            foreach (var s in _segs.Where(s => s.Mssv != _mssv))
                Err($"Đoạn {s.Para}", ErrorTypes.MssvMismatch,
                    $"Thẻ {s.Tag} dùng mã \"{s.Mssv}\" khác mã \"{_mssv}\" ở thẻ BEGIN.", s.Para);
        }

        // 3) xử lý lần lượt từng thẻ
        private void Handle(Seg s)
        {
            if (!KnownTags.Contains(s.Tag))
            {
                Err($"Đoạn {s.Para}", ErrorTypes.UnknownTag, $"Thẻ [{s.Mssv}_{s.Tag}] không thuộc danh sách thẻ hợp lệ.", s.Para);
                return;
            }

            switch (s.Tag)
            {
                case "BEGIN":
                    _title = s.Value();
                    if (_title.Length == 0) Err("Thẻ BEGIN", ErrorTypes.BadValue, "Tên đề thi (sau thẻ BEGIN) đang để trống.", s.Para);
                    else if (_title.Length > 250) Err("Thẻ BEGIN", ErrorTypes.BadValue, "Tên đề thi dài quá 250 ký tự.", s.Para);
                    break;
                case "TIME":
                    if (!int.TryParse(s.Value(), out var mins))
                        Err("Thẻ TIME", ErrorTypes.BadValue, "Thời gian (TIME) phải là số phút nguyên.", s.Para);
                    else if (mins != 75)
                        Err("Thẻ TIME", ErrorTypes.BadValue, $"Thời gian làm bài phải là 75 phút (đang là {mins}).", s.Para);
                    else _minutes = mins;
                    break;
                case "INSTRUCTIONS":
                    _intro = s.Value();
                    break;
                case "PART": OnPart(s); break;
                case "DIRECTIONS": OnDirections(s); break;
                case "GROUP": OnGroup(s); break;
                case "PASSAGE": OnPassage(s); break;
                case "END_GROUP":
                    FinishQuestion();
                    if (_group == null)
                        Err($"Đoạn {s.Para}", ErrorTypes.Structure, "Thẻ END_GROUP không có thẻ GROUP tương ứng.", s.Para);
                    else
                    {
                        FinishGroup(_group);
                        _group = null;
                    }
                    break;
                case "Q": OnQuestion(s); break;
                case "STOP":
                    FinishQuestion();
                    _ending = s.Value();
                    break;
                case "END":
                    FinishQuestion();
                    break;
                default: // TEXT, A-D, KEY, HINT, SHUFFLE_*
                    OnQuestionField(s);
                    break;
            }
        }

        private void OnPart(Seg s)
        {
            FinishQuestion();
            if (_group != null) CloseGroupMissingEnd();
            if (!int.TryParse(s.Value(), out var no) || no is < 5 or > 7)
            {
                Err($"Đoạn {s.Para}", ErrorTypes.BadValue, "Số phần thi (PART) phải là 5, 6 hoặc 7.", s.Para);
                _part = null;
                return;
            }
            if (_parts.ContainsKey(no))
            {
                Err($"Part {no}", ErrorTypes.Structure, $"Part {no} xuất hiện nhiều hơn một lần.", s.Para);
                _part = _parts[no];
                return;
            }
            _part = new PartInfo { No = no, Para = s.Para };
            _parts[no] = _part;
        }

        private void OnDirections(Seg s)
        {
            if (_part == null)
            {
                Err($"Đoạn {s.Para}", ErrorTypes.Structure, "Thẻ DIRECTIONS xuất hiện ngoài một PART.", s.Para);
                return;
            }
            _part.Directions = s.Value();
        }

        private void OnGroup(Seg s)
        {
            FinishQuestion();
            if (_group != null) CloseGroupMissingEnd();
            var label = s.Value();
            if (_part == null || _part.No == 5)
            {
                Err($"Đoạn {s.Para}", ErrorTypes.Structure,
                    _part == null ? "Thẻ GROUP xuất hiện ngoài một PART." : "Part 5 là câu độc lập, không có GROUP.", s.Para);
                _group = new GroupInfo { Part = _part?.No ?? 0, First = 0, Last = 0, Label = label, Para = s.Para };
                return;
            }

            var m = RangeRx.Match(label);
            if (!m.Success)
            {
                Err($"Đoạn {s.Para}", ErrorTypes.BadValue,
                    "Thẻ GROUP phải có dải số câu, ví dụ \"Questions 131-134 refer to ...\".", s.Para);
                _group = new GroupInfo { Part = _part.No, Label = label, Para = s.Para };
                return;
            }

            var g = new GroupInfo
            {
                Part = _part.No, First = int.Parse(m.Groups[1].Value), Last = int.Parse(m.Groups[2].Value),
                Label = label, Para = s.Para,
            };
            var pos = $"Nhóm {g.First}–{g.Last}";
            if (g.Last < g.First)
                Err(pos, ErrorTypes.BadValue, "Dải số câu của nhóm không hợp lệ (câu cuối nhỏ hơn câu đầu).", s.Para);
            if (label.Length > 500)
                Err(pos, ErrorTypes.BadValue, "Dòng GROUP dài quá 500 ký tự.", s.Para);
            if (g.Part == 6 && !(g.First is 131 or 135 or 139 or 143 && g.Last == g.First + 3))
                Err(pos, ErrorTypes.GroupIncomplete, "Part 6 gồm 4 bài đọc: 131-134, 135-138, 139-142, 143-146.", s.Para);
            if (g.Part == 7 && (g.First < 147 || g.Last > LastQuestion))
                Err(pos, ErrorTypes.GroupIncomplete, "Nhóm Part 7 phải nằm trong khoảng câu 147–200.", s.Para);
            if (_groups.Any(x => x.Part == g.Part && x.First == g.First))
                Err(pos, ErrorTypes.Structure, "Nhóm này xuất hiện nhiều hơn một lần.", s.Para);
            _group = g;
            _groups.Add(g);
        }

        private void OnPassage(Seg s)
        {
            if (_group == null)
            {
                Err($"Đoạn {s.Para}", ErrorTypes.Structure, "Thẻ PASSAGE xuất hiện ngoài một GROUP.", s.Para);
                return;
            }
            FinishQuestion();
            var lines = s.Trimmed();
            var kind = lines.Count > 0 ? lines[0] : "";
            var body = string.Join("\n", lines.Skip(1)).Trim();
            var pos = $"Nhóm {_group.First}–{_group.Last}, văn bản {_group.Docs.Count + 1}";
            if (kind.Length == 0)
                Err(pos, ErrorTypes.BadValue, "Thiếu loại văn bản sau thẻ PASSAGE (ví dụ \"Online chat\").", s.Para);
            if (body.Length == 0)
                Err(pos, ErrorTypes.BadValue, "Nội dung bài đọc (các đoạn sau thẻ PASSAGE) đang để trống.", s.Para);
            _group.Docs.Add(new DocInfo { Idx = _group.Docs.Count + 1, Kind = kind, Body = body, Para = s.Para });
        }

        private void OnQuestion(Seg s)
        {
            FinishQuestion();
            var raw = s.Value();
            if (!int.TryParse(raw, out var n))
            {
                Err($"Đoạn {s.Para}", ErrorTypes.BadValue, $"Số câu sau thẻ Q không hợp lệ (\"{raw}\").", s.Para);
                _q = new QInfo { Number = 0, Para = s.Para, Part = _part?.No ?? 0 };
                return;
            }

            var pos = $"Câu {n}";
            if (n != _expected)
            {
                var msg = _prevNumber == 0
                    ? $"Câu đầu tiên phải là {FirstQuestion} (đang là {n})."
                    : $"Số thứ tự câu phải liên tiếp: sau câu {_prevNumber} phải là câu {_expected}, nhưng file ghi câu {n}.";
                Err(pos, ErrorTypes.Numbering, msg, s.Para);
            }
            _prevNumber = n;
            _expected = n + 1;

            var q = new QInfo { Number = n, Para = s.Para, Part = _part?.No ?? 0 };
            if (_part == null)
            {
                Err(pos, ErrorTypes.Structure, "Câu hỏi xuất hiện ngoài một PART.", s.Para);
            }
            else
            {
                var (lo, hi) = _part.No switch { 5 => (101, 130), 6 => (131, 146), _ => (147, 200) };
                if (n < lo || n > hi)
                    Err(pos, ErrorTypes.Numbering, $"Câu {n} nằm ngoài phạm vi của Part {_part.No} ({lo}–{hi}).", s.Para);

                if (_part.No == 5)
                {
                    if (_group != null)
                        Err(pos, ErrorTypes.Structure, "Part 5 là câu độc lập, không nằm trong GROUP.", s.Para);
                }
                else if (_group == null)
                {
                    Err(pos, ErrorTypes.Structure, $"Câu của Part {_part.No} phải nằm trong một nhóm GROUP … END_GROUP.", s.Para);
                }
                else
                {
                    q.Group = _group.First;
                    _group.Questions.Add(q);
                }
            }
            _q = q;
        }

        private void OnQuestionField(Seg s)
        {
            if (_q == null)
            {
                Err($"Đoạn {s.Para}", ErrorTypes.Structure, $"Thẻ {s.Tag} xuất hiện ngoài một câu hỏi (chưa có thẻ Q).", s.Para);
                return;
            }
            if (_q.Tags.ContainsKey(s.Tag))
            {
                Err(Pos(_q), ErrorTypes.Structure, $"Thẻ {s.Tag} bị lặp lại trong cùng một câu.", s.Para);
                return;
            }
            _q.Tags[s.Tag] = s;
        }

        private static string Pos(QInfo q) => q.Number > 0 ? $"Câu {q.Number}" : $"Đoạn {q.Para}";

        // 4) kiểm tra một câu khi nó kết thúc
        private void FinishQuestion()
        {
            var q = _q;
            if (q == null) return;
            _q = null;
            var pos = Pos(q);
            string Tag(string t) => q.Tags.TryGetValue(t, out var s) ? s.Value() : null;

            // SHUFFLE_Q / SHUFFLE_A
            q.Mix = Shuffle(q, "SHUFFLE_Q", pos);
            q.Opt = Shuffle(q, "SHUFFLE_A", pos);
            if (q.Part == 6 && q.Mix == 1)
                Err(pos, ErrorTypes.BadShuffle, "Part 6 không được đảo câu: SHUFFLE_Q phải là 0.", q.Tags["SHUFFLE_Q"].Para);

            // TEXT
            var text = Tag("TEXT");
            if (q.Part == 6)
            {
                if (text != null)
                    Err(pos, ErrorTypes.Structure, "Câu Part 6 không có thẻ TEXT (nội dung nằm trong bài đọc).", q.Tags["TEXT"].Para);
            }
            else if (q.Part is 5 or 7)
            {
                if (text == null)
                    Err(pos, ErrorTypes.MissingTag, "Thiếu thẻ TEXT (nội dung câu hỏi).", q.Para);
                else if (text.Length == 0)
                    Err(pos, ErrorTypes.MissingTag, "Thẻ TEXT đang để trống.", q.Tags["TEXT"].Para);
                else q.Stem = text;
            }

            // A–D
            foreach (var code in OptionCodes)
            {
                var v = Tag(code);
                if (v == null) Err(pos, ErrorTypes.MissingOption, $"Thiếu phương án {code}.", q.Para);
                else if (v.Length == 0) Err(pos, ErrorTypes.MissingOption, $"Phương án {code} đang để trống.", q.Tags[code].Para);
                else q.Options[code] = v;
            }
            var dup = q.Options.GroupBy(o => Norm(o.Value)).Where(g => g.Count() > 1).ToList();
            foreach (var g in dup)
                Err(pos, ErrorTypes.DuplicateOption,
                    $"Phương án {string.Join(", ", g.Select(x => x.Key))} trùng nội dung nhau.", q.Para);

            // KEY
            var key = Tag("KEY");
            if (key == null) Err(pos, ErrorTypes.MissingTag, "Thiếu thẻ KEY (đáp án đúng).", q.Para);
            else
            {
                var k = key.Trim().ToUpperInvariant();
                if (k.Length != 1 || !OptionCodes.Contains(k))
                    Err(pos, ErrorTypes.BadKey, $"KEY phải là một trong A, B, C, D (đang là \"{key}\").", q.Tags["KEY"].Para);
                else if (!q.Options.ContainsKey(k) && OptionCodes.All(c => q.Tags.ContainsKey(c)))
                    Err(pos, ErrorTypes.BadKey, $"KEY \"{k}\" trỏ tới phương án rỗng.", q.Tags["KEY"].Para);
                else q.Key = k;
            }

            // HINT
            var hint = Tag("HINT");
            if (hint == null) Err(pos, ErrorTypes.MissingTag, "Thiếu thẻ HINT (gợi ý).", q.Para);
            else if (hint.Length == 0) Err(pos, ErrorTypes.MissingTag, "Thẻ HINT đang để trống.", q.Tags["HINT"].Para);
            else q.Hint = hint;

            if (q.Number > 0) _questions.Add(q);
        }

        private int Shuffle(QInfo q, string tag, string pos)
        {
            if (!q.Tags.TryGetValue(tag, out var s))
            {
                Err(pos, ErrorTypes.MissingTag, $"Thiếu thẻ {tag} (0 hoặc 1).", q.Para);
                return 0;
            }
            var v = s.Value();
            if (v == "0") return 0;
            if (v == "1") return 1;
            Err(pos, ErrorTypes.BadShuffle, $"{tag} phải là 0 hoặc 1 (đang là \"{v}\").", s.Para);
            return 0;
        }

        // 5) kiểm tra một nhóm khi đóng
        private void FinishGroup(GroupInfo g)
        {
            if (g.First == 0 || g.Last < g.First) return;
            var pos = $"Nhóm {g.First}–{g.Last}";
            var nums = g.Questions.Select(q => q.Number).ToList();
            var missing = Enumerable.Range(g.First, g.Last - g.First + 1).Where(n => !nums.Contains(n)).ToList();
            var extra = nums.Where(n => n < g.First || n > g.Last).ToList();
            if (missing.Count > 0)
                Err(pos, ErrorTypes.GroupIncomplete, $"Nhóm thiếu câu: {string.Join(", ", missing)}.", g.Para);
            if (extra.Count > 0)
                Err(pos, ErrorTypes.GroupIncomplete,
                    $"Nhóm chứa câu nằm ngoài dải {g.First}–{g.Last}: {string.Join(", ", extra)}.", g.Para);

            if (g.Docs.Count == 0)
                Err(pos, ErrorTypes.MissingTag, "Nhóm thiếu bài đọc (thẻ PASSAGE).", g.Para);
            if (g.Part == 6)
            {
                if (g.Docs.Count > 1)
                    Err(pos, ErrorTypes.Structure, "Mỗi nhóm Part 6 chỉ có đúng một bài đọc.", g.Para);
                var body = g.Docs.Count > 0 ? g.Docs[0].Body : "";
                for (var n = g.First; n <= g.Last; n++)
                    if (!body.Contains($"({n})", StringComparison.Ordinal))
                        Err($"Câu {n}", ErrorTypes.MissingBlank,
                            $"Bài đọc Part 6 ({g.First}–{g.Last}) thiếu số chỗ trống \"({n})\".", g.Docs.Count > 0 ? g.Docs[0].Para : g.Para);
            }
        }

        private void CloseGroupMissingEnd()
        {
            var g = _group;
            _group = null;
            if (g == null) return;
            Err($"Nhóm {g.First}–{g.Last}", ErrorTypes.MissingTag, "Nhóm chưa được đóng bằng thẻ END_GROUP.", g.Para);
            FinishGroup(g);
        }

        // 6) kiểm tra toàn đề
        private void FinalChecks()
        {
            if (_title == null) Err("Thẻ BEGIN", ErrorTypes.MissingTag, "Thiếu tên đề thi.");
            if (_minutes == null && _segs.All(s => s.Tag != "TIME"))
                Err("Toàn bộ tệp", ErrorTypes.MissingTag, "Thiếu thẻ TIME (thời gian làm bài, 75 phút).");
            if (string.IsNullOrWhiteSpace(_intro))
                Err("Toàn bộ tệp", ErrorTypes.MissingTag, _segs.Any(s => s.Tag == "INSTRUCTIONS")
                    ? "Thẻ INSTRUCTIONS đang để trống." : "Thiếu thẻ INSTRUCTIONS (hướng dẫn chung).");
            if (string.IsNullOrWhiteSpace(_ending))
                Err("Toàn bộ tệp", ErrorTypes.MissingTag, _segs.Any(s => s.Tag == "STOP")
                    ? "Thẻ STOP đang để trống." : "Thiếu thẻ STOP (thông báo kết thúc bài thi).");

            foreach (var no in new[] { 5, 6, 7 })
            {
                if (!_parts.TryGetValue(no, out var p))
                    Err($"Part {no}", ErrorTypes.MissingTag, $"Thiếu thẻ PART {no}.");
                else if (string.IsNullOrWhiteSpace(p.Directions))
                    Err($"Part {no}", ErrorTypes.MissingTag, $"Part {no} thiếu thẻ DIRECTIONS hoặc DIRECTIONS để trống.", p.Para);
            }

            if (_questions.Count != 100)
                Err("Toàn bộ tệp", ErrorTypes.Numbering,
                    $"Đề phải có đúng 100 câu (101–200) liên tiếp, nhưng file có {_questions.Count} câu.");
            else if (_questions.Last().Number != LastQuestion)
                Err("Toàn bộ tệp", ErrorTypes.Numbering, $"Câu cuối cùng phải là câu {LastQuestion}.");

            // trùng nội dung câu hỏi (không phân biệt hoa thường, bỏ khoảng trắng đầu/cuối)
            var seen = new Dictionary<string, int>();
            foreach (var q in _questions.Where(q => q.Stem != null))
            {
                var k = Norm(q.Stem);
                if (seen.TryGetValue(k, out var first))
                    Err($"Câu {q.Number}", ErrorTypes.DuplicateQuestion,
                        $"Nội dung câu hỏi trùng với câu {first}.", q.Para);
                else seen[k] = q.Number;
            }

            // Part 6: hai chỗ trống có cùng bộ lựa chọn
            var p6 = _questions.Where(q => q.Part == 6 && q.Options.Count == 4).ToList();
            for (var i = 0; i < p6.Count; i++)
                for (var j = i + 1; j < p6.Count; j++)
                {
                    var a = p6[i].Options.Values.Select(Norm).OrderBy(x => x);
                    var b = p6[j].Options.Values.Select(Norm).OrderBy(x => x);
                    if (a.SequenceEqual(b))
                        Err($"Câu {p6[j].Number}", ErrorTypes.DuplicateOption,
                            $"Bộ bốn lựa chọn trùng với câu {p6[i].Number}.", p6[j].Para);
                }
        }

        // ---------- JSON cho dbo.NhapDe ----------
        private string BuildJson()
        {
            var qs = _questions.OrderBy(q => q.Number).ToList();
            var obj = new
            {
                mssv = _mssv,
                source = _file,
                title = _title,
                minutes = _minutes ?? 75,
                intro = _intro,
                parts = _parts.Values.OrderBy(p => p.No).Select(p => new { p = p.No, directions = p.Directions }).ToList(),
                groups = _groups.OrderBy(g => g.First)
                    .Select(g => new { p = g.Part, g = g.First, last = g.Last, label = g.Label }).ToList(),
                docs = _groups.OrderBy(g => g.First).SelectMany(g => g.Docs.Select(d => new
                {
                    p = g.Part, g = g.First, idx = d.Idx, kind = d.Kind, body = d.Body, image = (string)null,
                })).ToList(),
                questions = qs.Select(q => new
                {
                    q = q.Number, p = q.Part, g = q.Group, stem = q.Part == 6 ? null : q.Stem,
                    hint = q.Hint, mix = q.Mix, opt = q.Opt,
                }).ToList(),
                options = qs.SelectMany(q => OptionCodes.Select(c => new
                {
                    q = q.Number, code = c, body = q.Options[c], correct = q.Key == c ? 1 : 0,
                })).ToList(),
                ending = _ending,
            };
            return JsonSerializer.Serialize(obj);
        }

        private ExamSummary BuildSummary() => new()
        {
            Title = _title,
            Minutes = _minutes ?? 75,
            TotalQuestions = _questions.Count,
            TotalOptions = _questions.Sum(q => q.Options.Count),
            Part5Questions = _questions.Count(q => q.Part == 5),
            Part6Questions = _questions.Count(q => q.Part == 6),
            Part7Questions = _questions.Count(q => q.Part == 7),
            Groups = _groups.Count,
            Passages = _groups.Sum(g => g.Docs.Count),
            ShuffleQuestions = _questions.Count(q => q.Mix == 1),
            ShuffleOptions = _questions.Count(q => q.Opt == 1),
        };
    }
}
