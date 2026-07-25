# -*- coding: utf-8 -*-
"""peek.py — Xem nhanh 1 bang Iceberg (bronze/silver/gold) doc THANG lakehouse lop qua Spark.
KHONG can host/SFTP; chi can container lh-spark (da tro dung catalog + MinIO lop).
Chay:  docker compose exec spark spark-submit /opt/jobs/peek.py silver.s_boq_item [so_dong]"""
import sys
from pyspark.sql import functions as F
from spark_session import get_spark

tbl = sys.argv[1] if len(sys.argv) > 1 else "silver.s_boq_item"
n = int(sys.argv[2]) if len(sys.argv) > 2 else 20

spark = get_spark("peek")
spark.sparkContext.setLogLevel("WARN")
df = spark.table(f"lakehouse.{tbl}")

print(f"\n=== lakehouse.{tbl} ===")
print(f"  so cot  = {len(df.columns)}")
print(f"  so dong = {df.count():,}")
if "amount" in df.columns:
    tong = df.agg(F.sum("amount")).first()[0] or 0
    print(f"  Sigma amount = {tong:,.0f}")
if "project" in df.columns:
    print(f"  so du an = {df.select('project').distinct().count()}")
print(f"  cot: {', '.join(df.columns)}\n")
df.show(n, truncate=22)
spark.stop()
