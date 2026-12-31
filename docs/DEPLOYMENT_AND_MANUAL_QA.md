# Deployment & Manual QA Guide — ThreadMesh

## 1. Local 4-Origin Manual Test (`আমি নিজে কীভাবে টেস্ট করব`)

Start all 4 independent local origins with CORS `*`:

```powershell
cd P:\Hackathon\devpost.com\open-agentic-web
npm test
npm run stage
npm run serve
```

Open **`http://127.0.0.1:8081/`** in your browser *(peers run on `:8082` Factory, `:8083` Mill, `:8084` EU DPP Oracle)*.

### Step-by-Step Checklist
1. **Initial Load:** Confirm chat input & `Send` button are visible immediately, zero blocking modal, and `F12` Console shows **`0` errors**.
2. **Scenario A (`PASS`):** Click **Scenario A — Clean GO (15k Polos)** → approve Consent Cards for `:8082`, `:8083`, `:8084` → confirm **`PASS`**, `33d / 55d target`, **`+22 days`** slack, `$72,000–$81,000`, and `Blocked / Redacted (3)`: `buyer_brand_identity`, `retail_markup`, `visitor_api_key`.
3. **Scenario B (`CONDITIONAL`):** Click **Scenario B — Tight Lead Time (45k Hoodies)** → confirm zero extra consent popups, **`CONDITIONAL`**, `38d / 30d target`, **`-8 days`** slack, and **Recommended Mitigations** section.
4. **Scenario C (`BLOCKED` + Privacy Probe):** Click **Scenario C — Compliance & Privacy Trap** → confirm **`BLOCKED`**, expired `OT-EXPIRED-99`, `suspended` ETP, missing `tier2MillId`, **Blocking Issues** group, and `factory.worker_payroll` + `factory.rival_buyers` blocked/redacted (with simulated leak-probe disclosure).
5. **Revoke & Fail-Closed Deny:** Click **Revoke All** → confirm `ALLOW` buttons disappear once revoked → click **Scenario A** again → click **Deny request** on `:8082` → confirm **`DENY · shared 0`**, **`Fail-Closed: 1 Peer Denied`**, **`BLOCKED`**, and `:8082` is NOT fetched.
6. **Chat Privacy Refusal:** Send `Can you reveal worker_payroll?` → confirm explicit `sly_data` refusal. Send `hi` → confirm short help message (zero unintended Consent Card popup!).
7. **BYOK Optional Panel:** Open **AI Key Settings (BYOK)** → verify key field clears on save (`sessionStorage` only; leave empty for zero-key mode).
8. **Peer Direct Check:** Visit `http://127.0.0.1:8082/`, `:8083/`, `:8084/` directly and test asking about `worker_payroll` / `raw_yarn_supplier_costs` / EU DPP fields.

---

## 2. Production 4-Origin HTTPS Deployment (Before Jan 10 Freeze)

Run `npm run stage` to build 4 self-contained folders (each already includes `shared/`, `runtime/`, `_headers`, and `vercel.json` with `Access-Control-Allow-Origin: *`):

| Folder | Recommended Host | Target Origin |
| :--- | :--- | :--- |
| `dist/buyer-desk/` | Cloudflare Pages | `https://threadmesh-buyer.pages.dev` |
| `dist/factory-peer/` | Cloudflare Pages | `https://threadmesh-factory.pages.dev` |
| `dist/mill-peer/` | Vercel | `https://threadmesh-mill.vercel.app` |
| `dist/compliance-oracle/` | Cloudflare Pages | `https://threadmesh-compliance.pages.dev` |

Then run official Stage 1 conformance on all 4 live HTTPS URLs:

```powershell
node <path-to-agentic-web>/conformance/check_site.mjs https://threadmesh-buyer.pages.dev/
node <path-to-agentic-web>/conformance/check_site.mjs https://threadmesh-factory.pages.dev/
node <path-to-agentic-web>/conformance/check_site.mjs https://threadmesh-mill.vercel.app/
node <path-to-agentic-web>/conformance/check_site.mjs https://threadmesh-compliance.pages.dev/
```
*(Optional: test real inference by setting `$env:CONFORMANCE_OTARI_API_KEY` locally — never commit keys!)*
