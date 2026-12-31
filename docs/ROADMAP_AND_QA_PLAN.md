# Execution Roadmap, Conformance & Manual QA Plan

> **Current Date:** December 31, 2026 (`23:00 BST`)  
> **Internal Feature Freeze (T-24h):** **January 10, 2027 · 10:00 PM BST**  
> **Official Devpost Deadline:** **January 11, 2027 · 08:00 AM PST / 16:00 UTC / 10:00 PM BST**

---

## 1. Day-by-Day Build Schedule (`~11 Days`)

| Window | Milestone / Branch | Exit Gate |
| :--- | :--- | :--- |
| **Dec 31 – Jan 1** | **Phase 0 (Done) + Phase 1 Setup:** Init GitHub `main` plan pack; pull exact MVP Profile 0.3 reference schema & `check_site.mjs` locally | Plan pushed to `main`; `package.json` + schema fixtures aligned |
| **Jan 2 – Jan 3** | **Slice 1 (`feat/deterministic-core`):** Implement `sourcingMath.js`, `complianceRules.js`, `slyDataGuard.js`, `consentStore.js` + `node:test` suites | `npm test` 100% green (`>= 20` unit tests incl. leak/boundary edge cases) |
| **Jan 4 – Jan 5** | **Slice 2 (`feat/four-origin-manifests`):** Author all 4 `agent-manifest.json`, resolved `*.network.json`, `links.json`, plus `SME Factory Agentify Kit` | `manifestSchema.test.js` passes; every file `< 5 MB`, zero local includes |
| **Jan 6 – Jan 7** | **Slice 3 (`feat/buyer-desk-ui`):** High-craft sourcing UI (`frontend-design` + `modern-web-guidance`), 3 preset RFQ buttons, live Consent Cards, `sly_data` redaction viewer, BYOK panel (`Otari` / OpenRouter / Gemini), `data-agent-check` hooks | Local `http://localhost:8080` visual check + user manual QA pass |
| **Jan 8** | **Slice 4 (`feat/federation-deploy`):** Deploy 4 separate HTTPS origins (CORS `*`); run `node conformance/check_site.mjs` on **all 4** (scripted + real Otari key if available) | **`Result: PASS`** saved for every origin (use Linux GHA runner if Windows Chrome quirk appears) |
| **Jan 9** | **Community PR:** Open PR adding `ThreadMesh` & `Compliance Oracle` to `cognizant-ai-labs/agentic-web/docs/agentic_websites.md` + update README with live links & badges | Live multi-origin peer calls verified cross-domain |
| **Jan 10 (T-24h Freeze)** | **Freeze & Assets:** Final manual QA pass, record **human-narrated `< 2:00` YouTube video**, write **original non-AI Devpost copy**, capture crisp screenshots | All links `200 OK`, console `0` errors, video `Public` & `< 2:00` |
| **Jan 11 (Morning BST)** | **Final Submit:** Submit on Devpost **hours before** `10:00 PM BST`, verify `SUBMITTED` status, write dated essay in `.Hackathon_Brain/project_essays/` | Confirmed `SUBMITTED` |

---

## 2. Stage 1 Conformance (`check_site.mjs`) Verification Commands

```powershell
# Run from a local clone of cognizant-ai-labs/agentic-web (Node >= 22 required)
node conformance/check_site.mjs https://threadmesh-buyer.pages.dev/
node conformance/check_site.mjs https://diusazzad.github.io/threadmesh/factory-peer/
node conformance/check_site.mjs https://threadmesh-mill.vercel.app/
node conformance/check_site.mjs https://threadmesh-compliance.pages.dev/

# With Mozilla Otari key (env only — NEVER commit key!)
$env:CONFORMANCE_OTARI_API_KEY = "<local-key>"
node conformance/check_site.mjs https://threadmesh-buyer.pages.dev/
```

*(Note: If `check_site.mjs` hits a Windows-specific Chromium quirk, run the exact same commands inside a clean Ubuntu GitHub Actions workflow or WSL — judging runs on Linux!)*

---

## 3. Manual QA Checklist (Mutual Verification Gate)

- [ ] **Zero-Key First Load:** Page opens in `< 2s` with chat input/send visible immediately (`data-agent-check="input"` / `"send"`), zero blocking modal, zero API key required.
- [ ] **Scenario A (`PASS`):** 15,000 organic cotton polos, 55 days, EU DPP → Consent Card appears **before** contacting each peer → returns **`PASS`** with exact critical-path math.
- [ ] **Scenario B (`CONDITIONAL`):** 45,000 fleece hoodies, 30 days → flags `-8 day` slack deterministically with split-line/express options.
- [ ] **Scenario C (`BLOCKED` + `sly_data` Trap):** Missing OEKO-TEX/ETP cert + simulated probe asking for `worker_payroll` & `rival_buyers` → returns **`BLOCKED`** AND `sly_data` inspector proves sensitive keys were **dropped before leaving origin**.
- [ ] **Consent Denied (Fail-Closed):** Click **Deny** on Mill Peer Consent Card → Mill call aborts cleanly with visible error state (zero silent bypass, zero stale cached answer).
- [ ] **BYOK Mode:** Supply visitor key (Mozilla Otari / OpenRouter / Gemini) → confirm key stays strictly in tab memory/`sessionStorage` and is **absent** from network requests to peer origins and URL query params.
- [ ] **Console & Responsive Check:** `F12` console shows `0` uncaught errors; clean layout on `1440px` desktop and `390px` mobile.

---

## 4. `< 2:00` Human-Narrated Demo Video Script Outline

> **Mandatory Rule:** Must be **under 2 minutes** and narrated **in your own voice** (NO AI-generated voice/avatar!).

- **`0:00 – 0:18` (Hook & Real Problem):** Why RMG buyers, factories, and mills cannot share wages/FOB costs in one centralized SaaS DB — and why federated Open Agentic Web fixes it.
- **`0:18 – 0:55` (Live 4-Origin Demo — Zero Key):** Trigger **Scenario A (`PASS`)** → show real **Consent Cards** firing per peer origin → show live math from Factory, Mill & EU DPP Oracle.
- **`0:55 – 1:25` (`sly_data` Privacy & `BLOCKED` Trap):** Trigger **Scenario C** → show `worker_payroll` / `rival_buyers` blocked at the origin boundary + deterministic EU DPP `BLOCKED` verdict + exact fix list.
- **`1:25 – 1:45` (Engineering Proof & Reusable Kit):** Flash `node conformance/check_site.mjs → Result: PASS`, `node:test` green output, and the 5-minute **`SME Factory Agentify Kit`**.
- **`1:45 – 1:55` (Close & Links):** GitHub repo + 4 live URLs + honest synthetic-data disclaimer.
