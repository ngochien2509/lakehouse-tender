# -*- coding: utf-8 -*-
"""verify_bronze.py — GATE GD2: doi chieu bang Iceberg bronze voi file Excel goc.
Duong doc DOC LAP voi bronze_ingest.py (dung read_only=True) => 2 duong cho cung so moi tin.
Chay: docker compose exec spark spark-submit /opt/jobs/verify_bronze.py"""
import glob
import os
import sys

import openpyxl
from pyspark.sql import functions as F
from spark_session import get_spark

RAW = "/opt/data/raw"
PAIRS = [("boq", "b_boq_raw_grid"), ("project_info", "b_project_meta_raw")]


def count_excel(path):
    """Dem doc lap: so sheet + so o co gia tri, doc bang che do read_only."""
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    n_sheets, n_cells = len(wb.worksheets), 0
    for ws in wb.worksheets:
        for row in ws.iter_rows(values_only=True):
            for v in row:
                if v is not None and str(v).strip() != "":
                    n_cells += 1
    wb.close()
    return n_sheets, n_cells


def main():
    spark = get_spark("verify_bronze")
    spark.sparkContext.setLogLevel("WARN")
    ok = True
    for folder, table in PAIRS:
        print(f"\n=== {table} ===")
        agg = (spark.table(f"lakehouse.bronze.{table}")
               .groupBy("source_file")
               .agg(F.countDistinct("sheet_name").alias("sheets"), F.count("*").alias("cells"))
               .collect())
        tbl = {r["source_file"]: (r["sheets"], r["cells"]) for r in agg}
        for p in sorted(glob.glob(os.path.join(RAW, folder, "*.xlsx"))):
            name = os.path.basename(p)
            e_sheets, e_cells = count_excel(p)
            t_sheets, t_cells = tbl.get(name, (0, 0))
            good = (e_sheets, e_cells) == (t_sheets, t_cells)
            ok &= good
            print(f"  [{'OK ' if good else 'SAI'}] {name[:48]:48s} "
                  f"excel {e_sheets:3d}/{e_cells:7,d}  bang {t_sheets:3d}/{t_cells:7,d}")
        thua = set(tbl) - {os.path.basename(p) for p in glob.glob(os.path.join(RAW, folder, "*.xlsx"))}
        if thua:
            ok = False
            print(f"  [SAI] bang co file la (khong con trong nguon): {thua}")
    print("\nGATE BRONZE:", "PASS" if ok else "FAIL")
    spark.stop()
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
