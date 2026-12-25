# Nu Age Web Learning Portal (`nu-portal`)

1:1 SvelteKit 5 + TypeScript + Tailwind CSS v4 web counterpart to `../NU-Front` (Flet 1.1.2), targeting **`https://learn.nu-age.com.ng`** and powered by the **`tools/flet2web`** Continuous Python AST Sync & Parity Compiler.

## Continuous Sync Commands (`NU-Front` -> `nu-portal`)

```powershell
# Re-scan ../NU-Front AST, regenerate theme/icon/API manifests & 158 IR blueprints
python -m tools.flet2web extract

# Check SHA-256 + Semantic AST drift against ../NU-Front
python -m tools.flet2web diff

# View wave-by-wave conversion & parity progress across all 158 modules
python -m tools.flet2web status

# Run Checkpoint parity verification
python -m tools.flet2web verify
```

## Development & Verification

```powershell
npm run dev          # Start local dev server on http://localhost:5173
npm run check        # Run svelte-kit sync + strict svelte-check TypeScript validation
npm run build        # Build production bundle
npm run test:e2e     # Run Playwright Desktop (1280x800) & Mobile (375x812) parity suite
```
