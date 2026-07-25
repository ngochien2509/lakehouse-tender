# -*- coding: utf-8 -*-
"""tender01_local.py — FULL medallion tren HOST Airflow bang Spark local[*] (kieu constr02).
Ne reverse-conn (cum Spark lop khong cho executor goi nguoc ve driver Airflow — dung voi moi nhom).
Dung env dong goi (env_unpacked, Python 3.10) cho CA driver LAN python worker => cung phien ban.
GIU Iceberg + JDBC catalog tender01_cat + MinIO lop; publish -> Postgres lop schema de_tender_01; GE gates.

Thiet ke 2-mode: doi SPARK_MASTER='spark://192.168.26.9:7077' + dung SparkSubmitOperator la chay tren cum
(khi IT mo reverse-conn). Xem nhat ky §13 + bay B17-B22."""
from datetime import datetime

from airflow import DAG
from airflow.providers.standard.operators.bash import BashOperator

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
    "RAW_DIR": f"{BASE}/data/raw",
    "RULES_DIR": f"{BASE}/rules",
    "GE_OUT": f"{BASE}/ge_results",
    "PUBLISH_JDBC_URL": "jdbc:postgresql://192.168.26.4:5432/publish_db?currentSchema=de_tender_01",
    "PUBLISH_USER": "{{ conn.tender01_postgres.login }}",
    "PUBLISH_PASSWORD": "{{ conn.tender01_postgres.password }}",
}


def step(task_id, script, arg=""):
    cmd = f"{PY} {JOBS}/{script} {arg}".strip()
    return BashOperator(task_id=task_id, bash_command=cmd, env=ENV, append_env=True)


with DAG(dag_id="tender01_local", description="FULL medallion local[*] tren host lop",
         start_date=datetime(2026, 7, 1), schedule=None, catchup=False,
         max_active_runs=1, tags=["tender01", "local"]) as dag:
    bronze = step("bronze", "bronze_ingest.py")
    silver = step("silver", "silver_build.py")
    silver_project = step("silver_project", "silver_project.py")
    ge_silver = step("ge_silver", "ge_runner.py", "silver")
    gold = step("gold", "gold_build.py")
    ge_gold = step("ge_gold", "ge_runner.py", "gold")
    publish = step("publish", "publish_public.py")
    ge_public = step("ge_public", "ge_runner.py", "public")
    bronze >> silver >> silver_project >> ge_silver >> gold >> ge_gold >> publish >> ge_public
