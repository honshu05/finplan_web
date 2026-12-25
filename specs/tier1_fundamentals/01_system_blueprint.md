# System blueprint

**Spec Identifier**: `SPEC-01`
**Applies to**: the whole app (`finplan-web`, v2.0.0)
**Checked by**: `npm run verify:cloud-config`, `npm run verify:image`

Finplan v2 is a purely client-side single-page application (SPA) for interactive financial planning, rebalancing optimization, and historical scenario stress testing. It has **no backend server, no database, no multi-tenancy, and no authentication**.

| Part | Choice | Where it runs |
|---|---|---|
| Web app | React 19 (`^19.2.4`), TypeScript 6 (`~6.0.2`), Vite 8 (`^8.0.4`), Tailwind CSS 4 (`^4.2.2` via `@tailwindcss/vite`), Recharts (`^3.8.1`), Lucide React (`^1.8.0`). `jspdf` (`^4.2.1`), `jspdf-autotable` (`^5.0.7`), and `html2canvas` (`^1.4.1`) are installed in `package.json` for client-side PDF/export support (not currently imported in `src/`). | User's browser; built and hosted as static files on GitHub Pages at base path `/finplan_web/` |
| API | Not applicable — client-only static app with no backend API or server-side endpoints. | — |
| Database | Not applicable — client-only static app with no database or server-side persistence. | — |
| Files | Static bundled assets and three read-only historical market CSV files in `public/` (`historical_asset_data_clean.csv`, `historical_asset_data_china.csv`, `historical_asset_data_japan.csv`, 48 lines each). No server-side file storage or user file uploads. | Served as static assets from GitHub Pages alongside `dist/` |
| Scheduled jobs | Not applicable for the runtime app (no cron/background workers). CI/CD runs via GitHub Actions: `.github/workflows/deploy.yml` (push to `main` / manual dispatch) deploys to GitHub Pages; `.github/workflows/ci.yml` (manual `workflow_dispatch`) runs starter-kit checks. | GitHub Actions (`ubuntu-latest`) |
| Sign-in | Not applicable — public, client-only static app with no user accounts or authentication. | — |
| Mail | Not applicable — client-only static app with no email sending or SMTP/provider integration. | — |

## 1. Who uses it
- **Roles**: Single anonymous end-user role (any visitor loading the static page). There are no accounts, admin roles, or RBAC permissions.
- **Multi-tenancy**: Not applicable — this is a client-only static app with no server state, shared storage, or tenant isolation. Every visitor runs an independent in-browser simulation session.

## 2. Data it holds
- **Personal / location data**: None collected, transmitted, or stored.
- **Financial / simulation inputs**: Users enter financial planning parameters (balances, contributions, inflation/return assumptions, rebalancing targets, shocks) strictly in React in-memory state. No `localStorage`, `sessionStorage`, `indexedDB`, cookies, or backend API calls are used in `src/AppV2.tsx`, `src/App.tsx`, `src/utils/financeV2.ts`, or `src/utils/finance.ts`.
- **Retention**: In-memory for the lifetime of the browser tab only; cleared on page reload or close.
- **Bundled reference datasets (`public/`)**: Read-only historical annual series fetched via `fetch()` at runtime from `${import.meta.env.BASE_URL}` (`Year`, `Sensex`, `USD_INR`, `Gold`, `Property`, and `*_Rebased` columns):
  - `public/historical_asset_data_clean.csv` (India baseline, 48 lines)
  - `public/historical_asset_data_china.csv` (China scenario, 48 lines)
  - `public/historical_asset_data_japan.csv` (Japan scenario, 48 lines)

## 3. Limits
- **Upload size**: Not applicable — no user file upload endpoints or inputs exist.
- **Rows per page / pagination**: Not applicable — bundled CSV datasets are fixed at 48 lines each (header + 47 annual rows) and rendered directly in client charts/tables.
- **Rate limits**: Not applicable at the app layer (no API). Static asset delivery is governed by GitHub Pages hosting limits.
- **Time limits**: No server request timeouts. Simulations execute synchronously in the browser; GitHub Actions `ci.yml` sets `timeout-minutes: 20`.

## 4. Entry points, build & tooling
- **HTML entry**: `index.html` mounts `#root` and loads `/src/main.tsx`.
- **App entry**: `src/main.tsx` renders **`src/AppV2.tsx`** inside `<StrictMode>` with `src/index.css`.
- **Legacy vs. V2 modules**:
  - Active V2: `src/AppV2.tsx` and `src/utils/financeV2.ts`.
  - Legacy (retained in repo, not mounted by `src/main.tsx`): `src/App.tsx` and `src/utils/finance.ts`.
- **Build & dev config**:
  - `vite.config.ts` sets `base: '/finplan_web/'` and enables `@vitejs/plugin-react` and `@tailwindcss/vite`.
  - `vite-plugin-singlefile` (`^2.3.2`) and `vite-plugin-javascript-obfuscator` (`^3.1.0`) are listed in `package.json` `devDependencies`, though neither is currently imported/configured in `vite.config.ts`.
  - TypeScript config: `tsconfig.json` references `tsconfig.app.json` (`src`, `target: "es2023"`, `jsx: "react-jsx"`, strict unused/erasable-syntax checks) and `tsconfig.node.json` (`vite.config.ts`).
  - Linting: `eslint.config.js` (flat config ignoring `dist`, using `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`).
- **Deployment**: `.github/workflows/deploy.yml` runs on push to `main` (and `workflow_dispatch`) using Node 20, `npm ci`, `npm run build`, and deploys `./dist` to GitHub Pages.
- **License**: `AGPL-3.0-or-later` (`package.json`, `LICENSE`, `README.md`).
