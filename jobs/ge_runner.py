# -*- coding: utf-8 -*-
"""ge_runner.py — KIEM THU DU LIEU bang Great Expectations (de bai 6.6).
Doc bang Iceberg/Postgres bang Spark -> pandas -> validate -> ghi ket qua JSON.
FAIL thi exit 1 de Airflow bao do va KHONG publish so ban.
Chay: docker compose exec spark spark-submit /opt/jobs/ge_runner.py <silver|gold|public>"""
import json
import os
import sys
from datetime import datetime, timezone, timedelta

import great_expectations as ge
from spark_session import get_spark

OUT = "/opt/expectations/results"
VN = timezone(timedelta(hours=7))
JDBC = "jdbc:postgresql://postgres:5432/serving"
PROPS = {"user": os.environ.get("POSTGRES_USER", ""),
         "password": os.environ.get("POSTGRES_PASSWORD", ""),
         "driver": "org.postgresql.Driver"}
KQ = []


def kiem(nhan, res):
    ok = bool(res.success)
    n_bad = (res.result or {}).get("unexpected_count", 0)
    KQ.append({"kiem_tra": nhan, "dat": ok, "so_o_sai": n_bad})
    print(f"  [{'OK ' if ok else 'SAI'}] {nhan}" + ("" if ok else f"  ({n_bad} gia tri sai)"))
    return ok


def silver(spark):
    s = ge.from_pandas(spark.table("lakehouse.silver.s_boq_item").toPandas())
    ok = True
    for c in ["project", "source_file", "source_sheet", "excel_row", "is_priced",
              "T1", "T2", "T3", "T4", "T5"]:
        ok &= kiem(f"NOT NULL: s_boq_item.{c}", s.expect_column_values_to_not_be_null(c))
    ok &= kiem("Khoa tu nhien duy nhat (project+file+sheet+row)",
               s.expect_compound_columns_to_be_unique(
                   ["project", "source_file", "source_sheet", "excel_row"]))
    vocab = {t: {r["code"] for r in spark.table(f"lakehouse.gold.dim_{t.lower()}")
                 .select("code").collect()} for t in ["T1", "T3", "T4", "T5"]}
    for t, tap in vocab.items():
        ok &= kiem(f"{t} thuoc tu vung chuan ({len(tap)} ma)",
                   s.expect_column_values_to_be_in_set(t, sorted(tap)))
    ok &= kiem("Don vi chuan hoa NOT NULL", s.expect_column_values_to_not_be_null("unit_canonical"))
    ok &= kiem("amount >= 0", s.expect_column_values_to_be_between("amount", min_value=0))

    p = ge.from_pandas(spark.table("lakehouse.silver.s_project").toPandas())
    ok &= kiem("region thuoc {Bac,Trung,Nam}",
               p.expect_column_values_to_be_in_set("region", ["Bắc", "Trung", "Nam"]))
    ok &= kiem("cfa_m2 > 0", p.expect_column_values_to_be_between("cfa_m2", min_value=0.01))
    ok &= kiem("project_id duy nhat", p.expect_column_values_to_be_unique("project_id"))
    return ok


def gold(spark):
    f = spark.table("lakehouse.gold.fact_boq_item").toPandas()
    gf = ge.from_pandas(f)
    ok = True
    for t in ["t1", "t3", "t4", "t5"]:
        khoa = {r[f"{t}_key"] for r in
                spark.table(f"lakehouse.gold.dim_{t}").select(f"{t}_key").collect()}
        ok &= kiem(f"FK fact.{t}_key -> dim_{t} toan ven",
                   gf.expect_column_values_to_be_in_set(f"{t}_key", sorted(khoa)))
    for dim, key in [("dim_project", "project_key"), ("dim_unit", "unit_key"),
                     ("dim_work_group", "work_group_key"), ("dim_price_band", "band_key")]:
        d = ge.from_pandas(spark.table(f"lakehouse.gold.{dim}").toPandas())
        ok &= kiem(f"{dim}.{key} duy nhat", d.expect_column_values_to_be_unique(key))
        if dim != "dim_price_band":
            khoa = set(spark.table(f"lakehouse.gold.{dim}").toPandas()[key])
            ok &= kiem(f"FK fact.{key} -> {dim} toan ven",
                       gf.expect_column_values_to_be_in_set(key, sorted(khoa)))
    ok &= kiem("fact.amount > 0", gf.expect_column_values_to_be_between("amount", min_value=0.01))

    # De bai 6.6: "Sigma chi phi nhom = tong chi phi" — kiem theo tung loai hinh
    fact_bt = (spark.table("lakehouse.gold.fact_boq_item")
               .join(spark.table("lakehouse.gold.dim_project").select("project_key",
                                                                     "building_type"),
                     "project_key").groupBy("building_type").sum("amount").collect())
    wg_bt = {r["building_type"]: r["sum(tong_amount)"] for r in
             spark.table("lakehouse.gold.agg_proj_wg").groupBy("building_type")
             .sum("tong_amount").collect()}
    for r in fact_bt:
        bt, a = r["building_type"], float(r["sum(amount)"])
        b = float(wg_bt.get(bt, 0.0))
        dat = abs(a - b) <= 1.0
        KQ.append({"kiem_tra": f"Sigma nhom = Sigma fact ({bt})", "dat": dat,
                   "so_o_sai": 0 if dat else 1})
        print(f"  [{'OK ' if dat else 'SAI'}] Sigma nhom = Sigma fact ({bt}): "
              f"lech {abs(a-b):,.2f} VND")
        ok &= dat
    return ok


def public(spark):
    ok = True
    for bang, cot in [("p_agg_project", ["don_gia_m2", "cfa_m2", "tong_amount"]),
                      ("p_agg_proj_wg", ["don_gia_m2", "sum_cfa", "tong_amount"])]:
        d = ge.from_pandas(spark.read.jdbc(JDBC, bang, properties=PROPS).toPandas())
        for c in cot:
            ok &= kiem(f"{bang}.{c} > 0", d.expect_column_values_to_be_between(c, min_value=0.000001))
        ok &= kiem(f"{bang}.published_at NOT NULL",
                   d.expect_column_values_to_not_be_null("published_at"))
    n = spark.read.jdbc(JDBC, "p_agg_project", properties=PROPS).count()
    dat = n == 5
    KQ.append({"kiem_tra": "p_agg_project du 5 du an", "dat": dat, "so_o_sai": 0 if dat else 1})
    print(f"  [{'OK ' if dat else 'SAI'}] p_agg_project du 5 du an (co {n})")
    return ok and dat


if __name__ == "__main__":
    tang = sys.argv[1] if len(sys.argv) > 1 else "silver"
    spark = get_spark(f"ge_{tang}")
    spark.sparkContext.setLogLevel("ERROR")
    print(f"=== GREAT EXPECTATIONS — tang {tang.upper()} ===")
    ok = {"silver": silver, "gold": gold, "public": public}[tang](spark)
    os.makedirs(OUT, exist_ok=True)
    bao_cao = {"tang": tang, "thoi_diem": datetime.now(VN).isoformat(),
               "so_kiem_tra": len(KQ), "so_dat": sum(1 for k in KQ if k["dat"]),
               "ket_qua": "PASS" if ok else "FAIL", "chi_tiet": KQ}
    with open(os.path.join(OUT, f"ge_{tang}.json"), "w", encoding="utf-8") as fh:
        json.dump(bao_cao, fh, ensure_ascii=False, indent=2)
    print(f"\n  {bao_cao['so_dat']}/{bao_cao['so_kiem_tra']} phep kiem dat")
    print(f"GE {tang.upper()}:", bao_cao["ket_qua"])
    spark.stop()
    sys.exit(0 if ok else 1)
