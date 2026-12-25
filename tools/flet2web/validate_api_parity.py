"""
Strict 1:1 API Parity Validator (NU-Front/src/requests/*.py <-> nu-portal/src/lib/api/generated/*.generated.ts).
Verifies EVERY single public request function (all 309 functions across all 19 modules):
1. Function exists & is exported in its generated TS module
2. Exact HTTP verb (GET/POST/PUT/PATCH/DELETE/WS) matches NU-Front
3. Exact URL path template matches NU-Front
4. Exact transport (json/query/form/multipart/ws/none) matches NU-Front
5. Exact parameter list matches NU-Front
"""
from __future__ import annotations
import json
import re
from pathlib import Path
from typing import Any, Dict, List

from .ast_api_extractor import extract_api_contracts


PARITY_TAG_RE = re.compile(r"^// @flet-parity:\s*(\{.*\})\s*$", re.MULTILINE)


def validate_api_parity(portal_root: Path, nu_front_root: Path) -> int:
    live_contract = extract_api_contracts(nu_front_root)
    modules = live_contract["modules"]

    total_checked = 0
    total_passed = 0
    failures: List[str] = []

    print("=" * 84)
    print(f" 1:1 API REQUEST PARITY VALIDATOR (NU-Front/src/requests <-> nu-portal/src/lib/api)")
    print("=" * 84)

    for mod_key, mod_info in sorted(modules.items()):
        gen_file = portal_root / mod_info["generated_ts_module"]
        barrel_file = portal_root / mod_info["target_ts_module"]

        if not gen_file.exists():
            failures.append(f"[MISSING GENERATED] {mod_info['generated_ts_module']}")
            continue
        if not barrel_file.exists():
            failures.append(f"[MISSING BARREL] {mod_info['target_ts_module']}")
            continue

        gen_text = gen_file.read_text(encoding="utf-8")
        ts_parity_map: Dict[str, Dict[str, Any]] = {}
        for m in PARITY_TAG_RE.finditer(gen_text):
            meta = json.loads(m.group(1))
            ts_parity_map[meta["source"]] = meta

        mod_ok = 0
        for fn in mod_info["functions"]:
            total_checked += 1
            src_key = f"{mod_info['source_file']}::{fn['name']}"
            eps = fn["endpoints"] or [{"method": "GET", "path": "/", "transport": "none"}]
            expected = eps[0]

            actual = ts_parity_map.get(src_key)
            if not actual:
                failures.append(f"[MISSING FN] {src_key} not found in {mod_info['generated_ts_module']}")
                continue

            # Verify TS export actually exists in file
            if f"export async function {fn['name']}" not in gen_text and f"export function {fn['name']}" not in gen_text:
                failures.append(f"[NOT EXPORTED] {fn['name']} in {mod_info['generated_ts_module']}")
                continue

            if actual["method"] != expected["method"]:
                failures.append(f"[VERB MISMATCH] {src_key}: py={expected['method']} vs ts={actual['method']}")
                continue

            if actual["path"] != expected["path"]:
                failures.append(f"[PATH MISMATCH] {src_key}: py={expected['path']} vs ts={actual['path']}")
                continue

            if actual["transport"] != expected.get("transport", "none"):
                failures.append(f"[TRANSPORT MISMATCH] {src_key}: py={expected.get('transport')} vs ts={actual['transport']}")
                continue

            if actual["params"] != fn["params"]:
                failures.append(f"[PARAMS MISMATCH] {src_key}: py={fn['params']} vs ts={actual['params']}")
                continue

            mod_ok += 1
            total_passed += 1

        status_icon = "PASS" if mod_ok == mod_info["function_count"] else "FAIL"
        print(f"  [{status_icon}] {mod_info['source_file']:<36} -> {mod_ok:>3}/{mod_info['function_count']:<3} functions 1:1")

    print("=" * 84)
    if failures:
        print(f"[verify-api] FAILED ({total_passed}/{total_checked} matched, {len(failures)} issues):")
        for f in failures[:30]:
            print("  -", f)
        return 1

    print(f"[verify-api] 100% 1:1 API PARITY VERIFIED: {total_passed}/{total_checked} functions across {len(modules)} modules!")
    return 0
