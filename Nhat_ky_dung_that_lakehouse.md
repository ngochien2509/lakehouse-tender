# NHẬT KÝ DỰNG THẬT LAKEHOUSE — TƯ LIỆU BÁO CÁO ĐỒ ÁN

> **Mục đích:** ghi lại trung thực toàn bộ quá trình DỰNG THẬT lakehouse theo `1_ĐỀ BÀI.docx` — việc đã làm, quyết định + lý do, sự cố + cách xử lý, bằng chứng số — làm nguồn liệu trực tiếp cho báo cáo & thuyết trình đồ án (đặc biệt phần vấn đáp "vì sao chọn X?").
> **Phạm vi:** từ thời điểm chuyển pha 2026-07-19 ("kết thúc mô phỏng, bắt đầu làm thật"). Giai đoạn phân tích/mô phỏng trước đó xem `00_HANDOFF_trang_thai_du_an.md` và các báo cáo trong `4_Bao_cao/`.
> **Tài liệu SỐNG:** mỗi giai đoạn (GĐ) hoàn thành gate sẽ ghi thêm một chương biên bản. Bản trong repo: `D:\lakehouse-tender\docs\` (chủ đồ án tự copy + commit).
> **Cách làm việc từ pha này:** chủ đồ án TỰ TAY thực hiện 100% thao tác trên repo/hạ tầng; AI đóng vai hướng dẫn từng bước (mục đích → lệnh → kết quả kỳ vọng) + kiểm tra chéo read-only. Mọi kỹ năng trong nhật ký này là kỹ năng chủ đồ án đã trực tiếp thao tác.

---

## 1. Bối cảnh chuyển pha (2026-07-19)

Giai đoạn phân tích (07–19/07) đã hoàn thành: hiểu 5 BOQ mẫu, xây bộ mã phân loại Code-New 5 trường, engine gán mã rules-as-data (test 64 golden case), và **mô phỏng đủ 15 bảng 3 tầng Silver→Gold→Public** khớp bất biến tuyệt đối. Chủ đồ án quyết định dừng mô phỏng, dựng thật toàn bộ stack đề bài yêu cầu.

**Chiến lược cốt lõi — "mô phỏng trở thành đáp án":** đề bài chấm nặng nhất ở *tính đúng đắn dữ liệu từng tầng (giảng viên đối soát)*. Toàn bộ kết quả mô phỏng được đóng gói thành **bộ số đối soát** (`answers/` — 15 bảng + bản đồ mã + số liệu chuẩn): mỗi tầng dựng thật phải KHỚP bộ số này mới được đi tiếp. Đây đúng nguyên tắc reconciliation của nghề DE (đối soát hệ mới với reference implementation), không phải "đáp án để chép" — phần logic khó nhất (parser BOQ bẩn, engine gán mã) vẫn do nhóm tự xây từ đầu ở giai đoạn trước.

**Bộ bất biến đối soát (khắc cốt):** 10.458 dòng item · 8.024 dòng có giá · **Σ amount = 3.487.539.341.531 VND** · 5 mã T1–T5 từng dòng theo `boq_codes_cn.csv`.

## 2. Lộ trình & các quyết định kỹ thuật đã chốt

Lộ trình 10 giai đoạn (GĐ0 môi trường → GĐ8 đóng gói, GĐ9 nâng cao tuỳ chọn), ước 3–4 tuần part-time — chi tiết tại `Lo_trinh_dung_that_lakehouse_v1.md` (bản v1.1, đã qua phản biện độc lập: 16 điểm sửa hạ tầng + 13 điểm đối chiếu compliance đề bài).

**Bảng quyết định kỹ thuật then chốt + lý do** (nguồn liệu cho vấn đáp):

| # | Quyết định | Lý do |
|---|---|---|
| 1 | Kho Iceberg dùng **REST catalog, backend JDBC → PostgreSQL** (db `iceberg_catalog`) | REST là chuẩn mới, 1 container, Spark & Trino đều hỗ trợ; backend mặc định (SQLite in-memory) MẤT metadata khi restart → phải trỏ Postgres |
| 2 | Spark truy cập MinIO qua **Iceberg S3FileIO**, KHÔNG dùng s3a/hadoop-aws | s3a đòi khớp version Hadoop + AWS SDK từng bản — "hố" nổi tiếng với người mới; S3FileIO cấu hình 4 dòng |
| 3 | **PySpark `local[*]` chạy ngay trong image Airflow** (không dựng Spark cluster) | Dữ liệu ~10k dòng; né toàn bộ độ phức tạp spark-submit/cluster/network callback; đề không bắt buộc cluster |
| 4 | **1 bucket MinIO `warehouse`** + namespace `bronze/silver/gold` | Medallion nằm ở namespace/schema; tách 3 bucket chỉ thêm diện tích lỗi cấu hình |
| 5 | Mọi job ghi kiểu **OVERWRITE** (CREATE OR REPLACE / INSERT OVERWRITE) | Idempotent tự nhiên — chạy lại không nhân đôi số; dữ liệu bé nên full-overwrite là đúng đắn |
| 6 | Mọi JAR **bake sẵn vào image**, cấm `--packages` runtime | Không để mạng chập chờn làm DAG đỏ ngẫu nhiên; build một lần chạy mãi |
| 7 | Great Expectations pin **0.18.x**, validate qua Spark→pandas | GE 1.x đổi API phá tương thích; GE không có datasource Iceberg native — đọc bằng Spark rồi validate là đường ít ma sát nhất |
| 8 | **Repo git tại `D:\lakehouse-tender` — NGOÀI OneDrive** | Docker mount thư mục OneDrive gây khoá file/chậm; repo tự chứa để máy giảng viên clone là chạy |
| 9 | Pin version: Spark 3.5 + Iceberg 1.6 + Trino ≥455 (`fs.native-s3.enabled`) + Airflow 2.10 (không dùng 3.x) + Superset 4.1 + Postgres 16 | Combo đã được cộng đồng kiểm chứng đi cùng nhau; Trino mới bỏ cấu hình S3 kiểu cũ `hive.s3.*` |
| 10 | Nguồn dữ liệu = **SharePoint lớp** (sync OneDrive) + script landing `fetch_source.ps1` | Đúng chuỗi đề bài "nguồn SharePoint"; landing tái chạy được; nâng cấp tự động hoá thật (Graph API/rclone) xếp GĐ9 |
| 11 | Gate đối soát với `answers/` ở CUỐI MỖI GIAI ĐOẠN; lệch 1 dòng là dừng sửa | Văn hoá gate của dự án từ giai đoạn phân tích — lỗi bị bắt tại chỗ, không tích nợ |

## 3. Biên bản GĐ0 — Môi trường & khung repo (19/07, hoàn thành trong 1 buổi tối)

Xuất phát điểm: máy bàn cá nhân i7-14700KF 20 nhân / RAM 32GB / Windows 11; "chưa cài phần mềm nào" cho đồ án.

| Bước | Việc đã làm (tự tay) | Kết quả / bằng chứng |
|---|---|---|
| Khảo sát | Kiểm tra hiện trạng máy bằng PowerShell | Phát hiện: git 2.51 + WSL2/Ubuntu + **Docker Desktop v4.82 ĐÃ CÓ SẴN** (không phải cài); 2 project Docker cũ `ntccde` (Speckle) + `aihr` đang chiếm cổng 5432/9000 |
| B3 | Chuyển kho Docker (~25GB) từ C sang `D:\docker-data` | Ổ C giải phóng 71 → **97GB** trống; disk-image location xác nhận trên D |
| B4 | Viết `%UserProfile%\.wslconfig` cấp tài nguyên cho WSL2 | `wsl -e free -h`: Mem **19Gi** / Swap **8Gi** (swap đặt trên D) — đúng hợp đồng 20GB/12CPU |
| B5 | Tạo cấu trúc repo 10 thư mục tại `D:\lakehouse-tender` | `tree` khớp thiết kế (docker/ conf/ dags/ jobs/ rules/ data/raw/{boq,project_info} answers/ expectations/ docs/reference) |
| B6 | Viết `.gitattributes` chống CRLF | 7 dòng: code eol=lf, xlsx binary — chặn trước lỗi "no such file or directory" khi mount script vào container Linux |
| B7a | Sync SharePoint lớp về máy (`D:\newtecons.vn\NEWTECONS - MINDX-04. LOP DE01 - 0_Data mẫu`) + đối chiếu nguồn | Xem §4 — Sự cố 1 |
| B7b | Viết script landing `fetch_source.ps1` (SharePoint sync → `data/raw`) + mở execution policy | Chạy sạch: boq **5 file** + project_info **5 file**; script tái chạy được, là bước "Nguồn → landing" chính thức của kiến trúc |
| B7c | Copy tài sản logic (engine `rulebook_cn.py`, bảng luật `Rulebook_CodeNew_v1.0.xlsx`, 5 file tham chiếu port) + **17 file bộ đối soát** | Đếm kiểm: jobs 1 · rules 1 · docs/reference 5 · answers **17** |
| B8 | Viết `.gitignore` (giấu `.env` mật khẩu) + `.env.example` (bản mẫu) | Quy ước chuẩn ngành về quản lý secret trong repo |
| B9 | `git init` → đọc `git status` → `git add -A` → `git commit` | **Commit Rev.0 `2250877` — 39 file, 13.297 dòng** trên nhánh `main`; danh tính commit là chủ đồ án |

**Quyết định phát sinh trong GĐ0:** giữ tên thư mục `answers/` (đã cân nhắc đổi `expected/` theo thuật ngữ nghề — chủ đồ án chọn giữ); 2 project Docker cũ sẽ **Stop khi làm đồ án** để lakehouse dùng cổng chuẩn 5432/9000.

## 4. Sự cố & cách xử lý (case study cho báo cáo)

### Sự cố 1 — Nguồn SharePoint "bị sửa" sau ngày chốt dữ liệu ⭐ (đáng kể nhất)
- **Phát hiện:** cột "Đã sửa đổi" trên SharePoint cho thấy 2 BOQ (Mizuki, Global City) + 4 file metadata sửa ngày ~16/07 — MỚI HƠN bản 11/07 mà toàn bộ phân tích + bộ đối soát dựa vào. Nếu dữ liệu đổi thật, mọi con số đáp án sai theo.
- **Chẩn đoán 2 lớp:** ① so **hash SHA256** từng cặp file → cả 10/10 "khác" (nghi hệ thống); ② so **từng ô** bằng openpyxl → 9/10 file **0 ô khác** (hash khác chỉ do re-save/nhãn bảo mật của SharePoint — hash không phân biệt được điều này, phải so nội dung); riêng `CC5-TH THONGTIN.xlsx` có đúng **5 ô THÊM** (cụm "Code/Tên dự án/Chủ đầu tư = DUAN-A" — dấu hiệu giảng viên chuẩn bị bổ sung trường chủ đầu tư).
- **Xử lý:** chủ đồ án gỡ 5 ô thêm trên SharePoint → kiểm chứng lại → **10/10 file khớp từng ô với bản 11/07** → bộ đối soát giữ nguyên giá trị, không phải tái sinh.
- **Bài học:** *nguồn là thứ sống — phải kiểm soát phiên bản dữ liệu trước khi tin nó*; ngày-sửa-đổi ≠ nội-dung-đổi; hash ≠ nội-dung (với file Office); quy trình chuẩn: hash → cell-diff → phán quyết.

### Sự cố 2 — Nhầm cmd với PowerShell
`Set-ExecutionPolicy` báo "not recognized" → nhận diện qua thanh tiêu đề `cmd.exe`; bài học: dấu nhắc `PS` = PowerShell; mẹo mở PowerShell đúng thư mục qua thanh địa chỉ File Explorer.

### Sự cố 3 — Encoding UTF-8 BOM cho file `.ps1`
`fetch_source.ps1` chứa đường dẫn tiếng Việt, Notepad lưu UTF-8 không BOM → Windows PowerShell 5.1 đọc thành mã ANSI → đường dẫn "hoá rồng rắn" → `Cannot find path`. Sửa: Save As với **UTF-8 with BOM**. Quy ước rút ra: script .ps1 có tiếng Việt phải có BOM — hoặc tránh tiếng Việt có dấu trong code tự viết. (Cùng họ với bài học cp1252/PYTHONUTF8 của giai đoạn phân tích.)

## 5. Trạng thái cuối GĐ0 + gate

**Gate GĐ0: ✅ PASS toàn bộ** — Docker chạy (`docker --version` 29.6.1) · kho Docker trên D · WSL đúng tài nguyên · repo ngoài OneDrive, đủ 39 file, commit Rev.0 `2250877` · dữ liệu nguồn 10 file lấy qua script landing từ SharePoint · nguồn đã đối chiếu khớp bản chốt 11/07.

**Việc theo dõi (carry-forward):**
1. Trường **"Chủ đầu tư"** đang được giảng viên bổ sung dần vào metadata (mới 1/5 dự án, đã gỡ) — khi đủ 5/5 thì thêm cột owner vào `s_project` (đề bài §2 có nhắc "nhóm chủ đầu tư").
2. Trước mỗi phiên làm việc với stack: **Stop** 2 project Docker `ntccde`/`aihr` (chiếm cổng 5432/9000).
3. Nâng cấp landing tự động (rclone/Graph API) — xếp GĐ9.

## 6. Bài học rút ra (nạp thẳng vào slide "Lessons Learned")

1. **Reconciliation-first:** có bộ số đối soát trước khi viết dòng code hạ tầng nào — mọi giai đoạn có "thước nghiệm thu" khách quan.
2. **Kiểm soát phiên bản dữ liệu nguồn** như kiểm soát Rev bản vẽ: phát hiện — chẩn đoán 2 lớp — khôi phục — kiểm chứng (Sự cố 1).
3. **Môi trường Windows có 3 bẫy hệ thống** phải chặn từ ngày 0: CRLF (.gitattributes), encoding BOM (.ps1), OneDrive×Docker (repo ngoài OneDrive).
4. **Git = quy trình chốt hồ sơ theo Rev** — commit từng giai đoạn là biên bản nghiệm thu; lịch sử commit chính là nhật ký thi công mà giảng viên đọc được.
5. **Khảo sát hiện trạng trước khi cài** — tiết kiệm nguyên một vòng cài đặt (Docker/WSL có sẵn) và phát hiện sớm xung đột cổng.

---

## 7. Biên bản GĐ0-L — Khôi phục repo trên LAPTOP + landing Graph API (20/07, 1 buổi)

**Bối cảnh:** chuyển máy PC → laptop (Core 7 240H, 15,6GB RAM, C trống 40GB/D 29GB); repo PC chưa kịp push, PC xa nhiều ngày → chủ đồ án duyệt **Đường B: tái dựng repo từ OneDrive** (kế hoạch: `Ke_hoach_GD0L_laptop_landing_GraphAPI.md`). Chế độ làm việc giữ nguyên: AI hướng dẫn từng bước, chủ đồ án tự tay 100%.

| Bước | Việc đã làm (tự tay) | Bằng chứng |
|---|---|---|
| B1 | `.wslconfig` bản 16GB RAM: 10GB/6CPU/swap 6GB (swap trên C — ngược PC vì C trống hơn D) | `wsl -e free -h`: Mem 9.7G / Swap 6.0G |
| B2 | Bật Docker Desktop 4.61, nghiệm thu engine | `docker version` đủ Client+Server |
| B3 | Dọn build cache + `docker update --restart=no` cho 13 container 2 đồ án học cũ (giữ nguyên image/volume theo quyết định chủ đồ án) | cache 10,86→7,35GB; 13/13 `-> no`; hết tranh cổng 5432/9000 vĩnh viễn |
| B4–B5 | Khung repo 10 thư mục + 3 file nền (`.gitattributes`/`.gitignore`/`.env.example`) | `tree` khớp bản PC |
| B6 | **Landing Graph API** `fetch_source_graph.py` (msal client-credentials, IT cấp): `--from-link` đổi sharing link → toạ độ drive/folder, tải 10 file | `XONG: 10 file (ky vong 10)`, tên khớp danh mục chốt |
| B7 | **Gate nguồn** `check_source_gate.py` (hash SHA256 → cell-diff openpyxl, quy trình Sự cố 1) | **PASS 10/10** — toàn bộ `[O KHOP]` (hash lệch chỉ do re-save, nội dung y nguyên bản chốt 11/07 → bộ đáp án giữ nguyên giá trị) |
| B8 | Nạp tài sản: jobs/rulebook_cn.py · rules/Rulebook v1.0 · docs/reference **6 file** (5 như PC + `classify_cn.py` vì chứa logic parent_desc cần cho parity Silver) · `export_answers.py` xuất **answers/ 17 file** có gate bất biến kiểm TRƯỚC khi ghi | `[GATE] PASS` 10.458 · 8.024 · Σ 3.487.539.341.531; 17/17 file; dim 8/10/23/33 khớp 01_vocab |
| B9 | `git init -b main` → commit → GitHub **private** `ngochien2509/lakehouse-tender` → push | commit `8134155`, 41 file tracked, `.env` được check-ignore chặn, branch main = origin/main |

**Quyết định phát sinh:** ① **landing chính thức = Graph API** (nâng từ hạng mục GĐ9 lên GĐ0-L; sync OneDrive/`0_Data mẫu` = fallback + bản chốt gate); ② **bỏ `fetch_source.ps1`** (YAGNI — gate đọc thẳng bản chốt, cần fallback thì viết lại 2 phút); ③ GitHub = nguồn chuẩn 2 máy (rời máy push · ngồi vào pull); khi về PC: **archive repo cũ, clone lại, KHÔNG merge**; ④ Docker disk-image giữ trên C (D chỉ 29GB); ⑤ nguồn thay đổi **không tự đồng bộ** — pull theo lệnh + gate, có chủ đích (GĐ6 sẽ gắn landing+gate vào DAG @daily).

**Sự cố 4 — Graph search trả SITE_ID trỏ lệch web ⭐:** `sites?search=MINDX` trả composite ID mà khi liệt kê drive lộ toàn "Branding files/Video" = **site gốc công ty**, không phải site lớp (manh mối: 4 site trùng mảnh GUID thứ 3). Xử lý: bỏ search, dùng **đường tất định** — sharing link của chính thư mục `0_Data mẫu` đổi qua endpoint `/shares/u!{base64}` ra thẳng DRIVE_ID + path. Bài học: *search để gợi ý, định danh phải lấy qua đường dẫn tất định; nghiệm thu bằng liệt-kê-tận-mắt trước khi tin ID.*

**Trạng thái cuối:** GĐ0-L PASS 6/6 gate. Thiết bị dò (`--find-site`/`--resolve`/`--find-folder`) giữ lại trong script làm bộ chẩn đoán.

---

## NHẬT KÝ CÁC GIAI ĐOẠN TIẾP THEO

*(mỗi GĐ hoàn thành gate sẽ ghi thêm một chương theo mẫu: Việc đã làm → Quyết định phát sinh → Sự cố & xử lý → Bằng chứng gate → Commit)*

- **GĐ1 — Hạ tầng Docker-Compose (REV.1 ngày 20/07 — ĐỔI KIẾN TRÚC STORAGE):** chủ đồ án thông báo ràng buộc mới: **lớp BẮT BUỘC dùng MinIO server chung do IT cấp** (tài khoản dùng chung, mỗi nhóm 1 bucket riêng — nhóm chọn **`tender01`**, kết nối S3 protocol). Quyết định cũ "không trộn MinIO công ty, tự dựng local" bị **THAY THẾ** bởi ràng buộc này. Hệ quả: compose KHÔNG còn service minio; mọi tầng trỏ `S3_ENDPOINT` server lớp, bucket `tender01`, medallion = prefix bronze/silver/gold bên trong; `.env` bỏ `MINIO_ROOT_*`, thêm `S3_ENDPOINT`/`S3_BUCKET`; B12–B13 cũ thay bằng **B12′ smoke-test kho lớp** (`check_s3.py`: nối/bucket/ghi-đọc-xoá); service compose đầu tiên chuyển thành Postgres. Rủi ro kho chung ghi nhận: nhóm khác ghi/xoá nhầm + phụ thuộc mạng công ty/VPN + server ngoài kiểm soát → bù bằng pipeline idempotent tái dựng từ `answers/` + gate mỗi GĐ + phương án local dự phòng xếp GĐ9. **Bằng chứng B11-rev + B12′ (20/07):** IT cấp `WEB http://192.168.26.7:9001` (console) + `Endpoint http://192.168.26.7:9000` (API S3 — dùng cái này). `Test-NetConnection 192.168.26.7 -Port 9000` → **TcpTestSucceeded True** (qua Wi-Fi công ty; IP nội bộ ⇒ ở nhà phải VPN — rủi ro đã ghi nhận). `check_s3.py` (boto3, path-style) → **[1] nối OK, thấy 9 bucket** `constr02-lakehouse, construction01, construction02, newtecons, team4, tender02-lakehouse, tender02-landing, tender02-quarantine, test` · **[2] `tender01` chưa có → tài khoản ĐỦ QUYỀN tạo, đã tạo mới** · **[3] ghi/đọc/xoá object OK** → `SMOKE S3: PASS`.

**Quyết định giữ nguyên sau khi thấy kho chung:** nhóm tender02 tách 3 bucket (landing/lakehouse/quarantine); nhóm mình **giữ 1 bucket `tender01` + phân tầng bằng prefix `bronze/silver/gold`** — Iceberg đã quản namespace ở tầng catalog, tách bucket chỉ tăng diện tích lỗi cấu hình (đúng quyết định #4 bảng then chốt, nay áp cho bucket lớp). Là câu trả lời vấn đáp "vì sao không tách bucket như nhóm khác".

**B13′ + B14 (20/07) — XƯƠNG SỐNG LAKEHOUSE ĐÃ CHẠY THẬT.** Commit `6bf82f3` (GD1a-rev) → dựng compose 3 service và chứng minh trọn chuỗi.

| Service | Chốt | Lý do / bằng chứng |
|---|---|---|
| `lh-postgres` | postgres:16.4, 3 db `serving`/`airflow_meta`/`superset_meta` qua `conf/init.sql` | `\l` xác nhận đủ 3 db. **KHÔNG còn làm backend catalog** (xem dưới) |
| `lh-iceberg-rest` | `apache/iceberg-rest-fixture:**1.10.1**`, backend **SQLite trên named volume** `iceberg_catalog:/catalog` | ⚠️ **Đảo quyết định cũ "REST backend Postgres":** đọc Dockerfile chính thức → image **không bundle driver PostgreSQL**, mặc định SQLite. Đặt file .db lên volume là đủ đạt mục tiêu "restart không mất bảng"; catalog vài chục KB, một tiến trình ghi duy nhất |
| `lh-spark` | image tự build `docker/Dockerfile.spark`: Spark **3.5.8** (Scala 2.12/Java 17) + **JAR nướng sẵn** iceberg-spark-runtime-3.5_2.12 & iceberg-aws-bundle **1.10.1** (multi-stage qua curlimages/curl) | Đúng nguyên tắc "cấm `--packages` lúc chạy". `ls /opt/spark/jars` xác nhận 62MB + 47MB |

**⚠️ Đổi pin phiên bản (bắt buộc, có bằng chứng):** lộ trình cũ ghim **Iceberg 1.6.x** — nhưng image `apache/iceberg-rest-fixture` **chỉ có tag 1.8.1/1.9.x/1.10.0/1.10.1**, không hề có 1.6.x → **chốt Iceberg 1.10.1**. Cũng đổi: Airflow 2.10 → **3.x** (lớp chạy 3.1.8), thêm JDK 17.

**GATE B14 PASS (bằng chứng số):** `smoke_iceberg.py` (CTAS 100 dòng) → đọc lại **100 dòng** · history có 1 snapshot `8632753996758379593` · `.files` cho `file_path = s3://tender01/warehouse/demo/t_smoke/data/00000-0-…parquet` → **dữ liệu nằm thật trên kho lớp, đi qua sổ kho REST của nhóm**.

**Sự cố 5 — ba lỗi liên tiếp khi dựng compose (case study "đọc log là ra"):**
1. `Database is uninitialized and superuser password is not specified` → `.env` thiếu `POSTGRES_PASSWORD` (bị bỏ quên khi rẽ nhánh bàn kiến trúc). Bài học: `docker compose up` báo "Created" không có nghĩa là chạy — phải xem `ps -a` + log.
2. `SQLITE_CANTOPEN: unable to open database file` → image chạy `uid=1000(iceberg)` mà volume mount vào `/catalog` do Docker tạo thuộc `root` → không ghi được. Sửa: `user: "0:0"`, bỏ tiền tố `file:` trong URI. Bài học: **volume mount vào thư mục KHÔNG tồn tại sẵn trong image luôn thuộc root**.
3. `exec: "spark-submit": executable file not found in $PATH` → PATH của image là `/opt/java/openjdk/bin:…`, **không gồm `/opt/spark/bin`**; `command: tail -f /dev/null` lại bỏ qua entrypoint. Sửa: gọi `/opt/spark/bin/spark-submit` (rồi thêm PATH vào compose).

**Cường hoá bảo mật:** publish cổng đổi thành `127.0.0.1:5432` / `127.0.0.1:8181` — laptop nằm trên Wi-Fi công ty dùng chung, không mở dịch vụ ra LAN; container gọi nhau bằng **tên service** nên không ảnh hưởng.

**GATE GĐ1 (persistence) PASS:** `docker compose down` (xoá container, GIỮ volume) → `up -d` → `SELECT count(*) FROM lakehouse.demo.t_smoke` = **100**. Rủi ro số 1 "REST catalog mất metadata khi restart" đã bịt bằng bằng chứng. Công cụ dùng chung: `jobs/spark_session.py` (nguồn cấu hình DUY NHẤT — đổi kho chỉ sửa `.env`; có `spark.sql.session.timeZone=Asia/Ho_Chi_Minh`) + `jobs/spark_sql.py` (chạy 1 câu SQL bất kỳ để tra cứu/đối soát).

---

## 8. Biên bản GĐ2 — BRONZE "thô, trung thực" (20/07)

`jobs/bronze_ingest.py` nạp 10 file Excel thành **lưới ô thô 1:1** trên Iceberg (kiến trúc 🅒 — không xử lý nghiệp vụ, đúng đề §6.1). Mỗi ô có giá trị = 1 dòng, kèm `data_type`, `is_merged`, `merged_range`, `is_merge_anchor`, `source_path`, `file_hash`, `ingested_at` (giờ VN). Ghi kiểu `createOrReplace` → idempotent.

| Bảng | Kết quả |
|---|---|
| `bronze.b_boq_raw_grid` | 5 file · **70 sheet** · **186.582 ô** (Mizuki 16 sheet/61.279 · Global City 7/9.091 · Thuận Đạo 7/19.312 · Yên Phong 12/43.180 · Mapletree 28/53.720) |
| `bronze.b_project_meta_raw` | 5 file · **9 sheet** · **1.313 ô** |

**Sự cố 6 — hai chế độ đọc openpyxl cho hai con số khác nhau ⭐ (gate cứu một bàn thua):** gate đối chiếu độc lập FAIL ở Mizuki: `read_only` đếm **61.279** ô, chế độ đầy đủ đếm **61.270** — lệch đúng 9. Chẩn đoán bằng script so từng ô: cả 9 ô đều là **ô "bóng" trong vùng gộp** (không phải ô neo, ví dụ `B3.1!S9` trong vùng `S8:S9`) — file Excel VẪN lưu giá trị `'Ghi chú'` ở đó, `read_only` đọc thẳng XML nên thấy, còn chế độ đầy đủ thay bằng `MergedCell` rỗng đúng như Excel hiển thị. **Không bên nào sai — nhưng chọn sai thì hỏng gate parity GĐ3:** parser gốc `spike_boq.py` (nguồn của bộ bất biến 10.458 dòng / Σ 3.487.539.341.531) dùng `read_only=True` (dòng 333). Xử lý: Bronze đọc **2 lượt** — lượt đầy đủ chỉ lấy bản đồ vùng gộp, lượt `read_only` lấy **giá trị vật lý**; thêm cột `is_merge_anchor` để Silver tự quyết. Bronze giữ trọn cả hai sự thật, không mất thông tin. **Bài học:** *thư viện đọc file không phải "sự thật" — mỗi chế độ là một góc nhìn; khi có bộ đối soát thì phải chọn góc nhìn TRÙNG với thứ đã sinh ra bộ đối soát đó.*

**GATE GĐ2 PASS:** `jobs/verify_bronze.py` đếm độc lập từ file nguồn → **10/10 file khớp cả số sheet lẫn số ô**; chạy lại `bronze_ingest` lần 2 số không đổi (idempotent ✓).

---

## 9. Biên bản GĐ3 — SILVER (trọng tâm đề bài) — 20/07

Chuyển toàn bộ tài sản logic của giai đoạn phân tích vào lakehouse thật, theo đúng **kiến trúc 🅒**: parser Python chạy **bên trong Spark** qua `applyInPandas`, mỗi `(file, sheet)` là một nhóm độc lập.

| Hiện vật | Nội dung |
|---|---|
| `jobs/boq_parser.py` | **Port** `spike_boq.py` (đã đối soát 9.390/9.390). Thay đổi DUY NHẤT: bỏ tầng I/O — nhận `rows` (list tuple theo dòng), trả list item. **Mọi luật nghiệp vụ giữ nguyên** |
| `jobs/paths.py` | Chân đế 4 dòng để `rulebook_cn.py` chạy **nguyên vẹn, không sửa một dòng** (đọc `RULES_DIR=/opt/rules`) |
| `jobs/silver_build.py` | 2 tầng `applyInPandas`: ① dựng lại lưới ô từ Bronze → `parse_sheet` ② dựng `parent_desc` (đúng logic `classify_cn`) → `rb.classify_row` → T1–T5 + wg + class_code/class_key + truy vết `rule_T*` |
| `jobs/verify_silver.py` | Gate 2 lớp: bất biến + **parity 5 mã từng dòng** với `answers/boq_codes_cn.csv` |

**GATE GĐ3 PASS (bằng chứng số):**
- `[1]` bất biến: **10.458 dòng · 8.024 có giá · Σ 3.487.539.341.531** — khớp từng đồng;
- `[2]` parity: **10.458 dòng khớp khoá · thiếu 0 · thừa 0 · ô lệch 0/52.290**;
- phân rã 5 dự án khớp (Yên Phong 818.194.243.091 = đúng tổng file mà spike từng đối soát).

**Rủi ro đã lường trước nhưng KHÔNG xảy ra:** logic `parent_desc` của `classify_cn` reset theo `source_sheet` (không theo project) → lo ngại lệch ở ranh giới giữa hai file khi tính song song theo nhóm `(file, sheet)`. Parity 0 lệch chứng minh 5 file không có cặp sheet trùng tên ở ranh giới.

**Sự cố 7 — hai bẫy môi trường Python phân tán:**
1. `ValueError: numpy.dtype size changed … Expected 96 from C header, got 88` → pip kéo **numpy 2.2.6** trong khi **pandas 2.0.3** biên dịch cho numpy 1.x. Sửa: ghim `numpy==1.26.4`. Bài học: *thư viện khoa học dữ liệu phải ghim theo cụm, không ghim lẻ.*
2. `ModuleNotFoundError: No module named 'boq_parser'` **ở Python worker** (driver import bình thường) → worker là tiến trình riêng, không có `/opt/jobs` trong đường tìm module. Sửa: `sparkContext.addPyFile(...)` cho cả `boq_parser.py`, `rulebook_cn.py`, `paths.py`. Bài học: *code chạy được ở driver không có nghĩa là chạy được ở executor — phải gửi kèm.*

**GĐ3c — `s_project` (hoàn tất GĐ3):** `jobs/meta_parser.py` (port `spike_meta.py`, bỏ I/O) + `jobs/silver_project.py`. Phát sinh: Bronze phải bổ sung 2 cột **`sheet_index` + `sheet_state`** — vì `spike_meta` chỉ đọc **sheet đầu tiên còn hiển thị**, mà Mizuki và Global City mỗi file có **2 sheet ẩn** (`TỔNG HỢP THÔNG TIN BÁO GIÁ` 79 ô, `2-6BL` 370 ô — tàn dư template của dự án khác); đọc nhầm là sai CFA ngay. Nạp lại Bronze: số ô không đổi (186.582 / 1.313), gate vẫn PASS. Chi tiết kỹ thuật: giá trị số được trả về kiểu số theo cột `data_type='n'` để các hàm `isinstance(x,(int,float))` của bản gốc hoạt động đúng. **GATE `s_project` PASS:** 5 dự án × 11 cột khớp `answers/s_project.csv`, Σ CFA **633.528,6** (Mizuki 87.990 · Global City 165.858,2 · Yên Phong 161.729 · Thuận Đạo 122.698 · Mapletree 95.253,4).

### 📌 Cơ hội mở rộng đã phát hiện (backlog — làm SAU khi core xong)
Trong lúc kiểm `s_project`, chủ đồ án đặt câu hỏi "có chia diện tích theo hầm/thân/podium không?". Truy vào Bronze thì **có thật**, và khớp đúng trường **T3 (khối tích)** của bộ mã Code-New:

| Dự án | Ngầm/hầm (`BAS`) | Đế/podium (`POD`) | Thân/tháp (`SUP`) | Σ = CFA |
|---|---|---|---|---|
| Mizuki CC5 | 8.408 | 12.954 | 66.628 | 87.990 ✓ |
| Global City CT3 | 33.210 | 20.073,4 | CT3-A 45.476,1 · CT3-B1 38.255,7 · … | 165.858,2 ✓ |

⇒ **KPI bổ sung khả thi: "đơn giá/m² theo khối tích"** — tử số đã có (chi phí theo T3 trong `s_boq_item`), mẫu số nay cũng có. **Giới hạn phải công bố kèm:** chỉ 2/5 dự án (3 dự án công nghiệp không có khối tích kiểu này); độ chính xác phụ thuộc độ phủ T3 (item chưa xác định khối tích rơi vào mã escape). Xếp GĐ9 — điểm cộng khi bảo vệ, không chen vào đường găng.

---

## 10. Biên bản GĐ4 — GOLD star schema (20/07)

`jobs/gold_build.py` dựng **11 bảng** từ Silver: `fact_boq_item` (8.024 dòng có giá) + 8 dimension + 2 bảng tổng hợp. Điểm thiết kế đáng nói: **4 dim facet `dim_t1/t3/t4/t5` seed thẳng từ sheet `01_vocab` của Rulebook** (8/10/23/33 mã) — bộ mã và bảng chiều dùng chung một nguồn chân lý, sửa luật là dim đổi theo, không có nguy cơ lệch hai nơi. `dim_work_group` mang luôn luật `(T1,T4)` từ sheet `08_dashboard` để truy vết được vì sao một item rơi vào ô nào của bảng ④.

**GATE GĐ4 PASS:** `jobs/verify_gold.py` so **từng ô** cả 11 bảng với `answers/` → **11/11 `[OK]`**; riêng `fact_boq_item` là **8.024 dòng × 18 cột = 144.432 ô**. Σ fact = 3.487.539.341.531. Đơn giá/m² 5 dự án khớp tới 14 chữ số (Mizuki 7,1919771269 `≥7` · Thuận Đạo 6,0668591261 `6–7` · Mapletree 6,0966293669 `6–7` · Yên Phong 5,0590447173 `5–6` · Global City 4,2892475274 `<5`).

**Sự cố 8 — "rỗng" có hai nghĩa, và một cái bẫy của pandas ⭐:** gate lần đầu FAIL ở 4 bảng, đọc kỹ thì gộp thành hai loại khác hẳn nhau:
1. **Lỗi của thước đo:** `'NA' vs nan` — `pandas.read_csv` **mặc định coi chuỗi `"NA"` là giá trị thiếu** (cùng nhóm `N/A`, `NULL`, `nan`). Bảng ta lưu đúng chuỗi `"NA"` (nhóm "ngoài bảng ④"), đáp án cũng vậy, nhưng pandas biến thành `nan` rồi báo lệch. Sửa: `keep_default_na=False, na_values=[]`. *Bài học: khi gate báo đỏ, nghi ngờ thước đo ngang với nghi ngờ sản phẩm.*
2. **Lệch chuẩn thật:** `'' vs NULL` ở `unit_group`/`item_ref` — pipeline lưu **chuỗi rỗng** trong khi từ điển dữ liệu `schema_def_cn` quy định *"text NULL — cấm `''`"*. Đây là lệch thiết kế thật, không phải lỗi thước đo: "chuỗi rỗng" và "không có dữ liệu" là hai chuyện khác nhau, gộp lại thì mọi phép kiểm NOT NULL của Great Expectations sau này thành vô nghĩa. Sửa tại gốc: Silver chuẩn hoá `''` → NULL cho mọi cột text trước khi ghi.

---

## 11. Biên bản GĐ5 — PUBLIC (PostgreSQL) + Great Expectations (20/07)

**Publish (`jobs/publish_public.py`):** sao chép 2 bảng tổng hợp Gold sang PostgreSQL `serving` qua Spark JDBC (driver `postgresql-42.7.7` **nướng sẵn vào image**, đúng nguyên tắc cấm `--packages` lúc chạy). Pass-through 1:1 theo đề §6.4 — không đổi một giá trị nào, chỉ thêm `published_at`. Ghi `mode=overwrite` ⇒ idempotent. Kết quả: `p_agg_project` 5 dòng · `p_agg_proj_wg` 20 dòng.

**Phạm vi publish là quyết định có chủ đích:** chỉ 2 bảng tổng hợp, vì chúng đã **gộp sẵn nhãn** (`project_name`, `building_type`, `region`, `group_l1/l2`) nên Superset đọc thẳng, không phải join dim. Đề viết "sao chép bảng gold" — publish tập con đủ dùng là chọn lựa, không phải sót; ghi rõ vào README.

**GATE GĐ5 PASS (`jobs/verify_public.py`):** gate đọc **ngược từ PostgreSQL** (đường độc lập, không tin bộ nhớ Spark) rồi đối chiếu **hai phía**: vs nguồn Gold và vs bộ đáp án `answers/`. Kết quả `[OK]` cả 2 bảng, bỏ qua đúng một cột `published_at` (mỗi lần publish một khác — đúng thiết kế).

**Ca "UTC → giờ VN" của đề §6.2 — có bằng chứng:** container chạy **UTC 15:25:53**, Windows host **22:25:53 +07:00**, và `published_at` ghi vào Postgres là **22:21:54** ⇒ pipeline quy đổi đúng sang `Asia/Ho_Chi_Minh`. Đây là ca đề nêu đích danh, nay chứng minh được bằng số đo chứ không phải khai báo suông.

**Great Expectations (`jobs/ge_runner.py`, pin `0.18.22`):** đọc bảng bằng Spark → `toPandas()` → validate → ghi báo cáo JSON vào `expectations/results/`; FAIL thì `exit 1` để Airflow báo đỏ và **không publish số bẩn**. Ba suite bám đúng danh mục đề §6.6:

| Tầng | Phép kiểm |
|---|---|
| **Silver** | NOT NULL khoá tự nhiên + 5 mã T1–T5 · **khoá tự nhiên duy nhất** (project+file+sheet+row) · T1/T3/T4/T5 ∈ từ vựng chuẩn (đọc thẳng từ `dim_t*`, không hard-code) · `unit_canonical` NOT NULL · `amount ≥ 0` · `region ∈ {Bắc, Trung, Nam}` · `cfa_m2 > 0` · `project_id` duy nhất |
| **Gold** | **FK fact↔dim toàn vẹn** cả 7 khoá (t1/t3/t4/t5/project/unit/work_group) · khoá dim duy nhất · `amount > 0` · **"Σ chi phí nhóm = tổng chi phí"** đúng câu chữ đề, kiểm theo từng loại hình công trình |
| **Public** | `don_gia_m2 > 0` · `cfa_m2 > 0` · `tong_amount > 0` · `published_at` NOT NULL · đủ 5 dự án |

**Kết quả: cả 3 tầng PASS.** Khác biệt bản chất so với các gate đối soát: gate so với `answers/` chỉ dùng được vì nhóm có sẵn bộ số chuẩn, còn **GE kiểm bằng quy tắc nghiệp vụ** nên vẫn có hiệu lực khi nạp BOQ mới chưa từng có đáp án — đó mới là kiểm thử dữ liệu thật.

---

## 11a. Đợt sửa sau REVIEW — khép nhóm P0 (22/07)

Sau báo cáo `Review_toan_dien_v1.md`, chủ đồ án duyệt sửa toàn bộ nhóm P0 **trước khi vào GĐ6** (vì DAG sẽ đóng băng thứ tự job, sửa sau tốn gấp đôi).

| # | Đã sửa | Cách sửa |
|---|---|---|
| P0-1 | GE tầng Silver **đọc ngược** lên `gold.dim_t*` | `ge_runner.py` đọc từ vựng **thẳng từ Rulebook `01_vocab`** — hết phụ thuộc ngược, DAG chạy từ môi trường trắng sẽ không đỏ |
| P0-2 | `amount = 0.0` cho 2.434 dòng không giá | Silver ghi **NULL** khi `is_priced=false`; thêm phép kiểm GE khoá lại quy ước |
| P0-3 | Thiếu cột `level` (đề §6.2.3) | Xuất `cur_level` mà parser vốn đã tính sẵn |
| P0-4 | Thiếu chuẩn hoá category (đề §6.2.5) | Thêm `category_canonical` + `CATEGORY_MAP` gộp typo (`M SHEET`→`M-SHEET` là **ca thật** 58+2 dòng; kèm 3 ca đề nêu đích danh MEVS/INFRA/ULTILITY phòng bộ dữ liệu lớn hơn). Tập chuẩn lấy từ **sheet `02_cat`** của Rulebook + `OTHER` (catch-all có thật trong nguồn, không nằm trong bảng curated) |
| P0-5 | Thiếu cột `is_in_scope` | `= is_priced`; Gold dùng cột này thay `filter("is_priced")` ngầm định |
| P1-1/2 | `wg_*`, `rule_T*` lệch 1.636/2.434 dòng | Dòng không giá → `wg='NA'`, `rule_T*=NULL` — **khớp bộ đáp án tuyệt đối**, không phải giải thích ngoại lệ khi bảo vệ |
| P1-3 | **Gate Silver quá hẹp** | Nâng từ "5 mã + 3 con số" (52.290 ô) lên **đối chiếu TOÀN BỘ cột**; khai báo tường minh `COT_MOI = {level, category_canonical}` để cột thêm có chủ đích không bị báo nhầm là thừa |

**Nghiệm thu 9 bước, TẤT CẢ PASS (22/07):**
```
GATE SILVER : bat bien PASS · tap cot 40 vs 38 (+2 cot moi) PASS
              doi chieu 38 cot x 10.458 dong = 397.404 o · LECH 0   ← phep kiem chua tung chay truoc day
GATE GOLD   : 11/11 bang · Sigma fact 3.487.539.341.531
GATE PUBLIC : 5 + 20 dong
GE SILVER   : 25/25   (them: category_canonical thuoc tap chuan · amount <=> co gia · is_in_scope == is_priced)
GE GOLD     : 14/14      GE PUBLIC : 9/9      GATE SUPABASE : PASS
```

**Bài học lớn nhất của đợt này — cũng là câu chuyện đáng kể khi bảo vệ:** cả 4 lỗi P0 đều **sống sót qua hai giai đoạn** (GĐ3 và GĐ4) dù mọi gate đều xanh, đơn giản vì gate cũ **chỉ kiểm 5 cột trên 40**. Gate hẹp cho **cảm giác an toàn giả**: mỗi lần chạy đều báo PASS, càng làm ta tin tưởng, trong khi 3 cột đang sai lặng lẽ. Chỉ khi nâng lên so **toàn bộ 397.404 ô** thì sự thật mới lộ. *Phạm vi của phép kiểm quan trọng ngang với việc có phép kiểm hay không.*

---

## 11d. Tổng quát hoá cho DỰ ÁN MỚI (24/07) — trước GĐ6

**Câu hỏi chủ đồ án:** *nếu SharePoint có BOQ dự án mới thì luồng có chạy/kiểm được không, kết quả đối soát lấy từ đâu?* Câu này phơi ra **hai loại kiểm tra bản chất khác nhau** đang lẫn trong pipeline:

| | Gate đối soát (`verify_*`) | Great Expectations (`ge_*`) |
|---|---|---|
| Trả lời | "tính RA GIỐNG bản audit không?" | "dữ liệu HỢP LỆ theo luật không?" |
| Tham chiếu | `answers/` — cố định 5 dự án | **luật**: từ vựng Rulebook + bất biến `Amount=Qty×Rate` |
| Dự án mới | ❌ vô dụng (không có tham chiếu) | ✅ vẫn kiểm đúng (luật project-agnostic) |

**Kết luận thiết kế (quan trọng cho vấn đáp):** gate đối soát là **kiểm chứng giai đoạn phát triển** (chứng minh port lakehouse ≡ mô phỏng audit), KHÔNG thuộc DAG sản xuất. Đề §6.6 vốn mô tả DAG dùng **GE** (`ge_silver→ge_gold→ge_public`) — tức luồng sản xuất đề hình dung đã là rule-based, an toàn dự án mới. Nên: **DAG sản xuất chỉ gọi GE + bất biến `Amount=Qty×Rate` (đúng cho MỌI BOQ); gate đối soát 5-dự-án tách riêng, chạy tay như regression.**

**3 chỗ gắn cứng 5 dự án đã sửa (soi mã tìm ra):**
1. `silver_project.py` **duyệt dict cứng** `FILE2PROJ.items()` → file metadata mới **bị bỏ qua ngầm** → thiếu CFA. Sửa: duyệt **file thực tế trong Bronze**, tra nhãn qua danh mục, cảnh báo file chưa đăng ký.
2. `ge_runner.py` `n == 5` → `n >= 1`.
3. `silver_build.py` FILE2PROJ cứng → import từ danh mục.

**Hiện vật:** `jobs/projects.py` — **danh mục dự án (nguồn sự thật duy nhất)**: mỗi dự án 1 dòng `{label, boq, meta, year}`; `BOQ2LABEL`/`META2LABEL`/`YEAR_FROM_FILENAME` sinh từ đó. **Thêm dự án mới = thả 2 file vào `data/raw` + thêm 1 dòng vào `projects.py`** (cần manifest vì tên file BOQ và metadata KHÔNG liên quan nhau → phải khai báo tường minh chúng cùng 1 dự án để join). Không sửa logic ở đâu khác.

**Nghiệm thu:** chạy lại toàn chuỗi trên 5 dự án → **mọi gate PASS, 397.404 ô lệch 0, `s_project (5 du an)`, không cảnh báo** ⇒ tổng quát hoá KHÔNG làm lệch số. *Bài học: tách "kiểm bằng tham chiếu cố định" khỏi "kiểm bằng luật" — cái đầu cho phát triển, cái sau cho sản xuất; DAG chỉ nên mang cái sau.*

---

## 11c. Migration engine gán mã v1.0 → v1.1 (24/07)

**Bối cảnh.** Đợt rà soát 22/07 phát hiện engine CN-1.0.0 gán **sai ~2.663 mã** (~985 tỷ) do 3 ổ lỗi hệ thống (T3=BAS gán tràn hạng mục trên mặt đất · tên mục cha "PARTITION" nuốt vật liệu · hạ tầng bị kéo vào Kết cấu). Chủ đồ án soạn **engine v1.1 (CN-1.1.0)** — thêm 2 cột dữ liệu `nguon` (whitelist nguồn tín hiệu mỗi luật) + `loai_tru` (điều kiện phủ định), chuyển zone_hint vào sheet `10_zonehint`. Golden PASS phía phân tích.

**Chiến lược port (Đường A — sinh chuẩn vàng độc lập trước):** phía phân tích đã sinh `mo_phong_v11/` (15 bảng) + `boq_gan_ma_v11/` với mã v1.1. Lakehouse port: engine + rulebook + `answers/` mới.

**Xác minh trước khi port (đều xanh):** bất biến v1.1 = **10.458/8.024/Σ 3.487.539.341.531 GIỮ NGUYÊN** (engine chỉ đổi mã, không đụng tiền) · schema mô phỏng v1.1 = 38 cột khớp answers · **interface engine y hệt** (`classify_row`/`build_signals`/`dashboard_cell` — `silver_build.py` không sửa dòng logic nào). Bằng chứng "sửa đúng": SS **656→546** (−110 cọc/thép hết gán nhầm) · IF **332→407** (+75 hạ tầng về đúng bộ môn) · XX **542→469**.

**Port (3 điểm trong lakehouse):** `jobs/rulebook_cn.py` ← `rulebook_cn2.py` (giữ tên) · `rules/` ← `Rulebook_CodeNew_v1.1.xlsx` (bỏ v1.0) · **`gold_build.py` + `ge_runner.py` sửa tên file rulebook** (2 chỗ trỏ cứng v1.0). `export_answers.py` trỏ `mo_phong_v11`.

**Sự cố 9 — đáp án sinh KHÔNG NHẤT QUÁN (bẫy đối soát ⭐):** lần chạy đầu FAIL **19.367 ô lệch** — nhưng toàn bộ nằm ở **cột dẫn xuất của đáp án**, không phải mã: `mo_phong_v11` đè mã T1–T5 mới nhưng **quên tính lại** `class_key` (giữ T3 cũ → `T3=ZZZ` mà `class_key=…SIT…`), `rulebook_cn_version` (vẫn `CN-1.0.0`), `rule_T*` (truy vết v1.0), và không áp quy ước NA cho dòng không giá. **Chẩn đoán then chốt: các cột mã T1–T5 khớp 0 ô → engine port ĐÚNG; lakehouse tính cột dẫn xuất chuẩn hơn cả đáp án.** Xử lý (theo yêu cầu chủ đồ án — chỉ làm trong repo lakehouse): `export_answers.py` **tính lại các cột dẫn xuất tất định** ngay từ mã T1–T5 (class_key, version, wg-dòng-không-giá=NA) + đọc `rule_T*_v11` từ `bang_v11.jsonl`. Giữ được tính "tham chiếu độc lập" ở phần quan trọng nhất (mã audit + golden), phần dẫn xuất tính lại theo công thức.

**GATE PASS toàn bộ (24/07):** GATE SILVER **397.404 ô lệch 0** · GATE GOLD 11/11 · GATE PUBLIC · GE 25/25 + 14/14 + 9/9.

**Bài học:** *khi đổi hệ mã, cột "mã" và cột "dẫn xuất từ mã" phải tính lại CÙNG LÚC — sinh lại nửa vời (đè mã, quên dẫn xuất) tạo mâu thuẫn nội bộ khó thấy.* Và: *khi gate đỏ, phân loại lệch theo "cột mã" vs "cột dẫn xuất" cho biết ngay lỗi ở logic hay ở tham chiếu.*

**Tác động lên dashboard ④ (đơn giá tr/m² theo nhóm — sản phẩm được chấm) — bằng chứng "sửa đúng ổ lỗi":**

| Loại hình · Nhóm · Ô | v1.0 → v1.1 | Sửa ổ lỗi nào |
|---|---|---|
| Công nghiệp · Kết cấu · Móng | 1,708 → 1,525 (−0,18) | T3=BAS gán tràn (bớt hạng mục nhầm vào Móng) |
| Công nghiệp · Kết cấu · Khác | 0,148 → 0,269 (+0,12) | Hạng mục về đúng "Khác" |
| Công nghiệp · Kết cấu thép | 0,681 → 0,618 (−0,06) | SS 656→546 (bớt cọc gán nhầm thép) |
| Công nghiệp · NA (ngoài ④) | 0,525 → 0,602 (+0,08) | IF 332→407 (hạ tầng ra ngoài ④) |
| Nhà cao tầng · Hoàn thiện · Trần | 0,109 → 0,201 (+0,09) | Trần nhận đúng mã |
| Nhà cao tầng · Kết cấu · Khác | 0,438 → 0,362 (−0,08) | Mã cụ thể hơn |

Các ô Dầm sàn/Cột vách/Tường gần như không đổi (±0,01–0,02) ⇒ lỗi **tập trung đúng 3 ổ đã rà soát**, không lan man. Câu chuyện vấn đáp: *"rà soát thấy 3 ổ lỗi → sửa engine → dashboard đổi đúng ở các nhóm liên quan 3 ổ đó, phần còn lại ổn định."*

---

## 11b. Nhánh BONUS — nhân bản tầng Public lên Supabase (21/07, ngoài phạm vi đề)

**Bối cảnh.** Nhóm muốn dựng thêm một dashboard custom đẹp hơn Superset. Câu hỏi đặt ra: *làm thêm mà không ảnh hưởng phần được chấm, có được không?*

**Quyết định kiến trúc — 4 điểm:**

| # | Quyết định | Lý do |
|---|---|---|
| 1 | Supabase là **sink thêm**, KHÔNG thay PostgreSQL | Đề gọi tên PostgreSQL đích danh 3 lần (§3 sơ đồ · §4 stack · §6.4). Tầng Public nằm trên cloud sẽ phá tiêu chí **"đóng gói & tái lập bằng Docker-Compose"** — máy giảng viên `compose up` sẽ thiếu tầng Public; thêm nữa gói Free **tự ngủ đông sau 1 tuần không dùng**, tới lúc chấm có thể mất bằng chứng |
| 2 | Nguồn = **nhân bản từ `serving`**, không tính lại từ Gold | Đảm bảo **giống từng ô, kể cả `published_at`** ⇒ dashboard của đồng nghiệp **không thể** hiện số khác báo cáo. Ai là gốc / ai là bóng rõ ràng ngay trong thiết kế |
| 3 | **DAG riêng `supabase_sync`**, không nhét task vào `tender_pipeline` | Supabase là dịch vụ ngoài Internet; để nó quyết định màu của DAG được chấm là đánh cược không cần thiết. Tách ra thì Supabase hỏng chỉ mình nó đỏ. Lợi ích phụ: **ranh giới "đúng đề / làm thêm" hiện rõ ngay trên giao diện Airflow** |
| 4 | Kết nối qua **Session pooler**, không dùng Direct/Transaction | Đo thực tế từ container (xem dưới) |

**Bằng chứng đo được — chọn chế độ kết nối Supabase:**
```
db.<ref>.supabase.co:5432              → DNS KHÔNG phân giải được  (Direct = IPv6-only) ❌
aws-0-ap-southeast-2.pooler…:5432      → IPv4 OK, TCP kết nối được (Session pooler)     ✅
aws-…pooler…:6543                      → không dùng: Transaction mode KHÔNG hỗ trợ
                                          prepared statement, mà JDBC của Spark dùng đúng thứ đó ❌
```
*Bài học nhỏ:* thay vì dò giao diện Supabase (đã đổi, mục Connection string biến khỏi Settings), **đo DNS + TCP từ chính container** cho câu trả lời trong 10 giây và chắc chắn hơn — đúng văn hoá "đo, đừng đoán" của dự án.

**Hiện vật:** `jobs/sync_supabase.py` — đọc 2 bảng từ `serving` → ghi Supabase (overwrite) → **đọc ngược lại đối chiếu từng ô** → lệch là `exit 1`. **GATE PASS:** `p_agg_project` 5 dòng · `p_agg_proj_wg` 20 dòng · 0 ô lệch.

**Hai luật đã thống nhất với người làm dashboard:**
1. Hai bảng đó là **bản sao chỉ-đọc** — sửa trực tiếp sẽ bị xoá sạch ở lần đồng bộ sau (job ghi overwrite), và **mất im lặng** không ai báo. Muốn biến đổi thì tạo **view/bảng mới đè lên**.
2. Bảng do Spark tạo **không có RLS** và nằm trong schema `public` ⇒ đọc được qua REST API công khai của Supabase; mỗi lần đồng bộ lại xoá-tạo-lại nên RLS thêm vào cũng bay. Nhóm đã cân nhắc và chấp nhận (25 dòng dữ liệu tổng hợp).

---

## 12. 🪤 BẪY ẨN ĐÃ GẶP — hồ sơ vấn đáp (chỉ bẫy THỰC TẾ, có bằng chứng thô)

> Chương này gom **những cái bẫy đã thực sự vấp phải trong quá trình thi công**, không phải bẫy suy đoán. Mỗi bẫy ghi đủ 5 tầng: **Triệu chứng → Chẩn đoán → Nguyên nhân gốc → Cách sửa → Bài học**, kèm nguyên văn thông báo lỗi/số đo để chiếu slide. Giá trị lớn nhất nằm ở nhóm **"thầm lặng"**: chúng KHÔNG làm chương trình dừng, chỉ làm **số sai** — và chỉ lộ ra vì có gate đối soát.

### Bảng tra nhanh

| # | Bẫy | Kiểu | Nếu bỏ qua thì hậu quả | Thứ đã bắt được nó |
|---|---|---|---|---|
| B1 | Ô "bóng" trong vùng gộp Excel | 🔇 thầm lặng | Lệch lưới ô nguồn → nguy cơ trượt parity Silver | Gate Bronze đọc bằng **2 đường độc lập** |
| B2 | Sheet ẩn chứa dự án khác | 🔇 thầm lặng | Sai CFA → sai **mẫu số** của mọi đơn giá/m² | Đối chiếu `s_project` với đáp án |
| B3 | `pandas` biến chuỗi `"NA"` thành giá trị thiếu | 🔇 thầm lặng | Gate báo đỏ oan → sửa nhầm dữ liệu đang đúng | Đọc kỹ ví dụ ô lệch mà gate in ra |
| B4 | Chuỗi rỗng `''` dùng thay NULL | 🔇 thầm lặng | Mọi phép kiểm NOT NULL của GE thành vô nghĩa | Gate Gold so từng ô với đáp án |
| B5 | Hash file đổi mà nội dung không đổi | 🔇 thầm lặng | Tưởng nguồn bị sửa → tái sinh oan cả bộ đáp án | Quy trình 2 lớp: hash → so từng ô |
| B6 | `SITE_ID` từ Graph search trỏ lệch web | 🔉 bán thầm lặng | Tải nhầm kho tài liệu khác | Liệt kê tận mắt nội dung từng thư viện |
| B7 | Container "Created" nhưng đã chết ngay | 🔉 bán thầm lặng | Tưởng dịch vụ đang chạy | `docker compose ps -a` + đọc log |
| B8 | Pin phiên bản không tồn tại thật | 🔊 ồn ào | Kẹt ngay dòng compose đầu tiên | Kiểm tra danh sách tag trước khi viết |
| B9 | Image không có driver như tutorial giả định | 🔊 ồn ào | Catalog không khởi động được | Đọc Dockerfile chính thức của image |
| B10 | Volume mount vào thư mục không có sẵn → thuộc `root` | 🔊 ồn ào | Tiến trình non-root không ghi được | Đọc log + `id` trong container |
| B11 | `numpy` 2.x với `pandas` biên dịch cho 1.x | 🔊 ồn ào | Vỡ ABI, job chết ngay khi import | Thông báo lỗi rất đặc trưng |
| B12 | Code chạy ở driver nhưng thiếu ở executor | 🔊 ồn ào | Job chết giữa chừng, không phải lúc khởi động | Stack trace chỉ rõ `worker.py` |
| B13 | `spark-submit` không nằm trong `PATH` của image | 🔊 ồn ào | Không chạy được job | `docker exec ... env` |
| B14 | Nghi oan lỗi múi giờ | ⚠️ tự tạo | "Sửa" một thứ vốn đang đúng | Đo giờ host và giờ container rồi mới kết luận |
| B15 | Docker báo đã chiếm cổng, nhưng cổng thuộc về tiến trình khác | 🔇 thầm lặng | Nghi oan mật khẩu, gỡ nhầm hướng hàng giờ | Hỏi **hệ điều hành** ai đang nắm cổng |
| B16 | "Nợ ma": cảnh báo trong hồ sơ thuộc về phiên bản hệ thống ĐÃ BỊ THAY | 🔇 thầm lặng | Nghi ngờ oan chính nền móng của mình, hoặc sinh lại cả bộ đáp án vô ích | Truy vào **dữ liệu thật**, không đọc tài liệu |
| B17 | Executor không gọi ngược được về driver trên Airflow lớp (đúng với **mọi nhóm**) | 🔊 ồn ào (ẩn: treo không báo lỗi rõ) | Kẹt hoàn toàn hướng Airflow→cụm Spark | Đọc **stderr executor**: `timed out` tới `.26.5` |
| B18 | "FINISHED" trên Spark Master ≠ **thành công** | 🔇 thầm lặng | Đi theo hình mẫu tender02 vốn cũng hỏng | Đọc **log task Airflow** thật + dữ liệu, không tin trạng thái UI |
| B19 | Sổ kho JDBC bị "lừa" bởi bảng dùng chung trong `publish_db` | 🔊 ồn ào | Không khởi tạo được catalog | Cô lập schema + **tự tạo sẵn** bảng catalog |
| B20 | Lệch Python driver 3.10 vs worker 3.12 **ngay ở `local[*]`** | 🔊 ồn ào | Job chết khi chạy UDF/applyInPandas | Ghim `PYSPARK_PYTHON` = env đóng gói |
| B21 | Host lớp lệch stack (pandas 3 / numpy 2 / thiếu GE) | 🔇 thầm lặng | Nguy cơ **lệch Σ mà không báo lỗi** | Đóng gói env riêng (conda-pack) + verify phiên bản |
| B22 | Đường dẫn `/opt/...` hardcode không di động sang host | 🔊 ồn ào | Job hỏng khi đổi nơi chạy | env-driven + `addPyFile` theo `__file__` |

---

### B1 — Ô "bóng" trong vùng gộp: hai thư viện đọc cùng một file ra hai con số ⭐⭐⭐

**Triệu chứng.** Gate Bronze FAIL đúng 1/10 file:
```
[SAI] 20250703_Mizuki CC5-BOQ-Main contract.xlsx   excel 16/ 61,279   bang 16/ 61,270
```
**Chẩn đoán.** Viết script so từng ô giữa hai chế độ đọc của cùng thư viện `openpyxl`:
```
day du = 61,270 o | read_only = 61,279 o | lech = 9
CHI CO trong read_only: 9 o
  B11.1!R8C13 = 'Ghi chú'  | trong vung gop? M7:M8
  B3.1!R9C19  = 'Ghi chú'  | trong vung gop? S8:S9
  ... (cả 9 ô đều cùng kiểu)
CHI CO trong day du: 0 o
```
**Nguyên nhân gốc.** Chín ô đó là **ô không-phải-neo** của một vùng gộp, nhưng file Excel **vẫn lưu giá trị vật lý** ở đó. Chế độ `read_only` đọc thẳng XML nên thấy; chế độ đầy đủ thay chúng bằng `MergedCell` rỗng đúng như Excel hiển thị. **Không chế độ nào sai — chúng là hai góc nhìn khác nhau về cùng một file.**

**Cách sửa.** Chọn góc nhìn **trùng với thứ đã sinh ra bộ đối soát**: parser gốc `spike_boq.py` dùng `read_only=True` (dòng 333). Bronze đọc **2 lượt** — lượt đầy đủ chỉ lấy bản đồ vùng gộp, lượt `read_only` lấy giá trị; thêm cột `is_merge_anchor` để Silver tự quyết. Không mất thông tin nào.

**Bài học.** *Thư viện đọc file không phải "sự thật" — mỗi chế độ là một góc nhìn. Khi đã có bộ đối soát, phải chọn góc nhìn trùng với thứ đã sinh ra bộ đối soát đó.* Nếu bỏ qua: Silver sẽ đọc một lưới ô khác lưới mà parser gốc từng thấy — rủi ro trượt gate parity 52.290 ô, gate quan trọng nhất cả lộ trình.

### B2 — Sheet ẩn chứa dữ liệu dự án khác ⭐⭐⭐

**Triệu chứng.** Không có triệu chứng. File metadata mở ra nhìn bình thường.

**Chẩn đoán.** Khi port `spike_meta.py` mới để ý bản gốc lọc `sheet_state == "visible"`. Truy vào Bronze:
```
CC5- TH THONGTIN.xlsx  |1| TH THÔNG TIN BÁO GIÁ       | visible |  41 ô
CC5- TH THONGTIN.xlsx  |2| TỔNG HỢP THÔNG TIN BÁO GIÁ | hidden  |  79 ô
CC5- TH THONGTIN.xlsx  |3| 2-6BL                      | hidden  | 370 ô
```
Global City y hệt. **Sheet ẩn nhiều dữ liệu gấp 11 lần sheet thật** (449 ô ẩn vs 41 ô hiện).

**Nguyên nhân gốc.** File được soạn từ template của dự án khác; người soạn ẩn sheet cũ đi thay vì xoá. Người đọc bằng mắt không thấy, nhưng thư viện đọc file thì thấy hết.

**Cách sửa.** Bổ sung 2 cột `sheet_index` + `sheet_state` vào Bronze (trạng thái ẩn/hiện cũng là sự thật của nguồn, đúng tinh thần "thô, trung thực"), rồi `s_project` chỉ lấy **sheet đầu tiên còn hiển thị**.

**Bài học.** *Excel không chỉ có thứ ta nhìn thấy.* Nếu bỏ qua: nhãn dự án và **diện tích CFA** lấy nhầm từ dự án khác — mà CFA là **mẫu số của toàn bộ chỉ số đơn giá/m²**, tức sai một ô là sai cả dashboard.

### B3 — `pandas` tự biến chuỗi `"NA"` thành giá trị thiếu ⭐⭐

**Triệu chứng.** Gate Gold FAIL, nhưng thông báo trông vô lý:
```
[SAI] dim_work_group   10 dong x 5 cot
      - cot 'group_l1': 1 o lech, vd dong 9: 'NA' vs nan
      - cot 'group_l2': 1 o lech, vd dong 9: 'NA' vs nan
```
**Chẩn đoán.** Bảng của ta lưu chuỗi `"NA"`, file đáp án cũng lưu `"NA"` — vậy sao lệch? Vì `pandas.read_csv` **mặc định coi chuỗi `"NA"` là giá trị thiếu** (cùng nhóm với `N/A`, `NULL`, `nan`, `#N/A`…).

**Nguyên nhân gốc.** Nhóm "ngoài bảng ④" được đặt tên đúng bằng chữ mà `pandas` coi là ký hiệu thiếu dữ liệu. **Thước đo hỏng, không phải sản phẩm hỏng.**

**Cách sửa.** Đọc đáp án bằng `keep_default_na=False, na_values=[]`.

**Bài học.** *Khi gate báo đỏ, phải nghi ngờ thước đo ngang với nghi ngờ sản phẩm.* Nếu bỏ qua: sẽ đi "sửa" dữ liệu đang đúng — đổi nhãn `NA` thành thứ khác và làm lệch khỏi bộ đáp án thật.

### B4 — Chuỗi rỗng dùng thay NULL ⭐⭐

**Triệu chứng.** Cùng lần gate Gold trên:
```
- cot 'item_ref': 101 o lech, vd dong 43: '' vs nan
- cot 'unit_group': 22 o lech, vd dong 0: '' vs nan
```
**Chẩn đoán.** Pipeline lưu **chuỗi rỗng**, bộ đáp án lưu **NULL**. Tra từ điển dữ liệu của chính dự án (`schema_def_cn`): *"text NULL — cấm `''`"*. Vậy đây là **lệch chuẩn thật**, khác hẳn bản chất với B3 dù triệu chứng giống nhau.

**Nguyên nhân gốc.** Hàm `clean()` của parser trả `""` cho ô trống (đúng với vai trò của nó), nhưng khi ghi xuống kho thì `""` mang nghĩa **"có dữ liệu, và dữ liệu là chuỗi rỗng"** — sai lệch so với **"không có dữ liệu"**.

**Cách sửa.** Silver chuẩn hoá `''` → NULL cho mọi cột text ngay trước khi ghi.

**Bài học.** *"Rỗng" và "không có" là hai chuyện khác nhau.* Nếu bỏ qua: mọi phép kiểm NOT NULL của Great Expectations sau này **luôn xanh giả** — vì `''` vẫn là một giá trị.

### B5 — Hash đổi mà nội dung không đổi ⭐⭐

**Triệu chứng (GĐ0, PC).** Cột "Đã sửa đổi" trên SharePoint cho thấy 6 file có ngày mới hơn ngày chốt dữ liệu. So SHA256: **10/10 file đều khác hash**.

**Chẩn đoán 2 lớp.** ① hash khác toàn bộ → nghi ngờ; ② so **từng ô** bằng `openpyxl` → **9/10 file có 0 ô khác**; riêng `CC5-TH THONGTIN.xlsx` có đúng **5 ô THÊM** (cụm "Code/Tên dự án/Chủ đầu tư = DUAN-A").

**Nguyên nhân gốc.** SharePoint re-save / gắn nhãn bảo mật làm đổi byte mà không đổi nội dung nghiệp vụ. Riêng 5 ô kia là thay đổi thật của giảng viên.

**Cách sửa.** Gỡ 5 ô thêm trên nguồn → kiểm lại → 10/10 khớp từng ô ⇒ bộ đáp án giữ nguyên giá trị. Quy trình này về sau thành `check_source_gate.py` chạy sau **mỗi** lần landing.

**Bài học.** *Ngày-sửa-đổi ≠ nội-dung-đổi; hash ≠ nội dung (với file Office). Quy trình chuẩn: hash → so từng ô → mới phán quyết.* Nếu bỏ qua: hoặc tái sinh oan toàn bộ bộ đáp án, hoặc bỏ lọt thay đổi thật.

### B6 — Định danh lấy bằng "tìm kiếm" trỏ lệch chỗ ⭐

**Triệu chứng.** Gọi Graph API `sites?search=MINDX` ra 6 site, lấy `SITE_ID` của site khớp tên. Liệt kê thư viện tài liệu thì ra:
```
[site] Newtecons  webUrl=https://newteconsvn.sharepoint.com
[drive] Branding files   [drive] HB_Images   [drive] Advertisment Images   [drive] Video
    [file] CHÚC TẾT 2025_V2.mp4 ... [file] Phim tổng kết Newtecons 2025_FINAL.mp4
```
**Chẩn đoán.** Đây là site gốc của **cả công ty**, không phải site lớp. Manh mối sớm: 4/6 site trả về **chung nhau mảnh GUID thứ ba** trong chuỗi ID.

**Nguyên nhân gốc.** Chuỗi ID composite mà API tìm kiếm trả về không trỏ đúng web con.

**Cách sửa.** Bỏ tìm kiếm, dùng **đường tất định**: lấy link chia sẻ của chính thư mục `0_Data mẫu` rồi đổi qua endpoint `/shares/u!{base64}` → ra thẳng `driveId` + đường dẫn.

**Bài học.** *Tìm kiếm chỉ để gợi ý; định danh phải lấy qua đường dẫn tất định, và phải nghiệm thu bằng cách liệt kê tận mắt trước khi tin.*

### B7 — "Created" không có nghĩa là đang chạy ⭐

**Triệu chứng.** `docker compose up -d` báo xanh:
```
✔ Container lh-postgres      Created
✔ Container lh-iceberg-rest  Created
```
nhưng `docker compose ps` **rỗng**.

**Chẩn đoán.** `docker compose ps -a` → cả hai `Exited (1)`. Đọc log Postgres:
```
Error: Database is uninitialized and superuser password is not specified.
```
**Nguyên nhân gốc.** `.env` còn bỏ trống `POSTGRES_PASSWORD` (bước điền bị bỏ quên khi rẽ nhánh bàn kiến trúc giữa chừng).

**Cách sửa.** Điền mật khẩu; và từ đó **luôn nghiệm thu bằng `ps` + log**, không tin dòng "Created".

**Bài học.** *Công cụ báo "đã tạo" chỉ nói về việc tạo, không nói về việc chạy.*

### B8 — Ghim phiên bản không tồn tại thật ⭐⭐

**Triệu chứng.** Lộ trình đã duyệt ghim **Iceberg 1.6.x** cho REST catalog. Kiểm tra danh sách tag thật của image `apache/iceberg-rest-fixture`:
```
latest · 1.10.1 · 1.10.0 · 1.9.2 · 1.9.1 · 1.9.0 · 1.8.1
```
**Không hề có 1.6.x.**

**Nguyên nhân gốc.** Bản pin đến từ tài liệu/quickstart cũ, không ai kiểm lại xem artefact có tồn tại không.

**Cách sửa.** Chuyển toàn hệ sang **Iceberg 1.10.1** (image + `iceberg-spark-runtime-3.5_2.12` + `iceberg-aws-bundle`, đã kiểm trên Maven Central trước khi viết compose).

**Bài học.** *Ghim phiên bản mà không kiểm tra artefact tồn tại thì chỉ là ước nguyện. Kiểm 2 phút, tiết kiệm nửa buổi.*

### B9 — Image không có thứ mà mọi tutorial giả định ⭐⭐

**Triệu chứng.** Kế hoạch: "REST catalog backend PostgreSQL" (chống mất metadata khi restart). Đọc Dockerfile chính thức của `apache/iceberg-rest-fixture`:
> *"No PostgreSQL JDBC driver is explicitly included… configures a JDBC Catalog with SQLite (`jdbc:sqlite:/tmp/iceberg_catalog.db`)"*

**Nguyên nhân gốc.** Đây là **image dùng để kiểm thử** (tên nó có chữ *fixture*), không bundle driver PostgreSQL như các bản dựng cộng đồng khác.

**Cách sửa.** Dùng đúng SQLite của image nhưng **đặt file lên named volume** — vẫn đạt mục tiêu "restart không mất bảng" (đã chứng minh bằng gate `down` → `up` → bảng còn 100 dòng), trong khi catalog chỉ vài chục KB và chỉ có một tiến trình ghi.

**Bài học.** *Đọc Dockerfile của image trước khi tin cấu hình chép từ hướng dẫn trên mạng.*

### B10 — Volume mount vào thư mục không có sẵn thì thuộc `root` ⭐⭐

**Triệu chứng.**
```
Caused by: org.sqlite.SQLiteException: [SQLITE_CANTOPEN] Unable to open the database file
   at org.apache.iceberg.jdbc.JdbcCatalog.initializeCatalogTables(JdbcCatalog.java:208)
```
**Chẩn đoán.** Soi bên trong image: `uid=1000(iceberg)`, và `/catalog` **không tồn tại sẵn trong image** → Docker tự tạo, chủ sở hữu `root`, tiến trình non-root không ghi được.

**Cách sửa.** `user: "0:0"` cho service đó (và bỏ tiền tố `file:` thừa trong URI).

**Bài học.** *Quyền ghi trong container là chuyện của uid, không phải chuyện của cấu hình ứng dụng — sai chỗ này thì thông báo lỗi sẽ chỉ về phía ứng dụng và dẫn ta đi sai hướng.*

### B11 — Vỡ ABI giữa `numpy` 2.x và `pandas` biên dịch cho 1.x ⭐⭐

**Triệu chứng.**
```
ValueError: numpy.dtype size changed, may indicate binary incompatibility.
Expected 96 from C header, got 88 from PyObject
```
**Chẩn đoán.** Đo phiên bản thật trong image: `numpy 2.2.6` · `pandas 2.0.3` · `pyarrow 14.0.2`. `pandas 2.0.3` được biên dịch cho `numpy` nhánh 1.x.

**Nguyên nhân gốc.** Lệnh `pip install` chỉ ghim `pandas`/`pyarrow`, để `numpy` tự do → kéo về bản mới nhất.

**Cách sửa.** Ghim cả cụm **trong cùng một lệnh** `pip install`: `numpy==1.26.4 pandas==2.0.3 pyarrow==14.0.2 great_expectations==0.18.22` — buộc pip giải quyết phụ thuộc một lần cho toàn cụm.

**Bài học.** *Thư viện khoa học dữ liệu phải ghim theo cụm, không ghim lẻ — chúng chia sẻ giao diện nhị phân với nhau.*

### B12 — Chạy được ở driver ≠ chạy được ở executor ⭐⭐

**Triệu chứng.** Job chết **giữa chừng** (không phải lúc khởi động):
```
An exception was thrown from the Python worker.
  File "/opt/spark/python/lib/pyspark.zip/pyspark/worker.py", line 1231, in main
ModuleNotFoundError: No module named 'boq_parser'
```
**Chẩn đoán.** Driver import bình thường (vì `spark-submit` tự thêm thư mục script vào đường tìm module), nhưng **Python worker là tiến trình riêng** và không có `/opt/jobs` trong đường đó.

**Cách sửa.** `spark.sparkContext.addPyFile(...)` cho cả `boq_parser.py`, `rulebook_cn.py`, `paths.py` — gửi kèm mã nguồn tới worker.

**Bài học.** *Trong xử lý phân tán, "máy tôi chạy được" phải đọc là "driver của tôi chạy được".* Ẩn dụ: phát bản vẽ cho kỹ sư trưởng mà quên phát cho tổ đội ngoài công trường.

### B13 — Nhị phân có trong image nhưng không có trong `PATH` ⭐

**Triệu chứng.**
```
OCI runtime exec failed: exec: "spark-submit": executable file not found in $PATH
```
**Chẩn đoán.** `docker exec lh-spark env` → `PATH=/opt/java/openjdk/bin:/usr/local/sbin:…` — **không** gồm `/opt/spark/bin`, trong khi file tồn tại đầy đủ (`-rwxr-xr-x … /opt/spark/bin/spark-submit`). Nguyên do phụ: `command: tail -f /dev/null` chạy thẳng, bỏ qua entrypoint vốn là nơi thiết lập môi trường Spark.

**Cách sửa.** Gọi đường dẫn đầy đủ, sau đó khai báo `PATH` trong compose cho gọn.

**Bài học.** *Khi lệnh "không tìm thấy", hãy hỏi "file có không?" tách khỏi "PATH có không?" — hai câu hỏi khác nhau.*

### B14 — Bẫy tự tạo: suýt "sửa" một thứ vốn đang đúng ⭐⭐

**Triệu chứng.** `published_at = 22:21:54` trong khi log Spark ghi `15:22:01` — lệch đúng 7 tiếng, rất giống lỗi cộng dồn múi giờ hai lần.

**Chẩn đoán trước khi sửa.**
```
Gio Windows (host):   2026-07-20 22:25:53 +07:00
Gio container spark:  UTC: 2026-07-20 15:25:53   LOCAL: 15:25:53 UTC
```
⇒ container chạy UTC, `22:25 = 15:25 + 7` ⇒ **quy đổi đúng**. Không có lỗi nào cả; log Spark in theo giờ container (UTC) nên trông "lệch".

**Cách sửa.** Không sửa gì. Ghi nhận đây là bằng chứng cho ca *"xử lý ngày UTC → giờ VN"* mà đề §6.2 nêu đích danh.

**Bài học.** *Một tín hiệu trông giống lỗi quen thuộc có thể có nguyên nhân hoàn toàn khác. Đo trước, sửa sau — "sửa" nhầm một thứ đang đúng là cách nhanh nhất để tạo ra lỗi thật.*

---

### B15 — Docker "publish" cổng nhưng cổng thuộc về tiến trình khác ⭐⭐⭐ (21/07)

**Triệu chứng.** Kết nối DBeaver tới `localhost:5432` → `FATAL: password authentication failed for user "postgres"`, dù mật khẩu gõ đúng bản trong `.env`. Trong khi đó pipeline Spark vẫn chạy bình thường (`GATE PUBLIC: PASS`) với **chính mật khẩu đó**.

**Chẩn đoán — 4 nhịp, mỗi nhịp loại một giả thuyết:**
1. `docker compose ps` báo `0.0.0.0:5432->5432/tcp` ⇒ *trông như* container đã chiếm cổng.
2. Thử đăng nhập từ **trong** container qua `127.0.0.1` → OK. **Nhưng vô nghĩa**: `pg_hba.conf` có dòng `host all all 127.0.0.1/32 trust` ⇒ từ localhost nội bộ *không kiểm mật khẩu*; dòng cuối `host all all all scram-sha-256` mới là luật áp cho kết nối từ ngoài.
3. Mô phỏng đúng đường DBeaver đi (container phụ → `host.docker.internal:5432`, mật khẩu đọc từ `.env`) → **cũng FAIL** ⇒ vấn đề không nằm ở DBeaver.
4. Hỏi thẳng hệ điều hành:
```
Get-NetTCPConnection -LocalPort 5432 -State Listen
  0.0.0.0  5432  PID 6972  →  postgres
Get-Service *postgres*
  postgresql-x64-18  Running  "PostgreSQL Server 18"
```

**Nguyên nhân gốc.** Máy đã cài sẵn **PostgreSQL 18 native trên Windows** (dùng cho việc công ty) và nó giữ cổng 5432 từ trước. Docker **không giành được cổng nhưng cũng KHÔNG báo lỗi** — `docker compose ps` vẫn in nguyên dòng ánh xạ cổng. Vậy nên mọi kết nối từ Windows tới `localhost:5432` đi vào **PostgreSQL 18 của công ty** (mật khẩu khác) chứ không vào container. Spark không hề hấn gì vì nó gọi `postgres:5432` **trong mạng nội bộ Docker**, không đi qua cổng Windows.

**Bằng chứng đối chứng (mạnh nhất):** cổng 8181 của Iceberg REST — trống nên Docker chiếm được — hiện chủ sở hữu là `com.docker.backend`/`wslrelay`. Cùng một cơ chế, hai kết cục khác nhau, chỉ vì một cổng đã có người ngồi.

**Cách sửa.** Đổi cổng publish sang `127.0.0.1:5433:5432` (và `127.0.0.1:8181:8181`). Chọn cách này thay vì tắt PostgreSQL 18 vì đó là dịch vụ phục vụ công việc của chủ đồ án. Nhân tiện xử lý luôn khuyến nghị P2-2 của báo cáo review: trước đó cổng bind `0.0.0.0` tức mở ra **toàn mạng Wi-Fi công ty**. **Không job nào phải sửa** — chúng gọi nhau bằng tên service trong mạng Docker.

**Nghiệm thu:** `Get-NetTCPConnection -LocalPort 5433` → chủ sở hữu `com.docker.backend`; kết nối từ ngoài trả về `AUTH OK | server=16.4 | db=serving` + đủ 5 và 20 dòng. Con số **16.4** (thay vì 18) là bằng chứng đang vào đúng container.

**Bài học.** *"Docker báo đã publish cổng" ≠ "cổng đó thuộc về container".* Chỉ hệ điều hành mới trả lời được ai thực sự nắm cổng. Và bài học phụ quan trọng không kém: **khi hai đường đi cho kết quả trái ngược (Spark OK / DBeaver FAIL), khác biệt nằm ở ĐƯỜNG ĐI chứ không ở thông tin đăng nhập** — phải so hai đường đó khác nhau chỗ nào thay vì nghi ngờ mật khẩu.

---

### B16 — "Nợ ma": cảnh báo trong hồ sơ thuộc về phiên bản đã bị thay ⭐⭐⭐ (21/07)

**Triệu chứng.** Hồ sơ thiết kế mang một dòng cảnh báo rất nặng:
> *"⚠️ GATE 0 (tách bộ môn Earthworks + sửa 90 item cọc gán nhầm Kết cấu thép) + Global City Bill 3 = 388 tỷ sẽ **TÁI CHUẨN** bộ bất biến Σ — 3.487.539.341.531 **KHÔNG còn cố định**, đo lại khi build rồi mới khoá GE."*

Trong khi đó toàn bộ pipeline vừa dựng **lấy chính con số đó làm chuẩn vàng** và mọi gate đều PASS. Đọc tài liệu thì như thể cả công trình đang xây trên một cột mốc sắp bị dịch — nếu đúng vậy thì phải sinh lại toàn bộ `answers/`, và làm sau khi có DAG sẽ tốn gấp đôi.

**Chẩn đoán — không đọc thêm tài liệu, truy thẳng vào dữ liệu (3 truy vấn):**

① *"90 item cọc gán nhầm Kết cấu thép"* → đếm item `T1='SS'` mà mô tả có "cọc"/"pile" hoặc `category_raw='PILING'`:
```
(rỗng — 0 dòng)
```
Cọc hiện nằm đúng chỗ:
```
ST · PIL · PILE  → Kết cấu / Móng   277 item · 155,9 tỷ
ST · FND · PILE  → Kết cấu / Móng    38 item ·  16,9 tỷ
```

② *"tách bộ môn Earthworks"* → đào đất hiện ở:
```
ST · FND · EART  → Kết cấu / Móng   263 item ·  80,3 tỷ
```

③ *"Global City Bill 3 = 388 tỷ"* → tổng theo Bill của dự án đó:
```
Bill 3 - Structure   90 item · 388,2 tỷ   ✔ khớp
```

**Nguyên nhân gốc.** Cảnh báo đó **viết cho hệ mã CŨ v3.1.0** (bộ facet `disc/loc/comp/mat`), nơi rulebook thời ấy có lỗi gán cọc sang "Kết cấu thép". Khi dự án chuyển sang **bộ mã Code-New CN-1.0.0**, cả ba vấn đề đã được xử lý ngay từ khâu thiết kế:
- cọc → `T1=ST`, `T4∈{PIL,FND}` — lỗi cũ **không thể tái phát** vì luật mới gán theo cấu kiện;
- đào đắp → **quyết định lại có chủ đích**: *"đào đắp GIỮ trong ô Móng (Móng = T4∈{FND,PIL})"* — tức Code-New **không** tách bộ môn Earthworks riêng như GATE 0 đề xuất, mà chọn phương án khác và đã chốt;
- Global City Bill 3 → 388,2 tỷ đã đúng sẵn trong dữ liệu.

⇒ Σ **không cần tái chuẩn**. Dòng cảnh báo là **"nợ ma"** — một khoản nợ đã trả từ lâu nhưng biên lai chưa được ghi vào sổ.

**Cách xử lý.** Không sửa dòng code nào. Chủ đồ án xác nhận (21/07): **Σ = 3.487.539.341.531 là chuẩn**. Ghi quyết định + 3 bằng chứng truy vấn vào nhật ký để lần sau không ai phải nghi ngờ lại.

**Bài học.** *Cảnh báo trong tài liệu có "tuổi thọ" gắn với phiên bản hệ thống mà nó được viết cho.* Khi dự án thay hệ (ở đây: v3.1.0 → Code-New), phải rà lại từng cảnh báo cũ: cái nào đã hết hiệu lực, cái nào còn. Nếu bỏ qua, "nợ ma" nằm im trong hồ sơ và có hai hậu quả đều tệ — hoặc cả nhóm mất tự tin vào nền móng của chính mình, hoặc đi làm lại một việc đã xong. **Phán quyết phải dựa trên dữ liệu thật, không dựa trên trí nhớ của tài liệu.**

**Câu trả lời sẵn cho vấn đáp.** Nếu giám khảo đọc spec rồi hỏi *"tài liệu ghi sẽ tái chuẩn Σ, sao số không đổi?"* → trả lời bằng đúng 3 truy vấn trên: 0 item cọc sai mã · đào đắp nằm trong Móng theo quyết định đã chốt · Bill 3 = 388,2 tỷ. Đây là ví dụ tốt cho thấy nhóm **kiểm chứng tài liệu bằng dữ liệu**, chứ không tin tài liệu một cách máy móc.

---

### Ba điều rút ra xuyên suốt (dùng mở/kết phần bảo vệ)

1. **Bẫy nguy hiểm nhất là bẫy không làm chương trình dừng.** B1–B5 đều không gây lỗi, chỉ làm số sai; toàn bộ chúng bị bắt bởi **gate đối soát**, không phải bởi việc đọc lại code. Đây là lý do dự án đặt gate ở cuối **mỗi** giai đoạn thay vì kiểm một lần ở cuối.
2. **Phải nghi ngờ thước đo ngang với nghi ngờ sản phẩm** (B3, B14). Hai lần gate báo đỏ mà lỗi nằm ở người kiểm chứ không ở dữ liệu.
3. **Nghiệm thu bằng hai đường độc lập** là kỹ thuật rẻ nhất và hiệu quả nhất: hai chế độ đọc file (B1), hash rồi so từng ô (B5), ghi bằng Spark rồi đọc ngược qua PostgreSQL (GĐ5). Một đường tự nói mình đúng thì không có giá trị chứng minh.

4. **Trạng thái "xanh/FINISHED" ở tầng này không chứng minh thành công ở tầng khác** (GĐ6, B18). "FINISHED" trên Spark Master chỉ nghĩa driver ngắt kết nối — kill hay xong đều thế. Sự thật nằm ở **log task + dữ liệu**, không ở đèn báo UI.

---

## 13. Biên bản GĐ6 — Đưa pipeline lên HẠ TẦNG LỚP + Airflow (24/07)

**Mục tiêu.** Đề bài **bắt buộc chạy trên cụm/hạ tầng lớp**. Đích ban đầu: điều phối bằng **Airflow lớp** (`192.168.26.5`), tính bằng **Spark lớp** (`192.168.26.9`), sổ kho Iceberg + serving trên **Postgres lớp** (`192.168.26.4`), dữ liệu trên **MinIO lớp** (`192.168.26.7`).

### 13.1 Ba hướng đã thử — và vì sao chỉ hướng cuối chạy được

**Hướng A — submit lên cụm Spark qua Airflow (kiểu nhóm tender02).** Đã dựng đầy đủ: `SparkSubmitOperator`, đóng gói env 578M (conda-pack), JDBC catalog trên Postgres lớp (schema cô lập `tender01_cat`), ghim `spark.driver.host=192.168.26.5` + cổng cố định như tender02. → **TREO** vô hạn ở `Initial job has not accepted any resources` (chi tiết **B17**). Executor ở worker `.26.9` **không gọi ngược được** về driver ở host Airflow `.26.5` — lỗi *timed out*, và đổi cổng `37003/4 → 37001/2` (đúng cổng tender02) **vẫn timeout** → khẳng định không phải do cổng cụ thể.

**Bước kiểm chứng quyết định (B18).** Trước khi bỏ hướng cụm, có nghi vấn *"tender02 làm được thì mình cũng phải làm được"*. Đọc **log task THẬT** của tender02 → **họ cũng treo y hệt**: 238 lần `no resources` → `Process timed out` → `Sending kill signal` → **`Task failed with exception`**. Các DAG bronze/silver/gold của họ **không có log** (chưa từng chạy qua Airflow). 18 bảng Iceberg của họ đến từ **chạy tay ngoài Airflow**. ⟹ **Airflow → cụm Spark là ngõ cụt cho MỌI nhóm**, không riêng mình.

**Hướng B — mô hình nhóm constr02.** Đọc DAG constr02 (đang xanh mượt nhiều lần): họ dùng **`BashOperator` chạy `python script.py`** với `SparkSession.master("local[*]")` **ngay trên host Airflow** — **không đụng cụm `.26.9`**, nên **không có reverse-conn để mà treo**. Đây là cách **DUY NHẤT** chạy được pipeline qua Airflow ở lớp này.

**Quyết định (hướng đã chọn).** Đi **`local[*]` trên host Airflow** như constr02, nhưng **giữ trọn điểm mạnh của mình**: Iceberg + JDBC catalog + engine gán mã v1.1 + Great Expectations + Σ chuẩn (constr02 chỉ ghi **Parquet trần**, không catalog, không GE). Thêm thiết kế **2 chế độ** qua biến `SPARK_MASTER`: hiện chạy `local[*]`; **ngày IT sửa reverse-conn, đổi 1 biến → chạy trên cụm** (DAG `SparkSubmitOperator` + gói env 578M đã dựng sẵn, để chờ).

### 13.2 Các mảnh ghép để "đổi nơi chạy mà Σ không lệch"

| Vấn đề (thực tế từ hạ tầng lớp) | Cách xử | Bẫy |
|---|---|---|
| Sổ kho Iceberg buộc dùng chung `publish_db` với nhóm khác (không tạo được database riêng: `superset` có `rolcreatedb=false`) | Schema cô lập `tender01_cat` + **tự tạo sẵn** 2 bảng catalog (`CREATE TABLE ... LIKE public.iceberg_tables INCLUDING ALL`) | B19 |
| Host lớp lệch thư viện (pandas 3.0.3 / numpy 2.4.6 / **thiếu** great_expectations) so với bản chuẩn (pandas 2.0.3 / numpy 1.26.4 / GE 0.18.22) | Đóng gói **env riêng conda-pack 578M** (tự chứa cả Python 3.10) + ship; verify chạy relocatable **không cần** `conda-unpack` | B21 |
| `local[*]` vẫn spawn Python worker theo `python3` của host (3.12) | Ghim `PYSPARK_PYTHON` + `PYSPARK_DRIVER_PYTHON` = env đóng gói | B20 |
| Đường dẫn `/opt/...` hardcode trong job | env-driven `RAW_DIR/RULES_DIR/GE_OUT/PUBLISH_*` + `addPyFile` theo `__file__` | B22 |
| Đăng nhập | 2 Airflow Connection: `tender01_postgres` + `tender01_minio` (creds của mình, không mượn của lớp) | — |

### 13.3 Kết quả — full medallion chạy trọn trên hạ tầng lớp

- **DAG `tender01_local`** (8 task): `bronze → silver → silver_project → ge_silver → gold → ge_gold → publish → ge_public` — **8/8 XANH**, 9 phút 56 giây.
- **15 bảng Iceberg** trong `tender01_cat` (2 bronze · 2 silver · 11 gold), dữ liệu MinIO lớp `s3://tender01/cls`.
- **Σ = 3.487.539.341.531 đúng từng đồng** · 10.458 dòng · 8.024 có giá · 2.434 NULL.
- **3 cổng GE PASS 48/48** (silver 25 · gold 14 · public 9).
- **Publish** vào `de_tender_01` (Postgres lớp): `p_agg_project` (5 dòng) + `p_agg_proj_wg` (20 dòng).
- **Supabase** (DAG riêng `tender01_supabase`, đọc `de_tender_01` → Supabase, kiểm đối chiếu từng ô): **GATE SUPABASE PASS**, siết quyền `anon` chỉ-đọc + bật RLS. Tách DAG riêng để pipeline chính không phụ thuộc mạng ngoài.

### 13.4 Kiến trúc chốt (cho slide)

```
SharePoint ─(landing)→ data/raw (Excel nguồn)
     │
     ▼   Airflow lớp (BashOperator)  ·  Spark local[*] trên host  ·  ENV ĐÓNG GÓI (Python 3.10 + libs chuẩn)
 Bronze → Silver → Silver_project → GE → Gold → GE → Publish → GE
     │  (Iceberg, JDBC catalog tender01_cat)         │
     ▼                                                ▼
 MinIO lớp  s3://tender01/cls              Postgres lớp  de_tender_01 ──→ Supabase (bản sao, anon read)
```

Điểm nhấn khi bảo vệ: **toàn bộ tính toán + kiểm chất lượng chạy trên hạ tầng lớp**; **thiết kế 2-mode** (`SPARK_MASTER`) cho thấy nhóm hiểu rõ *vì sao* cụm chưa dùng được (reverse-conn) chứ không né tránh — kèm bằng chứng cả nhóm mạnh nhất (tender02) cũng vướng đúng chỗ đó.

### 13.5 🪤 Bẫy mới B17–B22 (nhóm "hạ tầng lớp") — hồ sơ chi tiết

#### B17 — Executor không gọi ngược được về driver trên Airflow lớp (đúng với MỌI nhóm) ⭐⭐⭐

**Triệu chứng.** Task Spark submit lên cụm treo vô hạn; log driver lặp mỗi 15 giây, hàng trăm lần:
```
WARN TaskSchedulerImpl: Initial job has not accepted any resources; check your cluster UI...
```
App LÊN được Spark Master (`app-...`), **được cấp 2 core**, executor báo `RUNNING` — nhưng job không nhúc nhích.

**Chẩn đoán.** Đọc **stderr của executor** trên worker `.26.9`:
```
--driver-url spark://CoarseGrainedScheduler@192.168.26.5:37001
WARN NettyRpcEnv: Connecting to /192.168.26.5:37001 timed out (120000 ms)
```
Executor khởi động, cố **đăng ký ngược** về driver ở `.26.5` → **timeout** (không phải *refused*). Đổi cổng `37003/4 → 37001/2` (cổng tender02) **vẫn timeout** → không phải cổng cụ thể. Test từ ngoài: `.26.5:8080` (Airflow) tới được, nhưng `.26.5:4040/37001/37002` (cổng động của driver) **đều timeout**.

**Nguyên nhân gốc.** Airflow lớp submit **client-mode**: driver nằm trên host Airflow `.26.5`; Spark standalone bắt executor (ở worker `.26.9`) **kết nối ngược** về driver. Hạ tầng lớp **không mở đường ngược** đó (driver chạy trong ngữ cảnh không lộ cổng động ra host, tường lửa thả gói → *timed out*). Standalone + PySpark **không hỗ trợ cluster deploy-mode** để né (driver chạy trên worker).

**Cách sửa.** **Không** đi hướng cụm-qua-Airflow (ngõ cụt cho mọi nhóm — xem B18). Chuyển sang **Spark `local[*]` trên host** (constr02). Giữ thiết kế 2-mode qua `SPARK_MASTER` để bật cụm ngay khi IT mở reverse-conn.

**Bài học.** "Submit lên cụm qua Airflow" nghe hợp lý nhưng **phụ thuộc một đường mạng (reverse-conn)** mà hạ tầng lớp không mở. Phải kiểm bằng **bằng chứng thô (stderr executor)**, không tin cấu hình "trông đúng". Và: *lỗi timed-out (khác refused) là dấu hiệu tường lửa thả gói, không phải cổng đóng.*

#### B18 — "FINISHED" trên Spark Master không có nghĩa THÀNH CÔNG ⭐⭐⭐

**Triệu chứng.** Spark Master UI hiện app của tender02 trạng thái **`FINISHED`**; trong catalog có **18 bảng Iceberg** + parquet thật của họ. ⟹ tưởng họ **đã chạy Airflow→cụm thành công**, và mình *phải* làm được như họ (áp lực đi tiếp một hướng đã hỏng).

**Chẩn đoán.** Nghi ngờ (chủ đồ án gợi ý: *"hay họ ép dừng rồi mark Success?"*). Đọc **log task Airflow thật** của tender02: 238 lần `no resources`, kết thúc `Process timed out → Sending kill signal to spark-submit → Task failed with exception`. App `FINISHED` có **thời lượng 60 phút** = đúng bằng timeout. Các DAG bronze/silver/gold của họ **không có thư mục log** (chưa từng chạy qua Airflow).

**Nguyên nhân gốc.** `FINISHED` ở Spark **standalone master** chỉ nghĩa **driver ngắt kết nối** — thành công HAY bị kill do timeout đều hiện `FINISHED`. 18 bảng của họ đến từ **chạy tay `spark-submit` ngoài Airflow**, không phải từ DAG.

**Cách sửa.** Lấy **nguồn sự thật** đúng tầng: trạng thái task Airflow (`Task failed with exception`) + dữ liệu, thay vì đèn báo Spark Master UI. Kết luận dứt điểm: Airflow→cụm hỏng với mọi nhóm → yên tâm chuyển local.

**Bài học.** Một "đèn xanh/FINISHED" ở tầng A không chứng minh thành công ở tầng B. **Nghi ngờ của chủ đồ án đã cứu cả hướng đi** — nếu tin "tender02 làm được" thì đã đổ thêm nhiều giờ vào ngõ cụt.

#### B19 — Sổ kho JDBC bị "lừa" bởi bảng dùng chung trong `publish_db` ⭐⭐

**Triệu chứng.** JDBC catalog báo `ERROR: relation "iceberg_tables" does not exist` **dù đã kết nối Postgres OK**.

**Chẩn đoán.** Iceberg auto-init dò bảng bằng `getMetaData().getTables(schema=null)` → **thấy `public.iceberg_tables` của tender02** (cùng database `publish_db`) → tưởng "đã có" → **không tạo** trong schema `tender01_cat`. Nhưng truy vấn thật chạy theo `search_path=tender01_cat` (đặt qua `?currentSchema=tender01_cat`) → không có bảng → lỗi.

**Nguyên nhân gốc.** Buộc **dùng chung một database** (`publish_db`) giữa các nhóm — user `superset` có `rolcreatedb=false` nên không tạo database riêng được.

**Cách sửa.** Cô lập bằng **schema riêng** `tender01_cat` + **tự tạo sẵn** 2 bảng catalog: `CREATE TABLE tender01_cat.iceberg_tables (LIKE public.iceberg_tables INCLUDING ALL)` (và `iceberg_namespace_properties`). Sau đó smoke PASS, bảng rơi đúng `tender01_cat`, 0 rò rỉ sang `public`.

**Bài học.** Tài nguyên "dùng chung" luôn tiềm ẩn xung đột ngầm; sổ kho chung phải **cô lập bằng schema + tạo sẵn bảng**. Cơ chế auto-init "tiện" của thư viện có thể phản tác dụng trên môi trường chia sẻ.

#### B20 — Lệch phiên bản Python ngay cả ở chế độ `local[*]` ⭐⭐

**Triệu chứng.** Task `local[*]` chết:
```
[PYTHON_VERSION_MISMATCH] Python in worker has different version (3,12) than that in driver 3.10, PySpark cannot run
```

**Chẩn đoán.** Driver = env đóng gói **3.10** (BashOperator gọi `env_unpacked/bin/python`), nhưng **Python worker** (cho `applyInPandas`) mặc định dùng `python3` của host = **3.12**.

**Nguyên nhân gốc.** `local[*]` **vẫn tách tiến trình Python worker** cho UDF; khi `PYSPARK_PYTHON` không đặt, worker theo `python3` hệ thống. (constr02 không dính vì job họ thuần Spark SQL, không đẻ Python worker.)

**Cách sửa.** Đặt `PYSPARK_PYTHON` + `PYSPARK_DRIVER_PYTHON` = env đóng gói → cả hai đầu cùng 3.10.

**Bài học.** *"local" không có nghĩa "một Python duy nhất".* UDF Python luôn spawn worker riêng — phải ghim phiên bản cho worker, kể cả khi không dùng cụm.

#### B21 — Môi trường Python của host lớp lệch stack đã kiểm chứng ⭐⭐ (rủi ro thầm lặng)

**Triệu chứng.** `venv311` trên host Airflow lớp có **pandas 3.0.3 / numpy 2.4.6 / KHÔNG có great_expectations**; worker cụm chạy Python 3.12 — trong khi bản đã cho Σ chuẩn là **pandas 2.0.3 / numpy 1.26.4 / GE 0.18.22 / Python 3.10**.

**Chẩn đoán.** Chạy code của mình bằng thư viện của lớp → **nguy cơ lệch Σ mà KHÔNG báo lỗi** (numpy 2 / pandas 3 đổi hành vi ngầm — nhắc lại đúng loại B11 nhưng ở tầng nguy hiểm hơn: số sai âm thầm).

**Cách sửa.** **Đóng gói env riêng bằng `conda-pack`** (578M, tự chứa cả trình thông dịch Python 3.10) + ship; verify chạy trên **debian trần không cài Python** (relocatable, không cần `conda-unpack`) + đối chiếu `pip list` đúng từng phiên bản **TRƯỚC khi** dùng.

**Bài học.** Không tin môi trường máy đích; **mang theo "thước đo đã hiệu chuẩn" của mình**. Đây là loại rủi ro thầm lặng nguy hiểm nhất — số sai không kèm thông báo lỗi.

#### B22 — Đường dẫn `/opt/...` hardcode không di động sang host ⭐

**Triệu chứng.** Job chạy tốt trong container (mount `/opt/...`) nhưng sẽ hỏng trên host lớp (không có `/opt/data`, `/opt/jobs`, `/opt/expectations`).

**Cách sửa.** env-driven: `RAW_DIR` (bronze), `GE_OUT` (ge_runner), `PUBLISH_JDBC_URL/USER/PASSWORD` (publish + ge_public), `RULES_DIR` (đã env-driven); `addPyFile` đổi từ `"/opt/jobs/..."` sang `os.path.join(os.path.dirname(os.path.abspath(__file__)), ...)`. **Giữ mặc định `/opt/...`** để lh-spark/compose vẫn chạy như cũ (không phá đường cũ).

**Bài học.** Mọi **đường dẫn tuyệt đối gắn với một môi trường** là nợ kỹ thuật khi đổi nơi chạy; env-driven + đường-tương-đối-theo-`__file__` là cách rẻ để job "di động" giữa container ↔ host ↔ cụm.

---

*(Cập nhật 24/07: GĐ6 HOÀN THÀNH ở chế độ hạ tầng-lớp/local. Còn lại: Superset dashboard + Trino + đóng gói README. Chế độ cụm để chờ IT mở reverse-conn.)*

---

## 14. Biên bản GĐ6+ — TỰ ĐỘNG HOÁ TRỌN VÒNG ĐỜI (25/07)

Sau khi medallion chạy trọn trên hạ tầng lớp (§13), đợt này biến pipeline từ "chạy tay từng bước" thành **một cú bấm, từ nguồn tới Supabase**, và **tổng quát cho dự án mới**.

### 14.1 Landing tự động (SharePoint → data/raw) — `jobs/landing_graph.py`
- **Trước:** Excel nguồn nằm **tĩnh** trên host (SFTP tay); DAG bắt đầu từ Bronze.
- **Nay:** thêm task **`landing`** ở ĐẦU DAG — kéo BOQ + metadata mới nhất từ SharePoint qua **Microsoft Graph API** (client-credentials).
- **Không cần `msal`:** viết lại lấy token bằng `requests` (1 POST tới `oauth2/v2.0/token`) → chạy ngay trên env đóng gói sẵn.
- **MIRROR:** xoá file trong `data/raw` không còn trên SharePoint → **bỏ file khỏi SharePoint là `data/raw` tự bớt** (nền cho demo 5↔6).
- **An toàn secret:** kiểm soát an toàn **chặn việc chuyển secret Graph (IT cấp) lên host dùng chung** → creds đi qua **Airflow Connection `tender01_graph`** (Airflow mã hoá), không nằm trong file/DAG.

### 14.2 Asset-triggering — 1 cú bấm cho cả chuỗi
- `tender01_local`: task cuối **`public_ready`** (EmptyOperator) **phát Asset `tender01_public_ready`**.
- `tender01_supabase`: đổi `schedule=None` → **`schedule=[Asset("tender01_public_ready")]`** → **tự chạy** sau khi tender01_local xong tầng public.
- ⟹ **Một cú bấm `tender01_local`** = landing → Bronze→Silver→GE→Gold→GE→Publish → (asset) → Supabase. Vẫn **2 DAG rời** nên Supabase mất mạng **không** làm hỏng pipeline chính (chỉ `tender01_supabase` retry).

### 14.3 Tổng quát hoá dự án mới — manifest co giãn 5↔6
- `jobs/projects.py` = **danh mục (manifest)**, mỗi dự án 1 dòng `{label, boq, meta, year}`. Cần thiết vì tên file BOQ và metadata **không liên quan nhau** → chỉ con người ghép được (xem B2).
- **Đăng ký dự án thứ 6 (Mapletree BG2) cố định**; manifest **tự co giãn**: file thứ 6 vắng trên SharePoint → chỉ xử lý 5 (không lỗi, vì Silver duyệt **file THỰC CÓ**); file có → xử lý 6.
- `silver_build`: bỏ Σ "kỳ vọng" hardcode → in **số thực + số dự án** (giữ baseline 5 để tham chiếu) → gọn cho cả 5 lẫn 6.
- **Tự động** cho dự án mới: landing kéo file · Bronze nhặt · Silver gán mã · Gold/Publish. **Cần 1 dòng tay:** ghép BOQ↔metadata + đặt tên (manifest).

### 14.4 Kết quả — test 6 dự án PASS
- Upload 2 file Mapletree BG2 lên SharePoint → bấm `tender01_local` → **10/10 task xanh**, `tender01_supabase` **tự chạy**.
- `de_tender_01.p_agg_project` = **6 dòng** (Mapletree BG2: Công nghiệp/2024, đủ metadata) · **Σ = 4.054.575.826.267 = Σ 5 cũ + Mapletree BG2** (khớp từng đồng) · Supabase 6.
- Chứng minh pipeline **thật sự tổng quát + tự động**: dự án mới trên SharePoint → **1 cú bấm** → tới Supabase, tốn đúng **1 dòng manifest**.

### 14.5 🪤 Bẫy B23 + ghi chú an toàn

#### B23 — Alias múi giờ `Asia/Saigon` vs `Asia/Ho_Chi_Minh` ⭐ (client DBeaver)
**Triệu chứng.** DBeaver nối Postgres lớp báo `FATAL: invalid value for parameter "TimeZone": "Asia/Saigon"`.
**Nguyên nhân gốc.** Windows đặt múi giờ VN → JVM ánh xạ thành **alias cũ `Asia/Saigon`**; server Postgres (tzdata tối giản) chỉ có tên chính tắc `Asia/Ho_Chi_Minh` → từ chối kết nối.
**Cách sửa.** Thêm `-Duser.timezone=Asia/Ho_Chi_Minh` vào **đúng** `dbeaver.ini` (ở `%LOCALAPPDATA%\DBeaver`, **không phải** bản `.bak` mở nhầm), khởi động lại DBeaver.
**Bài học.** Tên định danh có **alias**; hệ này chấp nhận, hệ kia không. Sửa ở **client** (ép tên chính tắc) rẻ hơn đụng server dùng chung.

#### Ghi chú an toàn — secret KHÔNG rải lên host dùng chung
Khi tự động hoá landing, thao tác **chép secret Graph (IT cấp) sang host Airflow dùng chung bị chặn — và đó là đúng**. Bài học: secret của bên thứ ba phải **đi qua kho bí mật có mã hoá** (Airflow Connection), **không** rải thành file/hardcode trên máy nhiều nhóm cùng dùng.

---

*(Cập nhật 25/07: Pipeline lớp **TỰ ĐỘNG TRỌN VÒNG** — landing SharePoint → medallion → GE → publish `de_tender_01` → Supabase, **1 cú bấm**; **tổng quát dự án mới** (test 6 dự án PASS). Còn lại: Superset dashboard (đồng nghiệp đã dựng HUB) + đóng gói README. Chế độ cụm chờ IT mở reverse-conn.)*
