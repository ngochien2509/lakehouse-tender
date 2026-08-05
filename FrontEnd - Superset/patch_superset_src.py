# -*- coding: utf-8 -*-
"""Patch superset-frontend source (idempotent) để đăng ký plugin Newtecons BarBreaks:
1. MainPreset.ts — import + registration key 'newtecons_barbreaks'
2. package.json — thêm dependency workspace
Chạy SAU khi đã robocopy plugin vào plugins/plugin-chart-newtecons-barbreaks.
"""
import json
import sys
from pathlib import Path

FE = Path(r"D:\59.DE01-BTL\.superset-src\superset-frontend")
PKG_NAME = "@superset-ui/plugin-chart-newtecons-barbreaks"

# -- 1. MainPreset.ts ----------------------------------------------------------
mp = FE / "src/visualizations/presets/MainPreset.ts"
text = mp.read_text(encoding="utf-8")

# v2: nâng cấp lên preset 4 viz — thay import cũ + thêm 3 registration
OLD_IMPORT = f"import NewteconsBarBreaksChartPlugin from '{PKG_NAME}';"
NEW_IMPORT = (
    "import NewteconsBarBreaksChartPlugin, {\n"
    "  NewteconsPieChartPlugin,\n"
    "  NewteconsFinanceChartPlugin,\n"
    "  NewteconsMiniBarsChartPlugin,\n"
    f"}} from '{PKG_NAME}';"
)
EXTRA_REG = (
    "\n        new NewteconsPieChartPlugin().configure({\n"
    "          key: 'newtecons_pie',\n"
    "        }),"
    "\n        new NewteconsFinanceChartPlugin().configure({\n"
    "          key: 'newtecons_finance',\n"
    "        }),"
    "\n        new NewteconsMiniBarsChartPlugin().configure({\n"
    "          key: 'newtecons_minibars',\n"
    "        }),"
)
# v4: thêm viz #6 vietnam (bản đồ tỉnh) vào import + registration (idempotent)
if "NewteconsVietnamChartPlugin" in text:
    print("MainPreset.ts: đã patch v4, bỏ qua")
elif "NewteconsStackLineChartPlugin" in text:
    text = text.replace(
        "  NewteconsStackLineChartPlugin,\n",
        "  NewteconsStackLineChartPlugin,\n  NewteconsVietnamChartPlugin,\n",
        1,
    )
    anchor_v4 = ("new NewteconsStackLineChartPlugin().configure({\n"
                 "          key: 'newtecons_stackline',\n        }),")
    if anchor_v4 not in text:
        sys.exit("FAIL v4: không thấy anchor registration StackLine")
    text = text.replace(
        anchor_v4,
        anchor_v4
        + "\n        new NewteconsVietnamChartPlugin().configure({\n"
        + "          key: 'newtecons_vietnam',\n        }),",
        1,
    )
    mp.write_text(text, encoding="utf-8")
    print("MainPreset.ts: patched v4 (6 viz)")
# v3: thêm viz #5 stackline vào import + registration (idempotent)
elif "NewteconsStackLineChartPlugin" in text:
    print("MainPreset.ts: đã patch v3, bỏ qua")
elif "NewteconsPieChartPlugin" in text:
    text = text.replace(
        "  NewteconsMiniBarsChartPlugin,\n",
        "  NewteconsMiniBarsChartPlugin,\n  NewteconsStackLineChartPlugin,\n",
        1,
    )
    anchor_v3 = ("new NewteconsMiniBarsChartPlugin().configure({\n"
                 "          key: 'newtecons_minibars',\n        }),")
    if anchor_v3 not in text:
        sys.exit("FAIL v3: không thấy anchor registration MiniBars")
    text = text.replace(
        anchor_v3,
        anchor_v3
        + "\n        new NewteconsStackLineChartPlugin().configure({\n"
        + "          key: 'newtecons_stackline',\n        }),",
        1,
    )
    mp.write_text(text, encoding="utf-8")
    print("MainPreset.ts: patched v3 (5 viz)")
elif OLD_IMPORT in text:
    text = text.replace(OLD_IMPORT, NEW_IMPORT, 1)
    anchor = "new NewteconsBarBreaksChartPlugin().configure({\n          key: 'newtecons_barbreaks',\n        }),"
    if anchor not in text:
        sys.exit("FAIL v2: không thấy anchor registration BarBreaks")
    text = text.replace(anchor, anchor + EXTRA_REG, 1)
    mp.write_text(text, encoding="utf-8")
    print("MainPreset.ts: patched v2 (4 viz)")
elif PKG_NAME in text:
    sys.exit("FAIL v2: import cũ khác dạng — kiểm tra tay MainPreset.ts")
else:
    anchor_import = "} from '@superset-ui/plugin-chart-echarts';\n"
    if anchor_import not in text:
        sys.exit("FAIL: không thấy anchor import plugin-chart-echarts")
    text = text.replace(
        anchor_import,
        anchor_import
        + f"import NewteconsBarBreaksChartPlugin from '{PKG_NAME}';\n",
        1,
    )
    anchor_reg = "new TableChartPlugin().configure({ key: VizType.Table }),"
    if anchor_reg not in text:
        sys.exit("FAIL: không thấy anchor registration TableChartPlugin")
    text = text.replace(
        anchor_reg,
        anchor_reg
        + "\n        new NewteconsBarBreaksChartPlugin().configure({\n"
        + "          key: 'newtecons_barbreaks',\n"
        + "        }),",
        1,
    )
    mp.write_text(text, encoding="utf-8")
    print("MainPreset.ts: patched")

# -- 1b. setupErrorMessagesExtra.ts — card "Giới hạn quyền" --------------------
# Stub rỗng chính chủ dành cho deployment custom → đăng ký AccessDeniedCard
# (plugin export) cho DASHBOARD_SECURITY_ACCESS_ERROR (embed per-user bị chặn).
EXTRA_CONTENT = f"""// Newtecons (patch_superset_src.py): card "Gioi han quyen" cho embed per-user
import {{ ErrorTypeEnum }} from '@superset-ui/core';
import {{ getErrorMessageComponentRegistry }} from 'src/components';
import {{ AccessDeniedCard }} from '{PKG_NAME}';

export default function setupErrorMessagesExtra() {{
  getErrorMessageComponentRegistry().registerValue(
    ErrorTypeEnum.DASHBOARD_SECURITY_ACCESS_ERROR,
    AccessDeniedCard,
  );
}}
"""
extra = FE / "src/setup/setupErrorMessagesExtra.ts"
if "AccessDeniedCard" in extra.read_text(encoding="utf-8"):
    print("setupErrorMessagesExtra.ts: đã patch, bỏ qua")
else:
    extra.write_text(EXTRA_CONTENT, encoding="utf-8")
    print("setupErrorMessagesExtra.ts: patched (AccessDeniedCard)")

# -- 1c. embedded/index.tsx — gọi setupErrorMessages ---------------------------
# Entry EMBEDDED chỉ gọi setupPlugins(), KHÔNG gọi setupErrorMessages() →
# registry error component rỗng trong iframe → card custom không hiện.
emb = FE / "src/embedded/index.tsx"
etext2 = emb.read_text(encoding="utf-8")
if "setupErrorMessages" in etext2:
    print("embedded/index.tsx: đã patch, bỏ qua")
else:
    anchor_i = "import setupPlugins from 'src/setup/setupPlugins';"
    anchor_c = "setupPlugins();"
    if anchor_i not in etext2 or anchor_c not in etext2:
        sys.exit("FAIL 1c: không thấy anchor setupPlugins trong embedded/index.tsx")
    etext2 = etext2.replace(
        anchor_i,
        anchor_i
        + "\nimport setupErrorMessages from 'src/setup/setupErrorMessages';",
        1,
    )
    etext2 = etext2.replace(anchor_c, anchor_c + "\nsetupErrorMessages();", 1)
    emb.write_text(etext2, encoding="utf-8")
    print("embedded/index.tsx: patched (setupErrorMessages)")

# -- 2. package.json -----------------------------------------------------------
# BẮT BUỘC dạng "file:..." — webpack.config.js alias plugin bằng
# dependencies[pkg].replace('file:','') + '/src'; giá trị "*" → alias rác → resolve fail.
pkg_path = FE / "package.json"
pkg = json.loads(pkg_path.read_text(encoding="utf-8"))
want = "file:./plugins/plugin-chart-newtecons-barbreaks"
if pkg.get("dependencies", {}).get(PKG_NAME) == want:
    print("package.json: dependency đúng, bỏ qua")
else:
    pkg["dependencies"][PKG_NAME] = want
    pkg_path.write_text(
        json.dumps(pkg, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"package.json: dependency = {want}")

# -- sanity --------------------------------------------------------------------
plug_dir = FE / "plugins/plugin-chart-newtecons-barbreaks"
if not (plug_dir / "package.json").exists():
    sys.exit("FAIL: plugin chưa được copy vào plugins/")
print("OK: plugin folder present")
