# -*- coding: utf-8 -*-
"""projects.py — DANH MUC DU AN (nguon su that duy nhat).
THEM DU AN MOI = them 1 dong vao PROJECTS (khong sua code o cho khac).
Ly do can manifest: file BOQ va file metadata co ten KHONG lien quan nhau
=> phai khai bao tuong minh chung thuoc cung 1 du an, dung chung 1 'label' de join."""
PROJECTS = [
    {"label": "Mizuki CC5",
     "boq": "20250703_Mizuki CC5-BOQ-Main contract.xlsx",
     "meta": "CC5- TH THONGTIN.xlsx", "year": None},
    {"label": "Global City CT3",
     "boq": "BOQ GLOBAL CITY CT3_KC.xlsx",
     "meta": "Global City_CT3_Tong hop thong tin_20260326.xlsx", "year": 2026},
    {"label": "Thuan Dao",
     "boq": "BOQ_Thuan Dao.xlsx",
     "meta": "TH THÔNG TIN DA_BWID THUAN DAO.xlsx", "year": None},
    {"label": "Yen Phong ESR",
     "boq": "BOQ_Yen Phong ESR.xlsx",
     "meta": "TH THÔNG TIN DA_BWID ESR.xlsx", "year": None},
    {"label": "Mapletree BG",
     "boq": "MAPLETREE BAC GIANG-BOQ (Builder works)- TKKT PLOT B_D.xlsx",
     "meta": "TH THÔNG TIN DA_MAPLETREE.xlsx", "year": None},
    {"label": "Mapletree BG2",
     "boq": "20240411-MAPLETREE BG2.xlsx",
     "meta": "Mapletree BG2_TH THONG TIN.xlsx", "year": 2024},
]
BOQ2LABEL = {p["boq"]: p["label"] for p in PROJECTS}
META2LABEL = {p["meta"]: p["label"] for p in PROJECTS}
YEAR_FROM_FILENAME = {p["label"]: p["year"] for p in PROJECTS if p["year"]}
