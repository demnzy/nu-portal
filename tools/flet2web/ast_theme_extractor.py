"""
AST Theme, Typography & Lucide Icon Extractor.
Parses NU-Front/src/utils/theme_bridge.py and NU-Front/src/theme/typography.py
to deterministically generate CSS Custom Properties and TypeScript design tokens.
"""
from __future__ import annotations
import ast
import json
from pathlib import Path
from typing import Any, Dict


def _eval_literal_or_attr(node: ast.AST) -> Any:
    if isinstance(node, ast.Constant):
        return node.value
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub) and isinstance(node.operand, ast.Constant):
        return -node.operand.value
    if isinstance(node, ast.Attribute):
        return node.attr
    if isinstance(node, ast.IfExp):
        return _eval_literal_or_attr(node.body)
    if isinstance(node, ast.Call):
        if isinstance(node.func, ast.Name) and node.func.id == "getattr" and len(node.args) >= 3:
            return _eval_literal_or_attr(node.args[2])
        return _eval_literal_or_attr(node.func)
    if isinstance(node, ast.Dict):
        out = {}
        for k, v in zip(node.keys, node.values):
            if k is not None:
                out[str(_eval_literal_or_attr(k))] = _eval_literal_or_attr(v)
        return out
    return None


def _lucide_attr_to_pascal(attr_name: str) -> str:
    """Converts LUCIDE enum names like CHECK_CIRCLE_2 -> CheckCircle2."""
    parts = str(attr_name).strip().lower().split("_")
    return "".join(p.capitalize() if not p.isdigit() else p for p in parts if p)


def extract_themes_and_icons(nu_front_root: Path) -> Dict[str, Any]:
    theme_bridge_path = nu_front_root / "src" / "utils" / "theme_bridge.py"
    typography_path = nu_front_root / "src" / "theme" / "typography.py"

    palettes: Dict[str, Dict[str, Any]] = {}
    icon_map: Dict[str, str] = {}
    default_theme_key = "dark"

    if theme_bridge_path.exists():
        tree = ast.parse(theme_bridge_path.read_text(encoding="utf-8", errors="replace"))
        for node in ast.walk(tree):
            if isinstance(node, (ast.Assign, ast.AnnAssign)):
                targets = node.targets if isinstance(node, ast.Assign) else [node.target]
                val_node = node.value
                for target in targets:
                    if isinstance(target, ast.Name) and target.id == "THEME_PALETTES" and isinstance(val_node, ast.Dict):
                        raw = _eval_literal_or_attr(val_node)
                        if isinstance(raw, dict):
                            for k, v in raw.items():
                                if isinstance(v, dict):
                                    v["lucide_icon"] = _lucide_attr_to_pascal(v.get("icon", "SPARKLES"))
                                    palettes[k] = v
                    elif isinstance(target, ast.Name) and target.id == "LUCIDE_ICON_MAP" and isinstance(val_node, ast.Dict):
                        for k_node, v_node in zip(val_node.keys, val_node.values):
                            if k_node is not None:
                                k_str = str(_eval_literal_or_attr(k_node))
                                v_str = str(_eval_literal_or_attr(v_node))
                                if k_str and v_str and v_str != "None":
                                    icon_map[k_str] = _lucide_attr_to_pascal(v_str)
                    elif isinstance(target, ast.Name) and target.id == "DEFAULT_THEME_KEY" and val_node is not None:
                        val = _eval_literal_or_attr(val_node)
                        if isinstance(val, str):
                            default_theme_key = val

    typography_presets: Dict[str, Dict[str, Any]] = {}
    default_typography_key = "modern"
    if typography_path.exists():
        t_tree = ast.parse(typography_path.read_text(encoding="utf-8", errors="replace"))
        for node in ast.walk(t_tree):
            if isinstance(node, (ast.Assign, ast.AnnAssign)):
                targets = node.targets if isinstance(node, ast.Assign) else [node.target]
                val_node = node.value
                for target in targets:
                    if isinstance(target, ast.Name) and target.id == "TYPOGRAPHY_PRESETS" and isinstance(val_node, ast.Dict):
                        raw_t = _eval_literal_or_attr(val_node)
                        if isinstance(raw_t, dict):
                            typography_presets = raw_t
                    elif isinstance(target, ast.Name) and target.id == "DEFAULT_PRESET_KEY" and val_node is not None:
                        val = _eval_literal_or_attr(val_node)
                        if isinstance(val, str):
                            default_typography_key = val

    return {
        "default_theme_key": default_theme_key,
        "palettes": palettes,
        "icon_map": icon_map,
        "default_typography_key": default_typography_key,
        "typography_presets": typography_presets,
    }


FONT_STACK_MAP = {
    "jakarta": "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif",
    "inter": "'Inter', system-ui, -apple-system, sans-serif",
    "outfit": "'Outfit', 'Inter', system-ui, sans-serif",
    "lora": "'Lora', Georgia, serif",
    "spacegrotesk": "'Space Grotesk', 'Inter', system-ui, sans-serif",
    "poppins": "'Poppins', 'Inter', system-ui, sans-serif",
    "montserrat": "'Montserrat', 'Inter', system-ui, sans-serif",
    "roboto": "'Roboto', system-ui, sans-serif",
    "firacode": "'Fira Code', ui-monospace, SFMono-Regular, monospace",
    "monospace": "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
}


def write_generated_theme_files(portal_root: Path, data: Dict[str, Any]) -> None:
    theme_dir = portal_root / "src" / "lib" / "theme"
    theme_dir.mkdir(parents=True, exist_ok=True)

    palettes = data["palettes"]
    default_theme = data["default_theme_key"]
    typography = data["typography_presets"]
    default_typo = data["default_typography_key"]
    icon_map = data["icon_map"]

    # 1. palettes.generated.ts
    palettes_ts = [
        "// AUTO-GENERATED BY tools/flet2web FROM ../NU-Front/src/utils/theme_bridge.py — DO NOT EDIT MANUALLY",
        "export type ThemeKey = " + " | ".join(f"'{k}'" for k in palettes.keys()) + ";",
        "",
        "export interface NuThemePalette {",
        "  key: ThemeKey;",
        "  name: string;",
        "  lucideIcon: string;",
        "  isDark: boolean;",
        "  subtitle: string;",
        "  primary: string;",
        "  secondary: string;",
        "  surface: string;",
        "  cardBg: string;",
        "  onSurface: string;",
        "  onPrimary: string;",
        "  outline: string;",
        "  scrim: string;",
        "  tertiary: string;",
        "  surfaceContainer: string;",
        "  surfaceContainerHighest: string;",
        "  muted: string;",
        "  borderColor: string;",
        "  capsuleBg: string;",
        "}",
        "",
        f"export const DEFAULT_THEME_KEY: ThemeKey = '{default_theme}';",
        "",
        "export const THEME_PALETTES: Record<ThemeKey, NuThemePalette> = {",
    ]
    subtitles = {
        "light": "Crisp White #FAFAFA · Standard",
        "sepia": "Matte Eggshell #F8F5EE · Reading",
        "dark": "Neutral Charcoal #121212 · Standard",
        "midnight": "Pitch Black #000000 · AMOLED",
        "slate": "Cool Slate #0B0F19 · Minimalist",
    }
    for k, p in palettes.items():
        on_primary = str(p.get("on_primary", "#FFFFFF"))[:7] if len(str(p.get("on_primary", ""))) == 9 else str(p.get("on_primary", "#FFFFFF"))
        palettes_ts.append(
            f"  {k}: {{\n"
            f"    key: '{k}',\n"
            f"    name: {json.dumps(p.get('name', k.title()))},\n"
            f"    lucideIcon: {json.dumps(p.get('lucide_icon', 'Sparkles'))},\n"
            f"    isDark: {'true' if p.get('is_dark') else 'false'},\n"
            f"    subtitle: {json.dumps(subtitles.get(k, 'Standard'))},\n"
            f"    primary: {json.dumps(p.get('primary', '#4CAF50'))},\n"
            f"    secondary: {json.dumps(p.get('secondary', '#37BF14'))},\n"
            f"    surface: {json.dumps(p.get('surface', '#121212'))},\n"
            f"    cardBg: {json.dumps(p.get('card_bg', '#1E1E1E'))},\n"
            f"    onSurface: {json.dumps(p.get('on_surface', '#E8E8E8'))},\n"
            f"    onPrimary: {json.dumps(on_primary)},\n"
            f"    outline: {json.dumps(p.get('outline', '#2C2C2C'))},\n"
            f"    scrim: {json.dumps(p.get('scrim', '#302D2D'))},\n"
            f"    tertiary: {json.dumps(p.get('tertiary', '#212121'))},\n"
            f"    surfaceContainer: {json.dumps(p.get('surface_container', '#1F2430'))},\n"
            f"    surfaceContainerHighest: {json.dumps(p.get('surface_container_highest', '#2B3142'))},\n"
            f"    muted: {json.dumps(p.get('muted', '#9E9E9E'))},\n"
            f"    borderColor: {json.dumps(p.get('border_color', '#2C2C2C'))},\n"
            f"    capsuleBg: {json.dumps(p.get('capsule_bg', '#1E1E1E'))}\n"
            f"  }},"
        )
    palettes_ts.append("};\n")
    (theme_dir / "palettes.generated.ts").write_text("\n".join(palettes_ts), encoding="utf-8")

    # 2. themes.generated.css
    css_lines = [
        "/* AUTO-GENERATED BY tools/flet2web FROM ../NU-Front/src/utils/theme_bridge.py & typography.py */",
    ]
    for k, p in palettes.items():
        selector = f":root, html[data-theme='{k}']" if k == default_theme else f"html[data-theme='{k}']"
        on_primary = str(p.get("on_primary", "#FFFFFF"))[:7] if len(str(p.get("on_primary", ""))) == 9 else str(p.get("on_primary", "#FFFFFF"))
        scheme = "dark" if p.get("is_dark") else "light"
        css_lines.extend([
            f"{selector} {{",
            f"  color-scheme: {scheme};",
            f"  --nu-primary: {p.get('primary')};",
            f"  --nu-secondary: {p.get('secondary')};",
            f"  --nu-surface: {p.get('surface')};",
            f"  --nu-card: {p.get('card_bg')};",
            f"  --nu-on-surface: {p.get('on_surface')};",
            f"  --nu-on-primary: {on_primary};",
            f"  --nu-outline: {p.get('outline')};",
            f"  --nu-scrim: {p.get('scrim')};",
            f"  --nu-tertiary: {p.get('tertiary')};",
            f"  --nu-surface-container: {p.get('surface_container')};",
            f"  --nu-surface-container-highest: {p.get('surface_container_highest')};",
            f"  --nu-muted: {p.get('muted')};",
            f"  --nu-border: {p.get('border_color')};",
            f"  --nu-capsule-bg: {p.get('capsule_bg')};",
            "}",
            "",
        ])

    for tk, tp in typography.items():
        sel = f":root, html[data-typography='{tk}']" if tk == default_typo else f"html[data-typography='{tk}']"
        h_font = FONT_STACK_MAP.get(str(tp.get("heading", "jakarta")), FONT_STACK_MAP["jakarta"])
        sub_font = FONT_STACK_MAP.get(str(tp.get("subheading", "jakarta")), FONT_STACK_MAP["jakarta"])
        b_font = FONT_STACK_MAP.get(str(tp.get("body", "inter")), FONT_STACK_MAP["inter"])
        m_font = FONT_STACK_MAP.get(str(tp.get("mono", "firacode")), FONT_STACK_MAP["firacode"])
        css_lines.extend([
            f"{sel} {{",
            f"  --nu-font-heading: {h_font};",
            f"  --nu-font-subheading: {sub_font};",
            f"  --nu-font-body: {b_font};",
            f"  --nu-font-mono: {m_font};",
            "}",
            "",
        ])
    (theme_dir / "themes.generated.css").write_text("\n".join(css_lines), encoding="utf-8")

    # 3. typography.generated.ts
    typo_keys_union = " | ".join(f"'{k}'" for k in typography.keys()) or "'modern'"
    typo_ts = [
        "// AUTO-GENERATED BY tools/flet2web FROM ../NU-Front/src/theme/typography.py",
        f"export type TypographyPresetKey = {typo_keys_union};",
        "",
        "export interface TypographyPreset {",
        "  key: TypographyPresetKey;",
        "  name: string;",
        "  description: string;",
        "  heading: string;",
        "  subheading: string;",
        "  body: string;",
        "  mono: string;",
        "  badge: string;",
        "}",
        "",
        f"export const DEFAULT_TYPOGRAPHY_KEY: TypographyPresetKey = '{default_typo}';",
        "",
        "export const TYPOGRAPHY_PRESETS: Record<TypographyPresetKey, TypographyPreset> = {",
    ]
    for tk, tp in typography.items():
        typo_ts.append(
            f"  {tk}: {{\n"
            f"    key: '{tk}',\n"
            f"    name: {json.dumps(tp.get('name', tk))},\n"
            f"    description: {json.dumps(tp.get('description', ''))},\n"
            f"    heading: {json.dumps(tp.get('heading', 'jakarta'))},\n"
            f"    subheading: {json.dumps(tp.get('subheading', 'jakarta'))},\n"
            f"    body: {json.dumps(tp.get('body', 'inter'))},\n"
            f"    mono: {json.dumps(tp.get('mono', 'firacode'))},\n"
            f"    badge: {json.dumps(tp.get('badge', 'Modern'))}\n"
            f"  }},"
        )
    typo_ts.append("};\n")
    (theme_dir / "typography.generated.ts").write_text("\n".join(typo_ts), encoding="utf-8")

    # 4. icons.generated.ts
    icon_ts = [
        "// AUTO-GENERATED BY tools/flet2web FROM ../NU-Front/src/utils/theme_bridge.py",
        "export const FLET_TO_LUCIDE_MAP: Record<string, string> = " + json.dumps(icon_map, indent=2, sort_keys=True) + ";",
        "",
    ]
    (theme_dir / "icons.generated.ts").write_text("\n".join(icon_ts), encoding="utf-8")
