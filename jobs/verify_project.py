# -*- coding: utf-8 -*-
"""verify_project.py — GATE: doi chieu silver.s_project voi answers/s_project.csv (5 du an x 11 cot).
Chay: docker compose exec spark spark-submit /opt/jobs/verify_project.py"""
import sys

import pandas as pd
from spark_session import get_spark

ANS = "/opt/answers/s_project.csv"
TXT = ["project_id", "project_name", "building_type", "region", "province"]
NUM = ["year", "cfa_m2", "nsa_m2", "gfa_m2", "gba_m2", "land_m2"]


def main():
    spark = get_spark("verify_project")
    spark.sparkContext.setLogLevel("WARN")
    cur = spark.table("lakehouse.silver.s_project").toPandas()
    ans = pd.read_csv(ANS, encoding="utf-8-sig")
    cur, ans = cur.set_index("project_id").sort_index(), ans.set_index("project_id").sort_index()

    ok = True
    if list(cur.index) != list(ans.index):
        ok = False
        print(f"[SAI] danh sach du an lech: {list(cur.index)} vs {list(ans.index)}")
    for pid in ans.index:
        for c in TXT[1:]:
            a, b = str(cur.at[pid, c] or "").strip(), str(ans.at[pid, c] or "").strip()
            if a != b:
                ok = False
                print(f"  [SAI] {pid}.{c}: '{a}' vs dap an '{b}'")
        for c in NUM:
            a, b = cur.at[pid, c], ans.at[pid, c]
            a = None if pd.isna(a) else float(a)
            b = None if pd.isna(b) else float(b)
            if (a is None) != (b is None) or (a is not None and abs(a - b) > 0.01):
                ok = False
                print(f"  [SAI] {pid}.{c}: {a} vs dap an {b}")
    print(f"\nSo du an: {len(cur)} (ky vong 5) · Sigma CFA: {cur['cfa_m2'].sum():,.1f}")
    print("GATE s_project:", "PASS" if (ok and len(cur) == 5) else "FAIL")
    spark.stop()
    sys.exit(0 if (ok and len(cur) == 5) else 1)


if __name__ == "__main__":
    main()
