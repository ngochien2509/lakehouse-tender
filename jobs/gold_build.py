# -*- coding: utf-8 -*-
"""gold_build.py — GOLD: 11 bang star schema tu Silver.
  dim_project · dim_t1/t3/t4/t5 (seed tu Rulebook 01_vocab) · dim_work_group (luat 08_dashboard)
  dim_unit · dim_price_band · fact_boq_item (chi dong co gia) · agg_project · agg_proj_wg
Moi bang ghi OVERWRITE => idempotent.
Chay: docker compose exec spark spark-submit /opt/jobs/gold_build.py"""
import os

import openpyxl
from pyspark.sql import functions as F
from pyspark.sql.types import (StructType, StructField, StringType, IntegerType, DoubleType,
                               BooleanType)

from spark_session import get_spark

RULES = os.path.join(os.environ.get("RULES_DIR", "/opt/rules"), "Rulebook_CodeNew_v1.0.xlsx")
FACETS = ["T1", "T3", "T4", "T5"]
BANDS = [(1, "<5", None, 5.0), (2, "5–6", 5.0, 6.0), (3, "6–7", 6.0, 7.0), (4, "≥7", 7.0, None)]


def sheet_rows(name):
    wb = openpyxl.load_workbook(RULES, read_only=True, data_only=True)
    it = wb[name].iter_rows(values_only=True)
    hdr = [str(c).strip() if c is not None else "" for c in next(it)]
    out = []
    for r in it:
        if r is None or all(c is None or str(c).strip() == "" for c in r):
            continue
        out.append({hdr[i]: (str(r[i]).strip() if i < len(r) and r[i] is not None else "")
                    for i in range(len(hdr))})
    wb.close()
    return out


def band_of(d):
    if d is None:
        return None, None
    for k, lb, lo, hi in BANDS:
        if (lo is None or d >= lo) and (hi is None or d < hi):
            return k, lb
    return None, None


if __name__ == "__main__":
    spark = get_spark("gold_build")
    spark.sparkContext.setLogLevel("WARN")
    spark.sql("CREATE NAMESPACE IF NOT EXISTS lakehouse.gold")

    s = spark.table("lakehouse.silver.s_boq_item")
    sp = spark.table("lakehouse.silver.s_project")
    priced = s.filter("is_priced")

    # ---------- dim_project (khoa 1..n theo project_id) ----------
    proj_rows = sorted([r.asDict() for r in sp.collect()], key=lambda x: x["project_id"])
    dim_project_cols = ["project_key", "project_name", "building_type", "region", "province",
                        "year", "cfa_m2", "nsa_m2", "gfa_m2", "gba_m2", "land_m2", "project_id"]
    dim_project = spark.createDataFrame(
        [tuple([i] + [p[c] for c in dim_project_cols[1:]]) for i, p in enumerate(proj_rows, 1)],
        StructType([StructField("project_key", IntegerType())] +
                   [StructField(c, StringType()) for c in ["project_name", "building_type",
                                                           "region", "province"]] +
                   [StructField("year", IntegerType())] +
                   [StructField(c, DoubleType()) for c in ["cfa_m2", "nsa_m2", "gfa_m2",
                                                           "gba_m2", "land_m2"]] +
                   [StructField("project_id", StringType())]))
    dim_project.writeTo("lakehouse.gold.dim_project").using("iceberg").createOrReplace()

    # ---------- dim_t1/t3/t4/t5 (seed tu 01_vocab + dem n_obs) ----------
    vocab = sheet_rows("01_vocab")
    for t in FACETS:
        obs = {r[t]: r["n"] for r in priced.groupBy(t).count()
               .withColumnRenamed("count", "n").collect()}
        rows = [(i, v["ma"], v.get("nhan_vi") or v["ma"], v.get("loai") or "THUC",
                 v.get("ghi_chu") or None, int(obs.get(v["ma"], 0)), "current")
                for i, v in enumerate([x for x in vocab if x["truong"] == t], 1)]
        sch = StructType([StructField(f"{t.lower()}_key", IntegerType()),
                          StructField("code", StringType()), StructField("label_vi", StringType()),
                          StructField("loai", StringType()), StructField("ghi_chu", StringType()),
                          StructField("n_obs", IntegerType()), StructField("status", StringType())])
        (spark.createDataFrame(rows, sch)
         .writeTo(f"lakehouse.gold.dim_{t.lower()}").using("iceberg").createOrReplace())
        print(f"  dim_{t.lower()}: {len(rows)} ma")

    # ---------- dim_work_group (cap (wg_l1,wg_l2) + luat tu 08_dashboard) ----------
    dash = sheet_rows("08_dashboard")
    match = {}
    for r in dash:
        cond = f"T1={r['T1']}" + ("" if r["T4"] == "*" else f" & T4={r['T4']}")
        match.setdefault((r["nhom"], r["o"]), []).append(cond)
    pairs = sorted({(r["wg_l1"], r["wg_l2"]) for r in
                    priced.select("wg_l1", "wg_l2").distinct().collect()})
    wg_rows = []
    for i, (l1, l2) in enumerate(pairs, 1):
        conds = match.get((l1, l2))
        wg_rows.append((i, l1, l2,
                        " | ".join(c.split(" & ")[0] for c in conds) if conds else "ngoài ④",
                        " | ".join(c.split(" & ")[1] if " & " in c else "*" for c in conds)
                        if conds else ""))
    dim_wg = spark.createDataFrame(wg_rows, StructType([
        StructField("work_group_key", IntegerType()), StructField("group_l1", StringType()),
        StructField("group_l2", StringType()), StructField("disc_match", StringType()),
        StructField("comp_match", StringType())]))
    dim_wg.writeTo("lakehouse.gold.dim_work_group").using("iceberg").createOrReplace()

    # ---------- dim_unit · dim_price_band ----------
    units = sorted({r["unit_canonical"] for r in
                    s.select("unit_canonical").distinct().collect() if r["unit_canonical"]})
    dim_unit = spark.createDataFrame(
        [(i, u, "") for i, u in enumerate(units, 1)],
        StructType([StructField("unit_key", IntegerType()),
                    StructField("unit_canonical", StringType()),
                    StructField("unit_group", StringType())]))
    dim_unit.writeTo("lakehouse.gold.dim_unit").using("iceberg").createOrReplace()

    spark.createDataFrame(BANDS, StructType([
        StructField("band_key", IntegerType()), StructField("band_label", StringType()),
        StructField("lo", DoubleType()), StructField("hi", DoubleType())])
    ).writeTo("lakehouse.gold.dim_price_band").using("iceberg").createOrReplace()

    # ---------- fact_boq_item ----------
    f_ = priced.alias("s")
    f_ = f_.join(dim_project.select("project_key", "project_id"),
                 F.col("s.project") == F.col("project_id")).drop("project_id")
    for t in FACETS:
        d = spark.table(f"lakehouse.gold.dim_{t.lower()}").select(
            F.col("code").alias(f"{t}_code"), F.col(f"{t.lower()}_key"))
        f_ = f_.join(d, F.col(t) == F.col(f"{t}_code")).drop(f"{t}_code")
    f_ = f_.join(dim_wg.select("work_group_key", "group_l1", "group_l2"),
                 (F.col("wg_l1") == F.col("group_l1")) & (F.col("wg_l2") == F.col("group_l2"))
                 ).drop("group_l1", "group_l2")
    f_ = f_.join(dim_unit.select("unit_key", F.col("unit_canonical").alias("u")),
                 F.col("unit_canonical") == F.col("u")).drop("u")
    fact = f_.select("project_key", "t1_key", "t3_key", "t4_key", "t5_key", "work_group_key",
                     "unit_key", "source_file", "source_sheet", "excel_row", "item_ref",
                     F.col("T2"), "quantity", "rate_material", "rate_labour", "rate_total",
                     "amount", F.lit(True).alias("is_in_scope"))
    fact.writeTo("lakehouse.gold.fact_boq_item").using("iceberg").createOrReplace()

    # ---------- agg_project ----------
    fct = spark.table("lakehouse.gold.fact_boq_item")
    ap = (fct.groupBy("project_key").agg(F.sum("amount").alias("tong_amount"))
          .join(dim_project, "project_key")
          .withColumn("don_gia_m2", F.col("tong_amount") / F.col("cfa_m2") / F.lit(1e6)))
    ap_rows = []
    for r in ap.collect():
        bk, bl = band_of(r["don_gia_m2"])
        ap_rows.append((r["project_key"], r["project_id"], r["project_name"], r["building_type"],
                        r["region"], r["year"], float(r["tong_amount"]), float(r["cfa_m2"]),
                        float(r["don_gia_m2"]), bk, bl))
    agg_project = spark.createDataFrame(sorted(ap_rows), StructType([
        StructField("project_key", IntegerType()), StructField("project_id", StringType()),
        StructField("project_name", StringType()), StructField("building_type", StringType()),
        StructField("region", StringType()), StructField("year", IntegerType()),
        StructField("tong_amount", DoubleType()), StructField("cfa_m2", DoubleType()),
        StructField("don_gia_m2", DoubleType()), StructField("band_key", IntegerType()),
        StructField("band_label", StringType())]))
    agg_project.writeTo("lakehouse.gold.agg_project").using("iceberg").createOrReplace()

    # ---------- agg_proj_wg (mau so = tong CFA cac du an cung loai hinh) ----------
    cfa_bt = {r["building_type"]: float(r["c"]) for r in
              dim_project.groupBy("building_type").agg(F.sum("cfa_m2").alias("c")).collect()}
    wg_map = {r["work_group_key"]: (r["group_l1"], r["group_l2"]) for r in dim_wg.collect()}
    rows = (fct.join(dim_project.select("project_key", "building_type"), "project_key")
            .groupBy("building_type", "work_group_key")
            .agg(F.sum("amount").alias("tong_amount")).collect())
    apw = []
    for r in rows:
        l1, l2 = wg_map[r["work_group_key"]]
        cfa = cfa_bt.get(r["building_type"], 0.0)
        apw.append((r["building_type"], r["work_group_key"], l1, l2, float(r["tong_amount"]),
                    cfa, float(r["tong_amount"]) / cfa / 1e6 if cfa else None))
    agg_wg = spark.createDataFrame(sorted(apw, key=lambda x: (x[0], x[2], x[3])), StructType([
        StructField("building_type", StringType()), StructField("work_group_key", IntegerType()),
        StructField("group_l1", StringType()), StructField("group_l2", StringType()),
        StructField("tong_amount", DoubleType()), StructField("sum_cfa", DoubleType()),
        StructField("don_gia_m2", DoubleType())]))
    agg_wg.writeTo("lakehouse.gold.agg_proj_wg").using("iceberg").createOrReplace()

    # ---------- tong ket ----------
    print("\n=== GOLD ===")
    for t in ["dim_project", "dim_t1", "dim_t3", "dim_t4", "dim_t5", "dim_work_group",
              "dim_unit", "dim_price_band", "fact_boq_item", "agg_project", "agg_proj_wg"]:
        print(f"  {t:16s} {spark.table('lakehouse.gold.' + t).count():6d} dong")
    print(f"\n  Sigma fact = {fct.agg(F.sum('amount')).collect()[0][0]:,.0f}")
    spark.table("lakehouse.gold.agg_project").select(
        "project_id", "tong_amount", "cfa_m2", "don_gia_m2", "band_label").show(truncate=False)
    spark.stop()
