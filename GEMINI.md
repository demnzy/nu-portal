# Nu-Portal Workspace Rules (SvelteKit 2 + Svelte 5 + TypeScript)

## Strict Anti-Guessing & Source-First Invariant
- **Zero Guessing on API Contracts, Keys, or Enum Values**:
  - NEVER invent, assume, or guess backend endpoint paths, HTTP methods, request payload keys, enum strings (e.g. `type: "custom"`), query parameters, or response JSON field names/ordering (e.g. `GET /chat/channels/{id}/messages` returns newest-first and must be reversed).
  - Before writing or editing ANY route, component, or API call in `nu-portal`, ALWAYS read the exact source-of-truth files in `c:\Users\Admin\Desktop\Code\NU-Front\src\` and `c:\Users\Admin\Desktop\Code\NU-Front\src\requests\` first and copy the contract verbatim.
- **Zero Stripped-Down Stubs or Omitted Features**:
  - When porting or updating a screen from `NU-Front`, NEVER drop existing tabs, buttons, slash commands, avatars/images, modals, or error handlers to save time. Every interactive control in the reference view must be present and wired end-to-end.
- **No Unsolicited Duplicate Calls & Strict State Deduplication**:
  - Never fire redundant client-side API calls when the backend or WebSocket already handles a command/event natively (e.g. `/ai` in Nu-Chat).
  - Always deduplicate optimistic UI state against WebSocket broadcasts and REST responses so duplicate bubbles or stuck pending states never occur.
- **Verify Real Behavior, Not Just Passing Smoke Tests**:
  - Passing `svelte-check`, `vite build`, or a smoke test does NOT mean a feature works. Verify every mutation (create, vote, leave, submit, upload) against the exact backend payload, response shape, and error handling path before claiming completion.
- **Guard Web Media & External Images**:
  - Always render external/OAuth avatars and media with `referrerpolicy="no-referrer"` and an `onerror` fallback (prefer the shared `UserAvatar` component) so broken image icons never appear.
- **Honest Failure Accounting**:
  - After fixing any bug caused by an omission or assumption, explicitly state the exact root cause and any remaining parity gaps in the affected module.

## Theme, Layout & Chat Invariants
- **Strict Theme Token Adherence**: Use `--nu-*` CSS variables (`--nu-surface`, `--nu-card`, `--nu-primary`, `--nu-on-surface`, `--nu-muted`, `--nu-outline`) across Light & Dark modes. Never hardcode arbitrary foreign palettes.
- **Strict Channel Scoping for `@` Mentions**: Autocomplete suggestion lists in Nu-Chat MUST strictly inspect `activeChannelMembers` and NEVER fall back to global user directories.
- **Windows V8 Memory Discipline**: Before running `svelte-check`, `npm run build`, or Playwright tests, stop any background Vite dev daemon and run with `$env:NODE_OPTIONS="--max-old-space-size=1536"`, then restart `npm run dev -- --port 5173`.
