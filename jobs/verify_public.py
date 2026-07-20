# -*- coding: utf-8 -*-
"""verify_public.py — GATE GD5: doc NGUOC tu PostgreSQL va doi chieu voi Gold (nguon)
va voi answers/ (dap an). Bo qua cot published_at (moi lan publish moi khac — dung thiet ke).
Chay: docker compose exec spark spark-submit /opt/jobs/verify_public.py"""
import math
import os
import sys

import pandas as pd
from spark_session import get_spark

JDBC = "jdbc:postgresql://postgres:5432/serving"
PROPS = {"user": os.environ["POSTGRES_USER"], "password": os.environ["POSTGRES_PASSWORD"],
         "driver": "org.postgresql.Driver"}
BANG = {"p_agg_project": ("agg_project", ["project_key"]),
        "p_agg_proj_wg": ("agg_proj_wg", ["building_type", "group_l1", "group_l2"])}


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


def so_sanh(nhan, cur, ans, keys):
    loi = []
    cols = [c for c in ans.columns if c != "published_at"]
    if len(cur) != len(ans):
        return [f"{nhan}: so dong {len(cur)} vs {len(ans)}"]
    cur = cur[cols].sort_values(keys).reset_index(drop=True)
    ans = ans[cols].sort_values(keys).reset_index(drop=True)
    for c in cols:
        bad = [i for i in range(len(ans)) if not same(cur.at[i, c], ans.at[i, c])]
        if bad:
            loi.append(f"{nhan}: cot '{c}' {len(bad)} o lech, vd dong {bad[0]}: "
                       f"{cur.at[bad[0], c]!r} vs {ans.at[bad[0], c]!r}")
    return loi


def main():
    spark = get_spark("verify_public")
    spark.sparkContext.setLogLevel("WARN")
    ok = True
    for pub, (gold, keys) in BANG.items():
        pg = spark.read.jdbc(JDBC, pub, properties=PROPS).toPandas()
        gl = spark.table(f"lakehouse.gold.{gold}").toPandas()
        gl["published_at"] = None
        ans = pd.read_csv(f"/opt/answers/{pub}.csv", encoding="utf-8-sig",
                          keep_default_na=False, na_values=[])
        loi = so_sanh("vs GOLD", pg, gl, keys) + so_sanh("vs DAP AN", pg, ans, keys)
        ok &= not loi
        print(f"  [{'OK ' if not loi else 'SAI'}] {pub:16s} {len(pg):4d} dong "
              f"(published_at: {pg['published_at'].iloc[0]})")
        for x in loi:
            print(f"          - {x}")
    print("\nGATE PUBLIC:", "PASS" if ok else "FAIL")
    spark.stop()
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
