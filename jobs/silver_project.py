# -*- coding: utf-8 -*-
"""silver_project.py — SILVER: dung s_project tu bronze.b_project_meta_raw.
Chi lay SHEET DAU TIEN CON HIEN THI moi file (2 file co sheet an chua du an khac).
Du lieu ti hon (5 du an / 1.313 o) => xu ly ngay tren driver, khong can phan tan.
Chay: docker compose exec spark spark-submit /opt/jobs/silver_project.py"""
from pyspark.sql import functions as F
from pyspark.sql.types import (StructType, StructField, StringType, IntegerType, DoubleType)

from meta_parser import build_project
from spark_session import get_spark

FILE2PROJ = {
    "CC5- TH THONGTIN.xlsx": "Mizuki CC5",
    "Global City_CT3_Tong hop thong tin_20260326.xlsx": "Global City CT3",
    "TH THÔNG TIN DA_BWID ESR.xlsx": "Yen Phong ESR",
    "TH THÔNG TIN DA_BWID THUAN DAO.xlsx": "Thuan Dao",
    "TH THÔNG TIN DA_MAPLETREE.xlsx": "Mapletree BG",
}
YEAR_FROM_FILENAME = {"Global City CT3": 2026}      # token 20260326, khong co ngay trong o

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
    for r in cells_df.collect():                       # 1.313 o — an toan tren driver
        v = r["cell_value"]
        if r["data_type"] == "n":                      # tra so ve kieu so (nhu openpyxl goc)
            try:
                v = float(v)
            except (TypeError, ValueError):
                pass
        by_file.setdefault(r["source_file"], []).append((r["row_idx"], r["col_idx"], v))

    rows = []
    for fname, label in FILE2PROJ.items():
        cells = by_file.get(fname, [])
        grid = {(r, c): v for (r, c, v) in cells}
        rows.append(build_project(label, grid, cells, YEAR_FROM_FILENAME.get(label)))

    df = spark.createDataFrame(rows, SCHEMA)
    df.writeTo("lakehouse.silver.s_project").using("iceberg").createOrReplace()
    print("\n=== SILVER s_project ===")
    spark.table("lakehouse.silver.s_project").orderBy("project_id").show(truncate=False)
    spark.stop()
