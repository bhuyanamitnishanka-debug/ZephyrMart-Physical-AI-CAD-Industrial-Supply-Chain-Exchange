# Project Zephyr × ZephyrMart

**End-to-End Physical-AI CAD, AR/VR Simulation, Engineering Academy & Industrial Supply-Chain Exchange**

[![Open Agentic Web Spec v0.3](https://img.shields.io/badge/Open%20Agentic%20Web-Spec%20v0.3-0d9488)](#open-agentic-web-conformance)
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Ready-0f172a)](#deploy-live-on-github-pages)

Live Demo URL: **https://bhuyanamitnishanka-debug.github.io/ZephyrMart-Physical-AI-CAD-Industrial-Supply-Chain-Exchange/**

This repository hosts the complete public build of **Project Zephyr × ZephyrMart**, combining:

- **Voice-Controlled Physical-AI 3D CAD Studio** — AutoCAD 2D/3D Drafting, SolidWorks Parametric Assembly, and Dassault Systèmes CATIA / Simulation viewport modes with AR/VR spatial preview, exploded assembly animation, thermal/stress heat-map overlay, live RPM spin, and 2D blueprint SVG fallback.
- **9 Parametric 3D Industrial Models** — 500N Micro-Turbojet Engine, 100 kWh Modular BESS Battery Rack, 5-Axis CNC Electro-Spindle, 20-Ton Hydraulic C-Frame Press, Helical Planetary Gearbox, Centrifugal Multistage Fluid Pump, 25 kW Induction Billet Furnace, Investment Casting Turbine Blade, and Custom Parametric Component.
- **End-to-End B2B Supply-Chain Exchange** — IndiaMART-style verified supplier catalog, Amazon Business streamlined checkout, OfBusiness raw-material-linked bulk pricing & 30/60/90-day MSME B2B credit/EMI calculator, and Delhivery weight-based heavy-freight quoting with a 5-stage live shipment tracker.
- **Engineering Academy & Manual Drafting Lab (7 Disciplines)** — Udemy-style module trackers, orthographic drafting SVG previews, AutoCAD/SolidWorks lab exercises, and downloadable syllabus/workbook exports across Industrial, Mechanical, Electrical, Investment Casting, Chemical (P&ID), Adhesive & Bonding, and 3D Printing / Additive Manufacturing engineering.
- **Trilingual UI & Browser-Native Voice AI** — English, हिन्दी (Hindi), and ଓଡ଼ିଆ (Odia) with `SpeechRecognition` and `speechSynthesis`.
- **Zero-Server Client Architecture** — Runs immediately in **Instant Local Demo Mode** with no API key required, plus optional **Bring Your Own Key (BYOK)** AI Model Settings (Mozilla Otari, OpenRouter, or Gemini stored strictly in browser `localStorage`).

---

## Deploy Live on GitHub Pages

1. Push/sync this repository to your public GitHub repository (`ZephyrMart-Physical-AI-CAD-Industrial-Supply-Chain-Exchange`).
2. Open **Settings → Pages → Build and deployment**.
3. Under **Source**, choose **GitHub Actions** (uses the single `.github/workflows/deploy-pages.yml` workflow automatically on every push to `main`).
4. Wait ~60 seconds and open your live URL: `https://bhuyanamitnishanka-debug.github.io/ZephyrMart-Physical-AI-CAD-Industrial-Supply-Chain-Exchange/`.

All asset paths use relative `./` URLs (`base: './'` in Vite) and all product photos are bundled directly into `dist/` so there are zero broken images or missing subpath links.

---

## Local Development

```bash
npm install --legacy-peer-deps
npm run dev      # starts local dev server on port 3000
npm run lint     # TypeScript type-check (tsc --noEmit)
npm run build    # outputs production bundle + Open Agentic Web files to dist/
```

---

## Open Agentic Web Conformance

Public discovery and bridge files are copied automatically into the site root at build time:

| File | Purpose |
| --- | --- |
| `./agent-manifest.json` | MVP Spec v0.3 site manifest listing the front agent, allowed peers, LLM router options, and actions |
| `./zephyrmart.network.json` | Data-only 5-agent network definition (CAD, Physics/BOM, OfBusiness Credit, Delhivery Logistics, Multilingual Voice) |
| `./agent-mcp.json` | Browser-hosted MCP tool descriptor schema (`read`, `write`, and confirmation-gated `irreversible` effects) |
| `./bridge/action-bridge.html` | Action bridge page for cross-site Open Agentic Web interoperability |
| `./bridge/bridge-actions.js` | Shared read and origin-allowlisted action declarations |

Global browser hooks exposed for external agent inspection:

- `window.ZephyrAgentNetwork` — read catalog/state, switch machines, update CAD parameters, switch CAD/AR-VR modes, calculate freight, open engineering courses, export reports, and trigger confirmation-gated RFQ orders.
- `window.ZephyrApp` — `getState()`, `updateCostEstimate()`, `setLanguage()`, `setCadMode()`, `openCourse()`, and `exportReport()`.
- Inline `<script type="application/ld+json" id="agent-manifest">` inside `index.html`.
- One-click **Download Companion `.json` Manifests** helper available inside the **Specs & Exports** tab and **AI Model Settings** modal.

No private source code, server secrets, or API keys are committed to this repository.
