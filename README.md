# Project Zephyr × ZephyrMart

**End-to-End Physical-AI CAD, AR/VR Simulation, Engineering Academy & Industrial Supply-Chain Exchange**

[![Open Agentic Web Spec v0.3](https://img.shields.io/badge/Open%20Agentic%20Web-Spec%20v0.3-0d9488)](#open-agentic-web-conformance)
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Ready-0f172a)](#deploy-live-on-github-pages)

Live Demo URL: **https://bhuyanamitnishanka-debug.github.io/ZephyrMart-Physical-AI-CAD-Industrial-Supply-Chain-Exchange/**

This repository hosts the complete public build of **Project Zephyr × ZephyrMart**, combining:

- **ZephyrMart 2.0 Industrial Engineering Cockpit** — Deep navy sidebar navigation across 6 separated workspaces (`Overview`, `Industrial Marketplace`, `AI CAD Studio`, `Engineering Academy`, `Supply Chain & RFQ`, `AI Agent Center`) with clean light cards, industrial yellow accents, graphite 3D viewport, and explicit labels distinguishing demo/illustrative models from calculated estimates.
- **Voice-Controlled Physical-AI 3D CAD Studio (+ AxiomCAD Merge)** — 3-pane pro workstation (Component Tree | Graphite 3D Viewport | Engineering Properties + expandable AI command drawer) with AutoCAD/SolidWorks/CATIA modes, **section-cut clipping plane**, **binary STL geometry export**, AR/VR spatial preview, exploded assembly animation, thermal/stress heat-map overlay, and 2D blueprint SVG fallback.
- **11 Parametric 3D Industrial Models** — 500N Micro-Turbojet Engine, 100 kWh Modular BESS Battery Rack, 5-Axis CNC Electro-Spindle, 20-Ton Hydraulic C-Frame Press, Helical Planetary Gearbox, Centrifugal Multistage Fluid Pump, 25 kW Induction Billet Furnace, Investment Casting Turbine Blade, **Hydro Data Center Pod (AxiomCAD)**, **6-DOF Articulated Robotic Arm (AxiomCAD)**, and Custom Parametric Component.
- **End-to-End B2B Supply-Chain Exchange** — Searchable demo catalog, streamlined RFQ cart checkout, simulated bulk pricing & 30/60/90-day credit/EMI calculator, and weight-based heavy-freight quoting with a 5-stage local shipment tracker.
- **Engineering Academy & Manual Drafting Lab (8 Disciplines)** — Udemy-style module trackers, orthographic drafting SVG previews, AutoCAD/SolidWorks lab exercises, and downloadable syllabus/workbook exports across Industrial, Layout Engineering, Mechanical, Electrical, Investment Casting, Chemical (P&ID), Adhesive & Bonding, and 3D Printing / Additive Manufacturing engineering.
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

To preview the built static GitHub Pages bundle locally with Python:

```bash
npm run build
python3 -m http.server 8000 --directory dist
```

Then open `http://localhost:8000`. All Three.js modules (`OrbitControls`, `RoomEnvironment`, `STLExporter`) are bundled directly into `dist/`, so no external CDN or internet connection is required to load the 3D CAD viewer locally.

---

## Merged AxiomCAD Interactive Demo

The **AxiomCAD Interactive Demo** (`https://bhuyanamitnishanka-debug.github.io/AxiomCAD-Demo/`) is merged directly into the **AI CAD Studio** workspace of this GitHub Pages application.

### Merged Features
- Switch between the **Helical Planetary Gearbox**, **Hydro Data Center Pod**, and **6-DOF Articulated Robotic Arm** (alongside 8 additional ZephyrMart industrial machines).
- Interactive orbit and zoom inside the `#161B22` graphite 3D viewport.
- Toggle **Wireframe**, **Section-Cut** clipping plane, and **Exploded Assembly** views.
- Download the displayed 3D geometry directly as a binary **`.stl` preview** (plus BOM `.csv` and engineering spec `.doc`/`.txt` exports in ZephyrMart).

### Demo Limitations
- Models, supplier listings, pricing, credit/EMI terms, and material/mass values are **illustrative only** for demonstration.
- No certified engineering analysis or FEA is performed, and the displayed safety factor is a **rough client-side estimate** (not analyzed or validated for production manufacturing).
- This frontend runs entirely in browser `localStorage` and does not connect to a production CAD/CAM, payment, or logistics service.
- Geometry exports from the 3D viewport are provided as **STL previews only**.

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
