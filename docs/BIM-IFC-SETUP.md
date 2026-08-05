# 🧊 Clone về máy & cấu hình mô hình BIM (IFC)

Hướng dẫn riêng cho phần **BIM 3D**: clone repo → cấu hình APS → đưa model IFC
lên viewer. (Cấu hình full hệ HUB: [SETUP-E2E.md](SETUP-E2E.md).)

## 1. Clone repo (đã có sẵn file IFC nguồn)

```powershell
git clone https://github.com/Long0308/hub-tra-cuu-don-gia-dau-thau.git
cd hub-tra-cuu-don-gia-dau-thau
```

File model **`3DMODEL/CC5-SLCC-S-COMBINE.ifc` (13.6 MB)** nằm SẴN trong repo — clone
là có. (Bản đã dịch SVF2 trên cloud Autodesk KHÔNG theo repo — mỗi máy tự dịch lại
bằng tài khoản APS của mình, vì bản dịch gắn với bucket/credential riêng.)

## 2. Tạo app APS + điền credential

1. https://aps.autodesk.com → **Applications → Create App** → loại **Server-to-Server**.
   Bật API **Data Management** + **Model Derivative**. Lấy **Client ID** + **Client Secret**.
2. Điền vào `backend/.env` (copy từ `.env.example` nếu chưa có):

```ini
APS_CLIENT_ID=<client id của bạn>
APS_CLIENT_SECRET=<client secret của bạn>
APS_BUCKET_KEY=ntc-hub-bim-models      # đổi tên nếu bucket đã bị người khác chiếm (unique toàn APS)
```

> `.env` KHÔNG lên git (gitignore) — mỗi người điền credential riêng.

## 3. Upload + dịch IFC — 1 LỆNH

```powershell
cd backend
pip install -r requirements.txt          # nếu chưa
python scripts/aps_upload.py             # mặc định model CC5 trong 3DMODEL/
```

Script tự làm: tạo bucket (persistent, idempotent) → upload signed-S3 → job **SVF2**
(0.5 Flex token ≈ 1.5 USD) → poll manifest tới `success` (~1 phút cho IFC 14MB).

Model khác:
```powershell
python scripts/aps_upload.py "D:\duong-dan\ModelKhac.ifc"
```

## 4. (Tuỳ chọn) Trích element + mã NTC để đối chiếu join đơn giá

```powershell
python scripts/aps_extract_elements.py CC5-SLCC-S-COMBINE.ifc
# → scripts/out/bim_elements.json  (guid, category, NTC_BoMon..VatLieu, ntc_code)
```

## 5. Xem trên HUB

Chạy HUB (`.\start-hub.ps1` hoặc `npm run dev` trong `frontend`) → đăng nhập →
tab **"Mô hình BIM 3D"**. Viewer tự load model ĐẦU TIÊN trong bucket.

- Click cấu kiện → mã NTC (BoMon-Khoi-ViTri-CauKien-VatLieu) + đơn giá tính toán.
- Chip **"Soi theo đơn giá"** → isolate nhóm cấu kiện (Móng/Dầm sàn/Cột vách…).
- Nút **Mở rộng** (fullscreen) / **Thu gọn** ở góc phải card.

## Yêu cầu file IFC (khi thay model của bạn)

Export IFC từ Revit cần:
- **BẬT "Export base quantities"** (có khối lượng QTO).
- Đủ 5 shared param trên cấu kiện: `NTC_BoMon`, `NTC_Khoi`, `NTC_ViTri`,
  `NTC_CauKien`, `NTC_VatLieu/CongTac` → ghép `NTC_Code` = khóa join bảng đơn giá.
  Element thiếu param nào → panel báo "thiếu param — không ghép được".

## Sự cố thường gặp

| Triệu chứng | Nguyên nhân / cách xử |
|---|---|
| Viewer trắng, không thấy model | Máy client KHÔNG có internet (APS stream SVF2 từ cloud Autodesk, không qua LAN) |
| `Thiếu APS_CLIENT_ID/SECRET` | Chưa điền `backend/.env` |
| Bucket 409 khi đổi tên | bucketKey unique toàn APS — đổi `APS_BUCKET_KEY` tên khác |
| `Model chưa dịch xong` trong viewer | manifest chưa `success` — chạy lại `aps_upload.py` (poll tới xong) |
| Click cấu kiện không ra đơn giá | Thiếu param NTC hoặc chưa có dữ liệu đơn giá cho đầu mục đó trên Supabase |

Chi tiết kiến trúc APS: [ARCHITECTURE-APS-SUPERSET.md](ARCHITECTURE-APS-SUPERSET.md) §A.
Giao thức BIM ↔ Superset: [.claude/skills/aps-bim-superset](../.claude/skills/aps-bim-superset/SKILL.md).
