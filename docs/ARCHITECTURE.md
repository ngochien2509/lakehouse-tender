# Kiến trúc tổng quan — Lakehouse Tender (BOQ đấu thầu → medallion → HUB đơn giá)

> Tài liệu kiến trúc kỹ thuật · dự án `lakehouse-tender` · phục vụ báo cáo đồ án + bàn giao vận hành
> Hiện trạng lấy mốc: lakehouse lớp giữ **5 dự án** · Σ amount = **3.487.539.341.531 VND** · **10.458** dòng silver / **8.024** có giá / **2.434** NULL · GE **48/48 PASS**.
> Mọi luận điểm dẫn chứng theo `file:line` trong repo (kiểm read-only, không chạy pipeline).

---

## 1. Giới thiệu & mục tiêu

### Bài toán

Doanh nghiệp có nhiều bộ **BOQ (Bill of Quantities)** đấu thầu — mỗi dự án một file Excel với cấu trúc sheet/cột khác nhau, cùng một file **metadata dự án** (loại hình, vùng, diện tích CFA/NSA/GFA…) đặt tên rời rạc. Mục tiêu là biến kho Excel không chuẩn hoá này thành một **lakehouse medallion** có thể truy vấn được, gán mã phân loại kỹ thuật thống nhất (bộ mã **CodeNew**), tổng hợp đơn giá theo m² và trình bày trên một **HUB tra cứu đơn giá đấu thầu** cho đồng nghiệp.

### Ràng buộc đề bài

- **Kiến trúc medallion bắt buộc**: bronze → silver → gold → public, trên bảng **Apache Iceberg** (`jobs/spark_session.py:12,16`).
- **Chạy trên hạ tầng lớp** do IT cấp (Airflow / Spark cluster / Postgres / MinIO / Trino trên dải `192.168.26.x`) — không phải máy dev cá nhân (`Nhat_ky_dung_that_lakehouse.md:671`).
- **Bất biến số học phải bảo toàn**: Σ chi phí và số dòng không được đổi qua các tầng; đối soát đề 6.6 "Σ chi phí nhóm = Σ fact" (`jobs/ge_runner.py:144-148`).
- **Chất lượng phải có gate cứng**: dữ liệu sai không được publish (`jobs/ge_runner.py:185`).

### Nguyên tắc thiết kế xuyên suốt

1. **Idempotent** — mọi bảng ghi `createOrReplace`/`overwrite`, chạy lại không nhân đôi (`jobs/gold_build.py:181-183`).
2. **Cấu hình bằng env, không sửa code** — một file `spark_session.py` là nguồn cấu hình duy nhất (`jobs/spark_session.py:2-3`).
3. **Tách compute khỏi storage** — Spark tính, MinIO giữ dữ liệu, Postgres giữ con trỏ.
4. **Luật nghiệp vụ nằm trong dữ liệu, không nhúng vào code** — engine gán mã đọc 100% luật từ Rulebook Excel (`jobs/rulebook_cn.py:37-38`).
5. **Va chạm hạ tầng thì né có nguyên tắc** — chạy `local[*]` để né reverse-conn cụm Spark nhưng giữ trọn Iceberg + JDBC catalog + GE + Σ chuẩn.

---

## 2. Sơ đồ kiến trúc tổng thể

Một hàng dữ liệu chảy từ SharePoint tới màn hình đồng nghiệp qua bốn chặng: **landing → medallion (Iceberg/MinIO) → serving (Postgres → Supabase) → HUB**.

```mermaid
flowchart LR
  subgraph SRC["Nguồn — SharePoint lớp"]
    SP["BOQ + metadata (.xlsx)"]
  end
  subgraph LAND["Landing — Graph API mirror"]
    LG["landing_graph.py<br/>→ data/raw/{boq,project_info}"]
  end
  subgraph LAKE["Medallion — Iceberg trên MinIO .26.7 (bucket tender01)"]
    direction LR
    BR["BRONZE (2)<br/>EAV lưới ô"]
    SI["SILVER (2)<br/>parser + engine CN-1.1.0"]
    GO["GOLD (11)<br/>star schema"]
    BR --> SI --> GO
  end
  subgraph SERV["Serving — Postgres lớp .26.4 / publish_db"]
    PUB["de_tender_01<br/>p_agg_project · p_agg_proj_wg"]
    SUPA["Supabase (bản sao y + RLS)"]
    PUB -->|sync_supabase.py| SUPA
  end
  subgraph HUB["HUB — tra cứu đơn giá"]
    BE["FastAPI :8000"]
    FE["Next.js :3000"]
    SS["Superset 6.1 :8088"]
    BE --> FE
    SS -->|embed| FE
  end
  CAT["JDBC catalog tender01_cat<br/>(con trỏ Iceberg)"]

  SP -->|Graph API| LG --> BR
  GO -->|publish_public.py 1:1| PUB
  LAKE -.->|con trỏ metadata_location| CAT
  SUPA -->|REST anon| BE
  SUPA -.->|mirror tay| SS
  GS{{"3 GE gate<br/>silver·gold·public"}}
  SI -.-> GS
  GO -.-> GS
  PUB -.-> GS
  classDef gate fill:#fde,stroke:#c39;
  class GS gate;
```

**Điểm mấu chốt của sơ đồ**: (a) 15 bảng Iceberg sống **thật** trên MinIO, Postgres chỉ giữ con trỏ; (b) chỉ 2 bảng tổng hợp gold được publish 1:1 xuống Postgres serving; (c) 3 GE gate cứng xen giữa các tầng, FAIL thì chặn publish; (d) HUB đọc Supabase (bản sao y), không tính lại số.

---

## 3. Ngăn xếp công nghệ

| Lớp | Công nghệ | Phiên bản | Vai trò |
|---|---|---|---|
| Điều phối | Apache Airflow (Airflow SDK 3, Asset) | 3.x | 3 DAG, data-aware scheduling (`dags/tender01_local.py:14,17`) |
| Compute | Apache Spark | 3.5.8 | `local[*]` trên host Airflow (né reverse-conn) (`docker-compose.yml`, `dags/tender01_local.py:25`) |
| Table format | Apache Iceberg | 1.10.1 | 15 bảng bronze/silver/gold, S3FileIO (`jobs/spark_session.py:12,30`) |
| Object store | MinIO (S3-compatible) | — | `192.168.26.7:9000`, bucket `tender01` (`dags/tender01_local.py:31`) |
| Catalog (sổ kho) | Iceberg `JdbcCatalog` trên PostgreSQL | — | schema `tender01_cat`, 2 bảng con trỏ (`jobs/spark_session.py:46-49`) |
| Serving DB | PostgreSQL lớp | — | `192.168.26.4:5432` / `publish_db` / schema `de_tender_01` (`dags/tender01_local.py:42`) |
| Query engine | Trino | — | `192.168.26.3:8443` — **needs-setup** (`jobs/check_trino.py:29-30`) |
| Chất lượng | Great Expectations | 0.18.22 | API cũ `ge.from_pandas().expect_*` inline (`jobs/ge_runner.py:78`) |
| Engine gán mã | Python thuần + openpyxl (đọc Rulebook) | CN-1.1.0 | luật 100% từ Excel (`jobs/rulebook_cn.py:37`) |
| Bản sao serving | Supabase (Postgres managed) | — | REST PostgREST + RLS (`jobs/sync_supabase.py:44-62`) |
| Backend HUB | FastAPI + uvicorn (async) | chạy python host (**3.12, không pin** trong `backend/`) | 4 KPI, guest-token, cache 60s (`backend/app/main.py`) |
| Frontend HUB | Next.js + React + ECharts + Tailwind | 16 / 19 / 6 / v4 | bento KPI, bản đồ VN, embed Superset (`docs/TECHNICAL.md:197`) |
| BI | Apache Superset (Docker ×4) | 6.1.0 | plugin custom `newtecons-barbreaks` 5 viz (`FrontEnd - Superset/docker-compose.yml`) |
| Runtime đóng gói | conda-pack | Python 3.10 | env tự chứa 578M ship lên host (`dags/tender01_local.py:26-27`) |

---

## 4. Luồng dữ liệu medallion — 15 bảng Iceberg + bất biến Σ

Pipeline dùng kiến trúc **medallion** (bronze → silver → gold → public → supabase) trên Iceberg, chạy bằng **Spark `local[*]`**, catalog JDBC + storage S3FileIO/MinIO. Toàn bộ 15 bảng ghi `createOrReplace` nên **idempotent** (`jobs/bronze_ingest.py:108,110`; `jobs/silver_build.py:137`; `jobs/gold_build.py:181-183`).

```mermaid
flowchart LR
  subgraph RAW["data/raw (10 file .xlsx)"]
    BOQ["boq/*.xlsx (5)"]
    META["project_info/*.xlsx (5)"]
  end
  subgraph BRONZE["lakehouse.bronze — Iceberg, EAV"]
    B1["b_boq_raw_grid (~186k ô)"]
    B2["b_project_meta_raw"]
  end
  subgraph SILVER["lakehouse.silver — Iceberg"]
    S1["s_boq_item (40 cột)"]
    S2["s_project (11 cột)"]
  end
  subgraph GOLD["lakehouse.gold — Iceberg, 11 bảng"]
    G1["dim_project · dim_t1/t3/t4/t5<br/>dim_work_group · dim_unit · dim_price_band"]
    G2["fact_boq_item (chỉ dòng có giá)"]
    G3["agg_project · agg_proj_wg"]
  end
  subgraph PUBLIC["Postgres serving.de_tender_01"]
    P1["p_agg_project · p_agg_proj_wg"]
  end
  subgraph SUPA["Supabase (bản sao y + RLS)"]
    U1["p_agg_project · p_agg_proj_wg"]
  end
  BOQ -->|bronze_ingest.py| B1
  META -->|bronze_ingest.py| B2
  B1 -->|silver_build.py applyInPandas| S1
  B2 -->|silver_project.py| S2
  S1 --> G2
  S1 & S2 --> G1
  G2 --> G3
  G3 -->|publish_public.py pass-through| P1
  P1 -->|sync_supabase.py overwrite + đối chiếu ô| U1
  S1 -. materialize_lower.py .-> DBG["Postgres tender01_dbg (m_*, soi/debug)"]
```

### 4.1 Bronze — EAV lưới ô (2 bảng)

Cả hai bảng dùng chung **`SCHEMA` 14 cột** (`jobs/bronze_ingest.py:23-38`): `source_file, sheet_name, sheet_index, sheet_state, row_idx, col_idx, cell_value, data_type, is_merged, merged_range, is_merge_anchor, source_path, file_hash, ingested_at`.

Đây là mô hình **EAV / long-narrow**: mỗi hàng = **1 ô Excel** (`rows.append(...)` trong vòng lặp cell, `jobs/bronze_ingest.py:79-81`), không phải 1 dòng BOQ. Riêng `b_boq_raw_grid` khoảng **186k ô**. Giá trị ô đọc theo chế độ `read_only=True, data_only=True` — dùng **giá trị vật lý** lưu trong file, giống hệt parser gốc `spike_boq.py` (`jobs/bronze_ingest.py:5-8,62-63`). Ô "bóng" trong vùng gộp (merge) vẫn giữ giá trị, đánh dấu `is_merge_anchor` để Silver tự quyết.

### 4.2 Silver (2 bảng)

**`s_boq_item`** — 40 cột (kỳ vọng 40, `jobs/silver_build.py:144`). Dùng 2 chặng `applyInPandas` nối tiếp (`jobs/silver_build.py:122-125`):

1. **`parse_group`** (1 nhóm = 1 file+sheet): dựng lại lưới ô từ bronze rồi gọi `parse_sheet` **nguyên vẹn** (`jobs/boq_parser.py`) → 25 cột item-level (`bill_code, item_code, description_en/vi, unit_*, quantity, rate_material/labour/total, amount, block_zone, section_path, zone_hint, is_priced, level`…).
2. **`classify_group`**: gọi engine `rulebook_cn.classify_row` nguyên vẹn → 14 cột mã (`T1..T5, wg_l1, wg_l2, class_code, class_key, rule_T1/T3/T4/T5, rulebook_cn_version` = `CN-1.1.0`).

Hai quy ước chốt (`jobs/silver_build.py:129-135`): chuỗi rỗng `''` → **NULL**; `amount` chỉ giữ cho **dòng có giá** (quy ước P0-2); `is_in_scope = is_priced` (P0-5). Dòng không giá bị ép `wg_l1=wg_l2="NA"` + xoá rule.

**`s_project`** — 11 cột: `project_id, project_name, building_type, region, province, year, cfa_m2, nsa_m2, gfa_m2, gba_m2, land_m2` (`jobs/silver_project.py:14-21`). Duyệt **file thực tế** có trong bronze (không duyệt dict cứng), chỉ lấy sheet đầu tiên còn hiển thị mỗi file (`jobs/silver_project.py:28-33`).

### 4.3 Gold — star schema (11 bảng)

Danh sách xác nhận tại `jobs/gold_build.py:181-182` = **8 dim / 1 fact / 2 agg**:

- `dim_project`, `dim_t1/t3/t4/t5` (seed từ Rulebook sheet `01_vocab`), `dim_work_group` (từ sheet `08_dashboard`), `dim_unit`, `dim_price_band` (4 band: `<5, 5-6, 6-7, >=7` triệu/m²) (`jobs/gold_build.py:68-103`).
- `fact_boq_item`: **CHỈ dòng có giá** (`priced = s.filter("is_priced")`, `jobs/gold_build.py:51,121`), **join đúng 7 dim** về khoá surrogate: `dim_project + dim_t1/t3/t4/t5 + dim_work_group + dim_unit` (`jobs/gold_build.py:122-132`). ⚠️ **`dim_price_band` KHÔNG join vào fact** — nó được dùng ở bước `agg_project` (phân băng đơn giá), nên "8 dim" không có nghĩa "cả 8 đều vào fact".
- `agg_project`: `don_gia_m2 = tong_amount / cfa_m2 / 1e6` (`jobs/gold_build.py:143`).
- `agg_proj_wg`: **mẫu số = tổng CFA các dự án CÙNG building_type** (`jobs/gold_build.py:159-171`) → đơn giá theo **loại hình**, không phải theo từng dự án (điểm dễ nhầm).

### 4.4 Public + Supabase (ngoài 15 bảng Iceberg)

`publish_public.py` sao 2 bảng gold sang **PostgreSQL serving** qua Spark JDBC, `mode=overwrite`, **KHÔNG đổi giá trị**, chỉ thêm cột `published_at` (giờ VN) (`jobs/publish_public.py:17,24-28`). 2 bảng đích: `p_agg_project`, `p_agg_proj_wg`.

`sync_supabase.py` (nhánh **bonus, ngoài phạm vi đề**): nhân bản 2 bảng public sang Supabase; sau mỗi overwrite **đối chiếu từng ô** (`same()` isclose rel_tol 1e-9), lệch → GATE FAIL exit 1; rồi **siết RLS** (`REVOKE ALL`, `GRANT SELECT` cho `anon/authenticated`, policy `doc_cong_khai`) (`jobs/sync_supabase.py:44-62,80-93`). Là bản sao y nên **không thể lệch Σ với báo cáo**.

### 4.5 Bất biến (invariants) — hòn đá tảng của cả hệ

Baseline **5 dự án**, in ngay trong job (`jobs/silver_build.py:149`):

> **10.458 dòng / 8.024 có giá / Σ amount = 3.487.539.341.531 VND / amount NULL = 2.434** (= 10.458 − 8.024).

Σ bảo toàn qua các tầng: `fact` chỉ gồm dòng có giá nên **Σ fact = Σ amount silver** (`jobs/gold_build.py:184`); GE gold kiểm **Σ nhóm = Σ fact** theo từng building_type, sai số ≤ 1 VND (`jobs/ge_runner.py:144-148`). Từng test với 6 dự án (thêm Mapletree BG2) cho Σ = **4.054.575.826.267** = Σ5 + Mapletree, khớp từng đồng, sau đó rút về 5 (`Nhat_ky_dung_that_lakehouse.md:697,826`).

> **Cảnh báo hiện trạng**: `jobs/projects.py:6-25` khai báo **6 dự án** (có Mapletree BG2) nhưng `data/raw/boq` + `data/raw/project_info` chỉ có **5 file mỗi bên** — BG2 KHÔNG được nạp và bị bỏ qua **lặng lẽ** (bronze glob file thật, silver_project duyệt file có trong bronze). Danh mục code ≠ trạng thái runtime: lakehouse lớp hiện **5 dự án**.

---

## 5. Lưu trữ & sổ kho (Storage / Catalog)

Phân hệ này trả lời: *"dữ liệu nằm đâu, ai giữ con trỏ, chạy trên máy nào"*. Toàn bộ toạ độ kho + chế độ chạy tập trung ở **một file** `jobs/spark_session.py` (`:2-3`).

### 5.1 Bốn tầng lưu trữ vật lý

| Tầng | Ở đâu (vật lý) | Giữ gì | Bằng chứng |
|---|---|---|---|
| **Object store** | MinIO lớp `192.168.26.7:9000`, bucket `tender01` | Dữ liệu THẬT + metadata của **15 bảng Iceberg** (Parquet/Avro/JSON) | `dags/tender01_local.py:31`; `Nhat_ky…:696` |
| **Catalog (sổ kho)** | Postgres `192.168.26.4:5432` / `publish_db` / schema `tender01_cat` | **2 bảng con trỏ** `iceberg_tables` + `iceberg_namespace_properties` (tên bảng → `metadata_location`) | `jobs/spark_session.py:46-49` |
| **Serving (public)** | cùng Postgres, schema `de_tender_01` | **2 bảng THẬT** `p_agg_project` (5 dòng) + `p_agg_proj_wg` (20 dòng) | `jobs/publish_public.py:17` |
| **Debug (soi tay)** | cùng Postgres, schema `tender01_dbg` | Bảng `m_*` SOI/DEBUG — ảnh tĩnh materialize tay, **KHÔNG** thuộc pipeline | `jobs/materialize_lower.py:1-15` |

```mermaid
flowchart TB
  subgraph COMPUTE["Compute — Host Airflow .26.5"]
    SP["Spark local[*]<br/>spark_session.py profile=jdbc<br/>env conda-pack Python 3.10"]
  end
  subgraph CAT["Sổ kho — schema tender01_cat"]
    JC["JdbcCatalog 'lakehouse'"]
    T1["iceberg_tables (con trỏ)"]
    T2["iceberg_namespace_properties"]
    JC --- T1 & T2
  end
  subgraph MINIO["MinIO .26.7 · bucket tender01 (S3FileIO)"]
    B["bronze/* — 2 bảng"]
    S["silver/* — 2 bảng"]
    G["gold/* — 11 bảng"]
  end
  subgraph PG["Postgres lớp .26.4 — publish_db"]
    SRV["de_tender_01 (SERVING)<br/>p_agg_project · p_agg_proj_wg"]
    DBG["tender01_dbg (DEBUG)<br/>m_* — ảnh tĩnh tay"]
  end
  SP -->|"data + metadata"| MINIO
  SP -->|"đọc/ghi con trỏ"| JC
  T1 -.->|"metadata_location = s3://tender01/..."| B & S & G
  SP -->|"publish 1:1 (JDBC overwrite)"| SRV
  SP -->|"materialize_lower.py (bám tay)"| DBG
```

### 5.2 Sổ kho: 2 profile `rest` / `jdbc`

`get_spark()` đọc `CATALOG_MODE` (`jobs/spark_session.py:21,45-52`):

- **`rest`** (mặc định — stack local docker): nối `iceberg-rest` container, backend **SQLite** (`docker-compose.yml:27`), vì image chính thức không bundle driver Postgres.
- **`jdbc`** (host lớp — production, đang chạy): `org.apache.iceberg.jdbc.JdbcCatalog` trỏ Postgres `publish_db?currentSchema=tender01_cat` (`jobs/spark_session.py:46-49`). Catalog logic tên `lakehouse` → mọi bảng tham chiếu `lakehouse.bronze.*` / `.silver.*` / `.gold.*`.

**Bẫy sổ kho dùng chung (B19)**: user `superset` có `rolcreatedb=false` → buộc dùng chung `publish_db`. Iceberg auto-init dò `getMetaData().getTables(schema=null)` thấy `public.iceberg_tables` của nhóm khác → tưởng đã có → lỗi `relation "iceberg_tables" does not exist`. Sửa: cô lập **schema riêng** `tender01_cat` + **tự tạo sẵn** 2 bảng con trỏ (`CREATE TABLE … LIKE public.iceberg_tables INCLUDING ALL`) (`Nhat_ky…:753-759`).

### 5.3 Vì sao DBeaver-nối-Postgres chỉ thấy 2 bảng?

Vì **lower tiers là Iceberg trên MinIO**, không phải bảng Postgres. Trong `de_tender_01` chỉ có 2 bảng vì pipeline **chỉ publish 1:1 hai bảng tổng hợp gold cuối** (`agg_project`, `agg_proj_wg`) (`jobs/publish_public.py:17,24-28`). Toàn bộ 15 bảng bronze/silver/gold sống dưới dạng Parquet+metadata trên MinIO, chỉ **con trỏ** nằm ở `tender01_cat`. Muốn "soi" tầng dưới bằng DBeaver phải chạy `materialize_lower.py` chép thành bảng thật xuống `tender01_dbg` (`m_*`).

> **Lệch đường warehouse cần lưu ý**: `ICEBERG_WAREHOUSE` khác nhau ở nhiều nơi (`s3://tender01/warehouse` ở default/rest-fixture; `s3://tender01/cls` ở container lh-spark + smoke; `s3://tender01/lakehouse` ở DAG production `dags/tender01_local.py:33`). Vì JdbcCatalog lưu `metadata_location` **tuyệt đối lúc CREATE**, vị trí vật lý của 15 bảng = warehouse **tại thời điểm tạo bảng**, không đổi theo env sau này. Muốn biết chắc dữ liệu sống dưới `cls` hay `lakehouse` phải soi `tender01_cat.iceberg_tables`.

---

## 6. Điều phối & tự động hoá (Airflow DAGs + Landing)

Gồm **3 DAG** + **1 job landing**, đóng gói toàn vòng đời thành **"một cú bấm"** từ SharePoint tới Supabase.

| DAG | `dag_id` | schedule | Vai trò |
|---|---|---|---|
| Pipeline chính | `tender01_local` | `None` (bấm tay) | FULL medallion landing→publish, phát Asset khi xong |
| Đồng bộ serving | `tender01_supabase` | `[Asset("tender01_public_ready")]` | Tự chạy khi pipeline chính xong tầng public |
| Soi/debug | `tender01_materialize` | `None` (bấm tay) | Chép silver/gold xuống `tender01_dbg`, **ngoài đường găng** |

### 6.1 Chuỗi `tender01_local` — 10 task tuyến tính

`landing → bronze → silver → silver_project → ge_silver → gold → ge_gold → publish → ge_public → public_ready` (`dags/tender01_local.py:78`).

- **10 task**: task đầu `landing` chạy `landing_graph.py`; 8 task medallion + 3 GE gate xen kẽ; task cuối `public_ready` là `EmptyOperator` phát Asset (`dags/tender01_local.py:56-78`). Journal xác nhận "10/10 task xanh" (`Nhat_ky…:825`).
- **3 GE gate cứng** `ge_silver`/`ge_gold`/`ge_public` gọi `ge_runner.py` với đối số tầng; FAIL → `sys.exit(1)` → Airflow đỏ, **chặn publish** (`dags/tender01_local.py:72,74,76`; `jobs/ge_runner.py:185`).
- Mọi task (trừ landing/public_ready) tạo qua helper `step()` → `BashOperator` chạy `{PY} {JOBS}/{script}` với `env=ENV, append_env=True` (`dags/tender01_local.py:48-50`).

```mermaid
flowchart LR
  subgraph DAG1["tender01_local — schedule=None (1 cú bấm)"]
    direction LR
    L["landing<br/>Graph API → data/raw"] --> B[bronze] --> S[silver] --> SP[silver_project] --> GS{{ge_silver}} --> G[gold] --> GG{{ge_gold}} --> P[publish] --> GP{{ge_public}} --> PR["public_ready<br/>EmptyOperator"]
  end
  PR -. outlets .-> A(["Asset<br/>tender01_public_ready"])
  A -. "schedule=[Asset]" .-> DAG2
  subgraph DAG2["tender01_supabase — auto-trigger"]
    SS["supabase_sync<br/>de_tender_01 → Supabase + RLS"]
  end
  subgraph DAG3["tender01_materialize — schedule=None (BÁM TAY, ngoài đường găng)"]
    M["materialize<br/>silver/gold → tender01_dbg.m_*"]
  end
  classDef gate fill:#fde,stroke:#c39;
  classDef asset fill:#def,stroke:#39c;
  class GS,GG,GP gate;
  class A asset;
```

### 6.2 Asset-trigger — "1 cú bấm" trọn vòng

Cơ chế **data-aware scheduling** của Airflow 3: `tender01_local` khai báo `PUBLIC_ASSET = Asset("tender01_public_ready")`, task cuối gắn `outlets=[PUBLIC_ASSET]` (`dags/tender01_local.py:17,77`); `tender01_supabase` đặt `schedule=[PUBLIC_ASSET]` → **tự kích hoạt** ngay sau khi tầng public vật chất hoá xong (`dags/tender01_supabase.py:12,45`). Cố ý giữ **2 DAG tách rời**: Supabase mất mạng chỉ làm `tender01_supabase` retry, **không** hỏng pipeline chính.

### 6.3 Landing — Graph API mirror SharePoint

`jobs/landing_graph.py` kéo BOQ + metadata mới nhất từ SharePoint trước khi Bronze chạy:

- **Không cần `msal`**: lấy token bằng 1 POST `client_credentials` chỉ với `requests` (`jobs/landing_graph.py:42-53`).
- **MIRROR 2 chiều**: xoá file `.xlsx` trong `data/raw` không còn trên SharePoint → bỏ file khỏi SharePoint là `data/raw` tự bớt → Bronze thấy đúng số dự án (`jobs/landing_graph.py:87-92`). Đây là nền cho demo co giãn **5↔6 dự án**.
- Chặn cứng: 0 file → `sys.exit`; lỗi 401/403 → dừng báo "BỊ CHẶN QUYỀN" (`jobs/landing_graph.py:58-59,94-95`).

### 6.4 Tổng quát dự án mới — manifest 1 dòng

`jobs/projects.py` là **danh mục nguồn-sự-thật-duy-nhất**: mỗi dự án 1 dòng `{label, boq, meta, year}` trong list `PROJECTS` (`jobs/projects.py:6-25`, hiện 6 dòng). Cần manifest vì **tên file BOQ và metadata không liên quan nhau** → chỉ con người ghép được cùng 1 `label` để join. **Thêm dự án mới = thêm đúng 1 dòng**.

### 6.5 DAG materialize — bám tay, tách khỏi đường găng

`tender01_materialize` (`schedule=None`) chép silver/gold từ Iceberg xuống Postgres `tender01_dbg` (tiền tố `m_`) để soi bằng DBeaver: **cùng cơ chế** publish (Spark JDBC overwrite) nhưng **KHÔNG qua GE gate, KHÔNG dùng báo cáo** — là ảnh tĩnh (`dags/tender01_materialize.py:4-6,45-49`; `jobs/materialize_lower.py:5-8,78-79`). Bảng chép chọn lúc Trigger qua param `tables` (mặc định `silver.s_boq_item gold.agg_project gold.agg_proj_wg`).

---

## 7. Chất lượng dữ liệu + Phân loại CodeNew

Phân hệ có **hai lớp kiểm chứng tách biệt** và **một engine gán mã**. Cốt lõi: **GE gate** = luật chung, chạy TRONG DAG, chặn publish; **`verify_*`** = đối chiếu BỘ ĐÁP ÁN `answers/*.csv`, chạy NGOÀI DAG.

```mermaid
flowchart TD
  subgraph DAG["DAG tender01_local (Spark local[*] trên host)"]
    L[landing] --> B[bronze]
    B --> S["silver_build<br/>parser + engine CN-1.1.0"]
    S --> SP[silver_project]
    SP --> GS{{"ge_silver — 25 kiểm"}}
    GS --> G["gold — 11 bảng star"]
    G --> GG{{"ge_gold — 14 kiểm"}}
    GG --> P["publish → Postgres serving"]
    P --> GP{{"ge_public — đọc ngược JDBC"}}
    GP --> R["public_ready — Asset"]
  end
  GS & GG & GP -. "FAIL exit1" .-> STOP[/KHÔNG publish/]
  subgraph OUT["verify_* — NGOÀI DAG (đối chiếu answers/*.csv, chạy tay)"]
    VS["verify_silver<br/>bất biến 10458/8024/Σ + từng ô"]
    VG["verify_gold — 11 bảng"]
    VPub["verify_public — đọc ngược Postgres"]
  end
  RB[(Rulebook_CodeNew_v1.1.xlsx<br/>01_vocab..10_zonehint)] --> S & GS & G
```

### 7.1 Hai lớp kiểm chứng

| | **GE gate** (`ge_runner.py`) | **verify_\*** |
|---|---|---|
| Vai trò | Luật chất lượng CHUNG (NOT NULL, vocab, FK, quy ước NULL, Σ nhóm = Σ fact) | Đối chiếu TỪNG Ô với `answers/*.csv` (oracle) |
| Vị trí | **TRONG** DAG (3 task) | **NGOÀI** DAG (chạy tay hồi quy) |
| Nguồn chân lý | Rulebook `01_vocab`/`02_cat` + quy ước đề | `answers/*.csv` (10.458 / 8.024 / Σ 3.487.539.341.531) |
| FAIL | `exit 1` → không publish | `exit 1` (báo lệch để sửa parser/engine, không sửa đáp án) |

`expectations/` **không chứa file suite** — chỉ có `results/` (3 JSON kết quả); expectation dựng **inline** bằng API cũ `ge.from_pandas().expect_*` (`jobs/ge_runner.py:78`).

### 7.2 GE gate — 3 tầng

- **SILVER (25 kiểm)** `jobs/ge_runner.py:77-114`: NOT NULL 12 cột khoá; khoá tự nhiên duy nhất `(project+file+sheet+row)`; **T1/T3/T4/T5 ∈ vocab đóng `01_vocab`** (T2 KHÔNG kiểm — vocab MỞ); `category_canonical ∈ 02_cat ∪ {OTHER}`; `amount ≥ 0`; **quy ước NULL** `amount NOT NULL ⇔ is_priced` (P0-2) và `is_in_scope == is_priced` (P0-5). Tầng SILVER đọc vocab **thẳng từ `01_vocab`, KHÔNG đọc `gold.dim_t*`** → cắt phụ thuộc ngược (fix P0-1, `jobs/ge_runner.py:45-51`).
- **GOLD (14 kiểm)** `jobs/ge_runner.py:118-149`: toàn vẹn FK `fact.*_key → dim_*`; PK dim duy nhất; `fact.amount>0`; **đối soát đề 6.6 "Σ nhóm = Σ fact"** theo từng building_type (dung sai ≤ 1 VND).
- **PUBLIC** `jobs/ge_runner.py:153-166`: đọc **ngược** từ PostgreSQL serving qua JDBC; cột đơn giá/CFA/amount > 0; `published_at` NOT NULL.

Kết quả gần nhất (ảnh tĩnh, 5 dự án): SILVER **25/25**, GOLD **14/14**, PUBLIC **9** → tổng **48/48 PASS** (`expectations/results/ge_*.json`; `Nhat_ky…:698`).

### 7.3 Bộ từ vựng phân loại CodeNew

Mỗi dòng BOQ gán **5 trục** (`FIELDS = ["T1".."T5"]`, `jobs/rulebook_cn.py:40`):

| Trục | Nghĩa | Số mã | Ví dụ |
|---|---|---|---|
| **T1** | Bộ môn / discipline | 8 (7 THỰC + `XX`) | ST kết cấu, AR hoàn thiện, FF nội thất, IF hạ tầng, LA cảnh quan… |
| **T2** | Block/zone (vocab **MỞ**) | tự do | trích từ `bill_code`+`sheet` qua `07_block` |
| **T3** | Vùng công trình | 10 | BAS ngầm, POD đế, SUP thân, ROF mái, FAC vỏ… |
| **T4** | Cấu kiện | 23 | PIL/FND/COL/SLB/MAS… + OTH/XXX escape |
| **T5** | Vật liệu / công tác | 33 | CONC/REBR/FORM/STEL/PILE… + OTHR/XXX |

(số mã đối soát từ `answers/dim_t1.csv`…`dim_t5.csv`.) Trường phái sinh: `class_code = T1-T2-T3-T4-T5` (chỉ hiển thị), `class_key = T1-T3-T4-T5`; `wg_l1/wg_l2` tra từ `08_dashboard` theo `(T1,T4)`; dòng không giá ép `NA/NA` (`jobs/rulebook_cn.py:330-332`; `jobs/silver_build.py:99,102-105`).

### 7.4 Engine luật `rulebook_cn.py` (CN-1.1.0)

**Nguồn luật DUY NHẤT**: `rules/Rulebook_CodeNew_v1.1.xlsx` 10 sheet (`01_vocab, 02_cat, 03_costcode, 04_keyword, 05_lien_thong, 06_default, 07_block, 08_dashboard, 09_golden, 10_zonehint`), nạp trong `_load()` (`jobs/rulebook_cn.py:89-145`). Sửa bảng = đổi hành vi; code không chứa luật.

**3 lá chắn tất định**: (1) mọi từ khoá → regex **ranh giới từ** `(?<!\w)kw(?!\w)` (`:47-49`); (2) **first-match-wins** theo cột `uu_tien` (`:183-205`); (3) liên thông chỉ điền ô `FILLABLE` (trống/`OTH`/`OTHR`), không đè escape `XX/XXX/ZZZ` (`:41-42,306-314`).

**2 năng lực dữ liệu mới (v2)**: `nguon` (whitelist nguồn tín hiệu ∈ `{desc, seg, parent, section, sheet}`, `:44`) và `loai_tru` (điều kiện phủ định) — cả hai là thuộc tính của **từng luật** trong `04_keyword` (`:109-119,197-204`).

**Luồng 7 bước** (`classify_row`, `:232-327`): B1 `02_cat` → B2 `03_costcode` → B3 `04_keyword` → B4 `07_block` (T2) → B5 liên thông `05_lien_thong` → B6 `06_default` → B7 **ASSERT** NOT NULL + T1/T3/T4/T5 ∈ vocab đóng.

> **Đặt tên gây nhầm**: docstring `jobs/rulebook_cn.py:2,27` tự xưng "rulebook_cn2.py — v2" và dặn "không đụng v1.0", nhưng repo triển khai **chỉ có MỘT** engine file và nó CHÍNH LÀ v2/CN-1.1.0. Cặp v1.0/v2 chỉ tồn tại ở workspace phân tích.

---

## 8. Serving & HUB Dashboard

HUB "Tra cứu Đơn giá Đấu thầu" là tầng **serving/consumption**: KHÔNG tính lại số, chỉ đọc bản sao tầng publish và trình bày. Gồm **3 thành phần** chạy song song.

| Thành phần | Công nghệ | Cổng | Vai trò |
|---|---|---|---|
| **Backend** | FastAPI (uvicorn, chạy python host **3.12 — không pin**) | `:8000` | Đọc Supabase REST (anon), 4 KPI + gate in-code, cache 60s, phát guest-token Superset per-user |
| **Frontend** | Next.js 16 + React 19 + ECharts 6 + Tailwind v4 | `:3000` | Bento 4 KPI, bản đồ VN `VnProjectMap` (ECharts GEO), embed Superset, LoginGate |
| **BI** | Apache Superset 6.1 (Docker ×4) | `:8088` (+ MCP `127.0.0.1:5008`) | Dashboard, plugin `newtecons-barbreaks` (5 viz) |

```mermaid
flowchart TB
  subgraph PUB["Tầng publish (serving)"]
    PG[("PostgreSQL serving<br/>de_tender_01")]
    SB[("Supabase — bản sao y<br/>RLS anon read-only")]
    PG -->|"sync_supabase.py: JDBC overwrite + siết RLS"| SB
  end
  subgraph HUB["3 thành phần HUB"]
    BE["FastAPI :8000<br/>đọc Supabase REST anon<br/>cache 60s + gate in-code"]
    FE["Next.js 16 :3000<br/>bento KPI + VnProjectMap<br/>+ Superset embed + LoginGate"]
    subgraph SS_STACK["Superset 6.1 stack (Docker ×4)"]
      SDB[("superset-db<br/>DB lakehouse ← mirror.sql")]
      SS["Superset :8088<br/>plugin barbreaks (5 viz)"]
      SDB --> SS
    end
  end
  SB -->|"REST select=*"| BE
  BE -->|"/api/kpi 1..4, /api/health, /api/published-at"| FE
  SB -.->|"mirror_to_superset_db.py (TRỄ 1 BƯỚC, chạy tay)"| SDB
  BE -->|"/api/superset/guest-token per-user"| SS
  SS -->|"embedded-sdk iframe"| FE
```

### 8.1 Luồng serving (2 nhánh)

1. **Pipeline → publish**: `gold.agg_*` → `publish_public.py` ghi JDBC overwrite + `published_at` giờ VN (`jobs/publish_public.py:24-28`).
2. **serving → Supabase (bản sao y)**: `sync_supabase.py` + verify từng ô + siết RLS (`jobs/sync_supabase.py:44-62,76-77`).
3. **Nhánh A — HUB đọc số (mặc định)**: Backend đọc **Supabase REST PostgREST** bằng anon/publishable key, cache TTL 60s + stale-while-revalidate (`backend/app/supabase_client.py:36-44,46-69`).
4. **Nhánh B — Superset embed**: `mirror_to_superset_db.py` đọc Supabase REST → sinh `mirror.sql` → `docker cp` + `psql` nạp vào container `superset-db` (DB `lakehouse`) + áp `kpi_views.sql`.

### 8.2 Backend — hợp đồng API

- `GET /api/kpi/{1..4}` — **KHÔNG BAO GIỜ 404/500**; thiếu data → scaffold + header `X-Data-Status: degraded`; `n` ngoài 1..4 → **422** (`backend/app/routes_kpi.py:9-13,30-31`).
- `GET /api/health` — `status=ok` chỉ khi Supabase `ok` **và** gate 7/7 PASS (`backend/app/main.py:30-50`).
- `GET /api/superset/guest-token` — phát guest-token **per-user**, RLS `1=0` cho chart không được cấp; yêu cầu HUB bearer token (`backend/app/routes_superset.py:45-68`).
- Auth HUB: xác thực bảng `hub_users` trên Supabase qua RPC `hub_login`/`hub_profile`, mint token HMAC-SHA256 (`backend/app/hub_auth.py:35-53`).

> **Caveat "health degraded theo thời gian"**: 1 trong 7 phép của gate `/api/health` là `publish_tuoi_24h` — so `published_at` với hiện tại trong vòng 24h (`backend/app/kpi_service.py:145`). Nếu mirror/publish để lâu quá 24h, phép này FAIL → `/api/health` trả **`degraded`** (không phải `ok`) dù data vẫn đúng. Ăn khớp với gotcha "Superset trễ 1 bước mirror" ở §8.3.

### 8.3 Superset — plugin & phân quyền

- Image `superset-lakehouse:6.1.0` + fastmcp + trino + psycopg2; 4 container: `superset`, `superset-init`, `superset-db`, `superset-mcp`.
- Plugin `newtecons-barbreaks` export **5 viz**: BarBreaks (chính) + Pie + Finance + MiniBars + StackLine (`FrontEnd - Superset/plugin-chart-newtecons-barbreaks/src/index.ts:5-8`).
- Phân quyền per-chart 2 lớp: RLS `1=0` per-dataset + `NewteconsSecurityManager.raise_for_access` chặn theo `slice_id` dựa claim `chart_ids` (`FrontEnd - Superset/superset_config.py:156-207`); `GUEST_ROLE_NAME=Gamma`, token TTL 300s.

> **"Superset trễ 1 bước mirror"**: HUB (nhánh A) đọc Supabase LIVE (cache ≤60s), nhưng Superset (nhánh B) đọc từ `superset-db` — Postgres RIÊNG chỉ được nạp khi **có người chạy tay** `mirror_to_superset_db.py`. Không có job tự động. Khi Supabase đổi dữ liệu, card KPI cập nhật trong 60s nhưng dashboard embed vẫn hiện ảnh cũ cho tới khi refresh mirror. (Mốc `published_at = 2026-07-22 14:56:51` xuất hiện trong **ảnh dữ liệu HUB** — `backend/tests/fixtures/p_agg_*.json` — minh hoạ độ trễ này.)
>
> **"FrontEnd - Superset/" KHÔNG phải frontend HUB** — đó là stack Superset (BI); frontend HUB thật ở `frontend/`.

---

## 9. Thực tế hạ tầng: local-vs-lớp + 3 rào IT

Đây là phần "va vào hiện thực": kiến trúc lý tưởng (Airflow → cụm Spark) **không chạy được** trên hạ tầng lớp, nhóm phải chọn đường thực thi khác nhưng vẫn giữ Iceberg + JDBC catalog + GE + Σ chuẩn.

### 9.1 Bản đồ hạ tầng lớp

| Node | Địa chỉ | Vai trò | Bằng chứng |
|---|---|---|---|
| Airflow lớp (host điều phối) | `192.168.26.5` | Chạy DAG; **driver Spark `local[*]` ngay trên host này** | `Nhat_ky…:671` |
| Spark cluster worker | `192.168.26.9:7077` | Đích lý tưởng submit — **hiện KHÔNG dùng được** (reverse-conn) | `dags/tender01_local.py:7` |
| Postgres lớp | `192.168.26.4:5432` | Sổ kho `tender01_cat` + serving `de_tender_01` trong `publish_db` dùng chung | `dags/tender01_local.py:34,42` |
| MinIO lớp | `192.168.26.7:9000` (`:9001` console) | Warehouse S3, bucket `tender01` | `dags/tender01_local.py:31` |
| Trino lớp | `192.168.26.3:8443` | Query engine — **needs-setup** | `jobs/check_trino.py:29-30` |

### 9.2 Ba đường thực thi — chỉ đường thứ ba chạy

- **Hướng A — `SparkSubmitOperator` submit lên cụm**: TREO vô hạn ở `Initial job has not accepted any resources`. Executor trên worker `.26.9` **không gọi ngược được** về driver `.26.5` — lỗi `timed out` (tường lửa thả gói); đổi cổng `37003/4 → 37001/2` vẫn timeout (**Bẫy B17**, `Nhat_ky…:718-737`).
- **Hướng kiểm chứng — đọc log tender02**: họ **cũng treo y hệt** (238 lần `no resources` → `Process timed out`); 18 bảng Iceberg của họ đến từ **chạy tay ngoài Airflow** → Airflow→cụm là **ngõ cụt cho MỌI nhóm** (**Bẫy B18**, `Nhat_ky…:739-749`).
- **Hướng B — mô hình constr02 (đã chọn)**: `BashOperator` chạy `python script.py` với `SparkSession.master("local[*]")` **ngay trên host Airflow** — không đụng cụm nên không có reverse-conn để treo, nhưng **giữ trọn Iceberg + JDBC catalog + engine v1.1 + GE + Σ chuẩn** (`Nhat_ky…:679-681`).

### 9.3 Thiết kế 2-mode — "đổi 1 biến là chuyển cụm"

```mermaid
flowchart TB
  subgraph SW["Chuyển mode = 2 biến env"]
    E1["SPARK_MASTER"]
    E2["CATALOG_MODE"]
  end
  subgraph LOCAL["LOCAL (dev) — docker-compose.yml"]
    LP["lh-postgres 16.4<br/>127.0.0.1:5433"]
    LR["lh-iceberg-rest 1.10.1<br/>REST catalog · SQLite<br/>127.0.0.1:8181"]
    LS["lh-spark 3.5.8<br/>JAR nướng sẵn · CATALOG_MODE=rest"]
    LS --> LR
  end
  subgraph LOP["LỚP (chạy thật) — host Airflow .26.5"]
    AF["Airflow · BashOperator"]
    DRV["Spark local[*] · env_unpacked py3.10<br/>PYSPARK_PYTHON ghim"]
    JC["JDBC catalog tender01_cat<br/>(schema cô lập trong publish_db chung)"]
    AF --> DRV --> JC
  end
  subgraph BLOCKED["Đường cụm — HỎNG (B17/B18)"]
    SSub["SparkSubmitOperator"]
    CL["Spark cluster .26.9:7077"]
    SSub -. "reverse-conn timed out" .-> CL
  end
  SHARED["MinIO lớp .26.7:9000<br/>bucket tender01"]
  PGL["Postgres lớp .26.4<br/>de_tender_01 serving"]
  SB["Supabase (bản sao anon-read)"]
  E1 --> LOCAL & LOP
  E1 -. "đổi sang spark://.26.9:7077 khi IT mở reverse-conn" .-> BLOCKED
  E2 --> LOCAL & LOP
  LS --> SHARED
  JC --> SHARED & PGL
  PGL -->|"Asset tender01_public_ready"| SB
```

Chuyển mode bằng env, không sửa code (`jobs/spark_session.py:6-11,35-38,45-52`):
- `SPARK_MASTER`: đặt → ép master (`local[*]`); bỏ trống → theo `--master` của spark-submit (cụm). DAG hiện đặt `local[*]` (`dags/tender01_local.py:25`); comment ghi rõ đường bật cụm (`:7-8`).
- `CATALOG_MODE`: `rest` (local) | `jdbc` (lớp).
- Công cụ chờ sẵn: `jobs/smoke_cluster.py` kiểm executor dùng đúng env đóng gói, JDBC catalog, MinIO ghi được.

### 9.4 Năm mảnh ghép để "đổi nơi chạy mà Σ không lệch"

| Va chạm thực tế | Cách xử | Bẫy |
|---|---|---|
| Sổ kho buộc **dùng chung `publish_db`** (`superset` có `rolcreatedb=false`) | Schema cô lập `tender01_cat` + tự tạo sẵn bảng catalog `LIKE public.iceberg_tables INCLUDING ALL` | B19 |
| Host lớp lệch stack (thiếu GE / numpy/pandas khác bản chuẩn) vs bản chuẩn (pandas 2.0.3 / numpy 1.26.4 / GE 0.18.22 / py3.10) | Đóng gói **env riêng conda-pack 578M** relocatable | B21 |
| `local[*]` vẫn spawn Python worker theo `python3` host (3.12) | Ghim `PYSPARK_PYTHON`+`PYSPARK_DRIVER_PYTHON` = env đóng gói | B20 |
| Đường `/opt/...` hardcode | env-driven `RAW_DIR/RULES_DIR/GE_OUT/PUBLISH_*` | B22 |

(bơm trong DAG: `dags/tender01_local.py:20,26-27,39-44`.)

### 9.5 Ba rào IT đang mở

| Rào | Trạng thái | Bằng chứng |
|---|---|---|
| **Spark cluster reverse-conn** | HỎNG với mọi nhóm (B17/B18); pipeline né bằng `local[*]` | `Nhat_ky…:675-677,733-737` |
| **Trino** | needs-setup: `check_trino.py` chỉ là probe (Basic auth, HTTPS **bỏ verify cert tự ký** `CERT_NONE`); cred trống; chưa có file catalog `.properties` | `jobs/check_trino.py:14-16,29-30` |
| **SFTP nạp DAG** | Kênh deploy SFTP tới host `:2222` (paramiko, password auth) — **AUTH FAILED** (cred hết hạn, kiểm 25/07); `check_sftp.py` chỉ ĐỌC | `jobs/check_sftp.py:2-3,9-19` |

---

## 10. Bảo mật & bí mật

Nguyên tắc xuyên suốt: **secret KHÔNG bao giờ thành file trên host lớp dùng chung**; đi qua kho mã hoá của Airflow.

- **Airflow Connection (mã hoá tại nguồn)**: `tender01_postgres`, `tender01_minio`, `tender01_graph`, `tender01_supabase` — dùng cred RIÊNG của nhóm. DAG tham chiếu qua Jinja `{{ conn.tender01_postgres.login/password }}`, `{{ conn.tender01_graph.extra_dejson.tenant_id }}` (`dags/tender01_local.py:35-38,61-65`). Landing dùng **ENV riêng** (chỉ Graph creds + RAW_DIR) tách khỏi ENV chung để cô lập secret.
- **`.env` gitignore**: dòng đầu `.gitignore` là `.env`; `.env.example` để trống mọi field secret.
- **Build artifact không commit**: `deploy/`, `*.tar.gz`, `env_unpacked/` bị gitignore — gói conda-pack 578M không lọt git.
- **Chặn rải secret lên host**: thao tác chép secret Graph sang host Airflow dùng chung **bị chặn — và đó là đúng** (`Nhat_ky…:811,837-838`). DAG materialize ghi rõ *"bơm từ Airflow Connection, KHÔNG để secret thành file trên host lớp dùng chung"* (`dags/tender01_materialize.py:22-23`).
- **Cường hoá cổng**: compose publish `127.0.0.1:5433:5432` và `127.0.0.1:8181:8181` — bind loopback, không mở ra Wi-Fi công ty dùng chung (hệ quả **Bẫy B15** — PostgreSQL 18 native chiếm 5432, `docker-compose.yml:10,25`).

> **Lưu ý**: `.env` local (`D:\lakehouse-tender\.env`) hiện **có secret plaintext** (MinIO/Postgres/Graph/Supabase) — an toàn **chỉ nhờ gitignore**, không phải mã hoá; khác host lớp (bơm qua Airflow Connection).

---

## 11. Bản đồ thư mục repo

```
lakehouse-tender/
├── dags/                          # 3 DAG Airflow
│   ├── tender01_local.py          #   pipeline chính (10 task, schedule=None)
│   ├── tender01_supabase.py       #   auto-trigger theo Asset
│   └── tender01_materialize.py    #   soi/debug → tender01_dbg (bám tay)
├── jobs/                          # toàn bộ job Spark + tiện ích
│   ├── spark_session.py           #   NGUỒN CẤU HÌNH DUY NHẤT (2-mode rest/jdbc)
│   ├── landing_graph.py           #   Graph API mirror SharePoint
│   ├── bronze_ingest.py           #   BRONZE (EAV lưới ô)
│   ├── boq_parser.py              #   parser BOQ (parse_sheet)
│   ├── silver_build.py            #   SILVER s_boq_item (parser + engine)
│   ├── silver_project.py          #   SILVER s_project
│   ├── rulebook_cn.py             #   engine gán mã CN-1.1.0
│   ├── gold_build.py              #   GOLD star schema (11 bảng)
│   ├── publish_public.py          #   PUBLIC → Postgres serving (2 bảng)
│   ├── sync_supabase.py           #   bản sao y → Supabase + RLS
│   ├── materialize_lower.py       #   soi/debug → tender01_dbg (m_*)
│   ├── peek.py                    #   xem nhanh 1 bảng Iceberg qua Spark
│   ├── ge_runner.py               #   GE gate 3 tầng (trong DAG)
│   ├── verify_*.py                #   đối chiếu answers/ (ngoài DAG)
│   ├── projects.py                #   MANIFEST dự án (6 dòng)
│   └── check_sftp.py / check_trino.py / smoke_cluster.py  # probe hạ tầng
├── rules/Rulebook_CodeNew_v1.1.xlsx  # nguồn luật DUY NHẤT (10 sheet)
├── answers/                       # bộ đáp án oracle (dim_t1..t5, s_boq_item, fact...)
├── expectations/results/          # 3 JSON GE (ge_silver/gold/public) — KHÔNG có suite
├── data/raw/{boq,project_info}/   # 5 BOQ + 5 metadata (.xlsx) — 5 dự án live
├── backend/                       # FastAPI HUB (app/ + scripts/mirror_to_superset_db.py)
├── frontend/                      # Next.js HUB (KPI, VnProjectMap, SupersetEmbed)
├── FrontEnd - Superset/           # stack Superset 6.1 (KHÔNG phải frontend HUB)
│   ├── docker-compose.yml         #   4 container
│   ├── superset_config.py         #   NewteconsSecurityManager, guest-token
│   └── plugin-chart-newtecons-barbreaks/  # plugin 5 viz
├── docker/Dockerfile.spark        # image lh-spark (JAR nướng sẵn)
├── docker-compose.yml             # stack local dev (postgres/iceberg-rest/spark)
├── deploy/                        # conda-pack env (gitignore)
├── conf/init.sql                  # init DB local
├── docs/                          # TECHNICAL / OPERATIONS / ARCHITECTURE (file này)
├── Nhat_ky_dung_that_lakehouse.md # nhật ký dựng thật (bẫy B15-B23)
├── Codebook_CodeNew.html          # trang tra cứu vocab/luật (CN-1.0.0)
└── DEPLOYMENT.md / README.md / start-hub.ps1
```

---

## 12. Thuật ngữ (glossary)

| Thuật ngữ | Giải thích ngắn |
|---|---|
| **Medallion** | Kiến trúc phân tầng bronze→silver→gold→public, tăng dần độ tinh chế |
| **BOQ** | Bill of Quantities — bảng khối lượng đấu thầu (nguồn Excel gốc) |
| **Iceberg** | Table format mở; dữ liệu Parquet + metadata trên object store, có snapshot/ACID |
| **JdbcCatalog / sổ kho** | Catalog Iceberg lưu con trỏ `tên bảng → metadata_location` trong Postgres `tender01_cat` |
| **S3FileIO** | Cách Iceberg đọc/ghi object store (dùng thay `s3a/hadoop-aws`) |
| **EAV / long-narrow** | Mỗi hàng = 1 ô Excel (bronze), không phải 1 dòng BOQ |
| **CodeNew (CN-1.1.0)** | Bộ mã phân loại 5 trục T1-T5, luật trong Rulebook Excel |
| **T1..T5** | discipline · block · zone · component · material |
| **wg_l1/wg_l2** | Cặp nhóm dashboard (work group) tra từ `08_dashboard` theo `(T1,T4)` |
| **is_priced / is_in_scope** | Dòng có giá; `is_in_scope = is_priced` (P0-5); `amount` NULL nếu không giá (P0-2) |
| **GE gate** | Great Expectations chạy TRONG DAG, FAIL chặn publish |
| **verify_\*** | Đối chiếu từng ô với `answers/*.csv`, chạy NGOÀI DAG |
| **Σ (Sigma) amount** | Tổng chi phí bất biến = **3.487.539.341.531 VND** (5 dự án) |
| **Asset-trigger** | Data-aware scheduling Airflow 3 nối 2 DAG rời qua `Asset("tender01_public_ready")` |
| **reverse-conn (B17/B18)** | Executor cụm không gọi ngược được về driver Airflow → né bằng `local[*]` |
| **conda-pack env** | Runtime Python 3.10 tự chứa (578M) ship lên host chống lệch stack |
| **RLS** | Row-Level Security trên Supabase — `anon/authenticated` chỉ SELECT |
| **serving (de_tender_01)** | Schema Postgres giữ 2 bảng public THẬT (`p_agg_*`) |
| **tender01_dbg** | Schema soi/debug (`m_*`) — ảnh tĩnh, KHÔNG qua gate, KHÔNG dùng báo cáo |

---

*Hết tài liệu. Mọi số liệu và cấu trúc đã đối chiếu với file thật trong repo `D:\lakehouse-tender` (kiểm read-only, workflow 6 reader + kiểm chứng đối kháng → verdict "accurate"). Điểm cần soi runtime để chốt tuyệt đối: (1) warehouse vật lý của 15 bảng trong `tender01_cat.iceberg_tables` (`cls` hay `lakehouse`); (2) số dự án runtime = 5 dù manifest 6 dòng.*
