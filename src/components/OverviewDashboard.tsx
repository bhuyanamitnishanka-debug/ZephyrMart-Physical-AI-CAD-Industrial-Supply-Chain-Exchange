import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Box,
  Calculator,
  ChevronDown,
  ChevronRight,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Layers,
  ListChecks,
  Maximize2,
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
    <div className="space-y-5">
      {/* Welcome Hero Banner */}
      <section className="hero-banner-bg rounded-xl border border-slate-200 px-5 py-4 sm:px-6 sm:py-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#142238]">
            Welcome to Zephyr<span className="text-[#c99700]">Mart</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Design · Validate · Source · Manufacture — all in one platform.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-600">
          <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200">
            Demo &amp; Illustrative Catalog
          </span>
          <button
            type="button"
            onClick={() => onNavigateTab('cad_studio')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#142238] hover:bg-[#1e3354] px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Box className="w-3.5 h-3.5 text-[#FFC400]" />
            Launch CAD Studio
          </button>
        </div>
      </section>

      {/* Row 1: 4 Real-Data KPI Cards with subtle tinted badges (zero fabricated stats) */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateTab('marketplace')}
          className="group bg-[#FFFBF0] border border-amber-200/70 hover:border-[#FFC400] rounded-xl p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-[#9a7200] shrink-0">
              <Box className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-num text-xl font-bold text-[#142238]">{MACHINES.length}</div>
              <div className="text-xs text-slate-600 truncate">Demo Equipment</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#142238] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('cad_studio')}
          className="group bg-[#F3F8FE] border border-sky-200/70 hover:border-sky-400 rounded-xl p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700 shrink-0">
              <Layers className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-num text-xl font-bold text-[#142238] truncate">
                {activeMachine.sku.replace('ZM-', '')}
              </div>
              <div className="text-xs text-slate-600 truncate">Active CAD Model</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#142238] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('supply_chain')}
          className="group bg-[#FEF5F6] border border-rose-200/70 hover:border-rose-400 rounded-xl p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-rose-700 shrink-0">
              <FileText className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-num text-xl font-bold text-[#142238]">
                {rfqUnits + orderCount}
              </div>
              <div className="text-xs text-slate-600 truncate">RFQs &amp; Local Orders</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#142238] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('academy')}
          className="group bg-[#F2FBF5] border border-emerald-200/70 hover:border-emerald-400 rounded-xl p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
              <GraduationCap className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-num text-xl font-bold text-[#142238]">{academyPct}%</div>
              <div className="text-xs text-slate-600 truncate">
                Academy ({completedModules}/{totalModules})
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#142238] shrink-0" />
        </button>
      </section>

      {/* Row 2: Hero Dark-Slate Current Project Showcase (65%) + AI Engineering Assistant (35%) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Dark-Slate Hero Current Project Card */}
        <div className="xl:col-span-8 bg-[#142238] text-white border border-[#1f314d] rounded-2xl p-4 sm:p-5 flex flex-col gap-4 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch flex-1">
            {/* Left Specs Summary Column */}
            <div className="md:col-span-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="inline-block rounded-md bg-[#FFC400] px-2.5 py-0.5 text-[11px] font-bold text-[#142238]">
                    Current Project
                  </span>
                  <span className="text-[10px] font-mono-num text-slate-300">Illustrative 3D</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold leading-tight text-white">
                  {activeMachine.name[lang]}
                </h2>
                <p className="text-xs text-slate-300 mt-1">CAD · Customize · Simulate</p>
              </div>

              <dl className="space-y-2 text-xs font-mono-num pt-2 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-400 font-sans">Mass (est.)</dt>
                  <dd className="text-white font-semibold">{telemetry.netMassKg} kg</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-400 font-sans">Ø / Width</dt>
                  <dd className="text-white font-semibold">{config.diameterMm} mm</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-400 font-sans">Height / Length</dt>
                  <dd className="text-white font-semibold">{config.heightMm} mm</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-400 font-sans">Material</dt>
                  <dd className="text-[#FFC400] font-semibold">{activeMaterial.shortName}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-400 font-sans">Safety Factor (est.)</dt>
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
                heightClass="h-[260px] md:h-[290px]"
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
                className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-[#0e141c]/90 border border-slate-700/80 text-slate-200 hover:text-[#FFC400] cursor-pointer"
                title="Expand in full AI CAD Studio"
                aria-label="Expand in AI CAD Studio"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Bottom 4-Action Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigateTab('cad_studio')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FFC400] hover:bg-[#eab308] text-[#142238] px-3 py-2.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Box className="w-3.5 h-3.5" />
              Open in CAD Studio
            </button>
            <button
              type="button"
              onClick={() => onUpdateConfig({ cadMode: 'catia', thermalHeatmap: !config.thermalHeatmap })}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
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
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-white px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <ListChecks className="w-3.5 h-3.5" />
              Generate BOM
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setExportOpen((v) => !v)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-white px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export
                <ChevronDown className="w-3 h-3" />
              </button>
              {exportOpen && (
                <div
                  className="absolute bottom-full right-0 mb-1.5 w-56 rounded-xl bg-white border border-slate-200 shadow-xl z-30 py-1.5 text-xs text-[#142238]"
                  onMouseLeave={() => setExportOpen(false)}
                >
                  <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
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
                      className="w-full px-3 py-1.5 hover:bg-amber-50 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FileCode2 className="w-3.5 h-3.5 text-[#c99700]" />
                        {label}
                      </span>
                      <span className="font-mono-num text-[10px] text-slate-500">{ext}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 35% AI Engineering Assistant */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-sm font-semibold text-[#142238] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#c99700]" />
              AI Engineering Assistant
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('ai_agents')}
              className="text-[11px] font-semibold text-slate-500 hover:text-[#142238] cursor-pointer whitespace-nowrap"
            >
              Full Center →
            </button>
          </div>

          <div className="rounded-xl bg-sky-50 border border-sky-100 px-3.5 py-2.5 text-xs text-[#142238] leading-relaxed mb-3 line-clamp-3">
            {lastAssistantReply}
          </div>

          <div className="space-y-2 mb-3 flex-1">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={agentBusy}
                onClick={() => onSendAiPrompt(prompt)}
                className="w-full text-left px-3 py-2.5 rounded-lg border border-slate-200 bg-white hover:border-[#FFC400] hover:bg-amber-50/40 text-xs font-medium text-[#142238] transition-colors cursor-pointer disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handlePromptSubmit} className="flex gap-1.5 mt-auto">
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="Type an engineering request..."
              className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-[#142238] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FFC400] focus:bg-white"
            />
            <button
              type="submit"
              disabled={agentBusy}
              className="inline-flex items-center justify-center rounded-lg bg-[#FFC400] hover:bg-[#eab308] text-[#142238] px-3 py-2 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              aria-label="Send prompt"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </section>

      {/* Row 3: Featured in Marketplace (3 cards) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-[#142238]">
            Featured in Marketplace
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('marketplace')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#142238] hover:text-[#c99700] cursor-pointer whitespace-nowrap"
          >
            Explore Marketplace ({MACHINES.length})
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

      {/* Row 4: Horizontal 5-Step Engineering Workflow Strip */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
        <h2 className="font-display text-sm font-semibold text-[#142238]">
          Quick Actions — Your Engineering Workflow
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {[
            { label: 'Generate BOM', icon: FileSpreadsheet, action: () => onExport('csv') },
            { label: 'Estimate Manufacturing Cost', icon: Calculator, action: () => onNavigateTab('cad_studio') },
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
                  className="flex-1 h-full flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-[#FFC400] hover:bg-amber-50/40 px-3 py-3 text-center transition-colors cursor-pointer"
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
