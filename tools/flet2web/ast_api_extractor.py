"""
AST API Request & WebSocket Contract Extractor.
Scans all 20 modules in NU-Front/src/requests/*.py and extracts every endpoint,
HTTP verb, parameter signature, and return pattern into parity/api-contract.json
and src/lib/api/generated-manifest.ts.
"""
from __future__ import annotations
import ast
import json
from pathlib import Path
from typing import Any, Dict, List


HTTP_METHODS = {"get", "post", "put", "patch", "delete", "head", "options", "stream"}


def _unparse_url(node: ast.AST) -> str:
    if isinstance(node, ast.Constant) and isinstance(node.value, str):
        return node.value
    if isinstance(node, ast.JoinedStr):
        parts: List[str] = []
        for val in node.values:
            if isinstance(val, ast.Constant):
                parts.append(str(val.value))
            elif isinstance(val, ast.FormattedValue):
                inner = ast.unparse(val.value)
                if inner in ("api_url", "BASE_URL", "ws_url", "API_URL"):
                    continue
                parts.append("{" + inner + "}")
        joined = "".join(parts)
        return joined if joined.startswith("/") or "://" in joined else "/" + joined.lstrip("/")
    try:
        return ast.unparse(node)
    except Exception:
        return "<dynamic>"


def extract_api_contracts(nu_front_root: Path) -> Dict[str, Any]:
    req_dir = nu_front_root / "src" / "requests"
    modules_out: Dict[str, Any] = {}
    total_functions = 0
    total_endpoints = 0

    for py_file in sorted(req_dir.glob("*.py")):
        if py_file.name == "__init__.py":
            continue
        source = py_file.read_text(encoding="utf-8", errors="replace")
        tree = ast.parse(source, filename=str(py_file))

        funcs: List[Dict[str, Any]] = []
        for node in tree.body:
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                if node.name.startswith("_"):
                    continue
                params = [a.arg for a in node.args.args if a.arg != "self"]
                kwonly = [a.arg for a in node.args.kwonlyargs]
                endpoints: List[Dict[str, str]] = []
                uses_ws = False

                # Check local variable URL assignments like `url = f"{api_url}/users/me"`
                local_urls: Dict[str, str] = {}
                for sub in ast.walk(node):
                    if isinstance(sub, ast.Assign):
                        for t in sub.targets:
                            if isinstance(t, ast.Name) and ("url" in t.id.lower() or "endpoint" in t.id.lower()):
                                local_urls[t.id] = _unparse_url(sub.value)

                for sub in ast.walk(node):
                    if isinstance(sub, ast.Call):
                        if isinstance(sub.func, ast.Attribute):
                            m_name = sub.func.attr.lower()
                            if m_name in HTTP_METHODS and sub.args:
                                arg0 = sub.args[0]
                                if isinstance(arg0, ast.Name) and arg0.id in local_urls:
                                    resolved = local_urls[arg0.id]
                                else:
                                    resolved = _unparse_url(arg0)
                                endpoints.append({"method": m_name.upper(), "path": resolved})
                            elif m_name == "request" and len(sub.args) >= 2:
                                verb = _unparse_url(sub.args[0]).upper()
                                arg1 = sub.args[1]
                                resolved = local_urls.get(arg1.id, _unparse_url(arg1)) if isinstance(arg1, ast.Name) else _unparse_url(arg1)
                                endpoints.append({"method": verb, "path": resolved})
                            elif m_name == "connect" and "websockets" in ast.unparse(sub.func):
                                uses_ws = True
                                arg0 = sub.args[0] if sub.args else None
                                resolved = (local_urls.get(arg0.id, _unparse_url(arg0)) if isinstance(arg0, ast.Name) else _unparse_url(arg0)) if arg0 else "/chat/ws"
                                endpoints.append({"method": "WS", "path": resolved})
                        elif isinstance(sub.func, ast.Name) and sub.func.id == "authenticated_request" and len(sub.args) >= 2:
                            verb = _unparse_url(sub.args[0]).upper()
                            arg1 = sub.args[1]
                            resolved = local_urls.get(arg1.id, _unparse_url(arg1)) if isinstance(arg1, ast.Name) else _unparse_url(arg1)
                            endpoints.append({"method": verb, "path": resolved})

                total_functions += 1
                total_endpoints += len(endpoints)
                funcs.append({
                    "name": node.name,
                    "is_async": isinstance(node, ast.AsyncFunctionDef),
                    "params": params + kwonly,
                    "uses_websocket": uses_ws,
                    "endpoints": endpoints,
                    "docstring": (ast.get_docstring(node) or "").strip().splitlines()[0] if ast.get_docstring(node) else "",
                })

        mod_stem = py_file.stem
        modules_out[mod_stem] = {
            "source_file": f"src/requests/{py_file.name}",
            "target_ts_module": f"src/lib/api/{_to_kebab(mod_stem)}.ts",
            "function_count": len(funcs),
            "functions": funcs,
        }

    return {
        "api_base_url": "https://api.nu-age.name.ng",
        "ws_base_url": "wss://api.nu-age.name.ng",
        "total_modules": len(modules_out),
        "total_functions": total_functions,
        "total_endpoints": total_endpoints,
        "modules": modules_out,
    }


def _to_kebab(stem: str) -> str:
    s = stem.replace("_", "-").lower()
    return s


def write_api_contract_files(portal_root: Path, contract: Dict[str, Any]) -> None:
    parity_dir = portal_root / "parity"
    parity_dir.mkdir(parents=True, exist_ok=True)
    (parity_dir / "api-contract.json").write_text(json.dumps(contract, indent=2), encoding="utf-8")

    api_dir = portal_root / "src" / "lib" / "api"
    api_dir.mkdir(parents=True, exist_ok=True)
    ts_lines = [
        "// AUTO-GENERATED BY tools/flet2web FROM ../NU-Front/src/requests/*.py — DO NOT EDIT MANUALLY",
        "export interface ExtractedEndpoint {",
        "  method: string;",
        "  path: string;",
        "}",
        "",
        "export interface ExtractedApiFunction {",
        "  name: string;",
        "  is_async: boolean;",
        "  params: string[];",
        "  uses_websocket: boolean;",
        "  endpoints: ExtractedEndpoint[];",
        "  docstring: string;",
        "}",
        "",
        "export interface ExtractedApiModule {",
        "  source_file: string;",
        "  target_ts_module: string;",
        "  function_count: number;",
        "  functions: ExtractedApiFunction[];",
        "}",
        "",
        f"export const DEFAULT_NU_API_URL = {json.dumps(contract['api_base_url'])};",
        f"export const DEFAULT_NU_WS_URL = {json.dumps(contract['ws_base_url'])};",
        "",
        "export const FLET_API_CONTRACT: Record<string, ExtractedApiModule> = "
        + json.dumps(contract["modules"], indent=2)
        + ";",
        "",
    ]
    (api_dir / "generated-manifest.ts").write_text("\n".join(ts_lines), encoding="utf-8")

    # Auto-scaffold typed domain SDK modules for any request module not yet custom-authored
    for mod_key, mod_info in contract["modules"].items():
        if mod_key.lower() == "net":
            continue
        target_ts = portal_root / mod_info["target_ts_module"]
        if target_ts.exists():
            continue
        _emit_domain_ts_sdk(target_ts, mod_info)


def _snake_to_camel(name: str) -> str:
    parts = [p for p in name.split("_") if p]
    if not parts:
        return name
    return parts[0] + "".join(p.capitalize() for p in parts[1:])


def _emit_domain_ts_sdk(target_ts: Path, mod_info: Dict[str, Any]) -> None:
    import re
    lines = [
        f"// AUTO-SCAFFOLDED BY tools/flet2web FROM ../NU-Front/{mod_info['source_file']}",
        "import { nuRequest, type NuRequestOptions, type NuResponseTuple } from './client';",
        "",
    ]
    seen_fn = set()
    for fn in mod_info["functions"]:
        camel = _snake_to_camel(fn["name"])
        if camel in seen_fn:
            continue
        seen_fn.add(camel)
        eps = fn.get("endpoints") or []
        ep = eps[0] if eps else {"method": "GET", "path": "/"}
        method = ep["method"] if ep["method"] in ("GET", "POST", "PUT", "PATCH", "DELETE") else "GET"
        raw_path = ep["path"]
        # Convert Python {var} placeholders to JS template literal ${encodeURIComponent(String(args.var ?? ''))}
        path_vars = re.findall(r"\{([a-zA-Z_][a-zA-Z0-9_]*)\}", raw_path)
        js_path = re.sub(
            r"\{([a-zA-Z_][a-zA-Z0-9_]*)\}",
            lambda m: "${encodeURIComponent(String(params." + m.group(1) + " ?? ''))}",
            raw_path if raw_path.startswith("/") or raw_path.startswith("http") else "/" + raw_path,
        )
        # Escape any stray backticks
        js_path = js_path.replace("`", "")

        non_tok_params = [p for p in fn["params"] if p != "token"]
        doc = fn.get("docstring", "")
        if doc:
            lines.append(f"/** {doc} */")
        lines.extend([
            f"export async function {camel}<T = any>(",
            f"  params: Record<string, any> = {{}},",
            f"  options: Omit<NuRequestOptions, 'method'> = {{}}",
            f"): Promise<NuResponseTuple<T>> {{",
            f"  // Upstream signature: {fn['name']}({', '.join(fn['params'])})",
            f"  const url = `{js_path}`;",
            f"  const reqOpts: NuRequestOptions = {{ ...options, method: '{method}' }};",
        ])
        if method in ("POST", "PUT", "PATCH") and req_body_needed(non_tok_params, path_vars):
            lines.append("  if (reqOpts.json === undefined && reqOpts.formData === undefined) {")
            lines.append("    reqOpts.json = params.payload ?? params.data ?? params;")
            lines.append("  }")
        lines.extend([
            "  return nuRequest<T>(url, reqOpts);",
            "}",
            "",
        ])
    target_ts.write_text("\n".join(lines), encoding="utf-8")


def req_body_needed(non_tok_params: List[str], path_vars: List[str]) -> bool:
    rem = [p for p in non_tok_params if p not in path_vars]
    return len(rem) > 0
