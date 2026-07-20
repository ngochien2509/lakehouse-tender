# schema_def.py — NGUỒN SỰ THẬT của Data Dictionary + Data Model (Silver+Gold)
# Cột: (name, sql_type, nullable, key_role, unit, domain, description_vi, source_or_derivation, dq_rule, example)
# nullable: "NOT NULL" | "NULL"
# domain = ràng buộc máy đọc ĐƯỢC MÔ TẢ (∈ dim_x / → dim_x / ≥0 / >0 / {enum} / regex); "" nếu không có
# Nguồn nội dung: Spec_data_model_va_dictionary_Silver_Gold_v1.md §3 (12-field template §3.1)

def C(name, t, null, role="attribute", unit="", domain="", desc="", source="", dq="", example=""):
    return {"name": name, "sql_type": t, "nullable": null, "key_role": role,
            "unit": unit, "domain": domain, "description_vi": desc,
            "source_or_derivation": source, "dq_rule": dq, "example": example}

# ---- SILVER: s_boq_item (38 cột) ----
S_BOQ_ITEM = [
    C("project", "varchar", "NOT NULL", "NK|FK", "", "", "tên dự án; 1/4 khóa tự nhiên; FK→dim_project", "nguồn", "khóa tự nhiên: NOT NULL + không trùng bộ khóa", "Yen Phong ESR"),
    C("source_file", "varchar", "NOT NULL", "NK", "", "", "tên file BOQ; CỘT MỚI — bảo đảm duy nhất khi gộp nhiều BOQ", "parser", "khóa tự nhiên: NOT NULL + không trùng bộ khóa", ""),
    C("source_sheet", "varchar", "NOT NULL", "NK", "", "", "tên sheet/Bill", "nguồn", "khóa tự nhiên: NOT NULL + không trùng bộ khóa", "B1_Prelims"),
    C("excel_row", "int", "NOT NULL", "NK", "", "", "số dòng Excel", "nguồn", "khóa tự nhiên: NOT NULL + không trùng bộ khóa", "10"),
    C("bill_code", "varchar", "NULL", "attribute", "", "", "mã Bill", "nguồn", "", ""),
    C("section_header", "varchar", "NULL", "attribute", "", "", "tiêu đề section", "parser", "", ""),
    C("item_ref", "varchar", "NULL", "degenerate", "", "", "số hiệu item", "nguồn", "", ""),
    C("item_code", "varchar", "NULL", "attribute", "", "", "cost-code; ~45–61% NULL (3 dự án)", "nguồn", "", ""),
    C("category_raw", "varchar", "NULL", "attribute", "", "", "phân loại thô; 0% ở Mizuki/GlobalCity/Mapletree", "nguồn", "", ""),
    C("description_en", "text", "NULL", "attribute", "", "", "mô tả EN", "nguồn", "", ""),
    C("description_vi", "text", "NULL", "attribute", "", "", "mô tả VN; ~45–61% NULL", "nguồn", "", ""),
    C("unit_raw", "varchar(32)", "NULL", "attribute", "", "", "đơn vị thô", "nguồn", "", ""),
    C("unit_canonical", "varchar(16)", "NULL", "FK", "", "∈ dim_unit", "đơn vị đo đã chuẩn hóa; NOT NULL trên fact (item có giá)", "chuẩn hóa unit_raw", "∈ dim_unit", "m2"),
    C("quantity", "decimal(18,3)", "NULL", "measure", "", "≥ 0", "số lượng (khối lượng công tác)", "parse số VN", "≥ 0", ""),
    C("rate_material", "decimal(18,2)", "NULL", "measure", "VND", "≥ 0", "đơn giá vật liệu", "nguồn", "≥ 0", ""),
    C("rate_labour", "decimal(18,2)", "NULL", "measure", "VND", "≥ 0", "đơn giá nhân công", "nguồn", "≥ 0", ""),
    C("rate_total", "decimal(18,2)", "NULL", "measure", "VND", "≥ 0", "đơn giá tổng hợp (vật liệu+nhân công)", "nguồn", "≥ 0", ""),
    C("amount", "decimal(18,2)", "NULL", "measure", "VND", "≥ 0", "thành tiền (mỏ neo); NULL khi !is_priced", "amt else qty×rate_total", "≥ 0; amount ≈ quantity × rate_total", "138913252"),
    C("block_zone", "varchar", "NULL", "attribute", "", "", "zone thô; thay bởi loc_block", "nguồn", "", ""),
    C("remark", "text", "NULL", "attribute", "", "", "ghi chú", "nguồn", "", ""),
    C("is_priced", "boolean", "NOT NULL", "flag", "", "{true,false}", "cờ đánh dấu item có giá; lọc 8.024/10.458", "bool(line_amt)", "∈ {true,false}, NOT NULL", "true"),
    C("section_path", "varchar", "NULL", "attribute", "", "", "section phân cấp", "parser", "", ""),
    C("zone_hint", "varchar", "NULL", "attribute", "", "", "gợi ý vị trí", "rulebook", "", ""),
    C("disc", "varchar(16)", "NOT NULL", "FK", "", "∈ dim_disc", "bộ môn/discipline (facet T1)", "rulebook cascade", "∈ dim tương ứng; NOT NULL (token)", "KC"),
    C("disc_parent", "varchar(16)", "NOT NULL", "attribute", "", "", "bộ môn cha; rollup MEP", "rulebook", "", ""),
    C("loc_block", "varchar(16)", "NOT NULL", "degenerate", "", "", "khối nhà; NA nếu 1 toà; facet T2 (ngoài class_key)", "rulebook", "", ""),
    C("loc_zone", "varchar(16)", "NOT NULL", "FK", "", "∈ dim_loc_zone", "khu vực/zone (facet T3)", "rulebook", "∈ dim tương ứng; NOT NULL (token)", ""),
    C("comp", "varchar(16)", "NOT NULL", "FK", "", "∈ dim_comp", "cấu kiện/component (facet T4)", "rulebook", "∈ dim tương ứng; NOT NULL (token)", ""),
    C("mat", "varchar(16)", "NOT NULL", "FK", "", "∈ dim_mat", "vật liệu/material (facet T5)", "rulebook", "∈ dim tương ứng; NOT NULL (token)", ""),
    C("wg_l1", "varchar", "NOT NULL", "attribute", "", "", "nhóm công tác cấp 1 (KC/Thép/HT…); →dim_work_group.group_l1; NA nếu !priced", "ánh xạ disc+comp", "", "Kết cấu"),
    C("wg_l2", "varchar", "NOT NULL", "attribute", "", "", "nhóm công tác cấp 2 (Móng/Dầm sàn/…); →dim_work_group.group_l2; NA nếu !priced", "ánh xạ disc+comp", "", "Móng"),
    C("class_code", "varchar(64)", "NOT NULL", "attribute", "", "", "tổ hợp 5 trường; chỉ hiển thị", "rulebook", "", ""),
    C("class_key", "varchar(64)", "NOT NULL", "attribute", "", "", "tổ hợp 4 facet", "rulebook", "", ""),
    C("class_source", "varchar(16)", "NOT NULL", "lineage", "", "", "tầng tín hiệu", "rulebook", "", ""),
    C("class_note", "text", "NULL", "lineage", "", "", "lý do fallback phân loại (free-text); debug/lineage", "rulebook", "", ""),
    C("vocab_version", "varchar(16)", "NOT NULL", "lineage", "", "", "phiên bản vocab dùng khi phân loại (lineage), vd 2.1.0", "classify", "", ""),
    C("rulebook_version", "varchar(16)", "NOT NULL", "lineage", "", "", "phiên bản rulebook dùng khi phân loại (lineage), vd 3.1.0", "classify", "", ""),
    C("is_in_scope", "boolean", "NOT NULL", "flag", "", "{true,false}", "cờ item nằm trong phạm vi tính KPI; CỘT MỚI", "policy §5", "∈ {true,false}, NOT NULL", ""),
]

# ---- SILVER: s_project / dim_project dùng chung cột lõi ----
S_PROJECT = [
    C("project_id", "varchar", "NOT NULL", "PK|NK", "", "", "duy nhất (định danh dự án)", "spike_meta", "duy nhất, NOT NULL", "Yen Phong ESR"),
    C("project_name", "varchar", "NULL", "attribute", "", "", "tên đầy đủ", "nguồn", "", ""),
    C("building_type", "varchar", "NOT NULL", "attribute", "", "{Nhà ở cao tầng,Thấp tầng,Công nghiệp}", "loại hình công trình", "nguồn", "∈ {Nhà ở cao tầng,Thấp tầng,Công nghiệp}", "Công nghiệp"),
    C("region", "varchar", "NOT NULL", "attribute", "", "{Bắc,Trung,Nam}", "vùng miền", "chuẩn hóa tỉnh", "∈ {Bắc,Trung,Nam}", "Bắc"),
    C("province", "varchar", "NULL", "attribute", "", "", "tỉnh/thành", "nguồn", "", ""),
    C("year", "int", "NULL", "attribute", "", "", "năm dự án; NULL nếu thiếu (§5.4)", "ngày nộp/tên file", "", ""),
    C("cfa_m2", "decimal(18,2)", "NOT NULL", "measure", "m2", "> 0", "diện tích sàn xây dựng (CFA); mẫu số đơn giá/m²", "nguồn", "> 0, NOT NULL", "161729"),
    C("nsa_m2", "decimal(18,2)", "NULL", "attribute", "m2", "", "net sellable area (NSA); độ phủ thấp dữ liệu", "nguồn", "", ""),
    C("gfa_m2", "decimal(18,2)", "NULL", "attribute", "m2", "", "gross floor area (GFA); độ phủ thấp dữ liệu", "nguồn", "", ""),
    C("gba_m2", "decimal(18,2)", "NULL", "attribute", "m2", "", "gross building area (GBA); độ phủ thấp dữ liệu", "nguồn", "", ""),
    C("land_m2", "decimal(18,2)", "NULL", "attribute", "m2", "", "diện tích đất (land area); độ phủ thấp dữ liệu", "nguồn", "", ""),
]

# ---- GOLD: dim_project (thêm surrogate) ----
DIM_PROJECT = [C("project_key", "int", "NOT NULL", "PK", "", "", "surrogate key (khóa thay thế)", "seed", "", "")] + \
    [c for c in S_PROJECT if c["name"] != "project_id"] + \
    [C("project_id", "varchar", "NOT NULL", "NK", "", "", "duy nhất (định danh dự án, tham chiếu s_project)", "s_project", "duy nhất, NOT NULL", "Yen Phong ESR")]

# ---- GOLD: template dim facet (disc/loc_zone/comp/mat) ----
def dim_facet(facet):
    return [
        C(f"{facet}_key", "int", "NOT NULL", "PK", "", "", "surrogate key (khóa thay thế)", "seed", "", ""),
        C("code", "varchar(16)", "NOT NULL", "NK", "", r"^[A-Z0-9_]+$", "mã facet (code)", "Codebook", "duy nhất/dim; regex ^[A-Z0-9_]+$", "KC"),
        C("label_vi", "varchar", "NOT NULL", "attribute", "", "", "nhãn VN", "Codebook", "", "Kết cấu"),
        C("label_en", "varchar", "NULL", "attribute", "", "", "nhãn EN; điền dần", "Codebook", "", ""),
        C("std_ref", "varchar", "NULL", "attribute", "", "", "tham chiếu chuẩn (UniFormat/…)", "Codebook", "", ""),
        C("family", "varchar", "NULL", "attribute", "", "", "nhóm gộp", "Codebook", "", ""),
        C("tier", "varchar", "NOT NULL", "attribute", "", "{ACTIVE,RESERVED}", "cấp bậc sử dụng mã (tier)", "Codebook", "", "ACTIVE"),
        C("n_5mau", "int", "NULL", "attribute", "", "", "số quan sát; re-run v3.1.0", "probe", "", ""),
        C("status", "varchar", "NOT NULL", "attribute", "", "{current,superseded}", "trạng thái mã (status)", "Codebook", "", "current"),
        C("superseded_by", "varchar", "NULL", "attribute", "", "", "mã thay thế", "Codebook", "", ""),
    ]

DIM_WORK_GROUP = [
    C("work_group_key", "int", "NOT NULL", "PK", "", "", "surrogate key (khóa thay thế)", "seed", "", ""),
    C("group_l1", "varchar", "NOT NULL", "attribute", "", "{Kết cấu,Kết cấu thép,Hoàn thiện,MEP,Hạ tầng,Prelims,Provisional}", "nhóm công tác cấp 1; cấp 1 bảng ④", "ánh xạ", "", "Kết cấu"),
    C("group_l2", "varchar", "NOT NULL", "attribute", "", "{Móng,Dầm sàn,Cột vách,Tường,Nền,Trần,(thép),Khác}", "nhóm công tác cấp 2; cấp 2 bảng ④", "ánh xạ", "", "Móng"),
    C("disc_match", "varchar", "NULL", "attribute", "", "", "luật disc (điều kiện khớp discipline)", "ánh xạ", "", ""),
    C("comp_match", "varchar", "NULL", "attribute", "", "", "luật comp (điều kiện khớp component)", "ánh xạ", "", ""),
]

DIM_UNIT = [
    C("unit_key", "int", "NOT NULL", "PK", "", "", "surrogate key (khóa thay thế)", "seed", "", ""),
    C("unit_canonical", "varchar(16)", "NOT NULL", "NK", "", "", "đơn vị chuẩn", "seed", "", ""),
    C("unit_group", "varchar", "NULL", "attribute", "", "", "nhóm đơn vị", "seed", "", ""),
]

DIM_PRICE_BAND = [
    C("band_key", "int", "NOT NULL", "PK", "", "", "surrogate key (khóa thay thế)", "seed", "", ""),
    C("band_label", "varchar", "NOT NULL", "attribute", "", "<5 / 5–6 / 6–7 / ≥7", "nhãn khoảng đơn giá (band)", "cấu hình §5.5", "", "5–6"),
    C("lo", "decimal(18,3)", "NULL", "attribute", "triệu/m2", "", "cận dưới", "cấu hình", "", ""),
    C("hi", "decimal(18,3)", "NULL", "attribute", "triệu/m2", "", "cận trên", "cấu hình", "", ""),
]

# ---- GOLD: fact_boq_item ----
FACT_BOQ_ITEM = [
    C("project_key", "int", "NOT NULL", "FK", "", "→dim_project", "khóa ngoại tới dim_project (surrogate)", "join", "FK toàn vẹn fact→dim", ""),
    C("disc_key", "int", "NOT NULL", "FK", "", "→dim_disc", "khóa ngoại tới dim_disc (surrogate)", "join", "FK toàn vẹn fact→dim", ""),
    C("loc_zone_key", "int", "NOT NULL", "FK", "", "→dim_loc_zone", "khóa ngoại tới dim_loc_zone (surrogate)", "join", "FK toàn vẹn fact→dim", ""),
    C("comp_key", "int", "NOT NULL", "FK", "", "→dim_comp", "khóa ngoại tới dim_comp (surrogate)", "join", "FK toàn vẹn fact→dim", ""),
    C("mat_key", "int", "NOT NULL", "FK", "", "→dim_mat", "khóa ngoại tới dim_mat (surrogate)", "join", "FK toàn vẹn fact→dim", ""),
    C("work_group_key", "int", "NOT NULL", "FK", "", "→dim_work_group", "khóa ngoại tới dim_work_group (surrogate)", "join", "FK toàn vẹn fact→dim", ""),
    C("unit_key", "int", "NOT NULL", "FK", "", "→dim_unit", "khóa ngoại tới dim_unit (surrogate)", "join", "FK toàn vẹn fact→dim", ""),
    C("source_file", "varchar", "NOT NULL", "degenerate", "", "", "khóa tự nhiên (degenerate dimension, kế thừa s_boq_item)", "s_boq_item", "", ""),
    C("source_sheet", "varchar", "NOT NULL", "degenerate", "", "", "khóa tự nhiên (degenerate dimension, kế thừa s_boq_item)", "s_boq_item", "", ""),
    C("excel_row", "int", "NOT NULL", "degenerate", "", "", "khóa tự nhiên (degenerate dimension, kế thừa s_boq_item)", "s_boq_item", "", ""),
    C("item_ref", "varchar", "NULL", "degenerate", "", "", "số hiệu item", "s_boq_item", "", ""),
    C("loc_block", "varchar(16)", "NOT NULL", "degenerate", "", "", "khối nhà (degenerate dimension)", "s_boq_item", "", ""),
    C("quantity", "decimal(18,3)", "NULL", "measure", "", "≥ 0", "số lượng (khối lượng công tác)", "s_boq_item", "≥ 0", ""),
    C("rate_material", "decimal(18,2)", "NULL", "measure", "VND", "≥ 0", "đơn giá vật liệu", "s_boq_item", "≥ 0", ""),
    C("rate_labour", "decimal(18,2)", "NULL", "measure", "VND", "≥ 0", "đơn giá nhân công", "s_boq_item", "≥ 0", ""),
    C("rate_total", "decimal(18,2)", "NULL", "measure", "VND", "≥ 0", "đơn giá tổng hợp", "s_boq_item", "≥ 0", ""),
    C("amount", "decimal(18,2)", "NOT NULL", "measure", "VND", "≥ 0", "thành tiền; grain = item có giá", "s_boq_item", "≥ 0; amount ≈ quantity × rate_total", ""),
    C("is_in_scope", "boolean", "NOT NULL", "flag", "", "{true,false}", "cờ item nằm trong phạm vi tính KPI", "policy §5", "∈ {true,false}, NOT NULL", ""),
]

AGG_PROJECT = [
    C("project_key", "int", "NOT NULL", "FK", "", "→dim_project", "khóa dự án", "join", "FK toàn vẹn fact→dim", ""),
    C("project_id", "varchar", "NOT NULL", "NK", "", "", "mã dự án (denorm)", "dim_project", "duy nhất, NOT NULL", "Yen Phong ESR"),
    C("project_name", "varchar", "NULL", "attribute", "", "", "tên dự án (denorm)", "dim_project", "", ""),
    C("building_type", "varchar", "NOT NULL", "attribute", "", "{Nhà ở cao tầng,Thấp tầng,Công nghiệp}", "loại hình (denorm)", "dim_project", "∈ {Nhà ở cao tầng,Thấp tầng,Công nghiệp}", "Công nghiệp"),
    C("region", "varchar", "NOT NULL", "attribute", "", "{Bắc,Trung,Nam}", "vùng (denorm)", "dim_project", "∈ {Bắc,Trung,Nam}", "Bắc"),
    C("year", "int", "NULL", "attribute", "", "", "năm (denorm)", "dim_project", "", ""),
    C("tong_amount", "decimal(18,2)", "NOT NULL", "measure", "VND", "", "Σ amount(is_in_scope)", "agg", "", ""),
    C("cfa_m2", "decimal(18,2)", "NOT NULL", "measure", "m2", "> 0", "diện tích sàn CFA", "dim_project", "> 0, NOT NULL", "161729"),
    C("don_gia_m2", "decimal(18,3)", "NOT NULL", "measure", "triệu/m2", "> 0", "đơn giá/m² tổng (KPI ②③)", "tong/cfa", "> 0", "5.059"),
    C("band_key", "int", "NOT NULL", "FK", "", "→dim_price_band", "khóa khoảng", "phân band", "", ""),
    C("band_label", "varchar", "NOT NULL", "attribute", "", "<5 / 5–6 / 6–7 / ≥7", "nhãn khoảng (denorm)", "dim_price_band", "", "5–6"),
]

AGG_PROJ_WG = [
    C("building_type", "varchar", "NOT NULL", "attribute", "", "{Nhà ở cao tầng,Thấp tầng,Công nghiệp}", "loại hình", "dim_project", "∈ {Nhà ở cao tầng,Thấp tầng,Công nghiệp}", "Công nghiệp"),
    C("work_group_key", "int", "NOT NULL", "FK", "", "→dim_work_group", "khóa nhóm công tác", "agg", "", ""),
    C("group_l1", "varchar", "NOT NULL", "attribute", "", "{Kết cấu,Kết cấu thép,Hoàn thiện,MEP,Hạ tầng,Prelims,Provisional}", "nhóm cấp 1 (denorm)", "dim_work_group", "", "Kết cấu"),
    C("group_l2", "varchar", "NOT NULL", "attribute", "", "{Móng,Dầm sàn,Cột vách,Tường,Nền,Trần,(thép),Khác}", "nhóm cấp 2 (denorm)", "dim_work_group", "", "Móng"),
    C("tong_amount", "decimal(18,2)", "NOT NULL", "measure", "VND", "", "Σ chi phí nhóm", "agg", "Σ nhóm = Σ tổng in_scope theo loại hình", ""),
    C("sum_cfa", "decimal(18,2)", "NOT NULL", "measure", "m2", "", "Σ CFA loại hình (pooled)", "agg", "", ""),
    C("don_gia_m2", "decimal(18,3)", "NOT NULL", "measure", "triệu/m2", "> 0", "đơn giá/m² theo nhóm (KPI ④)", "tong/sum_cfa", "> 0", "1.623"),
]

# ---- PUBLIC: mirror 1:1 của Gold agg + published_at (pass-through, §6.4) ----
PUBLISHED_AT = C("published_at", "timestamp", "NOT NULL", "lineage", "", "", "dấu thời gian publish", "publish job", "", "")
P_AGG_PROJECT = AGG_PROJECT + [PUBLISHED_AT]
P_AGG_PROJ_WG = AGG_PROJ_WG + [PUBLISHED_AT]

TABLES = [
    {"layer": "silver", "name": "s_boq_item", "columns": S_BOQ_ITEM},
    {"layer": "silver", "name": "s_project", "columns": S_PROJECT},
    {"layer": "gold", "name": "fact_boq_item", "columns": FACT_BOQ_ITEM},
    {"layer": "gold", "name": "dim_project", "columns": DIM_PROJECT},
    {"layer": "gold", "name": "dim_disc", "columns": dim_facet("disc")},
    {"layer": "gold", "name": "dim_loc_zone", "columns": dim_facet("loc_zone")},
    {"layer": "gold", "name": "dim_comp", "columns": dim_facet("comp")},
    {"layer": "gold", "name": "dim_mat", "columns": dim_facet("mat")},
    {"layer": "gold", "name": "dim_work_group", "columns": DIM_WORK_GROUP},
    {"layer": "gold", "name": "dim_unit", "columns": DIM_UNIT},
    {"layer": "gold", "name": "dim_price_band", "columns": DIM_PRICE_BAND},
    {"layer": "gold", "name": "agg_project", "columns": AGG_PROJECT},
    {"layer": "gold", "name": "agg_proj_wg", "columns": AGG_PROJ_WG},
    {"layer": "public", "name": "p_agg_project", "columns": P_AGG_PROJECT},
    {"layer": "public", "name": "p_agg_proj_wg", "columns": P_AGG_PROJ_WG},
]

# FK cho DBML: (bảng_con, cột_con, bảng_cha, cột_cha)
FKS = [
    ("fact_boq_item", "project_key", "dim_project", "project_key"),
    ("fact_boq_item", "disc_key", "dim_disc", "disc_key"),
    ("fact_boq_item", "loc_zone_key", "dim_loc_zone", "loc_zone_key"),
    ("fact_boq_item", "comp_key", "dim_comp", "comp_key"),
    ("fact_boq_item", "mat_key", "dim_mat", "mat_key"),
    ("fact_boq_item", "work_group_key", "dim_work_group", "work_group_key"),
    ("fact_boq_item", "unit_key", "dim_unit", "unit_key"),
    ("agg_project", "project_key", "dim_project", "project_key"),
    ("agg_project", "band_key", "dim_price_band", "band_key"),
    ("agg_proj_wg", "work_group_key", "dim_work_group", "work_group_key"),
]

# Chức năng + grain mô tả từng bảng (nội dung tường thuật cho tài liệu catalog)
TABLE_DOC = {
    "s_boq_item": {"function": "Bảng item-level BOQ đã làm sạch & chuẩn hóa: gộp dữ liệu sạch + 5 facet phân loại + cờ giá. Trọng tâm tầng Silver.", "grain": "1 dòng BOQ (cả không giá) — 10.458 dòng"},
    "s_project": {"function": "Metadata dự án đã chuẩn hóa: loại hình, vùng (Bắc/Trung/Nam), năm, CFA + diện tích phụ.", "grain": "1 dự án — 5 dòng"},
    "fact_boq_item": {"function": "Bảng sự kiện trung tâm của star: mỗi item có giá, mang các đo lường (khối lượng/đơn giá/thành tiền) và FK tới các chiều.", "grain": "1 item có giá — 8.024 dòng"},
    "dim_project": {"function": "Chiều dự án (loại hình/vùng/năm/CFA), có surrogate project_key.", "grain": "1 dự án"},
    "dim_disc": {"function": "Chiều bộ môn (facet T1) — controlled vocabulary seed từ Codebook.", "grain": "1 mã bộ môn — 24 mã"},
    "dim_loc_zone": {"function": "Chiều vị trí zone (facet T3) — vocab từ Codebook.", "grain": "1 mã zone — 13 mã"},
    "dim_comp": {"function": "Chiều cấu kiện (facet T4) — vocab từ Codebook.", "grain": "1 mã cấu kiện — 42 mã"},
    "dim_mat": {"function": "Chiều vật liệu (facet T5) — vocab từ Codebook.", "grain": "1 mã vật liệu — 82 mã"},
    "dim_work_group": {"function": "Chiều nhóm công tác 2 cấp (group_l1/l2), ánh xạ từ (disc, comp) — quyết định các ô bảng ④.", "grain": "1 nhóm công tác"},
    "dim_unit": {"function": "Chiều đơn vị đo chuẩn hóa.", "grain": "1 đơn vị"},
    "dim_price_band": {"function": "Chiều khoảng đơn giá/m² (4 band <5/5–6/6–7/≥7) phục vụ biểu đồ ②.", "grain": "1 khoảng"},
    "agg_project": {"function": "Tổng hợp cấp dự án: đơn giá/m² tổng = Σ chi phí ÷ CFA; denormalize nhãn dim để phục vụ ②③.", "grain": "1 dự án"},
    "agg_proj_wg": {"function": "Tổng hợp loại hình × nhóm công tác: đơn giá/m² pooled = Σall ÷ Σcfa; nuôi bảng ④.", "grain": "loại hình × nhóm công tác"},
    "p_agg_project": {"function": "Bản publish 1:1 của agg_project sang PostgreSQL (+published_at), phẳng & chart-ready cho Superset ①②③.", "grain": "1 dự án"},
    "p_agg_proj_wg": {"function": "Bản publish 1:1 của agg_proj_wg sang PostgreSQL (+published_at), nuôi biểu đồ ④.", "grain": "loại hình × nhóm công tác"},
}

def columns_of(table_name):
    for t in TABLES:
        if t["name"] == table_name:
            return t["columns"]
    raise KeyError(table_name)
