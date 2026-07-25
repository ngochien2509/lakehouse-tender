# -*- coding: utf-8 -*-
"""tender01_supabase.py — dong bo tang PUBLIC (de_tender_01 tren Postgres lop) -> Supabase.
Chay local[*] tren host; DAG RIENG (tender01_local khong phu thuoc mang ngoai).
Doc de_tender_01 -> ghi Supabase (overwrite) -> kiem doi chieu tung o -> siet quyen anon chi doc + RLS."""
from datetime import datetime

from airflow import DAG
from airflow.providers.standard.operators.bash import BashOperator
from airflow.sdk import Asset

# Tu chay khi tender01_local phat asset nay (sau khi tang public san sang)
PUBLIC_ASSET = Asset("tender01_public_ready")

BASE = "/home/airflow/airflow-home/scripts/tender01_lakehouse"
PY = f"{BASE}/env_unpacked/bin/python"
JOBS = f"{BASE}/jobs"

ENV = {
    "JAVA_HOME": "/usr/lib/jvm/java-17-openjdk-amd64",
    "SPARK_MASTER": "local[*]",
    "PYSPARK_PYTHON": PY,
    "PYSPARK_DRIVER_PYTHON": PY,
    "ICEBERG_PACKAGES": "org.apache.iceberg:iceberg-spark-runtime-3.5_2.12:1.10.1,org.apache.iceberg:iceberg-aws-bundle:1.10.1,org.postgresql:postgresql:42.7.7",
    "CATALOG_MODE": "jdbc",
    "S3_BUCKET": "tender01",
    "S3_ENDPOINT": "http://192.168.26.7:9000",
    "AWS_REGION": "us-east-1",
    "ICEBERG_WAREHOUSE": "s3://tender01/lakehouse",
    "ICEBERG_JDBC_URL": "jdbc:postgresql://192.168.26.4:5432/publish_db?currentSchema=tender01_cat",
    "ICEBERG_JDBC_USER": "{{ conn.tender01_postgres.login }}",
    "ICEBERG_JDBC_PASSWORD": "{{ conn.tender01_postgres.password }}",
    "AWS_ACCESS_KEY_ID": "{{ conn.tender01_minio.login }}",
    "AWS_SECRET_ACCESS_KEY": "{{ conn.tender01_minio.password }}",
    "SUPABASE_SRC_JDBC": "jdbc:postgresql://192.168.26.4:5432/publish_db?currentSchema=de_tender_01",
    "SUPABASE_SRC_USER": "{{ conn.tender01_postgres.login }}",
    "SUPABASE_SRC_PASSWORD": "{{ conn.tender01_postgres.password }}",
    "SUPABASE_HOST": "{{ conn.tender01_supabase.host }}",
    "SUPABASE_PORT": "{{ conn.tender01_supabase.port }}",
    "SUPABASE_DB": "{{ conn.tender01_supabase.schema }}",
    "SUPABASE_USER": "{{ conn.tender01_supabase.login }}",
    "SUPABASE_PASSWORD": "{{ conn.tender01_supabase.password }}",
}

with DAG(dag_id="tender01_supabase", description="Dong bo public (de_tender_01) -> Supabase",
         start_date=datetime(2026, 7, 1), schedule=[PUBLIC_ASSET], catchup=False,
         max_active_runs=1, tags=["tender01", "supabase"]) as dag:
    BashOperator(task_id="supabase_sync", bash_command=f"{PY} {JOBS}/sync_supabase.py",
                 env=ENV, append_env=True)
