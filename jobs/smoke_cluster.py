# -*- coding: utf-8 -*-
"""smoke_cluster.py — G2 smoke tren CUM LOP. Kiem 3 dieu:
(1) executor dung ENV DONG GOI (py3.10/pandas2.0.3/numpy1.26.4),
(2) JDBC catalog tender01_cat, (3) MinIO lop ghi duoc. Tu don dep."""
import os
import sys

from pyspark.sql import functions as F
from pyspark.sql.types import IntegerType, StringType, StructField, StructType

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from spark_session import CATALOG, get_spark  # noqa: E402

spark = get_spark("tender01_smoke_cluster")
spark.sparkContext.setLogLevel("WARN")

schema = StructType([
    StructField("g", IntegerType()), StructField("py", StringType()),
    StructField("pandas", StringType()), StructField("numpy", StringType()),
])


def probe(key, pdf):
    import sys as s
    import numpy as np
    import pandas as pd
    return pd.DataFrame([{
        "g": int(pdf["g"].iloc[0]), "py": s.version.split()[0],
        "pandas": pd.__version__, "numpy": np.__version__,
    }])


rows = (spark.range(0, 2).withColumn("g", F.col("id").cast("int"))
        .groupBy("g").applyInPandas(probe, schema).collect())
print(">>> EXECUTOR_ENV (ky vong py=3.10.x pandas=2.0.3 numpy=1.26.4):")
for r in rows:
    print("   ", r.asDict())

spark.sql(f"CREATE NAMESPACE IF NOT EXISTS {CATALOG}.g2smoke")
spark.sql(f"DROP TABLE IF EXISTS {CATALOG}.g2smoke.ping")
spark.sql(f"CREATE TABLE {CATALOG}.g2smoke.ping (id int, note string) USING iceberg")
spark.sql(f"INSERT INTO {CATALOG}.g2smoke.ping VALUES (1,'cluster'),(2,'ok')")
n = spark.table(f"{CATALOG}.g2smoke.ping").count()
print(f">>> CATALOG_MINIO count={n} -> {'SMOKE_OK' if n == 2 else 'SMOKE_FAIL'}")
spark.sql(f"DROP TABLE IF EXISTS {CATALOG}.g2smoke.ping")
spark.stop()
