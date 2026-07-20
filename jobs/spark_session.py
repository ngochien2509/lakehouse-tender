# -*- coding: utf-8 -*-
"""spark_session.py — NGUON CAU HINH DUY NHAT cho moi job Spark cua lakehouse.
Doc toa do kho tu bien moi truong (.env -> compose) => doi kho chi sua .env, khong sua code."""
import os
from pyspark.sql import SparkSession

CATALOG = "lakehouse"


def get_spark(app_name):
    bucket = os.environ["S3_BUCKET"]
    c = f"spark.sql.catalog.{CATALOG}"
    return (SparkSession.builder.appName(app_name)
            .config("spark.sql.extensions",
                    "org.apache.iceberg.spark.extensions.IcebergSparkSessionExtensions")
            .config("spark.sql.session.timeZone", "Asia/Ho_Chi_Minh")
            .config(c, "org.apache.iceberg.spark.SparkCatalog")
            .config(f"{c}.type", "rest")
            .config(f"{c}.uri", os.environ.get("ICEBERG_REST_URI", "http://iceberg-rest:8181"))
            .config(f"{c}.warehouse", f"s3://{bucket}/warehouse")
            .config(f"{c}.io-impl", "org.apache.iceberg.aws.s3.S3FileIO")
            .config(f"{c}.s3.endpoint", os.environ["S3_ENDPOINT"])
            .config(f"{c}.s3.path-style-access", "true")
            .config(f"{c}.client.region", os.environ.get("AWS_REGION", "us-east-1"))
            .getOrCreate())
