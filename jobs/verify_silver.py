# -*- coding: utf-8 -*-
"""verify_silver.py — GATE GD3 (quan trong nhat lo trinh): doi chieu Silver voi BO DAP AN.
  1) bat bien 10.458 / 8.024 / Sigma 3.487.539.341.531
  2) TAP COT: khong duoc thieu cot nao cua dap an; cot THEM phai nam trong COT_MOI
  3) DOI CHIEU TUNG O tren MOI cot chung (~38 cot x 10.458 dong)
Lech 1 o la FAIL — sua parser/engine, KHONG sua dap an.

Ban truoc chi kiem 5 ma + 3 con so => de lot 4 loi (bao cao review P1-3). Nay so het.
Chay: docker compose exec spark spark-submit /opt/jobs/verify_silver.py"""
import math
import sys

import pandas as pd
from spark_session import get_spark

ANS = "/opt/answers/s_boq_item.csv"
KEY = ["project", "source_file", "source_sheet", "excel_row"]
EXPECT = (10458, 8024, 3487539341531)
# Cot THEM co chu dich (khong co trong bo dap an cu) — khai bao tuong minh:
COT_MOI = {"level",              # de bai 6.2.3 — do sau cay phan cap
           "category_canonical"}  # de bai 6.2.5 — gop typo ma category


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
    spark = get_spark("verify_silver")
    spark.sparkContext.setLogLevel("WARN")
    df = spark.table("lakehouse.silver.s_boq_item")

    # ---- [1] bat bien ----
    n = df.count()
    n_priced = df.filter("is_priced").count()
    tong = int(round(df.filter("is_priced").agg({"amount": "sum"}).collect()[0][0]))
    ok1 = (n, n_priced, tong) == EXPECT
    print(f"[1] bat bien: {n:,} dong · {n_priced:,} co gia · Sigma {tong:,}  -> "
          f"{'PASS' if ok1 else 'FAIL (ky vong 10.458 / 8.024 / 3.487.539.341.531)'}")

    cur = df.toPandas()
    ans = pd.read_csv(ANS, encoding="utf-8-sig", keep_default_na=False, na_values=[])

    # ---- [2] tap cot ----
    thieu = sorted(set(ans.columns) - set(cur.columns))
    thua = sorted(set(cur.columns) - set(ans.columns) - COT_MOI)
    ok2 = not thieu and not thua
    print(f"[2] tap cot: bang {len(cur.columns)} · dap an {len(ans.columns)} · "
          f"cot moi co chu dich {sorted(COT_MOI)}  -> {'PASS' if ok2 else 'FAIL'}")
    if thieu:
        print(f"    THIEU so voi dap an: {thieu}")
    if thua:
        print(f"    THUA khong khai bao : {thua}")

    # ---- [3] doi chieu tung o tren cot chung ----
    chung = [c for c in ans.columns if c in cur.columns]
    for d in (cur, ans):
        d["excel_row"] = d["excel_row"].astype(int)
    cur_s = cur[chung].sort_values(KEY).reset_index(drop=True)
    ans_s = ans[chung].sort_values(KEY).reset_index(drop=True)

    ok3, tong_lech = True, 0
    if len(cur_s) != len(ans_s):
        ok3 = False
        print(f"[3] so dong lech: {len(cur_s):,} vs {len(ans_s):,}")
    else:
        for c in chung:
            bad = [i for i in range(len(ans_s)) if not same(cur_s.at[i, c], ans_s.at[i, c])]
            if bad:
                tong_lech += len(bad)
                i = bad[0]
                print(f"    [LECH] {c:22s} {len(bad):6,d} o | vd dong {i}: "
                      f"{cur_s.at[i, c]!r} vs dap an {ans_s.at[i, c]!r}")
        ok3 = tong_lech == 0
        print(f"[3] doi chieu {len(chung)} cot x {len(ans_s):,} dong = "
              f"{len(chung) * len(ans_s):,} o · lech {tong_lech:,}  -> "
              f"{'PASS' if ok3 else 'FAIL'}")

    ok = ok1 and ok2 and ok3
    print("\nGATE SILVER:", "PASS" if ok else "FAIL")
    spark.stop()
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
