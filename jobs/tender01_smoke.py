# -*- coding: utf-8 -*-
"""tender01_smoke.py — DAG kiem cum lop lan dau.
setup_env: giai nen goi env tren host (cho driver). smoke_cluster: submit len Spark lop,
driver+executor DEU dung env dong goi (py3.10) -> cung phien ban."""
from datetime import datetime

from airflow import DAG
from airflow.providers.apache.spark.operators.spark_submit import SparkSubmitOperator
from airflow.providers.standard.operators.bash import BashOperator

BASE = "/home/airflow/airflow-home/scripts/tender01_lakehouse"
ENV_DIR = f"{BASE}/env_unpacked"

PACKAGES = ",".join([
    "org.apache.iceberg:iceberg-spark-runtime-3.5_2.12:1.10.1",
    "org.apache.iceberg:iceberg-aws-bundle:1.10.1",
    "org.postgresql:postgresql:42.7.7",
])

CONF = {
    "spark.driver.host": "192.168.26.5",
    "spark.driver.bindAddress": "0.0.0.0",
    "spark.driver.port": "37001",
    "spark.blockManager.port": "37002",
    "spark.executor.instances": "1",
    "spark.executor.cores": "2",
    "spark.cores.max": "2",
    "spark.executor.memory": "3g",
    "spark.pyspark.driver.python": f"{ENV_DIR}/bin/python",
    "spark.pyspark.python": "./env/bin/python",
    "spark.executorEnv.AWS_ACCESS_KEY_ID": "{{ conn.tender01_minio.login }}",
    "spark.executorEnv.AWS_SECRET_ACCESS_KEY": "{{ conn.tender01_minio.password }}",
    "spark.executorEnv.AWS_REGION": "us-east-1",
}

ENV_VARS = {
    "CATALOG_MODE": "jdbc",
    "S3_BUCKET": "tender01",
    "S3_ENDPOINT": "http://192.168.26.7:9000",
    "AWS_REGION": "us-east-1",
    "ICEBERG_WAREHOUSE": "s3://tender01/cls",
    "ICEBERG_JDBC_URL": "jdbc:postgresql://192.168.26.4:5432/publish_db?currentSchema=tender01_cat",
    "ICEBERG_JDBC_USER": "{{ conn.tender01_postgres.login }}",
    "ICEBERG_JDBC_PASSWORD": "{{ conn.tender01_postgres.password }}",
    "AWS_ACCESS_KEY_ID": "{{ conn.tender01_minio.login }}",
    "AWS_SECRET_ACCESS_KEY": "{{ conn.tender01_minio.password }}",
    "PYSPARK_DRIVER_PYTHON": f"{ENV_DIR}/bin/python",
}

with DAG(
    dag_id="tender01_smoke",
    description="Kiem cum lop lan dau: executor env + JDBC catalog + MinIO",
    start_date=datetime(2026, 7, 1),
    schedule=None, catchup=False, max_active_runs=1,
    tags=["tender01", "smoke"],
) as dag:
    setup_env = BashOperator(
        task_id="setup_env",
        bash_command=(
            f"test -x {ENV_DIR}/bin/python && echo 'env san co' || "
            f"( mkdir -p {ENV_DIR} && tar xzf {BASE}/env/tender01_env.tar.gz -C {ENV_DIR} && echo 'da giai nen' )"
        ),
    )
    smoke = SparkSubmitOperator(
        task_id="smoke_cluster",
        application=f"{BASE}/jobs/smoke_cluster.py",
        conn_id="spark_master",
        spark_binary="/home/airflow/venv311/bin/spark-submit",
        conf=CONF, env_vars=ENV_VARS, packages=PACKAGES,
        archives=f"{BASE}/env/tender01_env.tar.gz#env",
        verbose=True,
    )
    setup_env >> smoke
