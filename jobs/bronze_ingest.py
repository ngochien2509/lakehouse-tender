# -*- coding: utf-8 -*-
"""bronze_ingest.py — BRONZE: nap 10 file Excel thanh LUOI O THO 1:1 tren Iceberg.
KHONG xu ly nghiep vu (de bai 6.1). Ghi kieu OVERWRITE => chay lai khong nhan doi.

GOC NHIN CHUAN (quan trong): gia tri o lay theo che do read_only = dung gia tri VAT LY
luu trong file, giong het parser goc spike_boq.py (nguon cua bo bat bien 10.458 dong).
O "bong" trong vung gop (khong phai o neo) VAN co gia tri luu trong file => giu lai,
danh dau bang cot is_merge_anchor de Silver tu quyet.
Chay: docker compose exec spark spark-submit /opt/jobs/bronze_ingest.py"""
import glob
import hashlib
import os
from datetime import datetime, timezone, timedelta

import openpyxl
from pyspark.sql.types import (StructType, StructField, StringType, IntegerType,
                               BooleanType, TimestampType)
from spark_session import get_spark

RAW = os.environ.get("RAW_DIR", "/opt/data/raw")
VN = timezone(timedelta(hours=7))          # Asia/Ho_Chi_Minh

SCHEMA = StructType([
    StructField("source_file", StringType(), False),
    StructField("sheet_name", StringType(), False),
    StructField("sheet_index", IntegerType(), False),
    StructField("sheet_state", StringType(), False),
    StructField("row_idx", IntegerType(), False),
    StructField("col_idx", IntegerType(), False),
    StructField("cell_value", StringType(), True),
    StructField("data_type", StringType(), True),
    StructField("is_merged", BooleanType(), False),
    StructField("merged_range", StringType(), True),
    StructField("is_merge_anchor", BooleanType(), False),
    StructField("source_path", StringType(), False),
    StructField("file_hash", StringType(), False),
    StructField("ingested_at", TimestampType(), False),
])


def file_hash(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def read_grid(path, ingested_at):
    # LUOT 1 — che do day du: chi de lay ban do vung gop + o neo
    wb = openpyxl.load_workbook(path, data_only=True)
    merged, anchors = {}, set()
    for ws in wb.worksheets:
        for rng in ws.merged_cells.ranges:
            label = str(rng)
            anchors.add((ws.title, rng.min_row, rng.min_col))
            for r in range(rng.min_row, rng.max_row + 1):
                for c in range(rng.min_col, rng.max_col + 1):
                    merged[(ws.title, r, c)] = label
    wb.close()

    # LUOT 2 — che do read_only: gia tri VAT LY (goc nhin parser goc)
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    name, fh = os.path.basename(path), file_hash(path)
    n_sheets, rows, n_bong = len(wb.worksheets), [], 0
    for si, ws in enumerate(wb.worksheets, 1):
        for row in ws.iter_rows():
            for cell in row:
                if cell.value is None:
                    continue
                v = str(cell.value).strip()
                if v == "":
                    continue
                key = (ws.title, cell.row, cell.column)
                rng = merged.get(key)
                is_anchor = key in anchors
                if rng is not None and not is_anchor:
                    n_bong += 1
                rows.append((name, ws.title, si, ws.sheet_state, cell.row, cell.column,
                             v, cell.data_type, rng is not None, rng, is_anchor,
                             path, fh, ingested_at))
    wb.close()
    return rows, n_sheets, n_bong


def ingest(spark, folder, table):
    ingested_at = datetime.now(VN)
    files = sorted(glob.glob(os.path.join(RAW, folder, "*.xlsx")))
    all_rows, total_sheets, total_bong = [], 0, 0
    for p in files:
        rows, n_sheets, n_bong = read_grid(p, ingested_at)
        total_sheets += n_sheets
        total_bong += n_bong
        all_rows.extend(rows)
        print(f"  {os.path.basename(p):55s} {n_sheets:3d} sheet  {len(rows):8,d} o "
              f"({n_bong} o bong trong vung gop)")
    df = spark.createDataFrame(all_rows, SCHEMA)
    df.writeTo(f"lakehouse.bronze.{table}").using("iceberg").createOrReplace()
    print(f"  => lakehouse.bronze.{table}: {len(files)} file · {total_sheets} sheet · "
          f"{len(all_rows):,} o · {total_bong} o bong\n")


if __name__ == "__main__":
    spark = get_spark("bronze_ingest")
    spark.sparkContext.setLogLevel("WARN")
    spark.sql("CREATE NAMESPACE IF NOT EXISTS lakehouse.bronze")
    print("--- BOQ ---")
    ingest(spark, "boq", "b_boq_raw_grid")
    print("--- PROJECT METADATA ---")
    ingest(spark, "project_info", "b_project_meta_raw")
    spark.stop()
