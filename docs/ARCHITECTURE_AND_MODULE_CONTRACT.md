# Gate 1 — Architecture & Thin Module Contract (MVP Profile 0.3)

> Follows `principal-google-engineer` + `clean-code-modular-100` (~100-line cohesive module target, soft ~200-line ceiling, pure deterministic domain core decoupled from UI/network I/O, fail-closed security boundaries).

---

## 1. Planned Repository Directory Layout

```text
threadmesh/
├── README.md
├── LICENSE
├── COMPETITION_LINKS.md
├── .env.example
├── .gitignore
├── package.json                        # type: "module", Node >= 22, "test": "node --test tests/*.test.js"
├── docs/
│   ├── GATE0_RESEARCH_AND_COMPETITORS.md
│   ├── ARCHITECTURE_AND_MODULE_CONTRACT.md
│   └── ROADMAP_AND_QA_PLAN.md
├── shared/                             # Pure deterministic JS modules (zero DOM, zero secrets)
│   ├── sourcingMath.js                 # MOQ, capacity slack, critical-path lead time, landed cost band (~100 lines)
│   ├── complianceRules.js              # Deterministic EU DPP, OEKO-TEX 100 & safety gate evaluator (~110 lines)
│   ├── slyDataGuard.js                 # Deny-by-default cross-origin field allowlist & leak detector (~80 lines)
│   ├── byokClient.js                   # OpenAI-compatible BYOK client (Mozilla Otari / OpenRouter / Gemini) (~100 lines)
│   └── consentStore.js                 # In-memory per-origin consent grant/revoke log (~70 lines)
├── sites/
│   ├── buyer-desk/                     # Origin 1: Caller orchestrator UI + manifest + network + links
│   │   ├── index.html
│   │   ├── app.js
│   │   ├── styles.css
│   │   ├── agent-manifest.json
│   │   ├── threadmesh_buyer.network.json
│   │   └── links.json
│   ├── factory-peer/                   # Origin 2: Tier-1 Sewing Factory peer (MOQ, lines, synthetic profile)
│   │   ├── index.html
│   │   ├── agent-manifest.json
│   │   └── threadmesh_factory.network.json
│   ├── mill-peer/                      # Origin 3: Fabric & Dyeing Mill peer (GSM, dye-lot, ETP cert)
│   │   ├── index.html
│   │   ├── agent-manifest.json
│   │   └── threadmesh_mill.network.json
│   └── compliance-oracle/              # Origin 4: Public read-only EU DPP / OEKO-TEX rule oracle peer
│       ├── index.html
│       ├── agent-manifest.json
│       └── threadmesh_compliance.network.json
├── kit/
│   └── sme-factory-agentify-kit/       # Reusable MIT drop-in template for any SME factory (5-min deploy)
│       ├── README.md
│       ├── agent-manifest.template.json
│       └── factory.network.template.json
└── tests/
    ├── sourcingMath.test.js
    ├── complianceRules.test.js
    ├── slyDataGuard.test.js
    └── manifestSchema.test.js          # Validates every manifest, network JSON, CORS & < 5MB limits
```

---

## 2. Separate HTTPS Deployment Targets (True Cross-Origin Federation)

Deploying peers on **distinct origins** guarantees real browser CORS & Consent Card verification (not same-origin illusions):

| Site | Hosting Target (Planned) | Example HTTPS Origin Pattern |
| :--- | :--- | :--- |
| **Buyer Desk (Primary Devpost URL)** | Cloudflare Pages / GitHub Pages | `https://threadmesh-buyer.pages.dev/` |
| **Factory Peer** | GitHub Pages / Cloudflare Pages | `https://diusazzad.github.io/threadmesh/factory-peer/` *(or separate `pages.dev`)* |
| **Mill Peer** | Vercel / Cloudflare Pages | `https://threadmesh-mill.vercel.app/` |
| **Compliance Oracle** | Cloudflare Pages / Vercel | `https://threadmesh-compliance.pages.dev/` |

> **Headers Check:** Every origin must serve `Access-Control-Allow-Origin: *` on `agent-manifest.json`, `*.network.json`, and `links.json` (verified directly by `node conformance/check_site.mjs`).

---

## 3. `sly_data` Deny-by-Default Privacy Boundary

| Origin | **Allowed Outbound (`allowlist`)** | **STRICTLY BLOCKED (`never leaves origin`)** |
| :--- | :--- | :--- |
| `buyer-desk` | `rfq_id`, `garment_type`, `quantity`, `gsm`, `target_days`, `eu_dpp_required`, `dye_color_family` | `buyer_brand_identity`, `retail_markup`, `target_margin_pct`, `visitor_api_key` |
| `factory-peer` | `can_meet_moq`, `available_line_days`, `earliest_ship_days`, `indicative_fob_band_usd`, `cert_ids`, `synthetic_badge` | `worker_payroll`, `rival_buyer_orders`, `internal_margin`, `bank_details` |
| `mill-peer` | `fabric_in_stock`, `dye_lot_days`, `etp_status`, `oeko_tex_valid`, `indicative_meter_band_usd` | `raw_yarn_supplier_costs`, `chemical_recipe_trade_secrets`, `other_client_allocations` |
| `compliance-oracle` | `verdict` (`PASS`/`CONDITIONAL`/`BLOCKED`), `missing_dpp_fields`, `rule_citations`, `remediation_steps` | Stateless public rule oracle — stores **zero** visitor/RFQ data |

---

## 4. `conformance/check_site.mjs` Readiness Contract

1. **Manifest (`agent-manifest.json`):** `<= 20` networks, valid HTTPS URLs, declared `front_agent`, `inference` router metadata (OpenAI-compatible / Mozilla Otari BYOK), `peer_policy` allowlist.
2. **Resolved Network (`*.network.json`):** Fully resolved JSON (no local HOCON includes, no env substitutions), `< 5 MB`, unique agent names, clear `function` descriptions, JSON Schema-compatible inputs, explicit `sly_data` allow rules.
3. **DOM Conformance Hooks:** Chat input and send button rendered immediately on load (no blocking splash/modal over controls!) with explicit attributes:
   - `<textarea data-agent-check="input" ...>`
   - `<button data-agent-check="send" ...>`
4. **Latency Bound:** First model request triggers well within the **15-second** conformance limit (works with scripted check model AND real `CONFORMANCE_OTARI_API_KEY`).
5. **Fail-Closed Peer Errors:** If a peer origin is unreachable, denied by consent, or violates schema/origin policy, the runtime reports a clear user-visible error card and **never** silently bypasses CORS or fabricates live stock.
6. **In-Tab Secret Hygiene:** Visitor BYOK keys live strictly in browser memory / `sessionStorage` and are **never** forwarded to peer sites, URL query params, or logs.

---

## 5. Explicit Assumption Register

| Item | Status | Verification Step |
| :--- | :---: | :--- |
| `Node v24.24.0` available locally | `verified` | Checked via `node -v` (Dec 31, 2026) |
| `diusazzad/threadmesh` repo free on GitHub | `verified` | Checked via `gh repo view` (Dec 31, 2026) |
| Official `check_site.mjs` runs on Windows + Chrome | `assumed` | Doc notes *"Windows is untested"* — test locally first & verify live HTTPS URLs (fallback: WSL/GitHub Actions Linux runner!) |
| Cloudflare Pages / Vercel free multi-origin CORS `*` | `assumed` | Verify response headers via `curl -I` + `check_site.mjs` on Day 6 |
| Exact MVP Profile 0.3 JSON field names | `assumed` | Copy & validate directly against `cognizant-ai-labs/agentic-web` reference examples before shipping |
