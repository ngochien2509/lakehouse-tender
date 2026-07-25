# -*- coding: utf-8 -*-
"""tender01_materialize.py — DAG BAM-TAY (schedule=None): chep tang silver/gold tu Iceberg
xuong Postgres lop schema tender01_dbg (tien to m_) de SOI bang DBeaver-noi-Postgres.

CUNG co che publish_public.py; TACH khoi pipeline san xuat (nhat ky §11d: kiem-de-soi
KHONG nam tren duong gang co gate). Bam tay khi can, khong lap lich.

CHUAN BI 1 LAN (DBeaver/psql noi publish_db) truoc khi Trigger lan dau:
  CREATE SCHEMA IF NOT EXISTS tender01_dbg AUTHORIZATION superset;

Doi bang can chep: sua param 'tables' luc Trigger (vd 'gold.*' hoac
'silver.s_boq_item gold.fact_boq_item'). LUU Y: dung chep bronze.b_boq_raw_grid (186k dong EAV)."""
from datetime import datetime

from airflow import DAG
from airflow.providers.standard.operators.bash import BashOperator

BASE = "/home/airflow/airflow-home/scripts/tender01_lakehouse"
PY = f"{BASE}/env_unpacked/bin/python"
JOBS = f"{BASE}/jobs"

# Cung khoi toa do + secret voi tender01_local (bom tu Airflow Connection, KHONG de secret
# thanh file tren host lop dung chung); chi THEM DBG_JDBC_URL tro schema soi tender01_dbg.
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
    "PUBLISH_USER": "{{ conn.tender01_postgres.login }}",
    "PUBLISH_PASSWORD": "{{ conn.tender01_postgres.password }}",
    "DBG_JDBC_URL": "jdbc:postgresql://192.168.26.4:5432/publish_db?currentSchema=tender01_dbg",
}

with DAG(dag_id="tender01_materialize",
         description="Chep silver/gold -> Postgres tender01_dbg (SOI/DEBUG, bam tay)",
         start_date=datetime(2026, 7, 1), schedule=None, catchup=False,
         max_active_runs=1, tags=["tender01", "debug"],
         params={"tables": "silver.s_boq_item gold.agg_project gold.agg_proj_wg"}) as dag:
    materialize = BashOperator(
        task_id="materialize",
        bash_command=f"{PY} {JOBS}/materialize_lower.py {{{{ params.tables }}}}",
        env=ENV,
        append_env=True,
    )
