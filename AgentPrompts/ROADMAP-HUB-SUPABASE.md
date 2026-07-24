# ROADMAP — HUB Tra cứu Đơn giá × Supabase (chuyển thể từ playbook BurgerLab)

> Phân tích 2026-07-23. Giữ nguyên **kỷ luật stage-gate + approval trước khi tiêu tài nguyên**
> của BurgerLab, nhưng đổi "tài sản lõi": BurgerLab = media Higgsfield; đề tài này = **dữ liệu
> 4 KPI từ tầng publish Supabase**. Media chỉ là gia vị (optional).

## Nguyên tắc rút ra từ prompt BurgerLab (áp dụng nguyên vẹn)

1. **Plan-before-spend** — mọi kế hoạch nằm trong file trước khi tiêu credit/công build.
2. **Skill/contract = source of truth** — không làm gì trái file kế hoạch đã duyệt.
3. **Approval gate giữa các phase** — không tự ý nhảy phase.
4. **Đường dẫn + tên file cố định** — sinh ra ở đâu lưu ngay ở đó.
5. **Reference-chaining** — output phase trước là input bắt buộc của phase sau (hero → exploded → video ⇔ contract → views → API → UI).
6. **Hậu kỳ kỹ thuật có chủ đích** — BurgerLab re-encode all-keyframe H.264; ta có tương đương: `truncate=true` khi publish + `v_kpi_gate` PASS.
7. **Build sau cùng, verify dev + production build** trước khi coi là xong.

## Khác biệt cốt lõi (KHÔNG bê nguyên)

| BurgerLab | Đề tài HUB × Supabase | Lý do |
|---|---|---|
| Video scroll-scrub là trải nghiệm chính | ❌ KHÔNG scroll-scrub dashboard | Dashboard cần đọc số ngay; scroll-hijack phá usability tra cứu |
| Vite + React + GSAP + Lenis | **Next.js + Tailwind + Framer Motion** (đã khóa trong SYSTEM-PROMPT-FRONTEND) | Stack đã lock; GSAP/Lenis CHỈ cân nhắc nếu làm thêm trang landing giới thiệu riêng |
| Asset = 7 ảnh + 1 video | Asset = 2 bảng publish + **5 view `v_kpi*`** + (optional) 1 hero image + 1 ambient loop | Sản phẩm chấm điểm là 4 thành phần dashboard |
| Approval = duyệt ảnh bằng mắt | Approval = **`v_kpi_gate` PASS 7/7** (máy kiểm được) | Gate dữ liệu khách quan hơn gate thẩm mỹ |
| Credit Higgsfield | Credit Higgsfield (ít) + **công chạy pipeline Spark** | Chạy pipeline tốn thời gian — cũng là "credit" |

## LỘ TRÌNH 6 GATE

### GATE 0 — Nguồn sự thật ✅ ĐÃ XONG
`AgentPrompts/{SYSTEM-PROMPT-FRONTEND,SYSTEM-PROMPT-BACKEND,ORCHESTRATOR,DATA-CONTRACT-DASHBOARD}.md`,
`sql/kpi_views.sql`, `design-system/MASTER.md` + `pages/hub-dashboard.md`,
skill `superset-echarts-components`, Superset 6.1 + MCP + embedding đã chạy.

### GATE 1 — Workspace & planning files (tương đương "Create Project Workspace")
Tạo KHUNG, chưa code, chưa generate:
```
frontend/            # Next.js (chưa init — chỉ khi qua GATE 4)
backend/             # FastAPI (chưa init — chỉ khi qua GATE 4)
copy/website-brief.md    # brief HUB: 4 thành phần, tone, đối tượng dùng
copy/media-plan.md       # (optional) 2 asset Higgsfield: hero-visual.png + ambient-loop.mp4
copy/image-prompts.md    # (optional) prompt ảnh — VIẾT TRƯỚC, generate SAU khi duyệt
assets/images | assets/videos   # nơi nhận media nếu dùng Higgsfield
```
✋ **Approval**: user duyệt brief + media-plan → mới sang GATE 2.

### GATE 2 — DATA READY (thay cho "Generate Images") — TÀI SẢN LÕI
Thứ tự bắt buộc (reference-chaining):
1. Điền `.env` lakehouse-tender (từ `.env.example`: MinIO/Graph/Trino/Supabase pass).
2. Chạy pipeline: bronze → silver → gold → `publish_public.py` (⚠️ nhóm data quyết định patch
   `.option("truncate","true")` TRƯỚC khi có view — xem DATA-CONTRACT §4.1).
3. `sync_supabase.py` → Supabase là bản sao y, RLS anon read-only.
4. Áp `AgentPrompts/sql/kpi_views.sql` lên `serving` VÀ Supabase.
5. **Gate máy**: `SELECT * FROM v_kpi_gate;` → 7/7 `passed=true`.
✋ **Approval**: dán kết quả gate cho user duyệt → mới build web. KHÔNG build UI trên data chưa PASS
(tương đương "không build website trước khi media plan tồn tại").

### GATE 3 — (OPTIONAL) Media Higgsfield — tương đương Image/Video phase
Chỉ 2 asset, có approval riêng TRƯỚC khi tiêu credit (MCP `higgsfield` đã khai trong `.mcp.json`):
- `assets/images/hero-visual.png` — 1 ảnh hero abstract (công trường/blueprint dark amber
  theo tokens MASTER.md) cho đầu trang. KHÔNG bake text/logo thật.
- `assets/videos/ambient-loop.mp4` — loop 8–12s **ambient autoplay mờ ở hero**, KHÔNG scrub.
Quy tắc BurgerLab giữ nguyên: prompt viết vào `copy/image-prompts.md` trước; generate đúng số
lượng duyệt; lưu ngay đúng path; không sinh thêm biến thể.
Bỏ qua gate này hoàn toàn được — dashboard không phụ thuộc media.
Ngoài 2 asset tĩnh, GATE 4 sẽ build thêm **Media Studio** (tạo ảnh/video từ số liệu KPI ngay
trong web, prompt data-driven, user confirm mới tiêu credit) — spec: `MEDIA-STUDIO-SPEC.md`.

### GATE 4 — Build (tương đương "Build the Website") — chạy 2 agent theo ORCHESTRATOR.md
- **Backend trước** (SYSTEM-PROMPT-BACKEND): FastAPI `/api/kpi/1..4` đọc `v_kpi*`,
  `/api/superset/guest-token`, `/api/health` đọc `v_kpi_gate` + `published_at`.
  Nhánh nhẹ cho đồ án: frontend đọc THẲNG view qua `supabase-js` + anon key (RLS đã khóa đọc) —
  chấp nhận được ở GATE 4-lite, nhưng mất cache/degrade; mặc định vẫn đi qua FastAPI.
- **Frontend sau** (SYSTEM-PROMPT-FRONTEND): bento 4 thành phần theo
  `design-system/pages/hub-dashboard.md` + Superset embed + ECharts theo skill
  `superset-echarts-components`. Motion = Framer Motion (stagger, count-up) — không Lenis.
✋ **Approval**: demo dev server cho user trước khi polish.

### GATE 5 — Verification checklist (chuyển thể)
- [ ] `v_kpi_gate` 7/7 PASS trên cả `serving` lẫn Supabase
- [ ] 4 thành phần ①②③④ LUÔN render — kể cả data rỗng (scaffold 0/NULL, không ẩn card)
- [ ] Số liệu UI khớp SQL chạy tay (spot-check 3 giá trị mỗi KPI)
- [ ] Superset embed hiện dashboard "Tra cứu đơn giá đấu thầu", filter sync
- [ ] `published_at` hiển thị; >24h → badge warning
- [ ] Không secret nào lộ ra client (chỉ anon key nếu dùng nhánh lite)
- [ ] Contrast/light-dark/responsive theo checklist ui-ux-pro-max
- [ ] `next build` + backend pytest PASS
- [ ] (nếu dùng media) không text/logo bake trong ảnh/video

## Prompt sẵn dùng cho từng gate (tương đương các "approval prompt" BurgerLab)

**Mở GATE 1:** "Đọc `AgentPrompts/ROADMAP-HUB-SUPABASE.md`. Thực hiện đúng GATE 1: tạo khung thư mục
+ copy/website-brief.md + copy/media-plan.md. KHÔNG init app, KHÔNG generate media, KHÔNG chạy
pipeline. Xong tóm tắt và chờ duyệt."

**Mở GATE 2:** "Planning đã duyệt. Thực hiện GATE 2 theo roadmap: hướng dẫn/chạy pipeline lakehouse
đến publish + sync Supabase, áp `sql/kpi_views.sql` cả 2 nơi, chạy `SELECT * FROM v_kpi_gate` và
báo cáo 7 check. KHÔNG build web. Chờ duyệt."

**Mở GATE 3 (optional):** "Data gate PASS. Generate ĐÚNG 2 asset trong copy/media-plan.md bằng
Higgsfield MCP (ảnh trước, video sau, dùng ảnh làm reference), lưu đúng path, không biến thể thừa.
Báo cáo file và chờ duyệt."

**Mở GATE 4:** "Assets/data đã duyệt. Build theo ORCHESTRATOR.md: backend FastAPI trước (hợp đồng
API trong SYSTEM-PROMPT-BACKEND), frontend Next.js sau (SYSTEM-PROMPT-FRONTEND + design-system).
Chạy dev server, demo, rồi chờ duyệt trước khi polish."

**Đóng dự án:** "Chạy toàn bộ GATE 5 checklist, fix mục fail, chạy production build, viết
usage notes vào README."
