# -*- coding: utf-8 -*-
"""silver_project.py — SILVER: dung s_project tu bronze.b_project_meta_raw.
Duyet FILE THUC TE co trong Bronze (khong duyet dict cung) => chiu duoc du an moi.
Nhan du an lay tu projects.py; file chua dang ky -> canh bao + bo qua.
Chi lay SHEET DAU TIEN CON HIEN THI moi file (2 file co sheet an chua du an khac).
Chay: docker compose exec spark spark-submit /opt/jobs/silver_project.py"""
from pyspark.sql import functions as F
from pyspark.sql.types import (StructType, StructField, StringType, IntegerType, DoubleType)

from meta_parser import build_project
from projects import META2LABEL, YEAR_FROM_FILENAME
from spark_session import get_spark

SCHEMA = StructType([
    StructField("project_id", StringType()), StructField("project_name", StringType()),
    StructField("building_type", StringType()), StructField("region", StringType()),
    StructField("province", StringType()), StructField("year", IntegerType()),
    StructField("cfa_m2", DoubleType()), StructField("nsa_m2", DoubleType()),
    StructField("gfa_m2", DoubleType()), StructField("gba_m2", DoubleType()),
    StructField("land_m2", DoubleType()),
])

if __name__ == "__main__":
    spark = get_spark("silver_project")
    spark.sparkContext.setLogLevel("WARN")
    raw = spark.table("lakehouse.bronze.b_project_meta_raw")

    # sheet dau tien con hien thi cua tung file
    vis = (raw.filter(F.col("sheet_state") == "visible")
           .groupBy("source_file").agg(F.min("sheet_index").alias("sheet_index")))
    cells_df = (raw.join(vis, ["source_file", "sheet_index"])
                .select("source_file", "row_idx", "col_idx", "cell_value", "data_type")
                .orderBy("source_file", "row_idx", "col_idx"))

    by_file = {}
    for r in cells_df.collect():                       # du lieu ti hon — an toan tren driver
        v = r["cell_value"]
        if r["data_type"] == "n":                      # tra so ve kieu so (nhu openpyxl goc)
            try:
                v = float(v)
            except (TypeError, ValueError):
                pass
        by_file.setdefault(r["source_file"], []).append((r["row_idx"], r["col_idx"], v))

    rows, chua_dk = [], []
    for fname in sorted(by_file):                      # duyet FILE THUC TE co trong Bronze
        label = META2LABEL.get(fname)
        if label is None:                              # file chua dang ky trong projects.py
            chua_dk.append(fname)
            continue
        cells = by_file[fname]
        grid = {(r, c): v for (r, c, v) in cells}
        rows.append(build_project(label, grid, cells, YEAR_FROM_FILENAME.get(label)))
    if chua_dk:
        print(f"[CANH BAO] {len(chua_dk)} file metadata CHUA dang ky trong projects.py "
              f"-> bo qua: {chua_dk}")

    df = spark.createDataFrame(rows, SCHEMA)
    df.writeTo("lakehouse.silver.s_project").using("iceberg").createOrReplace()
    print(f"\n=== SILVER s_project ({len(rows)} du an) ===")
    spark.table("lakehouse.silver.s_project").orderBy("project_id").show(truncate=False)
    spark.stop()
