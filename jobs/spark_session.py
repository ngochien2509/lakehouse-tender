# -*- coding: utf-8 -*-
"""spark_session.py — NGUON CAU HINH DUY NHAT cho moi job Spark cua lakehouse.
Doc toa do kho + che do chay tu bien moi truong => doi kho/che do chi sua env, khong sua code.

Bien dieu khien:
  CATALOG_MODE    : "rest" (mac dinh) | "jdbc" (Postgres lop)
  SPARK_MASTER    : neu DAT -> ep master (vd "local[*]" cho BashOperator tren host lop).
                    Neu BO TRONG -> theo --master cua spark-submit (lh-spark, cluster DAG) => KHONG pha vo cu.
  ICEBERG_PACKAGES: neu DAT -> them spark.jars.packages (khi chay bang `python xxx.py` khong co --packages).
                    lh-spark co san JAR trong image nen bo trong.

Ca hai profile deu S3FileIO + cung bucket MinIO + Iceberg 1.10.1, KHONG doi logic parse/gan ma."""
import os
from pyspark.sql import SparkSession

CATALOG = "lakehouse"


def get_spark(app_name):
    bucket = os.environ["S3_BUCKET"]
    mode = os.environ.get("CATALOG_MODE", "rest").lower()
    warehouse = os.environ.get("ICEBERG_WAREHOUSE", f"s3://{bucket}/warehouse")
    c = f"spark.sql.catalog.{CATALOG}"
    b = (SparkSession.builder.appName(app_name)
         .config("spark.sql.extensions",
                 "org.apache.iceberg.spark.extensions.IcebergSparkSessionExtensions")
         .config("spark.sql.session.timeZone", "Asia/Ho_Chi_Minh")
         .config(c, "org.apache.iceberg.spark.SparkCatalog")
         .config(f"{c}.warehouse", warehouse)
         .config(f"{c}.io-impl", "org.apache.iceberg.aws.s3.S3FileIO")
         .config(f"{c}.s3.endpoint", os.environ["S3_ENDPOINT"])
         .config(f"{c}.s3.path-style-access", "true")
         .config(f"{c}.client.region", os.environ.get("AWS_REGION", "us-east-1")))

    # master: CHI ep khi SPARK_MASTER duoc dat (khong pha --master cua spark-submit)
    master = os.environ.get("SPARK_MASTER")
    if master:
        b = b.master(master)

    # JAR Iceberg khi chay bang `python xxx.py` (khong co --packages, vd tren host lop)
    packages = os.environ.get("ICEBERG_PACKAGES")
    if packages:
        b = b.config("spark.jars.packages", packages)

    if mode == "jdbc":
        b = (b.config(f"{c}.catalog-impl", "org.apache.iceberg.jdbc.JdbcCatalog")
              .config(f"{c}.uri", os.environ["ICEBERG_JDBC_URL"])
              .config(f"{c}.jdbc.user", os.environ["ICEBERG_JDBC_USER"])
              .config(f"{c}.jdbc.password", os.environ["ICEBERG_JDBC_PASSWORD"]))
    else:
        b = (b.config(f"{c}.type", "rest")
              .config(f"{c}.uri", os.environ.get("ICEBERG_REST_URI", "http://iceberg-rest:8181")))
    return b.getOrCreate()
