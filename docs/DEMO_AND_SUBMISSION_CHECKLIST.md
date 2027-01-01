# ThreadMesh — Demo Shot List & Submission Fact Sheet

> **Contest Rules Reminder (`cognizant-agenticweb.devpost.com`):**
> - Deadline: **Jan 11, 2027 · 08:00 AM PST / 10:00 PM BST** *(target freeze: Jan 10 · 10:00 PM BST)*.
> - Demo video MUST be **under 2:00** and narrated in **your own voice** (no AI voiceover or avatar).
> - Devpost submission description MUST be **written originally by you** (do not copy-paste AI prose). This file lists verified facts, timestamps, and links only.

## 1. `< 2:00` Video Recording Shot List (1:50 target)

| Time | On Screen | Key Fact to Mention in Your Own Voice |
| :--- | :--- | :--- |
| `0:00–0:15` | Buyer Desk landing (`threadmesh-buyer.pages.dev`) | Apparel sourcing cannot share payrolls, rival orders, or yarn costs in one central SaaS database — ThreadMesh separates Buyer, Factory, Mill, and EU DPP Oracle onto 4 distinct origins. |
| `0:15–0:45` | Click **Scenario A — Clean GO** → approve 3 Consent Cards | Each peer origin asks consent first with exact allowlisted vs blocked fields; deterministic output shows `PASS`, `33d / 55d` (`+22 days` slack), `$72k–$81k`, zero API key needed. |
| `0:45–1:05` | Click **Scenario B — Tight Lead Time** | Same consent session, `CONDITIONAL` (`38d / 30d`, `-8 days` slack) with deterministic mitigation options. |
| `1:05–1:25` | Click **Scenario C — Compliance & Privacy Trap** | `BLOCKED`: expired `OT-EXPIRED-99`, `suspended` ETP, missing `tier2MillId`, and `factory.worker_payroll` + `factory.rival_buyers` blocked by `sly_data`. |
| `1:25–1:40` | **Revoke All** → **Scenario A** → click **Deny request** on Factory | Fail-closed: `DENY · shared 0`, Factory origin is never fetched, verdict drops safely to `BLOCKED`. |
| `1:40–1:55` | GitHub `kit/sme-factory-agentify-kit/` + `check_partner.mjs` `OK:` | All 4 origins expose OAW MVP 0.3 `/bridge/` read-only actions + open-source SME kit so small factories can join in minutes. Note synthetic demo profiles. |

## 2. Verified Engineering Facts (For Your Own Write-Up)

- **Repository:** `https://github.com/diusazzad/threadmesh` (MIT license, zero runtime npm dependencies, Node >= 22)
- **Automated Tests:** `36/36` passing across 6 Node test suites (`sourcingMath`, `complianceRules`, `slyDataGuard`, `consentStore`, `manifestSchema`, `bridgeContract`) + green GitHub Actions CI
- **Official Tooling Verified:**
  - `skills/agentify-website/scripts/check_partner.mjs` → **`OK:`** on all 4 origins (including live `/bridge/action-bridge.html` & read-only `bridge-actions.js`)
  - `conformance/check_site.mjs --files-only` → **21/21 file checks `PASS`** (incl. `PASS N9` HTTPS partner URLs)
- **Privacy Guarantee:** Deny-by-default `sly_data` allowlist filtering (`worker_payroll`, `rival_buyers`, `internal_margin_pct`, `raw_yarn_supplier_costs`, `chemical_recipe_id`, `buyer_brand_identity`, `retail_markup`, `visitor_api_key`), deep-frozen outputs, cycle/depth caps, session-only optional BYOK (`sessionStorage`), zero server-side keys.
- **Data Disclosure:** All factory, mill, and RFQ profiles are clearly labeled **synthetic illustrative data**.

## 3. Registry PR (`cognizant-ai-labs/agentic-web`)

Once all 4 live HTTPS URLs pass `check_site.mjs` and `check_partner.mjs`, open a PR adding these 2 rows to `docs/agentic_websites.md` (match repo table format):

```markdown
|https://threadmesh-buyer.pages.dev/|ThreadMesh Buyer Desk| Federated apparel/RMG sourcing orchestrator combining deterministic MOQ, lead-time slack, EU DPP / OEKO-TEX compliance checks, and deny-by-default `sly_data` privacy across 4 independent HTTPS origins (zero-key deterministic mode + optional BYOK). All profiles are synthetic illustrative data; callable by peers via read-only action bridge.| diusazzad | [Link](https://threadmesh-buyer.pages.dev/threadmesh_buyer.network.json) |
|https://threadmesh-compliance.pages.dev/|ThreadMesh EU DPP Compliance Oracle| Public stateless EU Digital Product Passport, OEKO-TEX Standard 100, ETP, and safety audit rule oracle returning deterministic PASS / CONDITIONAL / BLOCKED verdicts with missing fields and citations. Callable by any OAW agent site via read-only action bridge.| diusazzad | [Link](https://threadmesh-compliance.pages.dev/threadmesh_compliance.network.json) |
```
