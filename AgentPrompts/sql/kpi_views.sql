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
