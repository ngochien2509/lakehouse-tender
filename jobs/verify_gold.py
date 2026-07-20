# -*- coding: utf-8 -*-
"""verify_gold.py — GATE GD4: doi chieu TUNG O cua ca 11 bang Gold voi bo dap an answers/.
So sanh: cot phai trung tap, so dong phai bang, tung o khop (so co dung sai, chuoi tuyet doi).
Chay: docker compose exec spark spark-submit /opt/jobs/verify_gold.py"""
import math
import sys

import pandas as pd
from spark_session import get_spark

TABLES = {
    "dim_project": ["project_key"],
    "dim_t1": ["t1_key"], "dim_t3": ["t3_key"], "dim_t4": ["t4_key"], "dim_t5": ["t5_key"],
    "dim_work_group": ["work_group_key"],
    "dim_unit": ["unit_key"],
    "dim_price_band": ["band_key"],
    "fact_boq_item": ["source_file", "source_sheet", "excel_row"],
    "agg_project": ["project_key"],
    "agg_proj_wg": ["building_type", "group_l1", "group_l2"],
}


def rong(x):
    return x is None or (isinstance(x, float) and math.isnan(x)) or \
           (isinstance(x, str) and x.strip() == "")


def same(a, b):
    if rong(a) or rong(b):
        return rong(a) and rong(b)
    try:
        return math.isclose(float(a), float(b), rel_tol=1e-9, abs_tol=1e-6)
    except (TypeError, ValueError):
        return str(a).strip() == str(b).strip()


def main():
    spark = get_spark("verify_gold")
    spark.sparkContext.setLogLevel("WARN")
    ok_all = True
    for tbl, keys in TABLES.items():
        cur = spark.table(f"lakehouse.gold.{tbl}").toPandas()
        ans = pd.read_csv(f"/opt/answers/{tbl}.csv", encoding="utf-8-sig",
                          keep_default_na=False, na_values=[])

        loi = []
        if set(cur.columns) != set(ans.columns):
            loi.append(f"cot lech: thua {set(cur.columns)-set(ans.columns)} · "
                       f"thieu {set(ans.columns)-set(cur.columns)}")
        elif len(cur) != len(ans):
            loi.append(f"so dong: {len(cur)} vs dap an {len(ans)}")
        else:
            cur = cur[list(ans.columns)].sort_values(keys).reset_index(drop=True)
            ans = ans.sort_values(keys).reset_index(drop=True)
            n_lech = 0
            for c in ans.columns:
                bad = [i for i in range(len(ans)) if not same(cur.at[i, c], ans.at[i, c])]
                if bad:
                    n_lech += len(bad)
                    if len(loi) < 4:
                        i = bad[0]
                        loi.append(f"cot '{c}': {len(bad)} o lech, vd dong {i}: "
                                   f"{cur.at[i, c]!r} vs {ans.at[i, c]!r}")
            if n_lech:
                loi.append(f"TONG {n_lech} o lech / {len(ans)*len(ans.columns):,} o")
        status = "OK " if not loi else "SAI"
        ok_all &= not loi
        print(f"  [{status}] {tbl:16s} {len(cur):6,d} dong x {len(ans.columns):2d} cot")
        for x in loi:
            print(f"          - {x}")
    print("\nGATE GOLD:", "PASS" if ok_all else "FAIL")
    spark.stop()
    sys.exit(0 if ok_all else 1)


if __name__ == "__main__":
    main()
