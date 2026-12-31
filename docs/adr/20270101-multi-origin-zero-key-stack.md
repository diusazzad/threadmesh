# ADR-001: Vanilla ES Modules + Zero-Key Deterministic Core for Multi-Origin OAW

- **Status:** Accepted
- **Date:** 2027-01-01

## Context

The Open Agentic Web Challenge (MVP Profile 0.3) requires public, data-only `*.network.json` + `agent-manifest.json` files executing in the visitor's browser with **no server-side agent runtime**, CORS-enabled static HTTPS hosting, `< 5 MB` artifacts, and automated conformance verification (`conformance/check_site.mjs` using Node 22+ and headless Chrome). Our timeline is ~10 days (`T-24h` freeze: **Jan 10, 2027**).

## Decision

1. **Zero-Build Vanilla ES Modules (`type: "module"`) + HTML/CSS** for all 4 independent HTTPS origins (`buyer-desk`, `factory-peer`, `mill-peer`, `compliance-oracle`) and the `SME Factory Agentify Kit`.
2. **Zero Runtime npm Dependencies** — built-in `node:test` + `node:assert/strict` (Node `v24.24.0`) for all unit & schema tests.
3. **Pure Deterministic Domain Core (`shared/`)** decoupled from DOM, network, and LLM calls — zero API key required to evaluate Scenarios A/B/C; optional visitor BYOK (`Mozilla Otari`, OpenRouter, Gemini) layers on top for natural-language sourcing explanation.
4. **Separate Static HTTPS Origins** (Cloudflare Pages / GitHub Pages / Vercel) so CORS `*`, Consent Cards, and `sly_data` boundaries are enforced natively by the browser.

## Alternatives Rejected

- **Next.js / Server API Routes:** Violates the core "no server-side agent runtime" ethos and adds unnecessary build/deployment latency before the Jan 11 deadline.
- **React + Vite Bundler Across 4 Sites:** Extra bundling overhead makes the reusable `SME Factory Agentify Kit` harder for a non-JS factory team to copy, edit, and host in 5 minutes.
- **LLM-Only Feasibility & Compliance Decisions:** Hallucinates MOQ/lead-time math and certificate expiry checks; impossible to verify deterministically or run zero-key.

## Consequences & Risks

- **Benefit:** Tiny payload (`<< 5 MB`), instant load (`<< 45s` conformance limit), trivial 5-minute SME cloning, zero supply-chain risk (`0` npm runtime deps).
- **Risk:** Vanilla JS lacks compile-time TypeScript checks. *Mitigation:* Strict JSDoc types, runtime input validation, and comprehensive Red-Green TDD unit tests (`node:test`) covering invalid/adversarial payloads.
