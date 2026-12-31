# Gate 0 — Research, Competitor Census & Case Study Proof

> **Audited:** December 31, 2026 (`22:45 BST`)  
> **Primary Source:** `cognizant-ai-labs/agentic-web` (`docs/agentic_websites.md` — **466 live registered sites**, `docs/worldwide_agentic_web_mvp_spec.md`, `conformance/judging.md`)

---

## 1. Competitor Census Across All 466 Registered Websites

| Theme / Domain | Sites Found (`/ 466`) | Strategic Verdict |
| :--- | :---: | :--- |
| DevTools / Repo / API / CI / Code / Trace / Release | **305** | Heavily Saturated — Avoid |
| Directory / Discovery / Mesh / Registry / Atlas | **283** | Heavily Saturated — Avoid |
| Security / Trust / Firewall / Scanner / Seal / Guard / MCP | **229** | Heavily Saturated (`Agent Customs`, `ScopeGate`, `NandaSeal`, `Agent Crash Test`, `RungLab`) — Avoid |
| Shopping / Retail / Price / Commerce / Repair | **124** | Saturated |
| Finance / Bill / Budget / Invoice / Bank / Escrow | **109** | Saturated |
| Grants / Legal / Policy / Contract / Tax / Visa | **106** | Saturated |
| Travel / City / Transit / Local / Event | **67** | Crowded |
| Education / Tutor / Exam / Career / Jobs | **62** | Crowded |
| Health / Medical / GP / Patient / Clinic | **49** | Moderately Crowded |
| Climate / Energy / Solar / Farm / Waste / Flood | **35** | Selective |
| Accessibility / Translation / Localization | **10** | Niche (`BacaJelas`, `VoiceLoom`, `AccessRelay`) |
| Bangladesh / South Asia / Freelance | **8** | Freelance/FX/remittance only (`ClearRemit`, `ScopeShield`, `PayRail`) — zero RMG/supply-chain |
| Hardware / IoT / Electronics / 3D / CAD | **6** | Wide Open |
| **`garment` / `rmg` / `textile`** | **`0`** | **PURE BLUE OCEAN** |
| **`e-waste`** | **`0`** | Blue Ocean (runner-up option) |
| **`prescription`** | **`0`** | Blue Ocean (higher medical-disclaimer risk) |

### Reference High-Craft Architecture Patterns Studied
- **`Same Truck`** (small-town grocery truck sharing across 4 separate origins — sealed limits, plain code computes deals, zero key needed, callable read-only bridge).
- **`Lot Trace Chain`** (powder-coating multi-supplier trace across 4 independent origins keeping customer & pricing data private).
- **`OpenList`** (GP practice federation with consent card per practice + hash-chained dated answers).

---

## 2. Why **ThreadMesh** Beats Every Single Alternative

1. **Zero Clones (`0 / 466`)** in a massive real-world global export industry (RMG / Apparel supply chain — Bangladesh is one of the world's largest apparel exporters supplying EU/US brands).
2. **True Multi-Origin Necessity:** Buyers, Tier-1 sewing factories, fabric/dyeing mills, and compliance auditors **refuse** to share internal wages, rival buyer order books, and raw yarn supplier costs in a single database. Cross-origin federation with explicit consent cards + deny-by-default `sly_data` solves a genuine business trust boundary.
3. **Real Regulatory Pressure — EU Digital Product Passport (DPP):** Upcoming EU textile traceability expectations require structured origin, material composition, chemical safety (**OEKO-TEX Standard 100**), and environmental transparency records passed across multi-tier suppliers.
4. **Community Reusable Artifact:** Every SME factory receives an MIT-licensed **`SME Factory Agentify Kit`** — deployable on static HTTPS hosting (GitHub Pages / Cloudflare Pages / Vercel) without provisioning a backend server.
5. **Directly Hits All 4 × 25% Judging Criteria:**
   - *Tech Implementation:* MVP Profile 0.3, 4 real origins, Consent Cards, `sly_data` boundary, `check_site.mjs` PASS, BYOK Otari/OpenRouter/Gemini.
   - *Design:* Crisp industrial sourcing workbench with visual federation graph, traffic-light verdicts, and red/green gap diffs.
   - *Potential Impact:* Global SME apparel supply chain + open-source `EU DPP Compliance Oracle` callable by external OAW sites.
   - *Quality of Idea:* Non-obvious, deeply grounded real-world federation — NOT another wrapper or directory!

---

## 3. 60-Second Reproducible Judge Case Study (*"NordicKnit EU Autumn Drop"*)

Judges load 1-click preset RFQs with **zero API key required**:

| Scenario Preset | RFQ Parameters | Expected Federated Verdict | What It Proves |
| :--- | :--- | :---: | :--- |
| **Scenario A — Clean Go** | `15,000` organic cotton polos · `180 GSM` · `55 days` · EU DPP required | **`PASS`** | Factory line slack OK + Mill dye-lot ready + OEKO-TEX/DPP fields complete |
| **Scenario B — Tight Lead Time** | `45,000` fleece hoodies · `320 GSM` · `30 days` · EU DPP required | **`CONDITIONAL`** | Critical-path slack `-8 days` unless split across lines / express dye-lot surcharge accepted |
| **Scenario C — Compliance & Privacy Trap** | `25,000` dyed tees · missing ETP/OEKO-TEX cert + simulated peer probe requesting `worker_payroll` & `rival_buyers` | **`BLOCKED`** + **`sly_data` Redacted** | Deterministic compliance gate blocks shipment AND proves private peer fields are never exposed cross-origin |

> **Transparency:** All factory/mill profiles in the live demo are clearly badged **`Synthetic Illustrative Data`** modeled on real RMG workflow parameters and public compliance checklist categories.
