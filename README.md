# Project Zephyr × ZephyrMart

**End-to-End Physical-AI CAD, AR/VR Simulation, Engineering Academy & Industrial Supply-Chain Exchange**

[![Open Agentic Web Spec v0.3](https://img.shields.io/badge/Open%20Agentic%20Web-Spec%20v0.3-0d9488)](#open-agentic-web-conformance)
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Ready-0f172a)](#deploy-live-on-github-pages)

Live Demo URL: **https://bhuyanamitnishanka-debug.github.io/ZephyrMart-Physical-AI-CAD-Industrial-Supply-Chain-Exchange/**

This repository hosts the complete public build of **Project Zephyr × ZephyrMart**, combining:

- **ZephyrMart 2.0 Industrial Engineering Cockpit** — Deep navy sidebar navigation across 7 separated workspaces (`Overview`, `Industrial Marketplace`, `AI CAD Studio`, `Digital Twins`, `Engineering Academy`, `Supply Chain & RFQ`, `AI Agent Center`) with clean light cards, industrial yellow accents, graphite 3D viewport, and explicit labels distinguishing demo/illustrative models from calculated estimates.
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

## Open Agentic Web Challenge & Devpost

Built as part of **[The Open Agentic Web Challenge](https://github.com/cognizant-ai-labs/agentic-web)** by Cognizant AI Labs (`#Devpost #OpenAgenticWeb #PhysicalAI #CAD #SupplyChain #AIAgents`).

- **Inspiration**: Industrial sourcing, 3D CAD visualization, and engineering training are usually fragmented across closed desktop tools. ZephyrMart explores how open, interoperable web standards make them accessible directly in the browser.
- **What It Does**: Unites an 11-model parametric 3D CAD Studio, B2B RFQ & credit/freight simulator, 8-discipline Engineering Academy (including Layout Engineering), trilingual voice AI (`en` / `hi` / `or`), and machine-readable Open Agentic Web manifests.
- **How We Built It**: React 19, TypeScript, Vite (`base: './'`), Tailwind CSS v4, and bundled Three.js (`OrbitControls`, `RoomEnvironment`, `STLExporter`) deployed automatically via GitHub Actions (`.github/workflows/deploy-pages.yml`).
- **Challenges & Next Steps**: Resolved cross-tool peer conflicts and offline/subpath asset loading for GitHub Pages while keeping all pricing, FEA safety factors, and exports honestly labeled as client-side demo estimates.

---

## Yantra-Scan3D IDE Workflow & CAD Export Pack

Inspired by companion project **[Yantra-Scan3D IDE](https://bhuyanamitnishanka-debug.github.io/Yantra-Scan3D-IDE/)**, the **AI CAD Studio** includes client-side **sketch-to-CAD reference overlay** and a multi-format **CAD & 3D Print Export Pack** (zero backend required):

| Format | Output | Notes |
| --- | --- | --- |
| **STL Mesh** | `.stl` (binary) | Direct Three.js geometry export via bundled `STLExporter` |
| **STEP AP214** | `.step` (ISO-10303-21) | `FACETED_BREP` shell with Y-up → Z-up millimeter conversion |
| **FreeCAD Macro** | `.FCMacro` | Editable Python macro encoding shell & bolted flange envelope |
| **CadQuery / TextoCAD** | `.py` | Editable Python script for `cq-editor` or CLI export |
| **OpenSCAD** | `.scad` | Editable parametric source with `$fn`, bore & bolt-circle variables |

- **In-Browser Printability Check**: Computes signed-triangle volume, mm bounding box, estimated PLA/PETG weight (`g`), rough print time, and 250×250×250 mm desktop bed fit (labeled `Est.`).
- **Local Sketch Overlay**: Upload a hand-drawn sketch or blueprint photo right inside the 3D Studio with opacity control — files stay strictly inside your browser.

---

## Madhuchistavidhana & Odisha Dhokra Lost-Wax Casting Module

Inside **Engineering Academy → Investment Casting**, ZephyrMart now includes a structured digital-twin module (`IND-CAST-MADHUCHISTAVIDHANA-001`) uniting traditional Indian metallurgy with interactive WebGL visualization:

- **Interactive Three.js 3D Exploded-to-Assembly Viewer**: Switch between **Odisha Dhokra (Hollow)** (black-soil clay core + armature pins) and **Chola Solid (4:4:1)**, slide layers from Assembled (`0%`) to Exploded (`100%`), toggle `1050°C Pour` thermal glow and wireframe mesh, and inspect all three cutaway refractory clay coats plus reinforcing wire bands.
- **CAD Process Schematic & Bilingual Flow**: Features the `IND-CAST-001-A` 6-stage blueprint diagram, wax/resin formulation comparison, three-tier refractory clay coat table, and English / ଓଡ଼ିଆ arrow-flow engineering essay.
- **Machine-Readable AI/RAG Dataset**: Served directly at [`./data/madhuchistavidhana_cad.json`](./public/data/madhuchistavidhana_cad.json) with one-click download inside the academy lab.

---

## Digital Twins Studio & MCP BOM Logistics Schema v1.0

The dedicated **Digital Twins** workspace adds three browser-native 3D engineering prototypes:

- **Tri-Modal Corridor 3D Walkthrough & BCPPER Masterplan** (`IND-TRI-LOG-2026-A`) — Animated Three.js concept fly-through spanning **BBI Airport → Devi River Waterway (IS 16014 gabion promenade) + Elevated River-Bank Freight Rail + NH/SH Expressway → Astaranga All-Weather Port** (~72 km proposed concept) featuring a frontline 360° rotating glass auto showroom, glass tech towers, solar-roofed warehouses, eco-villas, Day/Night & Wireframe modes, `.webm` `MediaRecorder` clip export, concept render ([`./assets/aistudio/image_859cdcbc.png`](./public/assets/aistudio/image_859cdcbc.png)), isometric blueprint ([`./assets/aistudio/image_ba4350a4.png`](./public/assets/aistudio/image_ba4350a4.png)), 4-tier real-estate zoning table, and conceptual 6-zone CAPEX/revenue table (`₹229.00 Cr` total, `₹57.60 Cr/yr`, `~4.0 yrs`).
- **360° Rotating Glass Auto Showroom** — Interactive 6.0 m motorized rotating glass pavilion concept inspired by NH-16 Zone 06 featuring Solid/Wireframe, **Exploded Chassis & HV Battery Pack**, trim/color customization, INR/USD pricing, simulated trade-in slider, and local dealer inquiry JSON export (*Concept Configurator — No Live Dealer API*).
- **Lost-Wax 3D Twin & MCP BOM Bridge** — Upgraded cutaway viewer with rotating 3D sprite callouts and directional assembly arrows paired with an inspectable **ZephyrMart MCP BOM & Rapid Logistics Schema v1.0** ([`./schemas/zephyrmart_mcp_bom_logistics.schema.json`](./public/schemas/zephyrmart_mcp_bom_logistics.schema.json)), demo payload ([`./data/zephyrmart_mcp_logistics.json`](./public/data/zephyrmart_mcp_logistics.json)), and unified BCPPER knowledge pack ([`./data/zephyrmart_knowledge_pack.json`](./public/data/zephyrmart_knowledge_pack.json)).

> **Honest Prototype Notice**: All corridor routes, financial estimates, auto retail quotes, and rapid drone targets are illustrative concepts only — not surveyed, permitted, government-approved, or connected to any live Amazon MCP, Prime Air, or dealer inventory API.

---

## Open Agentic Web Conformance

All public agentic descriptors are served directly from the site root on GitHub Pages:

| File | Purpose |
| --- | --- |
| `./agent-manifest.json` | MVP Spec v0.3 site manifest (`name: "zephyrmart"`, `front_man: "zephyrmart_assistant"`, `hocon: "zephyrmart.network.json"`) |
| `./zephyrmart.network.json` | Agent network definition using `alibaba/qwen3.8-flash` and the four canonical `website_*` tools |
| `./agent-mcp.json` | MCP `2025-03-26` tool descriptor schema matching real TypeScript enums (`read`, `write`, `irreversible`) |
| `./site-actions.js` | Browser bridge registering `get_catalog_state`, `update_cad_parameters`, `calculate_freight_and_credit`, and `place_b2b_order` via `window.ZephyrBridge` |
| `./bridge/action-bridge.html` | Action bridge page for cross-site Open Agentic Web interoperability |
| `./bridge/bridge-actions.js` | Shared read and origin-allowlisted action declarations |

### Exposed Canonical Actions (`agentTools`)

1. **`get_catalog_state`** (`read`) — Reads the 11-item machinery catalog, active 3D CAD parameters, mass telemetry, cart items, and B2B order status.
2. **`update_cad_parameters`** (`write`) — Updates `machineId`, `materialId`, `diameterMm`, `heightMm`, `thicknessMm`, `quantity`, `wireframe`, `exploded`, `thermalHeatmap`, or `sectionCut` in the 3D viewport.
3. **`calculate_freight_and_credit`** (`read`) — Computes bulk tier pricing, 30/60/90-day MSME credit terms (`instant`, `credit_30`, `credit_60`, `credit_90`), and 6-digit PIN-code heavy-freight quotes (`surface`, `air`).
4. **`place_b2b_order`** (`irreversible`) — Opens ZephyrMart's explicit browser confirmation modal (`OrderConfirmModal`) before recording a local B2B order.

### Quick Verification Guide for Judges

1. **Open the Live App**: Visit [ZephyrMart on GitHub Pages](https://bhuyanamitnishanka-debug.github.io/ZephyrMart-Physical-AI-CAD-Industrial-Supply-Chain-Exchange/).
2. **Test Instant Local Agent Mode (No API Key Required)**: Open **AI Agent Center** or **AI CAD Studio** and run `"Switch to exploded view and set material to Titanium"` or `"Calculate freight to PIN 754202 for 5 units"`.
3. **Test BYOK (Otari / OpenAI-Compatible) Mode**: Click the settings profile button / gear icon to connect an Otari (`https://api.otari.ai/api/v1`, model `alibaba/qwen3.8-flash`) or custom OpenAI-compatible key. Keys stay strictly in browser `localStorage`.
4. **Verify Human-in-the-Loop Confirmation**: Trigger a B2B order via the RFQ cart or agent console (`place_b2b_order`) to verify the confirmation modal blocks execution until explicitly confirmed.
5. **Inspect Public Manifests**: Click `agent-manifest.json`, `zephyrmart.network.json`, `agent-mcp.json`, and `site-actions.js` in the footer to verify valid responses.

---

## Companion Portfolio & Research Ecosystem

Built by **Amit Nishanka Bhuyan** (`@bhuyanamitnishanka-debug`) as part of an open browser-native engineering and Physical-AI portfolio:

| Project | Focus | Links |
| --- | --- | --- |
| **Vasuki-Indicus MotionVerse** | Browser-native 75-joint AI motion capture, YouTube VLC/MX sync, `.BVH`/`.JSON`/WebXR export & LCD framebuffer lab | [Live Demo](https://bhuyanamitnishanka-debug.github.io/Vasuki-Indicus-MotionVerse/) |
| **Industrial B2B Command Center** | Turnkey MSME micro-factory setup & voice-AI multi-channel B2B sales autopilot (PWA) | [Live Demo](https://bhuyanamitnishanka-debug.github.io/Industrial-B2B-Command-Center/) · [Source](https://github.com/bhuyanamitnishanka-debug/Industrial-B2B-Command-Center) |
| **AxiomCAD Demo** | Interactive Planetary Gearbox, Hydro Data Center & 6-DOF Robotic Arm (merged into ZephyrMart) | [Live Demo](https://bhuyanamitnishanka-debug.github.io/AxiomCAD-Demo/) |
| **Yantra-Scan3D IDE** | Sketch-to-CAD workflow & multi-format `.STL`/`.STEP`/FreeCAD/CadQuery/OpenSCAD exports | [Live Demo](https://bhuyanamitnishanka-debug.github.io/Yantra-Scan3D-IDE/) |
| **OCP-TwinGuard-3D** | Browser-native React, TypeScript & Three.js digital-twin verification lab | [Source](https://github.com/bhuyanamitnishanka-debug/OCP-TwinGuard-3D) |
| **NH-16 Twin City Eco Smart Corridor** | Smart corridor planning & infrastructure visualization | [Source](https://github.com/bhuyanamitnishanka-debug/NH-16-Twin-City-Eco-Smart-Corridor) |
| **Silicon Light: The Hardware Evolution Lab** | Interactive hardware architecture & evolution simulator | [Source](https://github.com/bhuyanamitnishanka-debug/Silicon-Light-The-Hardware-Evolution-Lab) |
| **Steam to Train Interactive Engineering Museum** | Interactive historical & mechanical engineering museum | [Source](https://github.com/bhuyanamitnishanka-debug/Steam-to-Train-Interactive-Engineering-Museum) |

---

## Disclaimer

ZephyrMart is an illustrative engineering and supply-chain prototype. 3D CAD geometry, FEA/thermal overlays, pricing tiers, credit terms, and freight estimates are client-side simulations stored in browser `localStorage`; no real financial transactions, certified engineering analyses, or physical shipments are processed. No private source code, server secrets, or API keys are committed to this repository.
