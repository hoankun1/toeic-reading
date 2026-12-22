-- 01_schema.sql • SQL Server 2019+ • MSSV 2380600702 • Thời gian lưu UTC.
-- Chỉ tạo cấu trúc (bảng, thủ tục, view, role). KHÔNG có dữ liệu mẫu, KHÔNG có tài khoản.
-- Chạy trên CSDL trống TOEIC_2380600702. Không xóa CSDL, không ghi đè bản đã có.
USE master;
GO
IF DB_ID(N'TOEIC_2380600702') IS NULL
    EXEC(N'CREATE DATABASE [TOEIC_2380600702]');
GO
USE [TOEIC_2380600702];
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET QUOTED_IDENTIFIER ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
IF DB_NAME()<>N'TOEIC_2380600702' OR EXISTS(SELECT 1 FROM sys.objects WHERE is_ms_shipped=0 AND [type] IN ('U','P','V'))
    THROW 51000,N'Cần đúng CSDL trống TOEIC_2380600702. Không ghi đè dữ liệu.',1;
IF (SELECT compatibility_level FROM sys.databases WHERE name=DB_NAME())<130
    THROW 51001,N'Cần compatibility level tối thiểu 130 cho OPENJSON.',1;
BEGIN TRY
BEGIN TRANSACTION;

CREATE TABLE dbo.GiangVien(
    MaGV varchar(32) NOT NULL PRIMARY KEY,
    HoTen nvarchar(150) NOT NULL CHECK(LEN(HoTen)>0),
    MatKhauHash varchar(255) NOT NULL CHECK(LEN(MatKhauHash)>=20) -- chỉ lưu bản băm (bcrypt/Argon2)
);
CREATE TABLE dbo.SinhVien(
    MSSV varchar(32) NOT NULL PRIMARY KEY,
    HoTen nvarchar(150) NOT NULL CHECK(LEN(HoTen)>0),
    MatKhauHash varchar(255) NOT NULL CHECK(LEN(MatKhauHash)>=20) -- chỉ lưu bản băm (bcrypt/Argon2)
);
CREATE TABLE dbo.DeThi(
    DeID int IDENTITY(1,1) PRIMARY KEY,
    MaGV varchar(32) NOT NULL REFERENCES dbo.GiangVien(MaGV),
    TenDe nvarchar(250) NOT NULL CHECK(LEN(TenDe)>0),
    TepNguon nvarchar(260) NOT NULL CHECK(RIGHT(TepNguon,5)=N'.docx'),
    MSSVTag varchar(10) NOT NULL CHECK(LEN(MSSVTag)=10 AND MSSVTag NOT LIKE '%[^0-9]%'),
    SoPhut smallint NOT NULL DEFAULT 75 CHECK(SoPhut=75),
    HuongDan nvarchar(max) NOT NULL CHECK(LEN(HuongDan)>0),
    LoiKet nvarchar(max) NOT NULL CHECK(LEN(LoiKet)>0),
    TaoLuc datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    XuatBanLuc datetime2(3) NULL,
    DongLuc datetime2(3) NULL,
    CONSTRAINT CK_MocDe CHECK((XuatBanLuc IS NULL OR XuatBanLuc>=TaoLuc)
        AND (DongLuc IS NULL OR (XuatBanLuc IS NOT NULL AND DongLuc>=XuatBanLuc)))
);
CREATE INDEX IX_DeGV ON dbo.DeThi(MaGV,DeID);
CREATE TABLE dbo.PhanThi(
    DeID int NOT NULL REFERENCES dbo.DeThi(DeID),
    PartNo tinyint NOT NULL CHECK(PartNo IN (5,6,7)),
    ChiDan nvarchar(max) NOT NULL CHECK(LEN(ChiDan)>0),
    PRIMARY KEY(DeID,PartNo)
);
-- NhomID là số câu đầu của nhóm trong đề gốc.
CREATE TABLE dbo.NhomDoc(
    DeID int NOT NULL, PartNo tinyint NOT NULL,
    NhomID smallint NOT NULL, DenCau smallint NOT NULL,
    ChiDan nvarchar(500) NOT NULL CHECK(LEN(ChiDan)>0),
    PRIMARY KEY(DeID,PartNo,NhomID),
    FOREIGN KEY(DeID,PartNo) REFERENCES dbo.PhanThi(DeID,PartNo),
    CHECK((PartNo=6 AND NhomID IN (131,135,139,143) AND DenCau=NhomID+3)
        OR (PartNo=7 AND NhomID>=147 AND DenCau BETWEEN NhomID AND 200))
);
CREATE TABLE dbo.TaiLieu(
    DeID int NOT NULL, PartNo tinyint NOT NULL, NhomID smallint NOT NULL,
    ThuTu smallint NOT NULL CHECK(ThuTu>=1),
    Loai nvarchar(100) NOT NULL CHECK(LEN(Loai)>0),
    NoiDung nvarchar(max) NULL, DuongDanAnh nvarchar(1024) NULL,
    PRIMARY KEY(DeID,PartNo,NhomID,ThuTu),
    FOREIGN KEY(DeID,PartNo,NhomID) REFERENCES dbo.NhomDoc(DeID,PartNo,NhomID),
    CHECK(ISNULL(LEN(NoiDung),0)>0 OR ISNULL(LEN(DuongDanAnh),0)>0)
);
CREATE TABLE dbo.CauHoi(
    DeID int NOT NULL, SoCau smallint NOT NULL,
    PartNo tinyint NOT NULL, NhomID smallint NULL,
    NoiDung nvarchar(max) NULL, GoiY nvarchar(max) NOT NULL CHECK(LEN(GoiY)>0),
    DaoCau bit NOT NULL, DaoPA bit NOT NULL,
    PRIMARY KEY(DeID,SoCau),
    FOREIGN KEY(DeID,PartNo) REFERENCES dbo.PhanThi(DeID,PartNo),
    FOREIGN KEY(DeID,PartNo,NhomID) REFERENCES dbo.NhomDoc(DeID,PartNo,NhomID),
    CONSTRAINT CK_Cau_Part CHECK(
       (PartNo=5 AND SoCau BETWEEN 101 AND 130 AND NhomID IS NULL AND ISNULL(LEN(NoiDung),0)>0)
    OR (PartNo=6 AND SoCau BETWEEN 131 AND 146 AND NhomID IS NOT NULL AND NoiDung IS NULL AND DaoCau=0)
    OR (PartNo=7 AND SoCau BETWEEN 147 AND 200 AND NhomID IS NOT NULL AND ISNULL(LEN(NoiDung),0)>0))
);
CREATE INDEX IX_CauNhom ON dbo.CauHoi(DeID,PartNo,NhomID,SoCau);
CREATE TABLE dbo.PhuongAn(
    DeID int NOT NULL, SoCau smallint NOT NULL,
    MaPA char(1) NOT NULL CHECK(MaPA COLLATE Latin1_General_100_BIN2 IN ('A','B','C','D')),
    NoiDung nvarchar(max) NOT NULL CHECK(LEN(NoiDung)>0), LaDung bit NOT NULL,
    PRIMARY KEY(DeID,SoCau,MaPA),
    FOREIGN KEY(DeID,SoCau) REFERENCES dbo.CauHoi(DeID,SoCau)
);
CREATE UNIQUE INDEX UX_MotDapAn ON dbo.PhuongAn(DeID,SoCau) WHERE LaDung=1;
CREATE TABLE dbo.LuotThi(
    LuotID bigint IDENTITY(1,1) PRIMARY KEY,
    DeID int NOT NULL REFERENCES dbo.DeThi(DeID),
    MSSV varchar(32) NOT NULL REFERENCES dbo.SinhVien(MSSV),
    BatDau datetime2(3) NOT NULL,
    HanNop AS DATEADD(MINUTE,75,BatDau) PERSISTED,
    NopLuc datetime2(3) NULL,
    UNIQUE(LuotID,DeID),
    CHECK(NopLuc IS NULL OR NopLuc BETWEEN BatDau AND DATEADD(MINUTE,75,BatDau))
);
CREATE UNIQUE INDEX UX_DangLam ON dbo.LuotThi(MSSV,DeID) WHERE NopLuc IS NULL;
CREATE INDEX IX_LuotDe ON dbo.LuotThi(DeID,MSSV) INCLUDE(BatDau,NopLuc,HanNop);
CREATE TABLE dbo.TraLoi(
    LuotID bigint NOT NULL, DeID int NOT NULL, SoCau smallint NOT NULL,
    ViTriCau smallint NOT NULL CHECK(ViTriCau BETWEEN 101 AND 200),
    MaChon char(1) NULL, SuaLuc datetime2(3) NULL,
    PRIMARY KEY(LuotID,SoCau), UNIQUE(LuotID,ViTriCau),
    FOREIGN KEY(LuotID,DeID) REFERENCES dbo.LuotThi(LuotID,DeID),
    FOREIGN KEY(DeID,SoCau) REFERENCES dbo.CauHoi(DeID,SoCau),
    FOREIGN KEY(DeID,SoCau,MaChon) REFERENCES dbo.PhuongAn(DeID,SoCau,MaPA)
);
CREATE INDEX IX_TraLoiDe ON dbo.TraLoi(DeID,SoCau,LuotID) INCLUDE(MaChon);
CREATE TABLE dbo.ViTriPA(
    LuotID bigint NOT NULL, SoCau smallint NOT NULL,
    MaPA char(1) NOT NULL CHECK(MaPA COLLATE Latin1_General_100_BIN2 IN ('A','B','C','D')),
    HienThi char(1) NOT NULL CHECK(HienThi COLLATE Latin1_General_100_BIN2 IN ('A','B','C','D')),
    PRIMARY KEY(LuotID,SoCau,MaPA), UNIQUE(LuotID,SoCau,HienThi),
    FOREIGN KEY(LuotID,SoCau) REFERENCES dbo.TraLoi(LuotID,SoCau)
);


-- KiemTraDe
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.KiemTraDe @DeID int
AS
BEGIN
 SET NOCOUNT ON;
 IF (SELECT COUNT(*) FROM dbo.PhanThi WHERE DeID=@DeID)<>3
    OR (SELECT COUNT(*) FROM dbo.CauHoi WHERE DeID=@DeID)<>100
    THROW 51101,N''Đề phải có Part 5, 6, 7 và đủ 100 câu liên tiếp 101–200.'',1;
 IF (SELECT COUNT(*) FROM dbo.PhuongAn WHERE DeID=@DeID)<>400
    OR (SELECT COUNT(*) FROM dbo.PhuongAn WHERE DeID=@DeID AND LaDung=1)<>100
    THROW 51102,N''Mỗi câu phải có bốn phương án A–D và đúng một đáp án.'',1;
 IF EXISTS(SELECT 1 FROM dbo.NhomDoc g
   OUTER APPLY (SELECT COUNT(*) AS sl,MIN(c.SoCau) AS dau,MAX(c.SoCau) AS cuoi
     FROM dbo.CauHoi c WHERE c.DeID=g.DeID AND c.PartNo=g.PartNo AND c.NhomID=g.NhomID) a
   OUTER APPLY (SELECT COUNT(*) AS sl, MAX(t.ThuTu) AS cuoi
     FROM dbo.TaiLieu t WHERE t.DeID=g.DeID AND t.PartNo=g.PartNo AND t.NhomID=g.NhomID) b
   WHERE g.DeID=@DeID AND (a.sl<>g.DenCau-g.NhomID+1 OR a.dau<>g.NhomID OR a.cuoi<>g.DenCau
     OR b.sl=0 OR b.cuoi<>b.sl OR (g.PartNo=6 AND b.sl<>1)))
    THROW 51103,N''Nhóm thiếu câu, thiếu bài đọc hoặc thứ tự không khớp.'',1;
 IF EXISTS(SELECT 1 FROM dbo.CauHoi c JOIN dbo.TaiLieu t ON t.DeID=c.DeID AND t.PartNo=c.PartNo AND t.NhomID=c.NhomID
   WHERE c.DeID=@DeID AND c.PartNo=6 AND t.NoiDung IS NOT NULL
    AND CHARINDEX(CONCAT(''('',c.SoCau,'')''),t.NoiDung)=0)
    THROW 51104,N''Part 6 thiếu số chỗ trống tương ứng.'',1;
 IF EXISTS(SELECT 1 FROM dbo.CauHoi a JOIN dbo.CauHoi b ON a.DeID=b.DeID AND a.SoCau<b.SoCau
   WHERE a.DeID=@DeID AND LOWER(TRIM(a.NoiDung))=LOWER(TRIM(b.NoiDung)))
    THROW 51105,N''Trùng nội dung câu hỏi.'',1;
 IF EXISTS(SELECT 1 FROM dbo.PhuongAn a JOIN dbo.PhuongAn b ON a.DeID=b.DeID AND a.SoCau=b.SoCau AND a.MaPA<b.MaPA
   WHERE a.DeID=@DeID AND LOWER(TRIM(a.NoiDung))=LOWER(TRIM(b.NoiDung)))
    THROW 51106,N''Có phương án trùng nhau trong cùng câu.'',1;
 IF EXISTS(SELECT 1 FROM dbo.PhuongAn a JOIN dbo.PhuongAn b
   ON a.DeID=b.DeID AND a.SoCau<b.SoCau AND LOWER(TRIM(a.NoiDung))=LOWER(TRIM(b.NoiDung))
   WHERE a.DeID=@DeID AND a.SoCau BETWEEN 131 AND 146 AND b.SoCau BETWEEN 131 AND 146
   GROUP BY a.SoCau,b.SoCau HAVING COUNT(*)=4)
    THROW 51107,N''Trùng bộ lựa chọn của hai chỗ trống Part 6.'',1;
END;';

-- NhapDe
EXEC sys.sp_executesql N'-- @DeID = NULL để tạo đề. Truyền ID hiện có để thay nội dung nháp trong cùng giao dịch.
CREATE PROCEDURE dbo.NhapDe @MaGV varchar(32), @Json nvarchar(max), @DeID int OUTPUT
AS
BEGIN
 SET NOCOUNT ON; SET XACT_ABORT ON;
 BEGIN TRY
  IF ISNULL(ISJSON(@Json),0)<>1 THROW 51110,N''JSON không hợp lệ.'',1;
  IF EXISTS(SELECT 1 FROM OPENJSON(@Json,''$.questions'') WITH(mix int,opt int)
            WHERE mix NOT IN (0,1) OR opt NOT IN (0,1) OR mix IS NULL OR opt IS NULL)
   OR EXISTS(SELECT 1 FROM OPENJSON(@Json,''$.options'') WITH(code nvarchar(100),correct int)
            WHERE DATALENGTH(code)<>2 OR correct NOT IN (0,1) OR correct IS NULL)
   OR ISNULL(LEN(JSON_VALUE(@Json,''$.mssv'')),0)<>10
   THROW 51111,N''Sai MSSV, mã phương án hoặc cờ hoán vị.'',1;
  DECLARE @Ten nvarchar(4000)=JSON_VALUE(@Json,''$.title''),@Tep nvarchar(4000)=JSON_VALUE(@Json,''$.source''),
          @Tag varchar(10)=JSON_VALUE(@Json,''$.mssv''),@Phut smallint=JSON_VALUE(@Json,''$.minutes''),
          @HD nvarchar(max),@Ket nvarchar(max);
  SELECT @HD=intro,@Ket=ending FROM OPENJSON(@Json) WITH(intro nvarchar(max),ending nvarchar(max));
  BEGIN TRANSACTION;
  IF @DeID IS NULL
  BEGIN
   INSERT dbo.DeThi(MaGV,TenDe,TepNguon,MSSVTag,SoPhut,HuongDan,LoiKet)
    VALUES(@MaGV,@Ten,@Tep,@Tag,@Phut,@HD,@Ket);
   SET @DeID=CONVERT(int,SCOPE_IDENTITY());
  END
  ELSE
  BEGIN
   UPDATE dbo.DeThi SET TenDe=@Ten,TepNguon=@Tep,MSSVTag=@Tag,SoPhut=@Phut,HuongDan=@HD,LoiKet=@Ket
    WHERE DeID=@DeID AND MaGV=@MaGV AND XuatBanLuc IS NULL;
   IF @@ROWCOUNT<>1 THROW 51112,N''Chỉ chủ đề được sửa đề nháp.'',1;
   DELETE FROM dbo.PhuongAn WHERE DeID=@DeID;
   DELETE FROM dbo.CauHoi WHERE DeID=@DeID;
   DELETE FROM dbo.TaiLieu WHERE DeID=@DeID;
   DELETE FROM dbo.NhomDoc WHERE DeID=@DeID;
   DELETE FROM dbo.PhanThi WHERE DeID=@DeID;
  END;
  INSERT dbo.PhanThi(DeID,PartNo,ChiDan)
   SELECT @DeID,p,directions FROM OPENJSON(@Json,''$.parts'') WITH(p tinyint,directions nvarchar(max));
  INSERT dbo.NhomDoc(DeID,PartNo,NhomID,DenCau,ChiDan)
   SELECT @DeID,p,g,[last],[label] FROM OPENJSON(@Json,''$.groups'')
    WITH(p tinyint,g smallint,[last] smallint,[label] nvarchar(max));
  INSERT dbo.TaiLieu(DeID,PartNo,NhomID,ThuTu,Loai,NoiDung,DuongDanAnh)
   SELECT @DeID,p,g,idx,kind,body,img FROM OPENJSON(@Json,''$.docs'')
    WITH(p tinyint,g smallint,idx smallint,kind nvarchar(max),body nvarchar(max),img nvarchar(max) ''$.image'');
  INSERT dbo.CauHoi(DeID,SoCau,PartNo,NhomID,NoiDung,GoiY,DaoCau,DaoPA)
   SELECT @DeID,q,p,g,stem,[hint],mix,opt FROM OPENJSON(@Json,''$.questions'')
    WITH(q smallint,p tinyint,g smallint,stem nvarchar(max),[hint] nvarchar(max),mix int,opt int);
  INSERT dbo.PhuongAn(DeID,SoCau,MaPA,NoiDung,LaDung)
   SELECT @DeID,q,code,body,correct FROM OPENJSON(@Json,''$.options'')
    WITH(q smallint,code varchar(10),body nvarchar(max),correct int);
  EXEC dbo.KiemTraDe @DeID;
  COMMIT;
 END TRY
 BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK;
  THROW;
 END CATCH;
END;';

-- XemTruoc
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.XemTruoc @MaGV varchar(32),@DeID int
AS
BEGIN
 SET NOCOUNT ON;
 IF NOT EXISTS(SELECT 1 FROM dbo.DeThi WHERE DeID=@DeID AND MaGV=@MaGV)
   THROW 51113,N''Không tìm thấy đề của giảng viên.'',1;
 SELECT * FROM dbo.DeThi WHERE DeID=@DeID;
 SELECT * FROM dbo.PhanThi WHERE DeID=@DeID ORDER BY PartNo;
 SELECT * FROM dbo.NhomDoc WHERE DeID=@DeID ORDER BY NhomID;
 SELECT * FROM dbo.TaiLieu WHERE DeID=@DeID ORDER BY NhomID,ThuTu;
 SELECT * FROM dbo.CauHoi WHERE DeID=@DeID ORDER BY SoCau;
 SELECT * FROM dbo.PhuongAn WHERE DeID=@DeID ORDER BY SoCau,MaPA;
END;';

-- XuatBan
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.XuatBan @MaGV varchar(32),@DeID int
AS
BEGIN
 SET NOCOUNT ON; SET XACT_ABORT ON;
 BEGIN TRY
  BEGIN TRANSACTION;
  IF NOT EXISTS(SELECT 1 FROM dbo.DeThi WITH(UPDLOCK,HOLDLOCK)
     WHERE DeID=@DeID AND MaGV=@MaGV AND XuatBanLuc IS NULL)
     THROW 51114,N''Đề không thuộc giảng viên hoặc đã xuất bản.'',1;
  EXEC dbo.KiemTraDe @DeID;
  UPDATE dbo.DeThi SET XuatBanLuc=SYSUTCDATETIME() WHERE DeID=@DeID;
  COMMIT;
 END TRY
 BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK;
  THROW;
 END CATCH;
END;';

-- DongDe
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.DongDe @MaGV varchar(32),@DeID int
AS
BEGIN
 SET NOCOUNT ON;
 UPDATE dbo.DeThi SET DongLuc=SYSUTCDATETIME()
  WHERE DeID=@DeID AND MaGV=@MaGV AND XuatBanLuc IS NOT NULL AND DongLuc IS NULL;
 IF @@ROWCOUNT<>1 THROW 51115,N''Không có đề đang mở phù hợp.'',1;
END;';

-- v_DeDangMo
EXEC sys.sp_executesql N'CREATE VIEW dbo.v_DeDangMo AS
SELECT d.DeID,d.TenDe,d.SoPhut,COUNT(*) AS SoCau
FROM dbo.DeThi d JOIN dbo.CauHoi c ON c.DeID=d.DeID
WHERE d.XuatBanLuc IS NOT NULL AND d.DongLuc IS NULL
GROUP BY d.DeID,d.TenDe,d.SoPhut;';

-- v_KetQua
EXEC sys.sp_executesql N'-- Tự tính lượt đã hết hạn kể cả khi client mất kết nối và chưa có tác vụ ghi NopLuc.
CREATE VIEW dbo.v_KetQua AS
SELECT l.LuotID,l.DeID,l.MSSV,l.BatDau,COALESCE(l.NopLuc,l.HanNop) AS NopThucTe,
 CASE WHEN l.NopLuc IS NULL OR l.NopLuc=l.HanNop THEN ''HET_GIO'' ELSE ''TU_NOP'' END AS LyDo,
 SUM(CASE WHEN a.LaDung=1 THEN 1 ELSE 0 END) AS SoDung,
 SUM(CASE WHEN a.LaDung=0 THEN 1 ELSE 0 END) AS SoSai,
 SUM(CASE WHEN r.MaChon IS NULL THEN 1 ELSE 0 END) AS BoQua
FROM dbo.LuotThi l JOIN dbo.TraLoi r ON r.LuotID=l.LuotID
LEFT JOIN dbo.PhuongAn a ON a.DeID=r.DeID AND a.SoCau=r.SoCau AND a.MaPA=r.MaChon
WHERE l.NopLuc IS NOT NULL OR l.HanNop<=SYSUTCDATETIME()
GROUP BY l.LuotID,l.DeID,l.MSSV,l.BatDau,l.NopLuc,l.HanNop;';

-- ThuBaiHetGio
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.ThuBaiHetGio
AS
BEGIN
 SET NOCOUNT ON;
 UPDATE dbo.LuotThi SET NopLuc=HanNop WHERE NopLuc IS NULL AND HanNop<=SYSUTCDATETIME();
END;';

-- BatDau
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.BatDau @MSSV varchar(32),@DeID int,@LuotID bigint OUTPUT
AS
BEGIN
 SET NOCOUNT ON; SET XACT_ABORT ON;
 BEGIN TRY
  BEGIN TRANSACTION;
  SET @LuotID=NULL;
  IF NOT EXISTS(SELECT 1 FROM dbo.SinhVien WITH(UPDLOCK,HOLDLOCK) WHERE MSSV=@MSSV)
    THROW 51200,N''Không tìm thấy sinh viên.'',1;
  DECLARE @Mo bit;
  SELECT @Mo=CASE WHEN XuatBanLuc IS NOT NULL AND DongLuc IS NULL THEN 1 ELSE 0 END
   FROM dbo.DeThi WITH(HOLDLOCK) WHERE DeID=@DeID;
  DECLARE @Han datetime2(3),@Now datetime2(3);
  SELECT @LuotID=LuotID,@Han=HanNop FROM dbo.LuotThi WITH(UPDLOCK,HOLDLOCK)
   WHERE MSSV=@MSSV AND DeID=@DeID AND NopLuc IS NULL;
  SET @Now=SYSUTCDATETIME();
  IF @Han<=@Now
  BEGIN
    UPDATE dbo.LuotThi SET NopLuc=HanNop WHERE LuotID=@LuotID;
    SET @LuotID=NULL;
  END;
  IF @LuotID IS NULL
  BEGIN
   IF ISNULL(@Mo,0)=0 THROW 51201,N''Đề chưa xuất bản hoặc đã đóng.'',1;
   INSERT dbo.LuotThi(DeID,MSSV,BatDau) VALUES(@DeID,@MSSV,@Now);
   SET @LuotID=CONVERT(bigint,SCOPE_IDENTITY());
   -- Hai dãy số thứ tự chỉ tính trên những vị trí được phép đảo. Câu cố định luôn ở chỗ cũ.
   SELECT SoCau,PartNo,ISNULL(NhomID,0) AS Khoi,
     ROW_NUMBER() OVER(PARTITION BY PartNo,NhomID ORDER BY SoCau) AS ViTri,
     ROW_NUMBER() OVER(PARTITION BY PartNo,NhomID ORDER BY NEWID()) AS ThuTuMoi
   INTO #Tron FROM dbo.CauHoi WHERE DeID=@DeID AND DaoCau=1;
   INSERT dbo.TraLoi(LuotID,DeID,SoCau,ViTriCau)
    SELECT @LuotID,@DeID,c.SoCau,COALESCE(b.SoCau,c.SoCau)
    FROM dbo.CauHoi c LEFT JOIN #Tron a ON a.SoCau=c.SoCau
    LEFT JOIN #Tron b ON b.PartNo=a.PartNo AND b.Khoi=a.Khoi AND b.ViTri=a.ThuTuMoi
    WHERE c.DeID=@DeID;
   INSERT dbo.ViTriPA(LuotID,SoCau,MaPA,HienThi)
    SELECT @LuotID,a.SoCau,a.MaPA,
      CASE WHEN c.DaoPA=0 THEN a.MaPA ELSE CHAR(64+CONVERT(int,ROW_NUMBER() OVER(PARTITION BY a.SoCau ORDER BY NEWID()))) END
    FROM dbo.PhuongAn a JOIN dbo.CauHoi c ON c.DeID=a.DeID AND c.SoCau=a.SoCau
    WHERE a.DeID=@DeID;
   IF @@ROWCOUNT<>400 OR (SELECT COUNT(*) FROM dbo.TraLoi WHERE LuotID=@LuotID)<>100
    THROW 51202,N''Lỗi khởi tạo thứ tự đề.'',1;
  END;
  COMMIT;
 END TRY
 BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK;
  THROW;
 END CATCH;
END;';

-- DocBai
EXEC sys.sp_executesql N'-- Chỉ gửi nhãn hiển thị. Không gửi khóa chấm, số câu gốc hoặc gợi ý khi đang thi.
CREATE PROCEDURE dbo.DocBai @MSSV varchar(32),@LuotID bigint
AS
BEGIN
 SET NOCOUNT ON;
 DECLARE @De int,@Han datetime2(3),@Now datetime2(3)=SYSUTCDATETIME();
 SELECT @De=DeID,@Han=HanNop FROM dbo.LuotThi
  WHERE LuotID=@LuotID AND MSSV=@MSSV AND NopLuc IS NULL AND HanNop>@Now;
 IF @De IS NULL THROW 51203,N''Lượt thi không thuộc sinh viên hoặc đã kết thúc.'',1;
 SELECT d.TenDe,d.HuongDan,d.LoiKet,@LuotID AS LuotID,@Now AS GioMayChu,@Han AS HanNop,
   DATEDIFF_BIG(MILLISECOND,@Now,@Han) AS ConLaiMs,
   (SELECT COUNT(*) FROM dbo.TraLoi WHERE LuotID=@LuotID AND MaChon IS NULL) AS ChuaLam
  FROM dbo.DeThi d WHERE DeID=@De;
 SELECT PartNo,ChiDan FROM dbo.PhanThi WHERE DeID=@De ORDER BY PartNo;
 SELECT PartNo,NhomID,DenCau,ChiDan FROM dbo.NhomDoc WHERE DeID=@De ORDER BY NhomID;
 SELECT PartNo,NhomID,ThuTu,Loai,NoiDung,DuongDanAnh FROM dbo.TaiLieu WHERE DeID=@De ORDER BY NhomID,ThuTu;
 SELECT r.ViTriCau,c.PartNo,c.NhomID,c.NoiDung,v.HienThi AS DaChon
  FROM dbo.TraLoi r JOIN dbo.CauHoi c ON c.DeID=r.DeID AND c.SoCau=r.SoCau
  LEFT JOIN dbo.ViTriPA v ON v.LuotID=r.LuotID AND v.SoCau=r.SoCau AND v.MaPA=r.MaChon
  WHERE r.LuotID=@LuotID ORDER BY r.ViTriCau;
 SELECT r.ViTriCau,v.HienThi,a.NoiDung
  FROM dbo.TraLoi r JOIN dbo.ViTriPA v ON v.LuotID=r.LuotID AND v.SoCau=r.SoCau
  JOIN dbo.PhuongAn a ON a.DeID=r.DeID AND a.SoCau=r.SoCau AND a.MaPA=v.MaPA
  WHERE r.LuotID=@LuotID ORDER BY r.ViTriCau,v.HienThi;
END;';

-- LuuChon
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.LuuChon @MSSV varchar(32),@LuotID bigint,@ViTriCau smallint,@HienThi varchar(20)
AS
BEGIN
 SET NOCOUNT ON; SET XACT_ABORT ON;
 BEGIN TRY
  BEGIN TRANSACTION;
  DECLARE @Han datetime2(3),@Now datetime2(3);
  SELECT @Han=HanNop FROM dbo.LuotThi WITH(UPDLOCK,HOLDLOCK)
   WHERE LuotID=@LuotID AND MSSV=@MSSV AND NopLuc IS NULL;
  SET @Now=SYSUTCDATETIME();
  IF @Han IS NULL OR @Now>=@Han THROW 51204,N''Không thể sửa bài đã nộp, quá hạn hoặc của người khác.'',1;
  IF @HienThi IS NOT NULL AND (DATALENGTH(@HienThi)<>1 OR @HienThi COLLATE Latin1_General_100_BIN2 NOT IN (''A'',''B'',''C'',''D''))
    THROW 51205,N''Chỉ nhận A, B, C, D hoặc NULL để hủy.'',1;
  UPDATE r SET MaChon=v.MaPA,SuaLuc=@Now
    FROM dbo.TraLoi r LEFT JOIN dbo.ViTriPA v ON v.LuotID=r.LuotID AND v.SoCau=r.SoCau AND v.HienThi=@HienThi
    WHERE r.LuotID=@LuotID AND r.ViTriCau=@ViTriCau AND (@HienThi IS NULL OR v.MaPA IS NOT NULL);
  IF @@ROWCOUNT<>1 THROW 51206,N''Vị trí câu hoặc lựa chọn không tồn tại.'',1;
  COMMIT;
 END TRY
 BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK;
  THROW;
 END CATCH;
END;';

-- KetQua
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.KetQua @MSSV varchar(32),@LuotID bigint
AS
BEGIN
 SET NOCOUNT ON;
 SELECT LuotID,DeID,BatDau,NopThucTe,LyDo,SoDung,SoSai,BoQua,SoDung AS Diem100
  FROM dbo.v_KetQua WHERE LuotID=@LuotID AND MSSV=@MSSV;
END;';

-- NopBai
EXEC sys.sp_executesql N'-- Mặc định chỉ kiểm tra. Lần gọi xác nhận sẽ khóa lượt ngay cả khi còn câu trống.
CREATE PROCEDURE dbo.NopBai @MSSV varchar(32),@LuotID bigint,@XacNhan bit=0
AS
BEGIN
 SET NOCOUNT ON; SET XACT_ABORT ON;
 BEGIN TRY
  BEGIN TRANSACTION;
  DECLARE @Han datetime2(3),@Nop datetime2(3),@Now datetime2(3),@Trong int;
  SELECT @Han=HanNop,@Nop=NopLuc FROM dbo.LuotThi WITH(UPDLOCK,HOLDLOCK)
    WHERE LuotID=@LuotID AND MSSV=@MSSV;
  IF @Han IS NULL THROW 51207,N''Không tìm thấy lượt thi của sinh viên.'',1;
  SET @Now=SYSUTCDATETIME();
  IF @Nop IS NULL AND @Now<@Han AND ISNULL(@XacNhan,0)=0
  BEGIN
   SELECT @Trong=COUNT(*) FROM dbo.TraLoi WHERE LuotID=@LuotID AND MaChon IS NULL;
   COMMIT;
   SELECT @Trong AS ChuaLam,CAST(1 AS bit) AS CanXacNhan;
   RETURN;
  END;
  IF @Nop IS NULL UPDATE dbo.LuotThi SET NopLuc=CASE WHEN @Now>=@Han THEN @Han ELSE @Now END WHERE LuotID=@LuotID;
  COMMIT;
  EXEC dbo.KetQua @MSSV,@LuotID;
 END TRY
 BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK;
  THROW;
 END CATCH;
END;';

-- ThongKe
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.ThongKe @MaGV varchar(32),@DeID int
AS
BEGIN
 SET NOCOUNT ON;
 IF NOT EXISTS(SELECT 1 FROM dbo.DeThi WHERE MaGV=@MaGV AND DeID=@DeID)
   THROW 51208,N''Không tìm thấy đề của giảng viên.'',1;
 SELECT d.DeID,d.TenDe,COUNT(l.LuotID) AS SoLuotBatDau,COUNT(k.LuotID) AS SoLuotDaNop,
   CAST(AVG(CONVERT(decimal(6,2),k.SoDung)) AS decimal(6,2)) AS DiemTB100
  FROM dbo.DeThi d LEFT JOIN dbo.LuotThi l ON l.DeID=d.DeID
  LEFT JOIN dbo.v_KetQua k ON k.LuotID=l.LuotID
  WHERE d.DeID=@DeID GROUP BY d.DeID,d.TenDe;
 SELECT TOP (10) r.SoCau,COUNT(DISTINCT k.MSSV) AS SoSinhVienSai,COUNT(*) AS SoLuotSai
  FROM dbo.v_KetQua k JOIN dbo.TraLoi r ON r.LuotID=k.LuotID
  JOIN dbo.PhuongAn a ON a.DeID=r.DeID AND a.SoCau=r.SoCau AND a.MaPA=r.MaChon
  WHERE k.DeID=@DeID AND a.LaDung=0
  GROUP BY r.SoCau ORDER BY SoSinhVienSai DESC,SoLuotSai DESC,r.SoCau;
END;';
-- ===== TÀI KHOẢN (mật khẩu chỉ lưu dạng băm, do backend băm bằng bcrypt/Argon2) =====
-- LayTaiKhoanGV
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.LayTaiKhoanGV @MaGV varchar(32)
AS
BEGIN
 SET NOCOUNT ON;
 SELECT MaGV,HoTen,MatKhauHash FROM dbo.GiangVien WHERE MaGV=@MaGV;
END;';

-- LayTaiKhoanSV
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.LayTaiKhoanSV @MSSV varchar(32)
AS
BEGIN
 SET NOCOUNT ON;
 SELECT MSSV,HoTen,MatKhauHash FROM dbo.SinhVien WHERE MSSV=@MSSV;
END;';

-- TaoGiangVien (chỉ quản trị CSDL chạy, không cấp cho role dịch vụ)
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.TaoGiangVien @MaGV varchar(32),@HoTen nvarchar(150),@MatKhauHash varchar(255)
AS
BEGIN
 SET NOCOUNT ON;
 IF ISNULL(LEN(@MatKhauHash),0)<20 THROW 51400,N''Mật khẩu phải được băm trước khi lưu.'',1;
 INSERT dbo.GiangVien(MaGV,HoTen,MatKhauHash) VALUES(@MaGV,@HoTen,@MatKhauHash);
END;';

-- TaoSinhVien (chỉ quản trị CSDL chạy, không cấp cho role dịch vụ)
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.TaoSinhVien @MSSV varchar(32),@HoTen nvarchar(150),@MatKhauHash varchar(255)
AS
BEGIN
 SET NOCOUNT ON;
 IF ISNULL(LEN(@MatKhauHash),0)<20 THROW 51401,N''Mật khẩu phải được băm trước khi lưu.'',1;
 INSERT dbo.SinhVien(MSSV,HoTen,MatKhauHash) VALUES(@MSSV,@HoTen,@MatKhauHash);
END;';

-- ===== GIẢNG VIÊN: danh sách, sửa, xóa, thống kê =====
-- DanhSachDe
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.DanhSachDe @MaGV varchar(32)
AS
BEGIN
 SET NOCOUNT ON;
 SELECT d.DeID,d.TenDe,d.SoPhut,
   (SELECT COUNT(*) FROM dbo.CauHoi c WHERE c.DeID=d.DeID) AS SoCau,
   d.TaoLuc,d.XuatBanLuc,d.DongLuc,
   CASE WHEN d.XuatBanLuc IS NULL THEN ''NHAP''
        WHEN d.DongLuc IS NULL THEN ''DA_XUAT_BAN'' ELSE ''DA_DONG'' END AS TrangThai
 FROM dbo.DeThi d WHERE d.MaGV=@MaGV ORDER BY d.DeID DESC;
END;';

-- SuaCauHoi: chỉ sửa đề NHÁP. @Json = [{"code":"A","body":"...","correct":0}, ... đủ 4 phương án]
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.SuaCauHoi @MaGV varchar(32),@DeID int,@SoCau smallint,
  @NoiDung nvarchar(max),@GoiY nvarchar(max),@DaoCau bit,@DaoPA bit,@Json nvarchar(max)
AS
BEGIN
 SET NOCOUNT ON; SET XACT_ABORT ON;
 BEGIN TRY
  IF ISNULL(ISJSON(@Json),0)<>1 THROW 51410,N''JSON phương án không hợp lệ.'',1;
  IF EXISTS(SELECT 1 FROM OPENJSON(@Json) WITH(correct int) WHERE correct IS NULL OR correct NOT IN (0,1))
    THROW 51411,N''Cờ đáp án đúng chỉ nhận 0 hoặc 1.'',1;
  DECLARE @PA TABLE(MaPA char(1) NOT NULL,NoiDung nvarchar(500) NULL,LaDung bit NOT NULL);
  INSERT @PA SELECT code,body,correct FROM OPENJSON(@Json) WITH(code varchar(10),body nvarchar(500),correct int);
  IF (SELECT COUNT(*) FROM @PA)<>4
     OR (SELECT COUNT(DISTINCT MaPA) FROM @PA WHERE MaPA COLLATE Latin1_General_100_BIN2 IN (''A'',''B'',''C'',''D''))<>4
     OR (SELECT SUM(CONVERT(int,LaDung)) FROM @PA)<>1
     OR EXISTS(SELECT 1 FROM @PA WHERE ISNULL(LEN(NoiDung),0)=0)
    THROW 51412,N''Cần đủ bốn phương án A–D, không rỗng, đúng một đáp án đúng.'',1;
  BEGIN TRANSACTION;
  IF NOT EXISTS(SELECT 1 FROM dbo.DeThi WITH(UPDLOCK,HOLDLOCK)
     WHERE DeID=@DeID AND MaGV=@MaGV AND XuatBanLuc IS NULL)
    THROW 51413,N''Chỉ sửa được đề nháp của giảng viên.'',1;
  UPDATE dbo.CauHoi SET NoiDung=CASE WHEN PartNo=6 THEN NULL ELSE @NoiDung END,GoiY=@GoiY,
     DaoCau=CASE WHEN PartNo=6 THEN 0 ELSE @DaoCau END,DaoPA=@DaoPA
   WHERE DeID=@DeID AND SoCau=@SoCau;
  IF @@ROWCOUNT<>1 THROW 51414,N''Không tìm thấy câu hỏi.'',1;
  UPDATE dbo.PhuongAn SET LaDung=0 WHERE DeID=@DeID AND SoCau=@SoCau;
  UPDATE a SET NoiDung=p.NoiDung,LaDung=p.LaDung
   FROM dbo.PhuongAn a JOIN @PA p ON p.MaPA=a.MaPA
   WHERE a.DeID=@DeID AND a.SoCau=@SoCau;
  IF @@ROWCOUNT<>4 THROW 51415,N''Không cập nhật đủ bốn phương án.'',1;
  EXEC dbo.KiemTraDe @DeID;
  COMMIT;
 END TRY
 BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK;
  THROW;
 END CATCH;
END;';

-- SuaBaiDoc: sửa nội dung bài đọc (chỉ đề NHÁP)
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.SuaBaiDoc @MaGV varchar(32),@DeID int,@NhomID smallint,@ThuTu smallint,@NoiDung nvarchar(max)
AS
BEGIN
 SET NOCOUNT ON; SET XACT_ABORT ON;
 BEGIN TRY
  BEGIN TRANSACTION;
  IF NOT EXISTS(SELECT 1 FROM dbo.DeThi WITH(UPDLOCK,HOLDLOCK)
     WHERE DeID=@DeID AND MaGV=@MaGV AND XuatBanLuc IS NULL)
    THROW 51420,N''Chỉ sửa được đề nháp của giảng viên.'',1;
  UPDATE dbo.TaiLieu SET NoiDung=@NoiDung WHERE DeID=@DeID AND NhomID=@NhomID AND ThuTu=@ThuTu;
  IF @@ROWCOUNT<>1 THROW 51421,N''Không tìm thấy bài đọc.'',1;
  EXEC dbo.KiemTraDe @DeID;
  COMMIT;
 END TRY
 BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK;
  THROW;
 END CATCH;
END;';

-- XoaDe: chỉ xóa đề NHÁP
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.XoaDe @MaGV varchar(32),@DeID int
AS
BEGIN
 SET NOCOUNT ON; SET XACT_ABORT ON;
 BEGIN TRY
  BEGIN TRANSACTION;
  IF NOT EXISTS(SELECT 1 FROM dbo.DeThi WITH(UPDLOCK,HOLDLOCK)
     WHERE DeID=@DeID AND MaGV=@MaGV AND XuatBanLuc IS NULL)
    THROW 51430,N''Chỉ xóa được đề nháp của giảng viên.'',1;
  DELETE FROM dbo.PhuongAn WHERE DeID=@DeID;
  DELETE FROM dbo.CauHoi WHERE DeID=@DeID;
  DELETE FROM dbo.TaiLieu WHERE DeID=@DeID;
  DELETE FROM dbo.NhomDoc WHERE DeID=@DeID;
  DELETE FROM dbo.PhanThi WHERE DeID=@DeID;
  DELETE FROM dbo.DeThi WHERE DeID=@DeID;
  COMMIT;
 END TRY
 BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK;
  THROW;
 END CATCH;
END;';

-- ThongKeTatCa: số lượt làm bài và điểm trung bình của từng đề
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.ThongKeTatCa @MaGV varchar(32)
AS
BEGIN
 SET NOCOUNT ON;
 SELECT d.DeID,d.TenDe,COUNT(l.LuotID) AS SoLuotBatDau,COUNT(k.LuotID) AS SoLuotDaNop,
   CAST(AVG(CONVERT(decimal(6,2),k.SoDung)) AS decimal(6,2)) AS DiemTB100
  FROM dbo.DeThi d LEFT JOIN dbo.LuotThi l ON l.DeID=d.DeID
  LEFT JOIN dbo.v_KetQua k ON k.LuotID=l.LuotID
  WHERE d.MaGV=@MaGV GROUP BY d.DeID,d.TenDe ORDER BY d.DeID DESC;
END;';

-- ===== SINH VIÊN: lịch sử, xem lại đáp án (chỉ sau khi nộp hoặc hết giờ) =====
-- LichSu
EXEC sys.sp_executesql N'CREATE PROCEDURE dbo.LichSu @MSSV varchar(32)
AS
BEGIN
 SET NOCOUNT ON;
 SELECT k.LuotID,d.TenDe,k.BatDau,k.NopThucTe,k.LyDo,k.SoDung,k.SoSai,k.BoQua,k.SoDung AS Diem100
  FROM dbo.v_KetQua k JOIN dbo.DeThi d ON d.DeID=k.DeID
  WHERE k.MSSV=@MSSV ORDER BY k.BatDau DESC;
END;';

-- XemLai
EXEC sys.sp_executesql N'-- Trả đáp án đúng và gợi ý, theo đúng thứ tự và nhãn A–D mà sinh viên đã thấy khi thi.
CREATE PROCEDURE dbo.XemLai @MSSV varchar(32),@LuotID bigint
AS
BEGIN
 SET NOCOUNT ON;
 DECLARE @De int;
 SELECT @De=DeID FROM dbo.LuotThi
  WHERE LuotID=@LuotID AND MSSV=@MSSV AND (NopLuc IS NOT NULL OR HanNop<=SYSUTCDATETIME());
 IF @De IS NULL THROW 51440,N''Chỉ xem lại sau khi đã nộp bài hoặc hết giờ.'',1;
 SELECT NhomID,DenCau,PartNo,ChiDan FROM dbo.NhomDoc WHERE DeID=@De ORDER BY NhomID;
 SELECT PartNo,NhomID,ThuTu,Loai,NoiDung,DuongDanAnh FROM dbo.TaiLieu WHERE DeID=@De ORDER BY NhomID,ThuTu;
 SELECT r.ViTriCau,c.PartNo,c.NhomID,c.NoiDung,c.GoiY,
   vc.HienThi AS DaChon,vd.HienThi AS DapAnDung,
   CASE WHEN r.MaChon IS NULL THEN ''BO_QUA'' WHEN ad.MaPA=r.MaChon THEN ''DUNG'' ELSE ''SAI'' END AS KetQua
  FROM dbo.TraLoi r JOIN dbo.CauHoi c ON c.DeID=r.DeID AND c.SoCau=r.SoCau
  JOIN dbo.PhuongAn ad ON ad.DeID=r.DeID AND ad.SoCau=r.SoCau AND ad.LaDung=1
  JOIN dbo.ViTriPA vd ON vd.LuotID=r.LuotID AND vd.SoCau=r.SoCau AND vd.MaPA=ad.MaPA
  LEFT JOIN dbo.ViTriPA vc ON vc.LuotID=r.LuotID AND vc.SoCau=r.SoCau AND vc.MaPA=r.MaChon
  WHERE r.LuotID=@LuotID ORDER BY r.ViTriCau;
 SELECT r.ViTriCau,v.HienThi,a.NoiDung
  FROM dbo.TraLoi r JOIN dbo.ViTriPA v ON v.LuotID=r.LuotID AND v.SoCau=r.SoCau
  JOIN dbo.PhuongAn a ON a.DeID=r.DeID AND a.SoCau=r.SoCau AND a.MaPA=v.MaPA
  WHERE r.LuotID=@LuotID ORDER BY r.ViTriCau,v.HienThi;
END;';

-- Cấp quyền cho hai kết nối dịch vụ của backend. Không cấp trực tiếp cho thiết bị di động.
EXEC(N'CREATE ROLE toeic_gv AUTHORIZATION dbo;');
EXEC(N'CREATE ROLE toeic_sv AUTHORIZATION dbo;');
GRANT EXECUTE ON dbo.NhapDe TO toeic_gv;
GRANT EXECUTE ON dbo.XemTruoc TO toeic_gv;
GRANT EXECUTE ON dbo.XuatBan TO toeic_gv;
GRANT EXECUTE ON dbo.DongDe TO toeic_gv;
GRANT EXECUTE ON dbo.ThongKe TO toeic_gv;
GRANT SELECT ON dbo.v_DeDangMo TO toeic_sv;
GRANT EXECUTE ON dbo.BatDau TO toeic_sv;
GRANT EXECUTE ON dbo.DocBai TO toeic_sv;
GRANT EXECUTE ON dbo.LuuChon TO toeic_sv;
GRANT EXECUTE ON dbo.NopBai TO toeic_sv;
GRANT EXECUTE ON dbo.KetQua TO toeic_sv;
GRANT EXECUTE ON dbo.LayTaiKhoanGV TO toeic_gv;
GRANT EXECUTE ON dbo.DanhSachDe TO toeic_gv;
GRANT EXECUTE ON dbo.SuaCauHoi TO toeic_gv;
GRANT EXECUTE ON dbo.SuaBaiDoc TO toeic_gv;
GRANT EXECUTE ON dbo.XoaDe TO toeic_gv;
GRANT EXECUTE ON dbo.ThongKeTatCa TO toeic_gv;
GRANT EXECUTE ON dbo.LayTaiKhoanSV TO toeic_sv;
GRANT EXECUTE ON dbo.LichSu TO toeic_sv;
GRANT EXECUTE ON dbo.XemLai TO toeic_sv;
GRANT EXECUTE ON dbo.ThuBaiHetGio TO toeic_sv;

COMMIT;
SELECT N'Đã tạo cấu trúc CSDL TOEIC_2380600702. Chưa có dữ liệu.' AS KetQua;
END TRY
BEGIN CATCH
 IF XACT_STATE()<>0 ROLLBACK;
 THROW;
END CATCH;
GO
