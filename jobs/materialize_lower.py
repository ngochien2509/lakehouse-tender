# -*- coding: utf-8 -*-
"""materialize_lower.py — SOI tang duoi: chep 1..N bang silver/gold tu Iceberg xuong
PostgreSQL thanh BANG THAT, de DBeaver-noi-Postgres thay y nhu 2 bang publish.

CUNG co che voi publish_public.py (Spark JDBC, mode=overwrite => idempotent), KHAC:
  - dich = schema RIENG tender01_dbg (KHONG dung de_tender_01 serving), tien to m_
  - la BAN SOI/DEBUG: anh tinh tai thoi diem chay, KHONG qua GE gate, KHONG dung bao cao.
  - tu tao schema dich neu chua co (ensure_schema).

Tham so = danh sach bang, dang '<ns>.<table>' hoac '<ns>.*' (ns = bronze|silver|gold):
  python materialize_lower.py silver.s_boq_item gold.agg_project
  python materialize_lower.py silver.* gold.*
Mac dinh (khong tham so): silver.s_boq_item gold.agg_project gold.agg_proj_wg

LUU Y: dung chep bronze.b_boq_raw_grid (186k dong EAV) tru khi that su can — phinh vo ich."""
import os
import re
import sys
from datetime import datetime, timezone, timedelta

from pyspark.sql import functions as F
from spark_session import get_spark

DBG_JDBC = os.environ.get("DBG_JDBC_URL", "jdbc:postgresql://postgres:5432/serving")
PROPS = {"user": os.environ.get("PUBLISH_USER") or os.environ["POSTGRES_USER"],
         "password": os.environ.get("PUBLISH_PASSWORD") or os.environ["POSTGRES_PASSWORD"],
         "driver": "org.postgresql.Driver"}
VN = timezone(timedelta(hours=7))
DEFAULT = ["silver.s_boq_item", "gold.agg_project", "gold.agg_proj_wg"]
NAMESPACES = ("bronze", "silver", "gold")


def resolve(spark, specs):
    """Bung '<ns>.*' bang cach HOI Spark (tranh hardcode ten bang => khong bao gio sai ten)."""
    out = []
    for spec in specs:
        ns, _, tb = spec.partition(".")
        if ns not in NAMESPACES:
            sys.exit(f"[loi] namespace khong hop le: '{ns}' (chi bronze|silver|gold)")
        if tb in ("", "*"):
            rows = spark.sql(f"SHOW TABLES IN lakehouse.{ns}").collect()
            out += [(ns, r["tableName"]) for r in rows]
        else:
            out.append((ns, tb))
    return out


def ensure_schema(spark, url, props):
    """Tao schema dich neu chua co (idempotent) — dung JDBC driver da co san tren classpath."""
    m = re.search(r"currentSchema=([^&]+)", url)
    if not m:
        return
    schema = m.group(1)
    jvm = spark._sc._jvm
    p = jvm.java.util.Properties()
    p.setProperty("user", props["user"])
    p.setProperty("password", props["password"])
    conn = jvm.java.sql.DriverManager.getConnection(url, p)
    try:
        conn.createStatement().execute(f'CREATE SCHEMA IF NOT EXISTS "{schema}"')
        print(f"  [schema] da bao dam ton tai: {schema}")
    finally:
        conn.close()


if __name__ == "__main__":
    specs = sys.argv[1:] or DEFAULT
    spark = get_spark("materialize_lower")
    spark.sparkContext.setLogLevel("WARN")
    ensure_schema(spark, DBG_JDBC, PROPS)
    now = datetime.now(VN).strftime("%Y-%m-%d %H:%M:%S")
    targets = resolve(spark, specs)
    print(f"materialized_at = {now} (Asia/Ho_Chi_Minh)")
    print(f"dich            = {DBG_JDBC}\n")
    for ns, tb in targets:
        df = (spark.table(f"lakehouse.{ns}.{tb}")
              .withColumn("_materialized_at", F.lit(now).cast("timestamp")))
        pg = f"m_{ns}_{tb}"
        df.write.jdbc(DBG_JDBC, pg, mode="overwrite", properties=PROPS)
        print(f"  lakehouse.{ns}.{tb:18s} -> {pg:26s} {df.count():7,d} dong")
    print("\n[done] materialize xong (ban SOI/DEBUG — anh tinh, khong dung bao cao)")
    spark.stop()
