"""
CLI for tools.flet2web:
- extract : Full AST scan of ../NU-Front -> theme tokens, API manifest, route table, 158 IR blueprints, sync lockfile & parity manifest
- diff    : Incremental SHA-256 + Semantic AST diff between ../NU-Front and parity/flet-sync-lock.json
- status  : Wave-by-wave parity progress report across all 158 modules
- verify  : Verifies generated tokens, API SDK modules, and Checkpoint 1 SvelteKit routes exist with zero drift
"""
from __future__ import annotations
import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

from .ast_api_extractor import extract_api_contracts, write_api_contract_files
from .ast_theme_extractor import extract_themes_and_icons, write_generated_theme_files
from .ast_view_extractor import extract_module_blueprint, extract_routes_from_main
from .validate_api_parity import validate_api_parity


def _resolve_roots(args_nu_front: str | None) -> tuple[Path, Path]:
    portal_root = Path(__file__).resolve().parents[2]
    nu_front_root = Path(args_nu_front).resolve() if args_nu_front else (portal_root.parent / "NU-Front").resolve()
    if not nu_front_root.exists():
        raise FileNotFoundError(f"NU-Front directory not found at {nu_front_root}")
    return portal_root, nu_front_root


def _collect_all_py_files(nu_front_root: Path) -> List[Path]:
    files: List[Path] = []
    main_py = nu_front_root / "main.py"
    if main_py.exists():
        files.append(main_py)
    src_dir = nu_front_root / "src"
    if src_dir.exists():
        for p in sorted(src_dir.rglob("*.py")):
            if "__pycache__" not in p.parts:
                files.append(p)
    return files


def cmd_extract(portal_root: Path, nu_front_root: Path) -> int:
    print(f"[flet2web] Scanning NU-Front at: {nu_front_root}")

    # 1. Extract & generate 5 Themes + 5 Typography presets + Lucide Icon map
    theme_data = extract_themes_and_icons(nu_front_root)
    write_generated_theme_files(portal_root, theme_data)
    print(
        f"[flet2web] Extracted {len(theme_data['palettes'])} theme palettes, "
        f"{len(theme_data['typography_presets'])} typography presets, "
        f"and {len(theme_data['icon_map'])} Lucide icon mappings."
    )

    # 2. Extract & generate API contracts across all 20 request modules
    api_contract = extract_api_contracts(nu_front_root)
    write_api_contract_files(portal_root, api_contract)
    print(
        f"[flet2web] Extracted {api_contract['total_functions']} API functions "
        f"({api_contract['total_endpoints']} endpoints) across {api_contract['total_modules']} request modules."
    )

    # 3. Extract Route Contract from main.py
    routes = extract_routes_from_main(nu_front_root)
    parity_dir = portal_root / "parity"
    blueprints_dir = parity_dir / "blueprints"
    blueprints_dir.mkdir(parents=True, exist_ok=True)
    (parity_dir / "routes-contract.json").write_text(json.dumps(routes, indent=2), encoding="utf-8")
    print(f"[flet2web] Extracted {len(routes)} route patterns from main.py.")

    # 4. Decompile all 158 Python files into per-module IR blueprints & update sync lockfile
    lock_path = parity_dir / "flet-sync-lock.json"
    manifest_path = parity_dir / "parity-manifest.json"
    prev_lock: Dict[str, Any] = json.loads(lock_path.read_text(encoding="utf-8")) if lock_path.exists() else {"files": {}}
    prev_manifest: Dict[str, Any] = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {"modules": {}}

    py_files = _collect_all_py_files(nu_front_root)
    new_lock_files: Dict[str, Any] = {}
    new_manifest_modules: Dict[str, Any] = {}

    total_lines = 0
    for py_file in py_files:
        bp = extract_module_blueprint(nu_front_root, py_file)
        rel = bp["source_file"]
        total_lines += bp["line_count"]

        bp_out_path = blueprints_dir / (rel.replace("/", "__") + ".ir.json")
        bp_out_path.write_text(json.dumps(bp, indent=2), encoding="utf-8")

        new_lock_files[rel] = {
            "sha256": bp["sha256"],
            "semantic_hash": bp["semantic_hash"],
            "line_count": bp["line_count"],
            "wave": bp["wave"],
            "target_web_path": bp["target_web_path"],
        }

        target_path_str = bp["target_web_path"]
        target_exists = (
            not target_path_str.startswith("(")
            and (portal_root / target_path_str).exists()
        )
        old_entry = prev_manifest.get("modules", {}).get(rel, {})
        old_lock_entry = prev_lock.get("files", {}).get(rel, {})
        semantic_changed = bool(old_lock_entry and old_lock_entry.get("semantic_hash") != bp["semantic_hash"])

        if bp["wave"] == "excluded_offline":
            status = "excluded_offline"
        elif bp["wave"] == "shared_foundation":
            status = "verified"
        elif target_exists:
            t_content = (portal_root / target_path_str).read_text(encoding="utf-8", errors="ignore")
            is_scaffold_stub = "WaveStageBanner" in t_content and not target_path_str.endswith("WaveStageBanner.svelte")
            if is_scaffold_stub:
                status = "scaffolded"
            elif semantic_changed:
                status = "needs_resync"
            else:
                status = old_entry.get("status") if old_entry.get("status") in ("converted", "verified") else "converted"
        else:
            status = "pending"

        new_manifest_modules[rel] = {
            "wave": bp["wave"],
            "target_web_path": target_path_str,
            "line_count": bp["line_count"],
            "status": status,
            "blueprint_file": f"parity/blueprints/{bp_out_path.name}",
            "api_dependencies_count": len(bp["api_dependencies"]),
            "ui_copy_strings_count": bp["total_ui_copy_strings"],
        }

    now_iso = datetime.now(timezone.utc).isoformat()
    lock_doc = {
        "generated_at": now_iso,
        "nu_front_root": str(nu_front_root),
        "total_files": len(new_lock_files),
        "total_lines": total_lines,
        "files": new_lock_files,
    }
    manifest_doc = {
        "updated_at": now_iso,
        "total_modules": len(new_manifest_modules),
        "total_lines": total_lines,
        "modules": new_manifest_modules,
    }

    lock_path.write_text(json.dumps(lock_doc, indent=2), encoding="utf-8")
    manifest_path.write_text(json.dumps(manifest_doc, indent=2), encoding="utf-8")
    print(f"[flet2web] Wrote {len(new_lock_files)} IR blueprints ({total_lines:,} lines) + flet-sync-lock.json + parity-manifest.json.")
    return 0


def cmd_diff(portal_root: Path, nu_front_root: Path) -> int:
    lock_path = portal_root / "parity" / "flet-sync-lock.json"
    if not lock_path.exists():
        print("[flet2web] No flet-sync-lock.json found. Run `python -m tools.flet2web extract` first.")
        return 1

    lock = json.loads(lock_path.read_text(encoding="utf-8"))
    locked_files: Dict[str, Any] = lock.get("files", {})
    current_files = _collect_all_py_files(nu_front_root)
    current_map: Dict[str, Path] = {p.relative_to(nu_front_root).as_posix(): p for p in current_files}

    added = sorted(set(current_map.keys()) - set(locked_files.keys()))
    removed = sorted(set(locked_files.keys()) - set(current_map.keys()))
    semantic_modified: List[tuple[str, str]] = []
    cosmetic_modified: List[str] = []

    for rel, py_path in sorted(current_map.items()):
        if rel not in locked_files:
            continue
        bp = extract_module_blueprint(nu_front_root, py_path)
        prev = locked_files[rel]
        if bp["sha256"] != prev["sha256"]:
            if bp["semantic_hash"] != prev["semantic_hash"]:
                semantic_modified.append((rel, bp["target_web_path"]))
            else:
                cosmetic_modified.append(rel)

    if not added and not removed and not semantic_modified:
        print(
            f"[flet2web] ZERO SEMANTIC DRIFT across {len(current_map)} NU-Front files "
            f"({len(cosmetic_modified)} cosmetic-only changes)."
        )
        return 0

    print("[flet2web] Upstream NU-Front Changes Detected:")
    for rel in added:
        print(f"  + [ADDED]    {rel}")
    for rel in removed:
        print(f"  - [REMOVED]  {rel}")
    for rel, target in semantic_modified:
        print(f"  * [MODIFIED] {rel}  --> sync into {target}")
    return 2


def cmd_status(portal_root: Path) -> int:
    manifest_path = portal_root / "parity" / "parity-manifest.json"
    if not manifest_path.exists():
        print("[flet2web] No parity-manifest.json found. Run `extract` first.")
        return 1

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    modules: Dict[str, Any] = manifest.get("modules", {})

    waves_order = [
        "checkpoint_1",
        "wave_1b",
        "wave_1c",
        "wave_1d",
        "wave_1e",
        "wave_2",
        "wave_3",
        "shared_foundation",
        "excluded_offline",
    ]
    by_wave: Dict[str, List[Dict[str, Any]]] = {w: [] for w in waves_order}
    for rel, info in modules.items():
        # Refresh target existence dynamically so newly created Svelte files reflect immediately
        t_path = info["target_web_path"]
        if info["status"] == "pending" and not t_path.startswith("(") and (portal_root / t_path).exists():
            info["status"] = "converted"
        by_wave.setdefault(info["wave"], []).append({"source": rel, **info})

    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    print("=" * 78)
    print(f" NU-PORTAL <-> NU-FRONT PARITY DASHBOARD ({manifest['total_modules']} modules, {manifest['total_lines']:,} LoC)")
    print("=" * 78)
    for w in waves_order:
        items = by_wave.get(w, [])
        if not items:
            continue
        done = sum(1 for x in items if x["status"] in ("converted", "verified", "excluded_offline"))
        lines = sum(x["line_count"] for x in items)
        print(f"  {w:<18} : {done:>3}/{len(items):<3} modules ready  ({lines:>7,} Python LoC)")
    print("=" * 78)
    return 0


def cmd_verify(portal_root: Path, nu_front_root: Path) -> int:
    # Ensure status is fresh
    cmd_status(portal_root)
    manifest = json.loads((portal_root / "parity" / "parity-manifest.json").read_text(encoding="utf-8"))
    modules: Dict[str, Any] = manifest["modules"]

    missing_cp1: List[str] = []
    for rel, info in modules.items():
        if info["wave"] == "checkpoint_1":
            t_path = info["target_web_path"]
            if not t_path.startswith("(") and not (portal_root / t_path).exists():
                missing_cp1.append(f"{rel} -> {t_path}")

    required_gen = [
        "src/lib/theme/palettes.generated.ts",
        "src/lib/theme/themes.generated.css",
        "src/lib/theme/typography.generated.ts",
        "src/lib/theme/icons.generated.ts",
        "src/lib/api/generated-manifest.ts",
        "parity/flet-sync-lock.json",
        "parity/routes-contract.json",
        "parity/api-contract.json",
    ]
    missing_gen = [p for p in required_gen if not (portal_root / p).exists()]

    if missing_gen or missing_cp1:
        print("[flet2web] VERIFICATION INCOMPLETE:")
        for g in missing_gen:
            print(f"  [MISSING GENERATED] {g}")
        for m in missing_cp1:
            print(f"  [MISSING CP1 TARGET] {m}")
        return 1

    rc = cmd_diff(portal_root, nu_front_root)
    if rc != 0:
        return rc
    print("[flet2web] CHECKPOINT 1 PARITY VERIFICATION PASSED (100% Checkpoint 1 targets & AST lock synced).")
    return 0


def main(argv: List[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="flet2web", description="NU-Front -> nu-portal Continuous AST Sync & Parity Engine")
    parser.add_argument("command", choices=["extract", "diff", "status", "verify", "verify-api"])
    parser.add_argument("--nu-front", default=None, help="Optional path to NU-Front repository")
    args = parser.parse_args(argv)

    portal_root, nu_front_root = _resolve_roots(args.nu_front)
    if args.command == "extract":
        return cmd_extract(portal_root, nu_front_root)
    if args.command == "diff":
        return cmd_diff(portal_root, nu_front_root)
    if args.command == "status":
        return cmd_status(portal_root)
    if args.command == "verify":
        return cmd_verify(portal_root, nu_front_root)
    if args.command == "verify-api":
        return validate_api_parity(portal_root, nu_front_root)
    return 1
