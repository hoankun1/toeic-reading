using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;
using Shouldly;
using TOEIC.Exams.Parsing;
using Xunit;

namespace TOEIC.Tests.Exams;

public class DocxExamParserTests
{
    private const string Tag = "2380600702";
    private static readonly DocxExamParser Parser = new();

    // ---------- trợ giúp ----------
    private static readonly Lazy<byte[]> SampleBytes = new(() =>
    {
        // Mở với FileShare.ReadWrite để vẫn đọc được khi file đang mở trong Word.
        using var fs = new FileStream(SamplePath(), FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
        using var ms = new MemoryStream();
        fs.CopyTo(ms);
        return ms.ToArray();
    });

    private static string SamplePath()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null)
        {
            var p = Path.Combine(dir.FullName, "docs", "2380600702_TOEIC_Reading.docx");
            if (File.Exists(p)) return p;
            dir = dir.Parent;
        }
        throw new FileNotFoundException("Không tìm thấy docs\\2380600702_TOEIC_Reading.docx");
    }

    private static string TextOf(Paragraph p)
    {
        var sb = new StringBuilder();
        foreach (var e in p.Descendants())
        {
            if (e is Text t) sb.Append(t.Text);
            else if (e is TabChar) sb.Append('\t');
        }
        return sb.ToString();
    }

    private static void SetText(Paragraph p, string text)
    {
        p.RemoveAllChildren<Run>();
        var run = new Run();
        var parts = text.Split('\t');
        for (var i = 0; i < parts.Length; i++)
        {
            if (i > 0) run.Append(new TabChar());
            run.Append(new Text(parts[i]) { Space = SpaceProcessingModeValues.Preserve });
        }
        p.Append(run);
    }

    /// <summary>Mở file mẫu, cho phép chỉnh các đoạn rồi trả về mảng byte .docx mới.</summary>
    private static byte[] Mutate(Action<List<Paragraph>> edit)
    {
        var ms = new MemoryStream();
        var bytes = SampleBytes.Value;
        ms.Write(bytes, 0, bytes.Length);
        ms.Position = 0;
        using (var doc = WordprocessingDocument.Open(ms, true))
        {
            var paras = doc.MainDocumentPart!.Document.Body!.Descendants<Paragraph>().ToList();
            edit(paras);
            doc.MainDocumentPart.Document.Save();
        }
        return ms.ToArray();
    }

    /// <summary>Đoạn chứa thẻ Q của câu n.</summary>
    private static int QIndex(List<Paragraph> ps, int n) =>
        ps.FindIndex(p => TextOf(p).Contains($"[{Tag}_Q]") && System.Text.RegularExpressions.Regex.IsMatch(TextOf(p), $@"\[{Tag}_Q\]\s*{n}\b"));

    /// <summary>Đoạn đầu tiên sau câu n có thẻ tag.</summary>
    private static Paragraph TagAfter(List<Paragraph> ps, int n, string tag)
    {
        for (var i = QIndex(ps, n); i < ps.Count; i++)
            if (TextOf(ps[i]).Contains($"[{Tag}_{tag}]")) return ps[i];
        throw new InvalidOperationException($"Không thấy thẻ {tag} sau câu {n}");
    }

    private static ParseResult ParseBytes(byte[] b, string name = "de.docx") =>
        Parser.Parse(new MemoryStream(b), name);

    private static ParseResult ParseSample() => ParseBytes(SampleBytes.Value, "2380600702_TOEIC_Reading.docx");

    // ---------- file hợp lệ ----------
    [Fact]
    public void Sample_is_valid_with_expected_counts()
    {
        var r = ParseSample();
        r.Errors.ShouldBeEmpty(string.Join("; ", r.Errors.Select(e => $"{e.Position}: {e.Message}")));
        r.IsValid.ShouldBeTrue();
        var s = r.Summary;
        s.TotalQuestions.ShouldBe(100);
        s.TotalOptions.ShouldBe(400);
        s.Groups.ShouldBe(19);
        s.Passages.ShouldBe(27);
        s.Part5Questions.ShouldBe(30);
        s.Part6Questions.ShouldBe(16);
        s.Part7Questions.ShouldBe(54);
        s.Minutes.ShouldBe(75);
        s.Title.ShouldBe("TOEIC Reading – Test 2");
    }

    [Fact]
    public void Sample_json_matches_NhapDe_contract()
    {
        var r = ParseSample();
        using var d = JsonDocument.Parse(r.Json);
        var root = d.RootElement;
        root.GetProperty("mssv").GetString().ShouldBe(Tag);
        root.GetProperty("minutes").GetInt32().ShouldBe(75);
        root.GetProperty("parts").GetArrayLength().ShouldBe(3);
        root.GetProperty("groups").GetArrayLength().ShouldBe(19);
        root.GetProperty("docs").GetArrayLength().ShouldBe(27);
        root.GetProperty("questions").GetArrayLength().ShouldBe(100);
        root.GetProperty("options").GetArrayLength().ShouldBe(400);
        root.GetProperty("options").EnumerateArray().Count(o => o.GetProperty("correct").GetInt32() == 1).ShouldBe(100);
        root.GetProperty("ending").GetString().ShouldStartWith("Stop!");
        root.GetProperty("intro").GetString().ShouldStartWith("In the Reading test");

        var qs = root.GetProperty("questions").EnumerateArray().ToList();
        qs.Select(q => q.GetProperty("q").GetInt32()).ShouldBe(Enumerable.Range(101, 100));
        // Part 5: g = null, có stem. Part 6: stem = null, mix = 0.
        qs.Where(q => q.GetProperty("p").GetInt32() == 5).ShouldAllBe(q =>
            q.GetProperty("g").ValueKind == JsonValueKind.Null && q.GetProperty("stem").ValueKind == JsonValueKind.String);
        qs.Where(q => q.GetProperty("p").GetInt32() == 6).ShouldAllBe(q =>
            q.GetProperty("stem").ValueKind == JsonValueKind.Null && q.GetProperty("mix").GetInt32() == 0
            && q.GetProperty("g").ValueKind == JsonValueKind.Number);
        // câu 101: KEY = B -> "her"
        var opt101 = root.GetProperty("options").EnumerateArray().Where(o => o.GetProperty("q").GetInt32() == 101).ToList();
        opt101.Single(o => o.GetProperty("correct").GetInt32() == 1).GetProperty("code").GetString().ShouldBe("B");
        opt101.Single(o => o.GetProperty("code").GetString() == "B").GetProperty("body").GetString().ShouldBe("her");
        // loại văn bản và nội dung bài đọc Part 6 (dấu [1]..[4] không phải thẻ)
        var firstDoc = root.GetProperty("docs").EnumerateArray().First(x => x.GetProperty("p").GetInt32() == 6);
        firstDoc.GetProperty("kind").GetString().ShouldBe("Advertisement");
        firstDoc.GetProperty("idx").GetInt32().ShouldBe(1);
        firstDoc.GetProperty("body").GetString().ShouldContain("(131)");
    }

    [Fact]
    public void Sample_group_with_three_passages_has_idx_1_2_3()
    {
        var r = ParseSample();
        using var d = JsonDocument.Parse(r.Json);
        var byGroup = d.RootElement.GetProperty("docs").EnumerateArray()
            .GroupBy(x => x.GetProperty("g").GetInt32()).Where(g => g.Count() == 3).ToList();
        byGroup.Count.ShouldBe(3);
        byGroup.ShouldAllBe(g => g.Select(x => x.GetProperty("idx").GetInt32()).SequenceEqual(new[] { 1, 2, 3 }));
    }

    // ---------- file lỗi (mỗi lỗi: không có JSON, có đúng loại lỗi, đúng vị trí) ----------
    private static ExamError Single(ParseResult r, string type, string position)
    {
        r.IsValid.ShouldBeFalse();
        r.Json.ShouldBeNull();
        var e = r.Errors.Where(x => x.Type == type && x.Position == position).ToList();
        e.Count.ShouldBe(1, string.Join("; ", r.Errors.Select(x => $"[{x.Type}] {x.Position}: {x.Message}")));
        return e[0];
    }

    [Fact]
    public void Missing_KEY_is_reported()
    {
        var b = Mutate(ps => TagAfter(ps, 105, "KEY").Remove());
        var r = ParseBytes(b);
        Single(r, ErrorTypes.MissingTag, "Câu 105").Message.ShouldContain("KEY");
        r.Errors.Count.ShouldBe(1);
    }

    [Fact]
    public void Missing_HINT_is_reported()
    {
        var b = Mutate(ps => TagAfter(ps, 110, "HINT").Remove());
        var r = ParseBytes(b);
        Single(r, ErrorTypes.MissingTag, "Câu 110").Message.ShouldContain("HINT");
        r.Errors.Count.ShouldBe(1);
    }

    [Fact]
    public void Skipped_question_number_is_reported()
    {
        var b = Mutate(ps =>
        {
            var p = ps[QIndex(ps, 120)];
            SetText(p, TextOf(p).Replace($"[{Tag}_Q]  120", $"[{Tag}_Q]  121"));
        });
        var r = ParseBytes(b);
        r.IsValid.ShouldBeFalse();
        r.Errors.ShouldContain(e => e.Type == ErrorTypes.Numbering && e.Position == "Câu 121"
                                    && e.Message.Contains("120"));
        r.Json.ShouldBeNull();
    }

    [Fact]
    public void Duplicate_question_text_is_reported_case_and_space_insensitive()
    {
        var b = Mutate(ps =>
        {
            var src = TextOf(TagAfter(ps, 107, "TEXT"));
            var body = src.Substring(src.IndexOf(']') + 1).Trim();
            SetText(TagAfter(ps, 108, "TEXT"), $"[{Tag}_TEXT]   {body.ToUpperInvariant()}  ");
        });
        var r = ParseBytes(b);
        Single(r, ErrorTypes.DuplicateQuestion, "Câu 108").Message.ShouldContain("107");
    }

    [Fact]
    public void Missing_option_D_is_reported()
    {
        var b = Mutate(ps => TagAfter(ps, 112, "D").Remove());
        var r = ParseBytes(b);
        Single(r, ErrorTypes.MissingOption, "Câu 112").Message.ShouldContain("D");
    }

    [Fact]
    public void Invalid_shuffle_value_is_reported()
    {
        var b = Mutate(ps =>
        {
            var p = ps[QIndex(ps, 115)];
            SetText(p, TextOf(p).Replace($"[{Tag}_SHUFFLE_A]\t1", $"[{Tag}_SHUFFLE_A]\t2")
                .Replace($"[{Tag}_SHUFFLE_A]  1", $"[{Tag}_SHUFFLE_A]  2"));
        });
        var r = ParseBytes(b);
        Single(r, ErrorTypes.BadShuffle, "Câu 115").Message.ShouldContain("SHUFFLE_A");
    }

    // ---------- các lỗi khác của đề ----------
    [Fact]
    public void KEY_outside_A_to_D_is_reported()
    {
        var b = Mutate(ps => SetText(TagAfter(ps, 130, "KEY"), $"[{Tag}_KEY]  E"));
        Single(ParseBytes(b), ErrorTypes.BadKey, "Câu 130");
    }

    [Fact]
    public void Duplicate_option_in_same_question_is_reported()
    {
        var b = Mutate(ps => SetText(TagAfter(ps, 103, "C"), $"[{Tag}_C]\tWON"));
        Single(ParseBytes(b), ErrorTypes.DuplicateOption, "Câu 103");
    }

    [Fact]
    public void Part6_passage_missing_blank_number_is_reported()
    {
        var b = Mutate(ps =>
        {
            var i = ps.FindIndex(p => TextOf(p).Contains("(133)"));
            SetText(ps[i], TextOf(ps[i]).Replace("(133)", "(33)"));
        });
        Single(ParseBytes(b), ErrorTypes.MissingBlank, "Câu 133");
    }

    [Fact]
    public void Group_missing_question_is_reported()
    {
        // xóa toàn bộ câu 148: các đoạn từ Q 148 đến trước Q 149
        var b = Mutate(ps =>
        {
            var s = QIndex(ps, 148);
            var e = QIndex(ps, 149);
            for (var i = e - 1; i >= s; i--) ps[i].Remove();
        });
        var r = ParseBytes(b);
        r.IsValid.ShouldBeFalse();
        r.Errors.ShouldContain(x => x.Type == ErrorTypes.GroupIncomplete && x.Message.Contains("148"));
        r.Errors.ShouldContain(x => x.Type == ErrorTypes.Numbering);
    }

    [Fact]
    public void Inconsistent_mssv_in_tags_is_reported()
    {
        var b = Mutate(ps =>
        {
            var p = TagAfter(ps, 140, "HINT");
            SetText(p, TextOf(p).Replace($"[{Tag}_HINT]", "[2380600701_HINT]"));
        });
        var r = ParseBytes(b);
        r.Errors.ShouldContain(e => e.Type == ErrorTypes.MssvMismatch);
    }

    [Fact]
    public void Missing_BEGIN_or_END_is_reported()
    {
        var noEnd = Mutate(ps => ps.Last(p => TextOf(p).Contains($"[{Tag}_END]")).Remove());
        ParseBytes(noEnd).Errors.ShouldContain(e => e.Type == ErrorTypes.MissingTag && e.Message.Contains("END"));

        var noBegin = Mutate(ps => ps.First(p => TextOf(p).Contains($"[{Tag}_BEGIN]")).Remove());
        ParseBytes(noBegin).Errors.ShouldContain(e => e.Type == ErrorTypes.MissingTag && e.Message.Contains("BEGIN"));
    }

    [Fact]
    public void Wrong_TIME_is_reported()
    {
        var b = Mutate(ps =>
        {
            var p = ps.First(x => TextOf(x).Contains($"[{Tag}_TIME]"));
            SetText(p, TextOf(p).Replace($"[{Tag}_TIME]  75", $"[{Tag}_TIME]  60"));
        });
        ParseBytes(b).Errors.ShouldContain(e => e.Type == ErrorTypes.BadValue && e.Message.Contains("75"));
    }

    [Fact]
    public void All_errors_are_collected_not_just_the_first()
    {
        var b = Mutate(ps =>
        {
            TagAfter(ps, 105, "KEY").Remove();
            TagAfter(ps, 112, "D").Remove();
            SetText(TagAfter(ps, 130, "KEY"), $"[{Tag}_KEY]  Z");
        });
        var r = ParseBytes(b);
        r.Errors.Count.ShouldBe(3);
        r.Errors.Select(e => e.Position).ShouldBe(new[] { "Câu 105", "Câu 112", "Câu 130" }, ignoreOrder: true);
        r.Errors.ShouldAllBe(e => !string.IsNullOrWhiteSpace(e.Message) && !string.IsNullOrWhiteSpace(e.Position));
    }

    [Fact]
    public void Non_docx_file_is_rejected_gracefully()
    {
        var r = Parser.Parse(new MemoryStream(Encoding.UTF8.GetBytes("không phải docx")), "x.docx");
        r.IsValid.ShouldBeFalse();
        r.Errors.Single().Type.ShouldBe(ErrorTypes.File);
    }

    [Fact]
    public void File_name_must_end_with_docx()
    {
        var r = ParseBytes(SampleBytes.Value, "de.txt");
        r.Errors.ShouldContain(e => e.Type == ErrorTypes.File);
    }
}
