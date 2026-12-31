<div align="center">

# ThreadMesh

### Federated Apparel / RMG Order, Capacity & EU DPP Compliance Network

**Open Agentic Web Challenge (Cognizant · MIT Media Lab NANDA · Mozilla Otari · AWS)**  
_Built on WWAW MVP Profile 0.3 · Zero-Key Deterministic Core + Optional Visitor BYOK · 4 Independent HTTPS Origins_

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Spec: MVP Profile 0.3](https://img.shields.io/badge/OAW_Spec-MVP_Profile_0.3-009688.svg)](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md)
[![Stage: Phase 0 Plan](https://img.shields.io/badge/Stage-Phase_0_Plan_Complete-amber.svg)](docs/ROADMAP_AND_QA_PLAN.md)
[![Deadline: Jan 11 2027](https://img.shields.io/badge/Deadline-Jan_11,_2027_16:00_UTC-red.svg)](COMPETITION_LINKS.md)

</div>

---

## Executive Summary

Global apparel and Ready-Made Garment (RMG) sourcing spans independent businesses—buyers, Tier-1 sewing factories, fabric/dyeing mills, and compliance auditors—that **cannot upload confidential FOB pricing, rival buyer orders, or factory payrolls into one centralized SaaS database**.

**ThreadMesh** solves this directly on the **Open Agentic Web**: each participant publishes a portable, data-only `*.network.json` + `agent-manifest.json` on its **own independent HTTPS origin**. With explicit visitor consent cards and deny-by-default `sly_data` boundaries, a browser-executed buyer orchestrator queries factory capacity, mill dye-lot readiness, and **EU Digital Product Passport (DPP) / OEKO-TEX** compliance rules—**with zero server-side agent runtime and zero API keys required to evaluate**.

> **Honest Data Notice:** Demo factory, mill, and capacity records are clearly labeled **synthetic illustrative profiles** modeled on real RMG/EU DPP standards. No real factory inventory or live supplier credentials are represented or stored.

---

## Why Open Agentic Web Is Mandatory Here

| Constraint | Single Centralized SaaS | **ThreadMesh (Open Agentic Web)** |
| :--- | :--- | :--- |
| **Confidential Cost & Wage Data** | Forces suppliers to trust one vendor DB | Stays isolated inside each supplier's own origin (`sly_data` deny-by-default) |
| **Cross-Company Discovery** | Locked behind marketplace APIs & paywalls | Public `agent-manifest.json` + `links.json` + CORS `*` on standard HTTPS |
| **LLM Cost & Control** | Vendor pays tokens & locks the model | Visitor runs in-browser with zero-key deterministic mode or BYOK (**Mozilla Otari**, OpenRouter, Gemini) |
| **SME Onboarding** | Months of ERP integration | Reusable **`SME Factory Agentify Kit`** — deploy a conforming desk on static hosting in ~5 minutes |

---

## Planned 4-Origin Federated Architecture

```mermaid
flowchart LR
    U["Visitor / Sourcing Manager<br/>(Browser Tab Runtime)"]
    B["Origin 1: ThreadMesh Buyer Desk<br/>(Orchestrator + Deterministic Engine)"]
    F["Origin 2: Tier-1 Sewing Factory Peer<br/>(MOQ, Line Slack, Cut-to-Ship)"]
    M["Origin 3: Fabric & Dyeing Mill Peer<br/>(GSM Stock, Dye-Lot, ETP Status)"]
    C["Origin 4: EU DPP & Compliance Oracle<br/>(Read-Only Public Rule Peer)"]

    U -->|"RFQ + Optional BYOK<br/>(Otari / OpenRouter / Gemini)"| B
    B -->|"Consent Card + sly_data filter<br/>(NO internal wages / rival buyers)"| F
    B -->|"Consent Card + sly_data filter<br/>(NO yarn supplier costs)"| M
    B -->|"Consent Card + Public SKU Profile"| C
    C -.->|"Reusable by ANY<br/>Open Agentic Website"| X["External OAW Sites"]
```

---

## Blue-Ocean Positioning (Gate 0 Audit — Dec 31, 2026)

Scanning all **466 registered websites** in [`cognizant-ai-labs/agentic-web/docs/agentic_websites.md`](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/agentic_websites.md):
- Saturated themes we intentionally avoided: DevTools/CI (`305`), Directories/Mesh (`283`), Security/Trust/Firewall/MCP (`229`), Shopping (`124`), Finance (`109`), Legal (`106`).
- **`garment` / `rmg` / `textile`:** **`0` competitors out of `466` registered sites**.

Full audit: [`docs/GATE0_RESEARCH_AND_COMPETITORS.md`](docs/GATE0_RESEARCH_AND_COMPETITORS.md).

---

## Key Deliverables & Reusable Community Tooling

1. **4 Independent Conforming HTTPS Origins** (`agent-manifest.json`, resolved `*.network.json`, `links.json`, CORS `*`, `data-agent-check` selectors).
2. **Deterministic Sourcing & Compliance Engine (`node:test` verified):** Calculates MOQ feasibility, critical-path lead-time slack, landed cost bands, and **EU DPP / OEKO-TEX / safety** status (`PASS` / `CONDITIONAL` / `BLOCKED`) before any LLM drafts summaries.
3. **Interactive Consent Cards & `sly_data` Inspector:** Visually proves what leaves the caller origin and what private fields are blocked at the peer boundary.
4. **Zero-Key Demo + Visitor BYOK Router:** Instant 60-second evaluation without API keys; optional **Mozilla Otari**, OpenRouter, or Gemini key held strictly in-tab memory/`sessionStorage`.
5. **Reusable `SME Factory Agentify Kit` (MIT):** Drop-in static JSON/HTML template + conformance instructions so any SME factory can publish an agentic peer desk in minutes.
6. **Verified `check_site.mjs` PASS Reports:** Automated Stage 1 conformance run archived for every deployed origin.

---

## Planning Documentation Index

| Document | Contents |
| :--- | :--- |
| **[COMPETITION_LINKS.md](COMPETITION_LINKS.md)** | Verified event URLs, exact BST/UTC deadlines, prizes, judging rubric & strict rule guardrails |
| **[docs/GATE0_RESEARCH_AND_COMPETITORS.md](docs/GATE0_RESEARCH_AND_COMPETITORS.md)** | 466-site competitor census, winner patterns, RMG/EU DPP problem proof & 60s case study |
| **[docs/ARCHITECTURE_AND_MODULE_CONTRACT.md](docs/ARCHITECTURE_AND_MODULE_CONTRACT.md)** | Gate 1 module layout (`<= 100` line budget), JSON schemas, `sly_data` matrix, assumption register & security rules |
| **[docs/ROADMAP_AND_QA_PLAN.md](docs/ROADMAP_AND_QA_PLAN.md)** | Day-by-day Dec 31 → Jan 11 schedule (T-24h freeze), `check_site.mjs` checklist, manual QA & `< 2:00` video script |

---

## Repository Status

- **Current Phase:** `Phase 0 — Planning & Architecture` (docs only on `main`; product slices will ship via focused `feat/*` PRs with `node:test` + Principal Review + `check_site.mjs` verification).
- **Planned Local Runtime Requirement:** `Node.js >= 22` (verified `v24.24.0`) + Chrome/Chromium for `conformance/check_site.mjs`.
- **Target Submission Deadline:** **January 11, 2027 · 08:00 AM PST / 16:00 UTC / 10:00 PM BST** (**Freeze:** January 10, 2027 · 10:00 PM BST).

## License

[MIT](LICENSE) — Open source so buyers, SME factories, and Open Agentic Web builders can reuse the peer templates, EU DPP rule pack, and conformance patterns freely.
