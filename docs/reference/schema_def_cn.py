# schema_def_cn.py — Data Model phiên bản CODE-NEW (CN-1.0.0), SONG SONG với schema_def.py.
# Khác biệt so với bản cũ (chỉ ở các bảng chạm facet):
#   - s_boq_item: 5 cột facet T1..T5 (thay disc/disc_parent/loc_block/loc_zone/comp/mat),
#     class_key = T1-T3-T4-T5 (T2 khối nhà là vocab MỞ, ngoài khoá phổ quát),
#     lineage = rule_T1/T3/T4/T5 (luật nào gán — thay class_source) + rulebook_cn_version.
#   - dim facet: dim_t1/dim_t3/dim_t4/dim_t5 seed TRỰC TIẾP từ sheet 01_vocab của
#     Rulebook_CodeNew_v1.0.xlsx (một nguồn chân lý); T2 là degenerate trên fact.
# Các bảng không chạm facet (s_project, dim_project, dim_work_group, dim_unit,
# dim_price_band, agg_*, p_*) TÁI DÙNG nguyên vẹn từ schema_def.
from schema_def import (C, S_PROJECT, DIM_PROJECT, DIM_WORK_GROUP, DIM_UNIT,
                        DIM_PRICE_BAND, AGG_PROJECT, AGG_PROJ_WG,
                        P_AGG_PROJECT, P_AGG_PROJ_WG)

FACETS_CN = ["T1", "T3", "T4", "T5"]          # 4 facet vocab ĐÓNG (có dim); T2 MỞ (degenerate)

_FACET_DESC = {"T1": "bộ môn/hạng mục", "T2": "khối nhà (vocab MỞ theo dự án)",
               "T3": "khối tích/vị trí", "T4": "cấu kiện", "T5": "vật liệu/công tác"}

S_BOQ_ITEM_CN = [
    C("project", "varchar", "NOT NULL", "NK|FK", "", "", "tên dự án; FK→dim_project", "nguồn", "khóa tự nhiên", "Yen Phong ESR"),
    C("source_file", "varchar", "NOT NULL", "NK", "", "", "tên file BOQ", "map project→file", "", ""),
    C("source_sheet", "varchar", "NOT NULL", "NK", "", "", "tên sheet/Bill", "nguồn", "", "B1_Prelims"),
    C("excel_row", "int", "NOT NULL", "NK", "", "", "số dòng Excel", "nguồn", "", "10"),
    C("bill_code", "varchar", "NULL", "attribute", "", "", "mã Bill", "nguồn", "", ""),
    C("section_header", "varchar", "NULL", "attribute", "", "", "tiêu đề section", "parser", "", ""),
    C("item_ref", "varchar", "NULL", "degenerate", "", "", "số hiệu item", "nguồn", "", ""),
    C("item_code", "varchar", "NULL", "attribute", "", "", "cost-code", "nguồn", "", ""),
    C("category_raw", "varchar", "NULL", "attribute", "", "", "phân loại thô", "nguồn", "", ""),
    C("description_en", "text", "NULL", "attribute", "", "", "mô tả EN", "nguồn", "", ""),
    C("description_vi", "text", "NULL", "attribute", "", "", "mô tả VN", "nguồn", "", ""),
    C("unit_raw", "varchar(32)", "NULL", "attribute", "", "", "đơn vị thô", "nguồn", "", ""),
    C("unit_canonical", "varchar(16)", "NULL", "FK", "", "∈ dim_unit", "đơn vị chuẩn hóa", "chuẩn hóa", "∈ dim_unit", "m2"),
    C("quantity", "decimal(18,3)", "NULL", "measure", "", "≥ 0", "khối lượng", "parse", "≥ 0", ""),
    C("rate_material", "decimal(18,2)", "NULL", "measure", "VND", "≥ 0", "đơn giá vật liệu", "nguồn", "≥ 0", ""),
    C("rate_labour", "decimal(18,2)", "NULL", "measure", "VND", "≥ 0", "đơn giá nhân công", "nguồn", "≥ 0", ""),
    C("rate_total", "decimal(18,2)", "NULL", "measure", "VND", "≥ 0", "đơn giá tổng hợp", "nguồn", "≥ 0", ""),
    C("amount", "decimal(18,2)", "NULL", "measure", "VND", "≥ 0", "thành tiền; NULL khi !is_priced", "amt else qty×rate", "≥ 0", ""),
    C("block_zone", "varchar", "NULL", "attribute", "", "", "zone thô", "nguồn", "", ""),
    C("remark", "text", "NULL", "attribute", "", "", "ghi chú", "nguồn", "", ""),
    C("is_priced", "boolean", "NOT NULL", "flag", "", "{true,false}", "cờ item có giá", "bool(line_amt)", "NOT NULL", "true"),
    C("section_path", "varchar", "NULL", "attribute", "", "", "section phân cấp", "parser", "", ""),
    C("zone_hint", "varchar", "NULL", "attribute", "", "", "gợi ý vị trí", "parser", "", ""),
    C("T1", "varchar(4)", "NOT NULL", "FK", "", "∈ dim_t1", "bộ môn/hạng mục (Code-New)", "rulebook_cn", "∈ dim_t1; NOT NULL", "ST"),
    C("T2", "varchar(16)", "NOT NULL", "degenerate", "", "", "khối nhà; vocab MỞ (WHA/WH1/…/ZZZ/XXX)", "rulebook_cn", "NOT NULL", "WHA"),
    C("T3", "varchar(4)", "NOT NULL", "FK", "", "∈ dim_t3", "khối tích/vị trí (Code-New)", "rulebook_cn", "∈ dim_t3; NOT NULL", "BAS"),
    C("T4", "varchar(4)", "NOT NULL", "FK", "", "∈ dim_t4", "cấu kiện (Code-New)", "rulebook_cn", "∈ dim_t4; NOT NULL", "FND"),
    C("T5", "varchar(4)", "NOT NULL", "FK", "", "∈ dim_t5", "vật liệu/công tác (Code-New)", "rulebook_cn", "∈ dim_t5; NOT NULL", "CONC"),
    C("wg_l1", "varchar", "NOT NULL", "attribute", "", "", "nhóm ④ cấp 1; NA nếu ngoài ④/!priced", "ánh xạ (T1,T4) sheet 08", "", "Kết cấu"),
    C("wg_l2", "varchar", "NOT NULL", "attribute", "", "", "nhóm ④ cấp 2; NA nếu ngoài ④/!priced", "ánh xạ (T1,T4) sheet 08", "", "Móng"),
    C("class_code", "varchar(64)", "NOT NULL", "attribute", "", "", "tổ hợp 5 trường T1-T2-T3-T4-T5; chỉ hiển thị", "rulebook_cn", "", ""),
    C("class_key", "varchar(64)", "NOT NULL", "attribute", "", "", "tổ hợp 4 facet phổ quát T1-T3-T4-T5 (T2 ngoài khoá)", "rulebook_cn", "", ""),
    C("rule_T1", "varchar(24)", "NULL", "lineage", "", "", "luật gán T1 (id trong bảng luật)", "rulebook_cn trace", "", "T1-09"),
    C("rule_T3", "varchar(24)", "NULL", "lineage", "", "", "luật gán T3", "rulebook_cn trace", "", ""),
    C("rule_T4", "varchar(24)", "NULL", "lineage", "", "", "luật gán T4", "rulebook_cn trace", "", ""),
    C("rule_T5", "varchar(24)", "NULL", "lineage", "", "", "luật gán T5", "rulebook_cn trace", "", ""),
    C("rulebook_cn_version", "varchar(16)", "NOT NULL", "lineage", "", "", "phiên bản engine/bảng luật Code-New", "classify_cn", "", "CN-1.0.0"),
    C("is_in_scope", "boolean", "NOT NULL", "flag", "", "{true,false}", "cờ tính KPI (= is_priced)", "policy", "NOT NULL", ""),
]


def dim_facet_cn(t):
    return [
        C(f"{t.lower()}_key", "int", "NOT NULL", "PK", "", "", "surrogate key", "seed", "", ""),
        C("code", "varchar(16)", "NOT NULL", "NK", "", r"^[A-Z0-9]+$", f"mã {_FACET_DESC[t]}", "Rulebook 01_vocab", "duy nhất/dim", ""),
        C("label_vi", "varchar", "NOT NULL", "attribute", "", "", "nhãn VN", "Rulebook 01_vocab", "", ""),
        C("loai", "varchar(8)", "NOT NULL", "attribute", "", "{THUC,ESCAPE}", "mã thực hay escape token", "Rulebook 01_vocab", "", "THUC"),
        C("ghi_chu", "text", "NULL", "attribute", "", "", "ghi chú vận hành", "Rulebook 01_vocab", "", ""),
        C("n_obs", "int", "NULL", "attribute", "", "", "số item CÓ GIÁ quan sát được (5 mẫu)", "đếm s_boq_item", "", ""),
        C("status", "varchar", "NOT NULL", "attribute", "", "{current,superseded}", "trạng thái mã", "Rulebook", "", "current"),
    ]


FACT_BOQ_ITEM_CN = [
    C("project_key", "int", "NOT NULL", "FK", "", "→dim_project", "khóa dự án", "join", "FK toàn vẹn", ""),
    C("t1_key", "int", "NOT NULL", "FK", "", "→dim_t1", "khóa bộ môn", "join", "FK toàn vẹn", ""),
    C("t3_key", "int", "NOT NULL", "FK", "", "→dim_t3", "khóa khối tích", "join", "FK toàn vẹn", ""),
    C("t4_key", "int", "NOT NULL", "FK", "", "→dim_t4", "khóa cấu kiện", "join", "FK toàn vẹn", ""),
    C("t5_key", "int", "NOT NULL", "FK", "", "→dim_t5", "khóa vật liệu", "join", "FK toàn vẹn", ""),
    C("work_group_key", "int", "NOT NULL", "FK", "", "→dim_work_group", "khóa nhóm ④", "join", "FK toàn vẹn", ""),
    C("unit_key", "int", "NOT NULL", "FK", "", "→dim_unit", "khóa đơn vị", "join", "FK toàn vẹn", ""),
    C("source_file", "varchar", "NOT NULL", "degenerate", "", "", "khóa tự nhiên", "s_boq_item", "", ""),
    C("source_sheet", "varchar", "NOT NULL", "degenerate", "", "", "khóa tự nhiên", "s_boq_item", "", ""),
    C("excel_row", "int", "NOT NULL", "degenerate", "", "", "khóa tự nhiên", "s_boq_item", "", ""),
    C("item_ref", "varchar", "NULL", "degenerate", "", "", "số hiệu item", "s_boq_item", "", ""),
    C("T2", "varchar(16)", "NOT NULL", "degenerate", "", "", "khối nhà (vocab MỞ — degenerate)", "s_boq_item", "", ""),
    C("quantity", "decimal(18,3)", "NULL", "measure", "", "≥ 0", "khối lượng", "s_boq_item", "≥ 0", ""),
    C("rate_material", "decimal(18,2)", "NULL", "measure", "VND", "≥ 0", "đơn giá vật liệu", "s_boq_item", "≥ 0", ""),
    C("rate_labour", "decimal(18,2)", "NULL", "measure", "VND", "≥ 0", "đơn giá nhân công", "s_boq_item", "≥ 0", ""),
    C("rate_total", "decimal(18,2)", "NULL", "measure", "VND", "≥ 0", "đơn giá tổng hợp", "s_boq_item", "≥ 0", ""),
    C("amount", "decimal(18,2)", "NOT NULL", "measure", "VND", "≥ 0", "thành tiền", "s_boq_item", "≥ 0", ""),
    C("is_in_scope", "boolean", "NOT NULL", "flag", "", "{true,false}", "cờ tính KPI", "policy", "NOT NULL", ""),
]

TABLES_CN = [
    {"layer": "silver", "name": "s_boq_item", "columns": S_BOQ_ITEM_CN},
    {"layer": "silver", "name": "s_project", "columns": S_PROJECT},
    {"layer": "gold", "name": "fact_boq_item", "columns": FACT_BOQ_ITEM_CN},
    {"layer": "gold", "name": "dim_project", "columns": DIM_PROJECT},
    {"layer": "gold", "name": "dim_t1", "columns": dim_facet_cn("T1")},
    {"layer": "gold", "name": "dim_t3", "columns": dim_facet_cn("T3")},
    {"layer": "gold", "name": "dim_t4", "columns": dim_facet_cn("T4")},
    {"layer": "gold", "name": "dim_t5", "columns": dim_facet_cn("T5")},
    {"layer": "gold", "name": "dim_work_group", "columns": DIM_WORK_GROUP},
    {"layer": "gold", "name": "dim_unit", "columns": DIM_UNIT},
    {"layer": "gold", "name": "dim_price_band", "columns": DIM_PRICE_BAND},
    {"layer": "gold", "name": "agg_project", "columns": AGG_PROJECT},
    {"layer": "gold", "name": "agg_proj_wg", "columns": AGG_PROJ_WG},
    {"layer": "public", "name": "p_agg_project", "columns": P_AGG_PROJECT},
    {"layer": "public", "name": "p_agg_proj_wg", "columns": P_AGG_PROJ_WG},
]

FKS_CN = [
    ("fact_boq_item", "project_key", "dim_project", "project_key"),
    ("fact_boq_item", "t1_key", "dim_t1", "t1_key"),
    ("fact_boq_item", "t3_key", "dim_t3", "t3_key"),
    ("fact_boq_item", "t4_key", "dim_t4", "t4_key"),
    ("fact_boq_item", "t5_key", "dim_t5", "t5_key"),
    ("fact_boq_item", "work_group_key", "dim_work_group", "work_group_key"),
    ("fact_boq_item", "unit_key", "dim_unit", "unit_key"),
    ("agg_project", "project_key", "dim_project", "project_key"),
    ("agg_project", "band_key", "dim_price_band", "band_key"),
    ("agg_proj_wg", "work_group_key", "dim_work_group", "work_group_key"),
]


def columns_of_cn(table_name):
    for t in TABLES_CN:
        if t["name"] == table_name:
            return t["columns"]
    raise KeyError(table_name)
