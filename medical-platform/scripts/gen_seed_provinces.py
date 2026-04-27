#!/usr/bin/env python3
"""
Generate db/seeds/003_seed_provinces.sql from
frontend/src/data/provinceHospitals.ts.

为什么要走 TS → JSON → SQL?
  - TS 文件是地图组件唯一的「真相源」（带类型校验）
  - 由它派生 SQL 种子保证 「前端常量」 与 「数据库种子」 永远同步

依赖：Node 22+（用 --experimental-strip-types 直接执行 TS）。
若你用更老的 Node，请先 `npx tsx --version` 安装 tsx 并把下方 RUNNER 改成 `npx tsx`。
"""
from __future__ import annotations
import json
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TS_FILE = ROOT / "frontend/src/data/provinceHospitals.ts"
OUT_SQL = ROOT / "db/seeds/003_seed_provinces.sql"


def dump_provinces() -> list[dict]:
    """Run the TS module under Node 22 and capture its PROVINCES export as JSON."""
    runner = """
import { PROVINCES } from %r
process.stdout.write(JSON.stringify(PROVINCES))
""" % str(TS_FILE)

    with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False) as f:
        f.write(runner)
        runner_path = f.name

    proc = subprocess.run(
        ["node", "--experimental-strip-types", runner_path],
        check=True, capture_output=True, text=True,
    )
    return json.loads(proc.stdout)


def sql_str(s):
    if s is None:
        return "NULL"
    return "'" + str(s).replace("'", "''") + "'"


def sql_arr(arr):
    if not arr:
        return "NULL"
    return "ARRAY[" + ",".join(sql_str(x) for x in arr) + "]"


def render_sql(provinces: list[dict]) -> str:
    out: list[str] = []
    out.append("-- =====================================================")
    out.append("-- 003. 全国 34 个省级行政区 + 三甲医院 示例数据")
    out.append("-- 由 frontend/src/data/provinceHospitals.ts 经脚本自动生成")
    out.append("-- 重新生成命令： python3 scripts/gen_seed_provinces.py")
    out.append("-- =====================================================")
    out.append("")

    # regions
    pairs = sorted({(p["name"], h["city"]) for p in provinces for h in p["hospitals"]})
    out.append("-- ---------- regions（省/市）----------")
    out.append("INSERT INTO regions (province, city) VALUES")
    out.append(",\n".join(f"    ({sql_str(prov)}, {sql_str(city)})" for prov, city in pairs))
    out.append("ON CONFLICT (province, city) DO NOTHING;\n")

    # provinces
    out.append("-- ---------- provinces（省级元数据）----------")
    out.append("INSERT INTO provinces (name, short_name, kind, blurb, top_doctors, key_departments, sort_order) VALUES")
    rows = [
        f"    ({sql_str(p['name'])}, {sql_str(p['short'])}, {sql_str(p['kind'])}, "
        f"{sql_str(p['blurb'])}, {p['topDoctors']}, {p['keyDepartments']}, {i})"
        for i, p in enumerate(provinces)
    ]
    out.append(",\n".join(rows))
    out.append("ON CONFLICT (name) DO UPDATE SET")
    out.append("    short_name      = EXCLUDED.short_name,")
    out.append("    kind            = EXCLUDED.kind,")
    out.append("    blurb           = EXCLUDED.blurb,")
    out.append("    top_doctors     = EXCLUDED.top_doctors,")
    out.append("    key_departments = EXCLUDED.key_departments,")
    out.append("    sort_order      = EXCLUDED.sort_order;\n")

    # hospitals
    out.append("-- ---------- hospitals（三甲医院）----------")
    out.append("-- 既有 (name, city) 唯一约束 → 同名+同市的会被更新")
    out.append("INSERT INTO hospitals")
    out.append("    (name, province, city, level, type, is_public, tags, rating, beds, founded)")
    out.append("VALUES")
    rows = []
    for p in provinces:
        for h in p["hospitals"]:
            rows.append(
                f"    ({sql_str(h['name'])}, {sql_str(p['name'])}, {sql_str(h['city'])}, "
                f"{sql_str(h['level'])}, {sql_str('综合医院')}, "
                f"{'TRUE' if h['is_public'] else 'FALSE'}, "
                f"{sql_arr(h['specialties'])}, {h['rating']}, {h['beds']}, {h['founded']})"
            )
    out.append(",\n".join(rows))
    out.append("ON CONFLICT (name, city) DO UPDATE SET")
    out.append("    province  = EXCLUDED.province,")
    out.append("    level     = EXCLUDED.level,")
    out.append("    type      = EXCLUDED.type,")
    out.append("    is_public = EXCLUDED.is_public,")
    out.append("    tags      = EXCLUDED.tags,")
    out.append("    rating    = EXCLUDED.rating,")
    out.append("    beds      = EXCLUDED.beds,")
    out.append("    founded   = EXCLUDED.founded;\n")

    hosp_count = sum(len(p["hospitals"]) for p in provinces)
    out.append(f"-- ✅ 共写入 {len(provinces)} 个省级行政区，{hosp_count} 家三甲医院")
    return "\n".join(out)


def main() -> int:
    provinces = dump_provinces()
    sql = render_sql(provinces)
    OUT_SQL.write_text(sql, encoding="utf-8")
    hosp = sum(len(p["hospitals"]) for p in provinces)
    print(f"✅ 写入 {OUT_SQL.relative_to(ROOT)} — {len(provinces)} 省 / {hosp} 医院")
    return 0


if __name__ == "__main__":
    sys.exit(main())
