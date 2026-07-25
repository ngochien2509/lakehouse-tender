SET client_encoding = 'UTF8';

DROP TABLE IF EXISTS p_agg_project CASCADE;
CREATE TABLE p_agg_project (
  project_key integer,
  project_id text,
  project_name text,
  building_type text,
  region text,
  year integer,
  tong_amount double precision,
  cfa_m2 double precision,
  don_gia_m2 double precision,
  band_key integer,
  band_label text,
  published_at timestamp
);
INSERT INTO p_agg_project (project_key, project_id, project_name, building_type, region, year, tong_amount, cfa_m2, don_gia_m2, band_key, band_label, published_at) VALUES (5, 'Yen Phong ESR', 'NHÀ XƯỞNG BW YÊN PHONG', 'Công nghiệp', 'Bắc', NULL, 818194243091.034, 161729, 5.05904471734218, 2, '5–6', '2026-07-25T07:00:05');
INSERT INTO p_agg_project (project_key, project_id, project_name, building_type, region, year, tong_amount, cfa_m2, don_gia_m2, band_key, band_label, published_at) VALUES (1, 'Global City CT3', 'KHU ĐÔ THỊ SÀI GÒN BÌNH AN - LÔ CT3', 'Nhà ở cao tầng', 'Nam', 2026, 711406874249.371, 165858.2, 4.28924752740215, 1, '<5', '2026-07-25T07:00:05');
INSERT INTO p_agg_project (project_key, project_id, project_name, building_type, region, year, tong_amount, cfa_m2, don_gia_m2, band_key, band_label, published_at) VALUES (2, 'Mapletree BG', 'MAPLETREE', 'Công nghiệp', 'Bắc', 2024, 580724675733, 95253.4, 6.09662936685725, 3, '6–7', '2026-07-25T07:00:05');
INSERT INTO p_agg_project (project_key, project_id, project_name, building_type, region, year, tong_amount, cfa_m2, don_gia_m2, band_key, band_label, published_at) VALUES (3, 'Mizuki CC5', 'MIZUKI PARK - TÒA NHÀ CC5', 'Nhà ở cao tầng', 'Nam', 2024, 632822067399.303, 87990, 7.19197712693832, 4, '≥7', '2026-07-25T07:00:05');
INSERT INTO p_agg_project (project_key, project_id, project_name, building_type, region, year, tong_amount, cfa_m2, don_gia_m2, band_key, band_label, published_at) VALUES (4, 'Thuan Dao', 'TRUNG TÂM LOGISTICS THUẬN ĐẠO', 'Công nghiệp', 'Nam', NULL, 744391481058.523, 122698, 6.06685912613509, 3, '6–7', '2026-07-25T07:00:05');

DROP TABLE IF EXISTS p_agg_proj_wg CASCADE;
CREATE TABLE p_agg_proj_wg (
  building_type text,
  work_group_key integer,
  group_l1 text,
  group_l2 text,
  tong_amount double precision,
  sum_cfa double precision,
  don_gia_m2 double precision,
  published_at timestamp
);
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Công nghiệp', 6, 'Kết cấu', 'Dầm sàn', 540659163385.099, 379680.4, 1.42398491832894, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Nhà ở cao tầng', 6, 'Kết cấu', 'Dầm sàn', 381985181676.303, 253848.2, 1.50477798021141, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Công nghiệp', 7, 'Kết cấu', 'Khác', 101961327593.696, 379680.4, 0.268545143741147, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Nhà ở cao tầng', 7, 'Kết cấu', 'Khác', 91821908600.9915, 253848.2, 0.361719754565884, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Công nghiệp', 8, 'Kết cấu', 'Móng', 578901444198.77, 379680.4, 1.52470721216784, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Nhà ở cao tầng', 8, 'Kết cấu', 'Móng', 91266559607.222, 253848.2, 0.359532033739936, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Công nghiệp', 9, 'Kết cấu thép', '(thép)', 234750514652.926, 379680.4, 0.618284522068893, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Nhà ở cao tầng', 9, 'Kết cấu thép', '(thép)', 8932739213.60273, 253848.2, 0.035189295073208, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Công nghiệp', 10, 'NA', 'NA', 228392191693.043, 379680.4, 0.601538008527813, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Nhà ở cao tầng', 10, 'NA', 'NA', 113787682923.089, 253848.2, 0.448250895311012, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Công nghiệp', 1, 'Hoàn thiện', 'Khác', 180883579853.95, 379680.4, 0.476410106642192, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Công nghiệp', 2, 'Hoàn thiện', 'Nền', 90837049594.6047, 379680.4, 0.239246085904368, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Công nghiệp', 3, 'Hoàn thiện', 'Trần', 10361377116.5266, 379680.4, 0.0272897339881822, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Công nghiệp', 4, 'Hoàn thiện', 'Tường', 68814702432.5876, 379680.4, 0.181243757730417, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Công nghiệp', 5, 'Kết cấu', 'Cột vách', 107749049361.354, 379680.4, 0.283788811224794, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Nhà ở cao tầng', 1, 'Hoàn thiện', 'Khác', 129043039629.146, 253848.2, 0.508347270648939, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Nhà ở cao tầng', 2, 'Hoàn thiện', 'Nền', 28736018561.6828, 253848.2, 0.113201584890824, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Nhà ở cao tầng', 3, 'Hoàn thiện', 'Trần', 50927769747.1751, 253848.2, 0.200622930346463, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Nhà ở cao tầng', 4, 'Hoàn thiện', 'Tường', 254283060427.414, 253848.2, 1.00171307272383, '2026-07-25T07:00:05');
INSERT INTO p_agg_proj_wg (building_type, work_group_key, group_l1, group_l2, tong_amount, sum_cfa, don_gia_m2, published_at) VALUES ('Nhà ở cao tầng', 5, 'Kết cấu', 'Cột vách', 193444981262.047, 253848.2, 0.762049844206291, '2026-07-25T07:00:05');

-- ===== kpi_views.sql (DATA-CONTRACT §3) =====
-- kpi_views.sql — 4 chỉ số bất biến cho Dashboard "Tra cứu Đơn giá Đấu thầu"
-- Áp lên tầng publish (PostgreSQL `serving` local HOẶC Supabase public schema).
-- Idempotent: CREATE OR REPLACE. Chạy SAU mỗi lần đổi schema publish.
-- LƯU Ý VẬN HÀNH: job publish/sync phải dùng overwrite + truncate=true, nếu không
-- DROP TABLE sẽ vỡ vì view phụ thuộc (xem DATA-CONTRACT-DASHBOARD.md §4.1).

-- ═══ ① Tổng số dự án theo 3 vùng — LUÔN đúng 3 dòng ═══════════════════════
CREATE OR REPLACE VIEW v_kpi1_projects_by_region AS
SELECT r.thu_tu,
       r.region,
       COUNT(p.project_id)::int AS so_du_an
FROM (VALUES (1, 'Bắc'), (2, 'Trung'), (3, 'Nam')) AS r(thu_tu, region)
LEFT JOIN p_agg_project p ON p.region = r.region
GROUP BY r.thu_tu, r.region
ORDER BY r.thu_tu;

-- ═══ ② Phân bổ dự án theo khoảng đơn giá/m² × loại hình × vùng — full lưới ═══
CREATE OR REPLACE VIEW v_kpi2_band_distribution AS
WITH bands(band_key, band_label) AS (
    VALUES (1, '<5'), (2, '5–6'), (3, '6–7'), (4, '≥7')
), types AS (
    SELECT DISTINCT building_type FROM p_agg_project
), regions(region) AS (
    VALUES ('Bắc'), ('Trung'), ('Nam')
), counted AS (
    SELECT band_key, building_type, region, COUNT(*)::int AS n
    FROM p_agg_project
    WHERE don_gia_m2 IS NOT NULL
    GROUP BY band_key, building_type, region
)
SELECT b.band_key, b.band_label, t.building_type, r.region,
       COALESCE(c.n, 0) AS so_du_an
FROM bands b
CROSS JOIN types t
CROSS JOIN regions r
LEFT JOIN counted c
       ON c.band_key = b.band_key
      AND c.building_type = t.building_type
      AND c.region = r.region
ORDER BY b.band_key, t.building_type, r.region;

-- ═══ ③ Top dự án đơn giá/m² CAO / THẤP nhất theo loại hình (N = 5) ═══════════
CREATE OR REPLACE VIEW v_kpi3_top_projects AS
WITH ranked AS (
    SELECT project_id, project_name, building_type, region, year,
           don_gia_m2, band_label,
           RANK() OVER (PARTITION BY building_type ORDER BY don_gia_m2 DESC) AS rk_cao,
           RANK() OVER (PARTITION BY building_type ORDER BY don_gia_m2 ASC)  AS rk_thap
    FROM p_agg_project
    WHERE don_gia_m2 IS NOT NULL
)
SELECT project_id, project_name, building_type, region, year, don_gia_m2, band_label,
       'CAO'  AS chieu, rk_cao  AS hang
FROM ranked WHERE rk_cao <= 5
UNION ALL
SELECT project_id, project_name, building_type, region, year, don_gia_m2, band_label,
       'THẤP' AS chieu, rk_thap AS hang
FROM ranked WHERE rk_thap <= 5
ORDER BY building_type, chieu, hang;

-- ═══ ④ TB đơn giá/m² theo đầu mục lớn — LUÔN 7 đầu mục chuẩn × loại hình ═════
-- Nhãn CHÍNH XÁC theo Rulebook 08_dashboard (kể cả '(thép)').
CREATE OR REPLACE VIEW v_kpi4_avg_by_workgroup AS
WITH scaffold(thu_tu, group_l1, group_l2, is_required) AS (
    VALUES (1, 'Kết cấu',      'Móng',     true),
           (2, 'Kết cấu',      'Dầm sàn',  true),
           (3, 'Kết cấu',      'Cột vách', true),
           (4, 'Kết cấu thép', '(thép)',   true),
           (5, 'Hoàn thiện',   'Tường',    true),
           (6, 'Hoàn thiện',   'Nền',      true),
           (7, 'Hoàn thiện',   'Trần',     true),
           (8, 'Kết cấu',      'Khác',     false),
           (9, 'Hoàn thiện',   'Khác',     false)
), types AS (
    SELECT DISTINCT building_type FROM p_agg_project
)
SELECT s.thu_tu, s.group_l1, s.group_l2, s.is_required, t.building_type,
       w.don_gia_m2, w.tong_amount, w.sum_cfa
FROM scaffold s
CROSS JOIN types t
LEFT JOIN p_agg_proj_wg w
       ON w.group_l1 = s.group_l1
      AND w.group_l2 = s.group_l2
      AND w.building_type = t.building_type
ORDER BY s.thu_tu, t.building_type;

-- ═══ GATE — backend /api/health đọc view này; passed=false → degraded ════════
CREATE OR REPLACE VIEW v_kpi_gate AS
SELECT 'kpi1_du_3_vung' AS check_name,
       (SELECT COUNT(*) FROM v_kpi1_projects_by_region) = 3 AS passed,
       'phải đúng 3 dòng Bắc/Trung/Nam' AS detail
UNION ALL
SELECT 'kpi1_khop_tong',
       (SELECT SUM(so_du_an) FROM v_kpi1_projects_by_region)
         = (SELECT COUNT(*) FROM p_agg_project),
       'Σ vùng = tổng dự án publish'
UNION ALL
SELECT 'kpi2_full_luoi',
       (SELECT COUNT(*) FROM v_kpi2_band_distribution)
         = 4 * 3 * (SELECT COUNT(DISTINCT building_type) FROM p_agg_project),
       '4 band × 3 vùng × N loại hình'
UNION ALL
SELECT 'kpi3_du_2_chieu',
       NOT EXISTS (
           SELECT 1 FROM (SELECT DISTINCT building_type FROM p_agg_project) t
           WHERE NOT EXISTS (SELECT 1 FROM v_kpi3_top_projects k
                             WHERE k.building_type = t.building_type AND k.chieu = 'CAO')
              OR NOT EXISTS (SELECT 1 FROM v_kpi3_top_projects k
                             WHERE k.building_type = t.building_type AND k.chieu = 'THẤP')
       ),
       'mỗi loại hình có cả chiều CAO và THẤP'
UNION ALL
SELECT 'kpi4_du_7_dau_muc',
       (SELECT COUNT(*) FROM v_kpi4_avg_by_workgroup WHERE is_required)
         = 7 * (SELECT COUNT(DISTINCT building_type) FROM p_agg_project),
       '7 đầu mục bắt buộc × N loại hình'
UNION ALL
SELECT 'don_gia_duong',
       NOT EXISTS (SELECT 1 FROM p_agg_project WHERE don_gia_m2 <= 0),
       'đơn giá/m² > 0 (GE mirror)'
UNION ALL
SELECT 'publish_tuoi_24h',
       (SELECT MAX(published_at) FROM p_agg_project) > now() - interval '24 hours',
       'dữ liệu publish trong 24h';
