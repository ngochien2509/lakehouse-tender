---
name: aps-bim-superset
description: Giao thức đầy đủ liên kết 2 chiều APS BIM Viewer (Autodesk, input IFC) ↔ Superset 6.1 ↔ Supabase trong HUB (d:\59.DE01-BTL) — pipeline upload/dịch SVF2, trích element + mã NTC, mapping đầu mục đơn giá ↔ T1/T4, bus BimFilter, observeDataMask, postMessage ntc-bim-view3d, tooltip/menu "Xem 3D" trong plugin minibars, auto-height embed. Dùng khi thêm model IFC mới, sửa mapping NTC, mở rộng tương tác viewer↔dashboard, hoặc debug luồng 3D-đơn giá. SHIPPED 2026-07-24.
---

# aps-bim-superset — BIM 3D ↔ Superset ↔ Supabase (HUB)

Hệ đã SHIPPED 2026-07-24 (commit `6c5f2b7`), **first-mover** — không có OSS nào làm
BIM viewer ↔ Superset trước đó. Pattern gốc mô phỏng: Speckle PowerBI visual
(1 join key mỗi row + viz tham gia cross-filter của host).

## 0. Dataflow tổng

```
IFC (NTC params) ──upload──► APS OSS bucket ──Model Derivative──► SVF2
   │                                                               │
   │ (aps_extract_elements.py: properties API)                     ▼
   ▼                                                    APS Viewer (tab BIM, HUB :3000)
bim_elements.json (4,634 elem, 15 NTC_Code)                        ▲ │ click elem
   │ [PENDING] → Supabase bim_elements                             │ ▼
   ▼                                              bimBus (BimFilter) ◄──► panel ĐƠN GIÁ
Supabase p_agg_proj_wg ──/api/kpi/4──► HUB ─────────┘   ▲                (data /api/kpi/4)
                                                        │
Superset embed ── observeDataMask (LIVE) ───────────────┤
Superset minibars ── postMessage ntc-bim-view3d ────────┘  (tooltip/menu "Xem 3D")
```

**Khóa join = NTC_Code** ghép từ 5 shared param trên element:
`NTC_BoMon-NTC_Khoi-NTC_ViTri-NTC_CauKien-NTC_VatLieu/CongTac` (vd `ST-ZZZ-BAS-RET-CONC`).
KHÔNG dùng externalId của viewer làm khóa (node lá SVF2 trả path `0/0/0/0/3`,
không phải IFC GlobalId).

## 1. Credentials + hạ tầng

- `backend/.env`: `APS_CLIENT_ID` / `APS_CLIENT_SECRET` / `APS_BUCKET_KEY=ntc-hub-bim-models`
  (gitignore — KHÔNG commit). App type Server-to-Server, 2-legged OAuth.
- Bucket `ntc-hub-bim-models` policy **persistent** (dịch 1 lần xem mãi).
- Chi phí: dịch IFC/RVT = complex job **0.5 Flex token (~1.5 USD)/model/lần**;
  model đổi version → dịch lại. Viewer stream từ cloud Autodesk → cần internet;
  SVF2 KHÔNG tải về self-host được (ToS).

## 2. Thêm model IFC mới (pipeline chuẩn)

```bash
# 1. token (scope data:read data:write data:create bucket:create bucket:read)
curl -s -X POST https://developer.api.autodesk.com/authentication/v2/token \
  -u "$APS_CLIENT_ID:$APS_CLIENT_SECRET" \
  --data-urlencode grant_type=client_credentials \
  --data-urlencode "scope=data:read data:write data:create bucket:create bucket:read"
# 2. signed S3 upload (3 bước):
#    GET  /oss/v2/buckets/{bucket}/objects/{name}.ifc/signeds3upload?parts=1  → urls[0]+uploadKey
#    PUT  file → urls[0]
#    POST /oss/v2/.../signeds3upload {uploadKey}                              → objectId
# 3. URN = base64url(objectId) bỏ '='  → POST /modelderivative/v2/designdata/job
#    body {"input":{"urn":URN},"output":{"formats":[{"type":"svf2","views":["2d","3d"]}]}}
# 4. poll GET /modelderivative/v2/designdata/{URN}/manifest tới status=success (IFC 14MB ≈ 1 phút)
# 5. python scripts/aps_extract_elements.py <objectKey>   # → scripts/out/bim_elements.json
```

Yêu cầu file IFC: export từ Revit BẬT "Export base quantities" + có đủ 5 param NTC_*
(mỗi element thiếu param nào → không ghép được NTC_Code, panel báo "thiếu param").
Viewer tự load model ĐẦU TIÊN trong bucket (`/api/aps/models` → models[0]).

## 3. File map

| Lớp | File | Vai trò |
|---|---|---|
| Backend | `backend/app/routes_aps.py` | `/api/aps/token` (viewables:read, guard HUB Bearer) + `/api/aps/models` (list bucket → URN base64url); cache token theo scope |
| Backend | `backend/scripts/aps_extract_elements.py` | Trích element+NTC qua Model Derivative properties API (KHÔNG cần ifcopenshell; API trả 202 lúc build cache → retry 6s×20) |
| FE | `frontend/src/components/BimViewer.tsx` | Viewer + index NTC + chip "Soi theo đơn giá" + panel Cấu kiện/ĐƠN GIÁ TÍNH TOÁN + listener postMessage |
| FE | `frontend/src/lib/bimBus.ts` | Event bus `BimFilter {label,l1,l2,t1[],t4[],t4Exclude[],code,reset}` |
| FE | `frontend/src/lib/ntcMap.ts` | `wgToNtc(l1,l2)` đầu mục→mã + `ntcToWg(t1,t4)` ngược + `SUPERSET_LABELS` |
| FE | `frontend/src/components/SupersetEmbed.tsx` | embed + `emitDataMasks` + `observeDataMask` → bus + auto-height `getScrollSize()` poll 3s |
| Plugin | `FrontEnd - Superset/plugin-chart-newtecons-barbreaks/src/minibars/Chart.tsx` | tooltip enterable nút "🧊 Xem mô hình 3D" + menu chuột phải 3 mục → postMessage |

## 4. Mapping đầu mục đơn giá ↔ mã NTC (sửa 1 chỗ: `ntcMap.ts`)

- T1: Kết cấu=ST · Kết cấu thép=SS(+ST/SFR) · Hoàn thiện=AR · Nội thất=FF
- T4: Móng=[PIL,FND,PIT,RET] · Dầm sàn=[SLB,DEK] · Cột vách=[COL] · (thép)=[SFR]
  · Tường=[MAS,CWL] · Nền=[FLR] · Trần=[CLG] · "Khác"=t4Exclude các mã đã liệt kê
- Model CC5 thực tế: Framing 1794 SLB · Floors 612 SLB + 324 FND + 2 PIT ·
  Columns 1258 COL · Walls 590 COL + 54 RET.

## 5. Giao thức tương tác (4 đường, cùng đổ về bimBus)

1. **Chip trong card BIM** → `wgToNtc` → `emitBimFilter` (luôn chạy, demo-safe).
2. **Superset dataMask (LIVE, không fork)**: `embedDashboard({dashboardUiConfig:
   {hideTitle:true, emitDataMasks:true}})` → `handle.observeDataMask(cb)` (SDK ≥0.2,
   PR #31331) — quét nhãn `SUPERSET_LABELS` trong JSON dataMask, debounce 300ms.
   Chart thường phải bật cross-filter; plugin custom cần `Behavior.INTERACTIVE_CHART`
   (minibars CHƯA khai — nên mới có đường 3).
3. **postMessage từ plugin minibars**: contract `{type:'ntc-bim-view3d', l1, l2}`
   (l2 rỗng = soi cả bộ môn) hoặc `{type:'ntc-bim-view3d', reset:true}`.
   Host check origin chứa `:8088`. Phát từ tooltip (global `window.__ntcBimView3d`)
   và menu chuột phải.
4. **Click element trong viewer** → đọc props → `ntcToWg` → panel đơn giá (không lọc).

Chiều host → Superset (chưa dùng): permalink flow `POST /api/v1/dashboard/{id}/permalink`
{dataMask} → re-embed `urlParams:{permalink_key}` (reload vài giây); live-push cần patch
~30 dòng `Switchboard.defineMethod('setDataMask')` trong `src/embedded/index.tsx`.

## 6. BẪY ĐÃ GẶP — cấm lặp lại

- **Index NTC phải quét MỌI node instance tree, không chỉ lá** — family instance
  (dầm/cột) giữ param ở node CHA, lá chỉ là "Body" trống → chỉ quét lá = "Dầm sàn
  chỉ ra sàn". `getBulkProperties(allIds, tên NTC…)`.
- **externalId node lá = path `0/0/0/0/3`** (không phải GlobalId) → mọi join dùng NTC_Code.
- **Menu chuột phải trong plugin**: PHẢI `e.stopPropagation()` trong wrapper
  `onContextMenu` (không thì ChartContextMenu Superset "Add cross-filter/Drill by"
  đè mất) + zIndex ≥1100 (antd ~1050) + toạ độ theo `getBoundingClientRect`
  (offsetX của zrender tính theo canvas, sai khi dashboard cuộn) + đóng menu khi
  `wheel`/`scroll` capture.
- **Tooltip có nút bấm**: `tooltip.enterable:true + hideDelay:260`; handler gắn qua
  global `window.__ntcBimView3d` (đăng ký componentDidMount, delete khi unmount).
- **`build-plugin.ps1` DỪNG ở "build-plugin done" — KHÔNG deploy**: phải tự chạy
  `docker compose build` (ALL — `build:` nằm ở service init, build 1 service = no-op)
  + `docker compose up -d superset` + verify `docker image inspect Created` đổi.
- **npm ECONNRESET giữa chừng**: container ss-build còn sống → resume: `docker cp`
  file sửa vào `/app/superset-frontend/plugins/...` → npm install lại (1 phút, cache)
  → `npm run build` → `docker cp` assets ra → deploy. KHÔNG chạy lại script từ đầu.
- **Iframe Superset nuốt scroll**: fix bằng auto-height `handle.getScrollSize()`
  poll 3s → set height container = nội dung × scale (overlay fullscreen giữ
  `autoHeight={false}`).
- **Scroll-spy sidebar với section cao**: IntersectionObserver không bắn khi cuộn
  BÊN TRONG section dài → tính theo scroll position (active = section cuối có
  `getBoundingClientRect().top <= 35% viewport`, rAF-throttle).
- **FlyIn có filter blur**: trả `"none"` khi section đang hiện — giá trị `blur(0px)`
  vẫn tạo containing block phá `position:fixed` con.
- **FastAPI :8000 thuộc Task HUB-AutoStart (elevated)**: kill từ shell thường bị
  Access denied; schtasks /RL HIGHEST cũng denied → `Start-Process powershell -Verb
  RunAs` (user bấm UAC Yes) rồi start lại KHÔNG elevated để lần sau restart dễ.

## 6b. Hiển thị pipeline trên HUB (đồng bộ khi đổi kiến trúc)

Nhánh BIM đã vẽ vào 3 chỗ — đổi kiến trúc thì cập nhật đủ 3:
- `frontend/src/components/DataPipeline.tsx`: node `ifc` (NGUỒN) + `aps` (SERVING·BI),
  cạnh `ifc→aps`, `fastapi→aps` (token), `aps→hub` (stream), `superset→aps`
  (giao thức dataMask + Xem 3D postMessage — bấm node Superset phải sáng APS).
- `frontend/src/app/page.tsx`: đoạn mô tả pipeline (section #pipeline) + `TECH_ORBIT`
  node id 9 "APS BIM 3D".
- `README.md` gốc: banner badge Autodesk APS + sơ đồ kiến trúc + mục điểm nhấn BIM↔BI.

## 7. PENDING / mở rộng

- Đổ `bim_elements.json` + từ điển T1–T4 lên Supabase (`bim_elements`, `bim_code_dict`)
  → dataset Superset chart khối lượng theo NTC_Code (cần service key hoặc MCP).
- Plugin minibars khai `Behavior.INTERACTIVE_CHART` → click trái cross-filter chuẩn.
- Chiều viewer → Superset: nút "Áp vào dashboard" (permalink flow §5).
- Model mới chỉ cần chạy §2 — viewer/panel/mapping tự ăn theo (miễn đủ param NTC).