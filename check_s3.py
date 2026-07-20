# -*- coding: utf-8 -*-
"""
check_s3.py — SMOKE-TEST kho S3 dung chung cua lop (MinIO IT cap).
Kiem 3 dieu: 1) noi duoc S3_ENDPOINT  2) bucket S3_BUCKET ton tai (tao neu duoc phep)
             3) quyen ghi/doc/xoa object trong bucket.
Chay: python check_s3.py   (doc endpoint + creds tu .env — khong hardcode)
"""
import os
import sys

import boto3
from botocore.client import Config
from botocore.exceptions import ClientError, EndpointConnectionError

HERE = os.path.dirname(os.path.abspath(__file__))


def load_env():
    env = {}
    with open(os.path.join(HERE, ".env"), encoding="utf-8-sig") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, _, v = line.partition("=")
                env[k.strip()] = v.strip()
    return env


def main():
    e = load_env()
    ep, bucket = e.get("S3_ENDPOINT"), e.get("S3_BUCKET")
    if not (ep and bucket):
        sys.exit("*** .env chua dien S3_ENDPOINT / S3_BUCKET")
    s3 = boto3.client("s3", endpoint_url=ep,
                      aws_access_key_id=e["AWS_ACCESS_KEY_ID"],
                      aws_secret_access_key=e["AWS_SECRET_ACCESS_KEY"],
                      region_name=e.get("AWS_REGION", "us-east-1"),
                      config=Config(s3={"addressing_style": "path"}))

    try:
        names = [b["Name"] for b in s3.list_buckets().get("Buckets", [])]
        print(f"[1] Noi OK — thay {len(names)} bucket: {names}")
    except EndpointConnectionError:
        sys.exit(f"*** KHONG toi duoc {ep} — kiem tra dia chi / mang cong ty / VPN")
    except ClientError as ex:
        print(f"[1] Noi OK nhung khong duoc list bucket "
              f"({ex.response['Error']['Code']}) — binh thuong neu tai khoan bi gioi han")

    try:
        s3.head_bucket(Bucket=bucket)
        print(f"[2] Bucket '{bucket}' DA ton tai")
    except ClientError:
        try:
            s3.create_bucket(Bucket=bucket)
            print(f"[2] Bucket '{bucket}' chua co — DA TAO moi")
        except ClientError as ex:
            sys.exit(f"*** Khong tao duoc bucket '{bucket}' "
                     f"({ex.response['Error']['Code']}) — nho IT/lop tao giup roi chay lai")

    key = "_smoke/hello.txt"
    s3.put_object(Bucket=bucket, Key=key, Body=b"lakehouse-tender smoke")
    body = s3.get_object(Bucket=bucket, Key=key)["Body"].read()
    if body != b"lakehouse-tender smoke":
        sys.exit("*** Doc lai object KHONG khop noi dung da ghi")
    s3.delete_object(Bucket=bucket, Key=key)
    print(f"[3] Ghi/doc/xoa object trong '{bucket}' OK")
    print("SMOKE S3: PASS — kho lop san sang lam warehouse cua lakehouse")


if __name__ == "__main__":
    main()
