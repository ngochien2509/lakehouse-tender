# -*- coding: utf-8 -*-
"""publish_public.py — PUBLIC: sao chep bang tong hop Gold sang PostgreSQL 'serving'.
Pass-through 1:1 (de bai 6.4) — KHONG doi gia tri, chi them dau thoi gian publish.
Ghi mode overwrite => idempotent.
Chay: docker compose exec spark spark-submit /opt/jobs/publish_public.py"""
import os
from datetime import datetime, timezone, timedelta

from pyspark.sql import functions as F
from spark_session import get_spark

JDBC = os.environ.get("PUBLISH_JDBC_URL", "jdbc:postgresql://postgres:5432/serving")
PROPS = {"user": os.environ.get("PUBLISH_USER") or os.environ["POSTGRES_USER"],
         "password": os.environ.get("PUBLISH_PASSWORD") or os.environ["POSTGRES_PASSWORD"],
         "driver": "org.postgresql.Driver"}
VN = timezone(timedelta(hours=7))
BANG = [("agg_project", "p_agg_project"), ("agg_proj_wg", "p_agg_proj_wg")]

if __name__ == "__main__":
    spark = get_spark("publish_public")
    spark.sparkContext.setLogLevel("WARN")
    now = datetime.now(VN).strftime("%Y-%m-%d %H:%M:%S")
    print(f"published_at = {now} (Asia/Ho_Chi_Minh)\n")
    for gold, pub in BANG:
        df = (spark.table(f"lakehouse.gold.{gold}")
              .withColumn("published_at", F.lit(now).cast("timestamp")))
        df.write.jdbc(JDBC, pub, mode="overwrite", properties=PROPS)
        print(f"  {gold:14s} -> serving.{pub:16s} {df.count():4d} dong")
    print("\n[done] publish xong")
    spark.stop()
