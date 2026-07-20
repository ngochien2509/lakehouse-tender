# -*- coding: utf-8 -*-
"""verify_silver.py — GATE GD3 (quan trong nhat lo trinh): doi chieu Silver voi BO DAP AN.
  1) bat bien 10.458 / 8.024 / Sigma 3.487.539.341.531
  2) PARITY 5 ma T1..T5 tung dong vs answers/boq_codes_cn.csv (52.290 o)
Lech 1 o la FAIL — dung sua parser/engine, khong sua dap an.
Chay: docker compose exec spark spark-submit /opt/jobs/verify_silver.py"""
import sys

import pandas as pd
from spark_session import get_spark

ANS = "/opt/answers/boq_codes_cn.csv"
KEY = ["source_file", "source_sheet", "excel_row"]
F5 = ["T1", "T2", "T3", "T4", "T5"]
EXPECT = (10458, 8024, 3487539341531)


def main():
    spark = get_spark("verify_silver")
    spark.sparkContext.setLogLevel("WARN")
    df = spark.table("lakehouse.silver.s_boq_item")

    n = df.count()
    n_priced = df.filter("is_priced").count()
    tong = int(round(df.filter("is_priced").agg({"amount": "sum"}).collect()[0][0]))
    ok1 = (n, n_priced, tong) == EXPECT
    print(f"[1] bat bien: {n:,} dong · {n_priced:,} co gia · Sigma {tong:,}  -> "
          f"{'PASS' if ok1 else 'FAIL (ky vong 10.458 / 8.024 / 3.487.539.341.531)'}")

    cur = df.select(*KEY, *F5).toPandas()
    ans = pd.read_csv(ANS, encoding="utf-8-sig")
    for d in (cur, ans):
        d["excel_row"] = d["excel_row"].astype(int)
        for c in KEY[:2] + F5:
            d[c] = d[c].astype(str).str.strip()
    m = cur.merge(ans, on=KEY, how="outer", suffixes=("_moi", "_dap_an"), indicator=True)
    thieu = int((m["_merge"] == "right_only").sum())
    thua = int((m["_merge"] == "left_only").sum())
    both = m[m["_merge"] == "both"]
    lech_cot = {f: int((both[f + "_moi"] != both[f + "_dap_an"]).sum()) for f in F5}
    tong_lech = sum(lech_cot.values())
    ok2 = (thieu == 0 and thua == 0 and tong_lech == 0)
    print(f"[2] parity 5 ma: {len(both):,} dong khop khoa · thieu {thieu} · thua {thua} · "
          f"o lech {tong_lech}/{len(both)*5:,}  -> {'PASS' if ok2 else 'FAIL'}")
    if tong_lech:
        print("    lech theo truong:", lech_cot)
        for f in F5:
            bad = both[both[f + "_moi"] != both[f + "_dap_an"]]
            if len(bad):
                print(f"    --- vi du {f} (toi da 5) ---")
                print(bad[KEY + [f + "_moi", f + "_dap_an"]].head(5).to_string(index=False))

    print("\nGATE SILVER:", "PASS" if (ok1 and ok2) else "FAIL")
    spark.stop()
    sys.exit(0 if (ok1 and ok2) else 1)


if __name__ == "__main__":
    main()
