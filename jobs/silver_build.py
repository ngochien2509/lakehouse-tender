# -*- coding: utf-8 -*-
"""silver_build.py — SILVER: dung lai luoi o tu BRONZE roi chay parser BOQ + engine gan ma
BEN TRONG Spark qua applyInPandas (kien truc 'C' da chot).
Danh muc du an lay tu projects.py (nguon su that) => them du an moi khong sua file nay.
Chay: docker compose exec spark spark-submit /opt/jobs/silver_build.py"""
import pandas as pd
from pyspark.sql import functions as F
from pyspark.sql.types import (StructType, StructField, StringType, IntegerType,
                               DoubleType, BooleanType)

from boq_parser import parse_sheet
import rulebook_cn as rb
from projects import BOQ2LABEL as FILE2PROJ           # danh muc du an (nguon su that)

from spark_session import get_spark
import os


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

    for f in ["boq_parser.py", "rulebook_cn.py", "paths.py", "projects.py"]:
        spark.sparkContext.addPyFile(os.path.join(os.path.dirname(os.path.abspath(__file__)), f))


    grid = spark.table("lakehouse.bronze.b_boq_raw_grid")
    items = (grid.groupBy("source_file", "sheet_name")
             .applyInPandas(parse_group, ITEM_SCHEMA)
             .groupBy("source_file", "source_sheet")
             .applyInPandas(classify_group, FULL_SCHEMA))

    for c in NUM_NULLABLE:
        items = items.withColumn(c, F.when(F.isnan(F.col(c)), None).otherwise(F.col(c)))
    for f_ in FULL_SCHEMA.fields:                      # '' la "khong co du lieu" -> NULL (dung DD)
        if f_.dataType.simpleString() == "string":
            items = items.withColumn(f_.name, F.when(F.trim(F.col(f_.name)) == "", None)
                                     .otherwise(F.col(f_.name)))

    items = items.withColumn("amount", F.when(F.col("is_priced"), F.col("amount")))   # P0-2
    items = items.withColumn("is_in_scope", F.col("is_priced"))                        # P0-5

    items.writeTo("lakehouse.silver.s_boq_item").using("iceberg").createOrReplace()

    df = spark.table("lakehouse.silver.s_boq_item")
    n = df.count()
    n_priced = df.filter("is_priced").count()
    tong = df.filter("is_priced").agg(F.sum("amount")).collect()[0][0]
    n_proj = df.select("project").distinct().count()
    print(f"\n=== SILVER s_boq_item ({n_proj} du an) ===\n  cot         = {len(df.columns)}   (ky vong 40)")
    print(f"  dong        = {n:,}")
    print(f"  co gia      = {n_priced:,}")
    print(f"  Sigma amount= {tong:,.0f}")
    print(f"  amount NULL = {df.filter('amount IS NULL').count():,}")
    print("  (baseline 5 du an: 10.458 dong / 8.024 co gia / Sigma 3.487.539.341.531 / NULL 2.434)")
    df.groupBy("project").agg(F.count("*").alias("dong"),
                              F.sum(F.when(F.col("is_priced"), 1).otherwise(0)).alias("co_gia"),
                              F.sum(F.when(F.col("is_priced"), F.col("amount"))).alias("sigma")
                              ).orderBy("project").show(truncate=False)
    spark.stop()
