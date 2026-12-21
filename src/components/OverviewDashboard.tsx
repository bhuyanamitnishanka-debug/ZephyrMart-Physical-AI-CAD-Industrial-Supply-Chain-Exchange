import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Box,
  Calculator,
  Car,
  ChevronDown,
  ChevronRight,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Flame,
  GraduationCap,
  Layers,
  ListChecks,
  Maximize2,
  Route,
  Send,
  Sparkles,
  Truck,
} from 'lucide-react';
import {
  CadConfig,
  Language,
  MachineId,
  MachineSpec,
  MaterialSpec,
  TelemetrySnapshot,
  WorkspaceTab,
} from '../types/zephyr';
import { MACHINES } from '../data/catalog';
import { Translations } from '../data/i18n';
import { CadExportFormat } from '../lib/cadExporters';
import { CadViewport, CadViewportApi } from './cad/CadViewport';
import { CatalogCard } from './CatalogCard';
import heroBannerImg from '../assets/images/zephyr_hero_seamless_1797868588091.jpg';

interface OverviewDashboardProps {
  config: CadConfig;
  activeMachine: MachineSpec;
  activeMaterial: MaterialSpec;
  telemetry: TelemetrySnapshot;
  lang: Language;
  tCad: Translations['cad'];
  tCatalog: Translations['catalog'];
  rfqUnits: number;
  orderCount: number;
  completedModules: number;
  totalModules: number;
  agentBusy: boolean;
  lastAssistantReply: string;
  onUpdateConfig: (patch: Partial<CadConfig>) => void;
  onSelectMachine: (id: MachineId) => void;
  onQuickAdd: (machine: MachineSpec) => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onSendAiPrompt: (prompt: string) => void;
  onExport: (format: 'doc' | 'csv' | 'txt') => void;
  onExportStl: () => void;
  onExportCadFormat: (format: CadExportFormat) => void;
  onRegisterStlExporter: (fn: (() => void) | null) => void;
  onRegisterCadApi: (api: CadViewportApi | null) => void;
}

const SUGGESTED_PROMPTS = [
  'Optimize this design for lower weight?',
  'Run structural & thermal simulation',
  'Suggest alternative materials',
  'Prepare manufacturing RFQ',
];

export function OverviewDashboard({
  config,
  activeMachine,
  activeMaterial,
  telemetry,
  lang,
  tCad,
  tCatalog,
  rfqUnits,
  orderCount,
  completedModules,
  totalModules,
  agentBusy,
  lastAssistantReply,
  onUpdateConfig,
  onSelectMachine,
  onQuickAdd,
  onNavigateTab,
  onSendAiPrompt,
  onExport,
  onExportStl,
  onExportCadFormat,
  onRegisterStlExporter,
  onRegisterCadApi,
}: OverviewDashboardProps) {
  const [promptInput, setPromptInput] = useState('');
  const [exportOpen, setExportOpen] = useState(false);

  const academyPct = totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;
  const featuredMachines: MachineSpec[] = [
    MACHINES.find((m) => m.id === 'turbojet') ?? MACHINES[0],
    MACHINES.find((m) => m.id === 'hydro_dc') ?? MACHINES[1],
    MACHINES.find((m) => m.id === 'robot_arm') ?? MACHINES[2],
  ];

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = promptInput.trim();
    if (!cleaned) return;
    onSendAiPrompt(cleaned);
    setPromptInput('');
  };

  return (
    <div className="space-y-6">
      {/* Panoramic Industrial Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-[#f8fafc] min-h-[156px] flex items-center">
        <img
          src={heroBannerImg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-right-bottom pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#f8fafc] via-[#f8fafc]/92 to-[#f8fafc]/20 sm:via-[#f8fafc]/80 sm:to-transparent pointer-events-none"
        />
        <div className="relative z-10 w-full px-6 py-6 sm:px-8 sm:py-7 flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-slate-600 mb-1.5">
              Industrial CAD Exchange <span aria-hidden="true">·</span> Physical-AI Prototypes <span aria-hidden="true">·</span> Open Agentic Web
            </p>
            <h1 className="font-display text-2xl sm:text-[32px] font-extrabold tracking-tight text-[#142238] leading-tight">
              Welcome to Zephyr<span className="text-[#c99700]">Mart</span>
            </h1>
            <p className="mt-1.5 text-sm text-slate-700">
              Design, validate, source, and inspect industrial engineering models directly in the browser.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigateTab('cad_studio')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#142238] hover:bg-[#1e3354] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors cursor-pointer"
            >
              <Box className="w-3.5 h-3.5 text-[#FFC400]" />
              Launch CAD Studio
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('digital_twins')}
              className="inline-flex items-center gap-2 rounded-lg bg-white/95 hover:bg-white border border-slate-300 px-4 py-2.5 text-xs font-semibold text-[#142238] transition-colors cursor-pointer"
            >
              <Route className="w-3.5 h-3.5 text-[#c99700]" />
              Explore Digital Twins
            </button>
          </div>
        </div>
      </section>

      {/* Row 1: 4 Real-Data KPI Summary Tiles */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateTab('marketplace')}
          className="group bg-white border border-slate-200 hover:border-[#FFC400] rounded-xl p-4 flex items-center justify-between gap-3 text-left transition-all hover:shadow-sm cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-[#9a7200] shrink-0">
              <Box className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-num text-xl font-semibold text-[#142238] leading-none">
                {MACHINES.length}
              </div>
              <div className="text-xs text-slate-600 mt-1 truncate">Demo equipment</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#142238] transition-transform group-hover:translate-x-0.5 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('cad_studio')}
          className="group bg-white border border-slate-200 hover:border-[#FFC400] rounded-xl p-4 flex items-center justify-between gap-3 text-left transition-all hover:shadow-sm cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-700 shrink-0">
              <Layers className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-num text-xl font-semibold text-[#142238] leading-none truncate">
                {activeMachine.sku.replace('ZM-', '')}
              </div>
              <div className="text-xs text-slate-600 mt-1 truncate">Active CAD model</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#142238] transition-transform group-hover:translate-x-0.5 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('supply_chain')}
          className="group bg-white border border-slate-200 hover:border-[#FFC400] rounded-xl p-4 flex items-center justify-between gap-3 text-left transition-all hover:shadow-sm cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-50 text-rose-700 shrink-0">
              <FileText className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-num text-xl font-semibold text-[#142238] leading-none">
                {rfqUnits + orderCount}
              </div>
              <div className="text-xs text-slate-600 mt-1 truncate">RFQs and orders</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#142238] transition-transform group-hover:translate-x-0.5 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('academy')}
          className="group bg-white border border-slate-200 hover:border-[#FFC400] rounded-xl p-4 flex items-center justify-between gap-3 text-left transition-all hover:shadow-sm cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 shrink-0">
              <GraduationCap className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-num text-xl font-semibold text-[#142238] leading-none">
                {academyPct}%
              </div>
              <div className="text-xs text-slate-600 mt-1 truncate">
                Academy ({completedModules}/{totalModules})
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#142238] transition-transform group-hover:translate-x-0.5 shrink-0" />
        </button>
      </section>

      {/* Row 2: Dark-Slate Hero Current Project Showcase (8 cols) + AI Engineering Assistant (4 cols) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8 bg-[#142238] text-white rounded-2xl p-5 sm:p-6 flex flex-col gap-5 shadow-md">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch flex-1">
            {/* Left Specs Summary Column */}
            <div className="md:col-span-5 flex flex-col justify-between gap-4">
              <div>
                <p className="text-[11px] font-medium text-[#FFC400] tracking-wide mb-1.5">
                  Current project <span aria-hidden="true" className="text-slate-500">·</span> <span className="text-slate-300">Illustrative 3D</span>
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug text-white">
                  {activeMachine.name[lang]}
                </h2>
                <p className="text-xs text-slate-300 mt-1.5">
                  Interactive CAD, material swap, section cut, and STL export.
                </p>
              </div>

              <dl className="divide-y divide-white/10 text-xs font-mono-num">
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-300 font-sans">Mass (est.)</dt>
                  <dd className="text-white font-semibold">{telemetry.netMassKg} kg</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-300 font-sans">Diameter / Width</dt>
                  <dd className="text-white font-semibold">{config.diameterMm} mm</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-300 font-sans">Height / Length</dt>
                  <dd className="text-white font-semibold">{config.heightMm} mm</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-300 font-sans">Material</dt>
                  <dd className="text-[#FFC400] font-semibold">{activeMaterial.shortName}</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-300 font-sans">Safety factor (est.)</dt>
                  <dd className="text-emerald-300 font-semibold">{telemetry.safetyFactor}×</dd>
                </div>
              </dl>
            </div>

            {/* Right Interactive 3D CAD Viewport */}
            <div className="md:col-span-7 relative min-w-0">
              <CadViewport
                config={config}
                machine={activeMachine}
                material={activeMaterial}
                telemetry={telemetry}
                t={tCad}
                heightClass="h-[268px] md:h-[300px]"
                hideTopSpec
                onToggleWireframe={() => onUpdateConfig({ wireframe: !config.wireframe })}
                onToggleExploded={() => onUpdateConfig({ exploded: !config.exploded })}
                onToggleAutoRotate={() => onUpdateConfig({ autoRotate: !config.autoRotate })}
                onToggleArVr={() => onUpdateConfig({ arVrMode: !config.arVrMode })}
                onToggleHeatmap={() => onUpdateConfig({ thermalHeatmap: !config.thermalHeatmap })}
                onToggleSectionCut={() => onUpdateConfig({ sectionCut: !config.sectionCut })}
                onRegisterStlExporter={onRegisterStlExporter}
                onRegisterCadApi={onRegisterCadApi}
              />

              <button
                type="button"
                onClick={() => onNavigateTab('cad_studio')}
                className="absolute top-2.5 right-2.5 p-2 rounded-lg bg-[#0e141c]/90 border border-slate-700/80 text-slate-200 hover:text-[#FFC400] cursor-pointer"
                title="Expand in full AI CAD Studio"
                aria-label="Expand in AI CAD Studio"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Bottom 4-Action Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 border-t border-white/10">
            <button
              type="button"
              onClick={() => onNavigateTab('cad_studio')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FFC400] hover:bg-[#eab308] text-[#142238] px-4 py-2.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Box className="w-3.5 h-3.5" />
              Open CAD Studio
            </button>
            <button
              type="button"
              onClick={() => onUpdateConfig({ cadMode: 'catia', thermalHeatmap: !config.thermalHeatmap })}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                config.thermalHeatmap
                  ? 'border-[#FFC400] bg-[#FFC400]/15 text-[#FFC400]'
                  : 'border-white/20 bg-white/5 hover:bg-white/10 text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              Simulate
            </button>
            <button
              type="button"
              onClick={() => onExport('csv')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-white px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <ListChecks className="w-3.5 h-3.5" />
              Generate BOM
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setExportOpen((v) => !v)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-white px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export
                <ChevronDown className="w-3 h-3" />
              </button>
              {exportOpen && (
                <div
                  className="absolute bottom-full right-0 mb-2 w-56 rounded-xl bg-white border border-slate-200 shadow-xl z-30 py-1.5 text-xs text-[#142238]"
                  onMouseLeave={() => setExportOpen(false)}
                >
                  <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-500">
                    CAD Export Pack (Est.)
                  </div>
                  {(
                    [
                      ['stl', 'STL Preview', '.stl'],
                      ['step', 'STEP AP214', '.step'],
                      ['fcmacro', 'FreeCAD Macro', '.FCMacro'],
                      ['cadquery', 'CadQuery Script', '.py'],
                      ['openscad', 'OpenSCAD Source', '.scad'],
                    ] as Array<[CadExportFormat, string, string]>
                  ).map(([fmt, label, ext]) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => {
                        setExportOpen(false);
                        if (fmt === 'stl') onExportStl();
                        else onExportCadFormat(fmt);
                      }}
                      className="w-full px-3 py-2 hover:bg-amber-50 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FileCode2 className="w-3.5 h-3.5 text-[#c99700]" />
                        {label}
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-500">{ext}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* AI Engineering Assistant */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-[15px] font-bold text-[#142238] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#c99700]" />
              AI Engineering Assistant
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('ai_agents')}
              className="text-xs font-semibold text-slate-500 hover:text-[#142238] cursor-pointer whitespace-nowrap"
            >
              Open Center →
            </button>
          </div>

          <div className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs text-slate-700 leading-relaxed mb-3.5 line-clamp-3">
            {lastAssistantReply}
          </div>

          <div className="space-y-2 mb-4 flex-1">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={agentBusy}
                onClick={() => onSendAiPrompt(prompt)}
                className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-[#FFC400] hover:bg-amber-50/40 text-xs font-medium text-[#142238] transition-colors cursor-pointer disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handlePromptSubmit} className="flex gap-2 mt-auto">
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="Ask to edit CAD, material, or RFQ..."
              className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-[#142238] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FFC400] focus:bg-white"
            />
            <button
              type="submit"
              disabled={agentBusy}
              className="inline-flex items-center justify-center rounded-lg bg-[#FFC400] hover:bg-[#eab308] text-[#142238] px-3.5 py-2 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              aria-label="Send prompt"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </section>

      {/* Row 3: Digital Twins & Physical-AI Spotlight (surfaces new flagship prototypes on home screen) */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#142238]">
              Digital Twins &amp; Infrastructure Concepts
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Interactive WebGL walkthroughs and structured JSON schemas built for the open browser.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('digital_twins')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#142238] hover:text-[#c99700] cursor-pointer whitespace-nowrap"
          >
            Open Digital Twins Studio
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigateTab('digital_twins')}
            className="group rounded-xl border border-slate-200 bg-white hover:border-[#FFC400] overflow-hidden text-left transition-all hover:shadow-md cursor-pointer flex flex-col"
          >
            <div className="relative aspect-[16/9] w-full bg-[#0c1424] overflow-hidden">
              <img
                src="./assets/aistudio/image_859cdcbc.png"
                alt="BCPPER Tri-Modal Logistics Corridor concept render showing Devi River barge, frontline 360-degree glass auto showroom, rail viaduct, expressway, tech towers, and solar warehouses"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0c1424]/75 via-transparent to-transparent" />
              <span className="absolute left-3 bottom-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
                <Route className="w-3.5 h-3.5 text-[#FFC400]" />
                3D Fly-Through &amp; WebM Export
              </span>
            </div>
            <div className="p-4 flex-1 flex flex-col">
              <p className="text-[11px] text-slate-500">Proposed concept · ~72 km corridor</p>
              <h3 className="font-display text-sm font-bold text-[#142238] mt-1">
                Tri-Modal Logistics Corridor
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                BBI Airport, Devi River waterway, freight rail, and Astaranga Port with a 6-zone CAPEX estimate.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('digital_twins')}
            className="group rounded-xl border border-slate-200 bg-white hover:border-[#FFC400] overflow-hidden text-left transition-all hover:shadow-md cursor-pointer flex flex-col"
          >
            <div className="relative aspect-[16/9] w-full bg-gradient-to-br from-[#0f172a] via-[#142238] to-[#1f3354] flex items-center justify-center overflow-hidden">
              <div className="relative flex flex-col items-center justify-center text-white">
                <div className="h-24 w-24 rounded-full border-2 border-[#FFC400]/70 bg-sky-300/10 flex items-center justify-center transition-transform duration-500 group-hover:rotate-12">
                  <Car className="w-10 h-10 text-[#FFC400]" />
                </div>
                <span className="mt-2 font-mono-num text-[11px] text-slate-200">
                  6.0 m Motorized Glass Pavilion
                </span>
              </div>
            </div>
            <div className="p-4 flex-1 flex flex-col">
              <p className="text-[11px] text-slate-500">Concept configurator · No live dealer API</p>
              <h3 className="font-display text-sm font-bold text-[#142238] mt-1">
                360° Rotating Auto Showroom
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Switch EV/Hybrid trims, paint finishes, exploded chassis views, trade-in offsets, and inquiry JSON.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('digital_twins')}
            className="group rounded-xl border border-slate-200 bg-white hover:border-[#FFC400] overflow-hidden text-left transition-all hover:shadow-md cursor-pointer flex flex-col"
          >
            <div className="relative aspect-[16/9] w-full bg-[#0c1424] overflow-hidden">
              <img
                src="./assets/aistudio/image_4dd3c6b1.png"
                alt="Madhuchistavidhana and Odisha Dhokra lost-wax investment casting blueprint"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0c1424]/75 via-transparent to-transparent" />
              <span className="absolute left-3 bottom-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
                <Flame className="w-3.5 h-3.5 text-[#FFC400]" />
                3D Callouts &amp; MCP BOM Schema
              </span>
            </div>
            <div className="p-4 flex-1 flex flex-col">
              <p className="text-[11px] text-slate-500">Demo schema v1.0 · Buyer approval gate</p>
              <h3 className="font-display text-sm font-bold text-[#142238] mt-1">
                Lost-Wax Twin &amp; MCP BOM Bridge
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Exploded-to-assembly metallurgy twin linked to weight-based routing tiers and RFQ CSV export.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Row 4: Featured in Marketplace */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[#142238]">
            Featured in Marketplace
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('marketplace')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#142238] hover:text-[#c99700] cursor-pointer whitespace-nowrap"
          >
            Explore all {MACHINES.length} models
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {featuredMachines.map((m) => (
            <CatalogCard
              key={m.id}
              machine={m}
              lang={lang}
              compact
              isSelected={config.machineId === m.id}
              t={tCatalog}
              onInspect={(target) => {
                onSelectMachine(target.id);
                onNavigateTab('cad_studio');
              }}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      </section>

      {/* Row 5: Horizontal 5-Step Engineering Workflow Strip */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5">
        <h2 className="font-display text-[15px] font-bold text-[#142238]">
          Quick Actions — Engineering Workflow
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {[
            { label: 'Generate BOM', icon: FileSpreadsheet, action: () => onExport('csv') },
            { label: 'Estimate Cost', icon: Calculator, action: () => onNavigateTab('cad_studio') },
            { label: 'Create RFQ', icon: FileText, action: () => onQuickAdd(activeMachine) },
            { label: 'Track Shipment', icon: Truck, action: () => onNavigateTab('supply_chain') },
            { label: 'Continue Course', icon: GraduationCap, action: () => onNavigateTab('academy') },
          ].map((step, idx, arr) => {
            const Icon = step.icon;
            return (
              <div key={step.label} className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={step.action}
                  className="flex-1 h-full flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:border-[#FFC400] hover:bg-amber-50/40 px-3 py-3.5 text-center transition-colors cursor-pointer"
                >
                  <Icon className="w-5 h-5 text-[#142238]" />
                  <span className="text-xs font-semibold text-[#142238] leading-snug">
                    {step.label}
                  </span>
                </button>
                {idx < arr.length - 1 && (
                  <ChevronRight className="hidden lg:block w-4 h-4 text-slate-300 shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
