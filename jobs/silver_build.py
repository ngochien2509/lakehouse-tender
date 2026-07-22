# -*- coding: utf-8 -*-
"""silver_build.py — SILVER: dung lai luoi o tu BRONZE roi chay parser BOQ + engine gan ma
BEN TRONG Spark qua applyInPandas (kien truc 'C' da chot).
Moi (file, sheet) la 1 nhom doc lap => song song tu nhien.

Sua theo bao cao review (21-22/07):
  P0-2  amount = NULL khi khong co gia (truoc day ghi 0.0 -> lam lech moi phep AVG/MIN)
  P0-3  them cot `level`     (de bai 6.2.3 — do sau cay phan cap)
  P0-4  them cot `category_canonical` (de bai 6.2.5 — gop typo, vd 'M SHEET' + 'M-SHEET')
  P0-5  them cot `is_in_scope` (co tinh KPI hay khong = is_priced)
  P1-1/2 dong KHONG co gia: wg_l1/wg_l2 = 'NA', rule_T* = NULL  (khop bo dap an)
Chay: docker compose exec spark spark-submit /opt/jobs/silver_build.py"""
import pandas as pd
from pyspark.sql import functions as F
from pyspark.sql.types import (StructType, StructField, StringType, IntegerType,
                               DoubleType, BooleanType)

from boq_parser import parse_sheet
import rulebook_cn as rb

from spark_session import get_spark

# ten file BOQ -> nhan du an (giu dung nhan cua bo doi soat)
FILE2PROJ = {
    "20250703_Mizuki CC5-BOQ-Main contract.xlsx": "Mizuki CC5",
    "BOQ GLOBAL CITY CT3_KC.xlsx": "Global City CT3",
    "BOQ_Thuan Dao.xlsx": "Thuan Dao",
    "BOQ_Yen Phong ESR.xlsx": "Yen Phong ESR",
    "MAPLETREE BAC GIANG-BOQ (Builder works)- TKKT PLOT B_D.xlsx": "Mapletree BG",
}

ITEM_SCHEMA = StructType([
    StructField("project", StringType()), StructField("source_file", StringType()),
    StructField("source_sheet", StringType()), StructField("excel_row", IntegerType()),
    StructField("bill_code", StringType()), StructField("section_header", StringType()),
    StructField("item_ref", StringType()), StructField("item_code", StringType()),
    StructField("category_raw", StringType()),
    StructField("category_canonical", StringType()),
    StructField("description_en", StringType()),
    StructField("description_vi", StringType()), StructField("unit_raw", StringType()),
    StructField("unit_canonical", StringType()), StructField("quantity", DoubleType()),
    StructField("rate_material", DoubleType()), StructField("rate_labour", DoubleType()),
    StructField("rate_total", DoubleType()), StructField("amount", DoubleType()),
    StructField("block_zone", StringType()), StructField("remark", StringType()),
    StructField("is_priced", BooleanType()), StructField("section_path", StringType()),
    StructField("zone_hint", StringType()), StructField("level", IntegerType()),
])
COLS = [f.name for f in ITEM_SCHEMA.fields]
NUM_NULLABLE = ["quantity", "rate_material", "rate_labour", "rate_total"]
INT_COLS = ["excel_row", "level"]
CODE_COLS = ["T1", "T2", "T3", "T4", "T5", "wg_l1", "wg_l2", "class_code", "class_key",
             "rule_T1", "rule_T3", "rule_T4", "rule_T5", "rulebook_cn_version"]
FULL_SCHEMA = StructType(ITEM_SCHEMA.fields +
                         [StructField(c, StringType()) for c in CODE_COLS])
FULL_COLS = COLS + CODE_COLS
SIG = ["description_vi", "description_en", "parent_desc", "section_header",
       "bill_code", "source_sheet", "block_zone", "category_raw", "item_code", "zone_hint"]


def _ep_kieu(df, cols):
    """Ep kieu thong nhat cho DataFrame pandas truoc khi tra ve Spark."""
    for c in INT_COLS:
        df[c] = pd.to_numeric(df[c], errors="coerce").fillna(0).astype("int32")
    for c in NUM_NULLABLE + ["amount"]:
        df[c] = pd.to_numeric(df[c], errors="coerce").astype("float64")
    df["is_priced"] = df["is_priced"].astype("bool")
    for c in cols:
        if c not in NUM_NULLABLE + ["amount", "is_priced"] + INT_COLS:
            df[c] = df[c].fillna("").astype(str)
    return df[cols]


def parse_group(pdf):
    """1 nhom = 1 (file, sheet). Dung lai luoi o roi goi parser NGUYEN VEN."""
    src = pdf["source_file"].iloc[0]
    sheet = pdf["sheet_name"].iloc[0]
    label = FILE2PROJ.get(src, src)
    max_r, max_c = int(pdf["row_idx"].max()), int(pdf["col_idx"].max())
    grid = [[None] * max_c for _ in range(max_r)]
    for r, c, v in zip(pdf["row_idx"], pdf["col_idx"], pdf["cell_value"]):
        grid[int(r) - 1][int(c) - 1] = v
    items, _ = parse_sheet(label, sheet, [tuple(g) for g in grid])
    for it in items:
        it["source_file"] = src
    out = pd.DataFrame(items, columns=COLS) if items else pd.DataFrame(columns=COLS)
    return _ep_kieu(out, COLS)


def classify_group(pdf):
    """1 nhom = 1 (file, sheet): dung parent_desc theo dung logic classify_cn roi goi
    engine rulebook_cn NGUYEN VEN (khong sua dong nao trong engine)."""
    pdf = pdf.sort_values("excel_row").reset_index(drop=True)
    parents, last_parent = [], ""
    for _, r in pdf.iterrows():
        parents.append(last_parent)
        if not bool(r["is_priced"]):
            d = ((r["description_vi"] or "") + " " + (r["description_en"] or "")).strip()
            if len(d) >= 8:
                last_parent = d
    pdf["parent_desc"] = parents

    out = []
    for _, r in pdf.iterrows():
        row = {k: (r[k] if k in pdf.columns else "") for k in SIG}
        trace = {}
        v = rb.classify_row(row, trace)
        rec = {c: r[c] for c in COLS}
        rec.update({f: v[f] for f in ["T1", "T2", "T3", "T4", "T5"]})
        nhom, o = rb.dashboard_cell(v)
        rec["wg_l1"], rec["wg_l2"] = nhom or "NA", o or "NA"
        rec["class_code"] = rb.combined_code(v)
        rec["class_key"] = "-".join([v["T1"], v["T3"], v["T4"], v["T5"]])
        for f in ["T1", "T3", "T4", "T5"]:
            rec["rule_" + f] = trace.get(f, ("", ""))[0]
        if not bool(r["is_priced"]):        # P1-1/2: dong khong gia -> khop bo dap an
            rec["wg_l1"] = rec["wg_l2"] = "NA"
            for f in ["T1", "T3", "T4", "T5"]:
                rec["rule_" + f] = ""
        rec["rulebook_cn_version"] = rb.RULEBOOK_CN_VERSION
        out.append(rec)
    res = pd.DataFrame(out, columns=FULL_COLS)
    return _ep_kieu(res, FULL_COLS)


if __name__ == "__main__":
    spark = get_spark("silver_build")
    spark.sparkContext.setLogLevel("WARN")
    spark.sql("CREATE NAMESPACE IF NOT EXISTS lakehouse.silver")

    for f in ["boq_parser.py", "rulebook_cn.py", "paths.py"]:
        spark.sparkContext.addPyFile("/opt/jobs/" + f)

    grid = spark.table("lakehouse.bronze.b_boq_raw_grid")
    items = (grid.groupBy("source_file", "sheet_name")
             .applyInPandas(parse_group, ITEM_SCHEMA)
             .groupBy("source_file", "source_sheet")
             .applyInPandas(classify_group, FULL_SCHEMA))

    # NaN (pandas) -> NULL (SQL) cho cac cot so co the trong
    for c in NUM_NULLABLE:
        items = items.withColumn(c, F.when(F.isnan(F.col(c)), None).otherwise(F.col(c)))
    for f_ in FULL_SCHEMA.fields:                      # '' la "khong co du lieu" -> NULL (dung DD)
        if f_.dataType.simpleString() == "string":
            items = items.withColumn(f_.name, F.when(F.trim(F.col(f_.name)) == "", None)
                                     .otherwise(F.col(f_.name)))

    # P0-2: khong co gia => amount NULL (khong phai 0.0)
    items = items.withColumn("amount", F.when(F.col("is_priced"), F.col("amount")))
    # P0-5: co tinh vao KPI hay khong
    items = items.withColumn("is_in_scope", F.col("is_priced"))

    items.writeTo("lakehouse.silver.s_boq_item").using("iceberg").createOrReplace()

    df = spark.table("lakehouse.silver.s_boq_item")
    n = df.count()
    n_priced = df.filter("is_priced").count()
    tong = df.filter("is_priced").agg(F.sum("amount")).collect()[0][0]
    print(f"\n=== SILVER s_boq_item ===\n  cot         = {len(df.columns)}   (ky vong 40)")
    print(f"  dong        = {n:,}   (ky vong 10.458)")
    print(f"  co gia      = {n_priced:,}   (ky vong 8.024)")
    print(f"  Sigma amount= {tong:,.0f}   (ky vong 3.487.539.341.531)")
    print(f"  amount NULL = {df.filter('amount IS NULL').count():,}   (ky vong 2.434)")
    df.groupBy("project").agg(F.count("*").alias("dong"),
                              F.sum(F.when(F.col("is_priced"), 1).otherwise(0)).alias("co_gia"),
                              F.sum(F.when(F.col("is_priced"), F.col("amount"))).alias("sigma")
                              ).orderBy("project").show(truncate=False)
    spark.stop()
