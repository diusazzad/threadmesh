# SME Factory Agentify Kit (MIT — 5-Minute Deploy)

Turn any small or mid-sized apparel factory, knitwear unit, or dyeing mill into an **Open Agentic Website** (MVP Profile 0.3) without a backend server or leaking private payrolls/buyer lists.

## Quickstart

1. Copy `agent-manifest.template.json` → `agent-manifest.json` and `factory.network.template.json` → `my_factory.network.json`.
2. Replace every `<YOUR_*>` placeholder with your **public** MOQ, line capacity, and cert IDs (never add wages, buyer names, or API keys!).
3. Add `Access-Control-Allow-Origin: *` on your static host (Cloudflare Pages, GitHub Pages, or Vercel).
4. Validate with Cognizant's official checker:
   ```bash
   node conformance/check_site.mjs https://your-factory.pages.dev/
   ```
5. Register your URL in your buyers' `links.json` or submit a PR to `cognizant-ai-labs/agentic-web/docs/agentic_websites.md`.
