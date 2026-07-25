# -*- coding: utf-8 -*-
"""sync_supabase.py — NHANH BONUS (NGOAI pham vi de bai).
Nhan ban tang PUBLIC tu PostgreSQL 'serving' sang Supabase (cung la PostgreSQL).
=> Supabase la BAN SAO Y, khong phai nhanh tinh toan rieng: khong the lech so voi bao cao.

⚠️ Ghi kieu OVERWRITE: moi chinh sua tay tren 2 bang nay se BI XOA o lan dong bo sau.
   Muon bien doi cho dashboard thi tao VIEW / bang moi de len tren.
Chay: docker compose exec spark spark-submit /opt/jobs/sync_supabase.py"""
import math
import os
import sys

from spark_session import get_spark

SRC_JDBC = os.environ.get("SUPABASE_SRC_JDBC", "jdbc:postgresql://postgres:5432/serving")
BANG = ["p_agg_project", "p_agg_proj_wg"]


def rong(x):
    return x is None or (isinstance(x, float) and math.isnan(x))


def same(a, b):
    if rong(a) or rong(b):
        return rong(a) and rong(b)
    try:
        return math.isclose(float(a), float(b), rel_tol=1e-9, abs_tol=1e-6)
    except (TypeError, ValueError):
        return str(a).strip() == str(b).strip()


def dich():
    thieu = [k for k in ("SUPABASE_HOST", "SUPABASE_USER", "SUPABASE_PASSWORD")
             if not os.environ.get(k)]
    if thieu:
        sys.exit(f"*** .env chua dien: {thieu}")
    url = (f"jdbc:postgresql://{os.environ['SUPABASE_HOST']}:"
           f"{os.environ.get('SUPABASE_PORT', '5432')}/"
           f"{os.environ.get('SUPABASE_DB', 'postgres')}?sslmode=require")
    return url, {"user": os.environ["SUPABASE_USER"],
                 "password": os.environ["SUPABASE_PASSWORD"],
                 "driver": "org.postgresql.Driver"}

def siet_quyen(spark, url, props, bang):
    """Sau moi lan overwrite, bang duoc tao lai => phai ap lai quyen.
    Muc tieu: anon (khoa cong khai cua dashboard) CHI DUOC DOC."""
    jvm = spark.sparkContext._jvm
    conn = jvm.java.sql.DriverManager.getConnection(url, props["user"], props["password"])
    st = conn.createStatement()
    for t in bang:
        for sql in [
            f"ALTER TABLE public.{t} ENABLE ROW LEVEL SECURITY",
            f"REVOKE ALL ON public.{t} FROM anon, authenticated",
            f"GRANT SELECT ON public.{t} TO anon, authenticated",
            f"DROP POLICY IF EXISTS doc_cong_khai ON public.{t}",
            f"CREATE POLICY doc_cong_khai ON public.{t} "
            f"FOR SELECT TO anon, authenticated USING (true)",
        ]:
            st.execute(sql)
    st.close()
    conn.close()
    print("  [OK ] da siet quyen: anon/authenticated chi DOC, RLS bat")


if __name__ == "__main__":
    spark = get_spark("sync_supabase")
    spark.sparkContext.setLogLevel("WARN")
    src_props = {"user": os.environ.get("SUPABASE_SRC_USER") or os.environ["POSTGRES_USER"],
                 "password": os.environ.get("SUPABASE_SRC_PASSWORD") or os.environ["POSTGRES_PASSWORD"],
                 "driver": "org.postgresql.Driver"}
    url, dst_props = dich()
    print(f"Nguon: serving (PostgreSQL noi bo)\nDich : {os.environ['SUPABASE_HOST']}\n")

    ok = True
    for t in BANG:
        src = spark.read.jdbc(SRC_JDBC, t, properties=src_props)
        src.write.jdbc(url, t, mode="overwrite", properties=dst_props)
        back = spark.read.jdbc(url, t, properties=dst_props)

        pa, pb = src.toPandas(), back.toPandas()
        loi = []
        if len(pa) != len(pb):
            loi.append(f"so dong {len(pa)} vs {len(pb)}")
        elif set(pa.columns) != set(pb.columns):
            loi.append(f"cot lech: {set(pa.columns) ^ set(pb.columns)}")
        else:
            cols = sorted(pa.columns)
            pa = pa[cols].sort_values(cols).reset_index(drop=True)
            pb = pb[cols].sort_values(cols).reset_index(drop=True)
            n_lech = sum(1 for c in cols for i in range(len(pa))
                         if not same(pa.at[i, c], pb.at[i, c]))
            if n_lech:
                loi.append(f"{n_lech} o lech / {len(cols)*len(pa)} o")
        ok &= not loi
        print(f"  [{'OK ' if not loi else 'SAI'}] {t:16s} {len(pb):3d} dong"
              + ("" if not loi else "  -> " + "; ".join(loi)))

    siet_quyen(spark, url, dst_props, BANG)
    print("\nGATE SUPABASE:", "PASS" if ok else "FAIL")
    spark.stop()
    sys.exit(0 if ok else 1)
