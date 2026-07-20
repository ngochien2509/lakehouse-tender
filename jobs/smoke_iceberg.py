# -*- coding: utf-8 -*-
"""smoke_iceberg.py — chung minh chuoi Spark -> REST catalog -> MinIO lop (bucket tender01).
Chay: docker compose exec spark spark-submit /opt/jobs/smoke_iceberg.py"""
import os
from pyspark.sql import SparkSession

BUCKET = os.environ["S3_BUCKET"]
spark = (SparkSession.builder.appName("smoke_iceberg")
         .config("spark.sql.extensions", "org.apache.iceberg.spark.extensions.IcebergSparkSessionExtensions")
         .config("spark.sql.catalog.lakehouse", "org.apache.iceberg.spark.SparkCatalog")
         .config("spark.sql.catalog.lakehouse.type", "rest")
         .config("spark.sql.catalog.lakehouse.uri", "http://iceberg-rest:8181")
         .config("spark.sql.catalog.lakehouse.warehouse", f"s3://{BUCKET}/warehouse")
         .config("spark.sql.catalog.lakehouse.io-impl", "org.apache.iceberg.aws.s3.S3FileIO")
         .config("spark.sql.catalog.lakehouse.s3.endpoint", os.environ["S3_ENDPOINT"])
         .config("spark.sql.catalog.lakehouse.s3.path-style-access", "true")
         .config("spark.sql.catalog.lakehouse.client.region", os.environ.get("AWS_REGION", "us-east-1"))
         .getOrCreate())
spark.sparkContext.setLogLevel("WARN")

spark.sql("CREATE NAMESPACE IF NOT EXISTS lakehouse.demo")
spark.sql("""CREATE OR REPLACE TABLE lakehouse.demo.t_smoke USING iceberg AS
             SELECT id, concat('dong-', id) AS note FROM range(100)""")

print("SO DONG DOC LAI:", spark.table("lakehouse.demo.t_smoke").count())
print("--- LICH SU SNAPSHOT ---")
spark.sql("SELECT snapshot_id, is_current_ancestor FROM lakehouse.demo.t_smoke.history").show(truncate=False)
print("--- FILE PARQUET NAM O DAU (bang chung ghi len kho lop) ---")
spark.sql("SELECT file_path, record_count FROM lakehouse.demo.t_smoke.files").show(3, truncate=False)
spark.stop()
