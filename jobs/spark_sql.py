# -*- coding: utf-8 -*-
"""spark_sql.py — chay 1 cau SQL bat ky tren lakehouse (cong cu tra cuu/doi soat).
Vi du: docker compose exec spark /opt/spark/bin/spark-submit /opt/jobs/spark_sql.py \
       "SELECT count(*) FROM lakehouse.demo.t_smoke" """
import sys
from spark_session import get_spark

if len(sys.argv) < 2:
    sys.exit("Cach dung: spark_sql.py \"<cau SQL>\"")
spark = get_spark("spark_sql")
spark.sparkContext.setLogLevel("WARN")
spark.sql(" ".join(sys.argv[1:])).show(50, truncate=False)
spark.stop()
