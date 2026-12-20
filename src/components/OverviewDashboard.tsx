import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Box,
  Calculator,
  ChevronRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Layers,
  Send,
  Sparkles,
  Truck,
  Zap,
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
import { CadViewport } from './cad/CadViewport';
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
  onRegisterStlExporter: (fn: (() => void) | null) => void;
}

type CopilotMode = 'design' | 'analyze' | 'optimize' | 'manufacture';

const COPILOT_PROMPTS: Record<CopilotMode, string[]> = {
  design: [
    'Switch to 6-DOF robotic arm',
    'Load Hydro Data Center pod',
    'Toggle exploded assembly view',
    'Enable section cut cutaway',
  ],
  analyze: [
    'Enable thermal heat-map overlay',
    'Switch to CATIA simulation mode',
    'Calculate safety factor & mass',
    'Switch to AutoCAD drafting wireframe',
  ],
  optimize: [
    'Switch material to Titanium Ti-6Al-4V',
    'Switch material to Al 6061-T6',
    'Compare bulk credit & EMI cost',
    'Download STL preview mesh',
  ],
  manufacture: [
    'Open Layout Engineering course',
    'Quote freight to 754202',
    'Export Excel BOM (.csv)',
    'Add 5 units to RFQ cart',
  ],
};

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
  onRegisterStlExporter,
}: OverviewDashboardProps) {
  const [copilotMode, setCopilotMode] = useState<CopilotMode>('design');
  const [promptInput, setPromptInput] = useState('');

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
            Discover, Design, Validate, Source and Manufacture — with AI and CAD.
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

      {/* Row 1: 4 Real-Data KPI Cards (zero fabricated stats) */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateTab('marketplace')}
          className="group bg-white border border-slate-200 hover:border-[#FFC400] rounded-xl p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-[#c99700] border border-amber-100 shrink-0">
              <Box className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-num text-xl font-bold text-[#142238]">{MACHINES.length}</div>
              <div className="text-xs text-slate-500 truncate">Demo Equipment</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#142238] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('cad_studio')}
          className="group bg-white border border-slate-200 hover:border-[#FFC400] rounded-xl p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-[#c99700] border border-amber-100 shrink-0">
              <Layers className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-num text-xl font-bold text-[#142238] truncate">
                {activeMachine.sku.replace('ZM-', '')}
              </div>
              <div className="text-xs text-slate-500 truncate">Active CAD Model</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#142238] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('supply_chain')}
          className="group bg-white border border-slate-200 hover:border-[#FFC400] rounded-xl p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-[#c99700] border border-amber-100 shrink-0">
              <FileText className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-num text-xl font-bold text-[#142238]">
                {rfqUnits + orderCount}
              </div>
              <div className="text-xs text-slate-500 truncate">RFQs &amp; Local Orders</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#142238] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('academy')}
          className="group bg-white border border-slate-200 hover:border-[#FFC400] rounded-xl p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-[#c99700] border border-amber-100 shrink-0">
              <GraduationCap className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-num text-xl font-bold text-[#142238]">{academyPct}%</div>
              <div className="text-xs text-slate-500 truncate">
                Academy ({completedModules}/{totalModules})
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#142238] shrink-0" />
        </button>
      </section>

      {/* Row 2: 65% Current Project Interactive 3D CAD Preview + 35% AI Engineering Assistant */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* 65% CAD Preview Card */}
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Box className="w-4 h-4 text-[#c99700] shrink-0" />
              <h2 className="font-display text-sm font-semibold text-[#142238] truncate">
                Current Project: {activeMachine.name[lang]}
              </h2>
              <span className="hidden sm:inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 whitespace-nowrap">
                Illustrative 3D
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('cad_studio')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#142238] hover:text-[#c99700] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Studio
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 flex-1">
            {/* Vertical mode strip matching mockup */}
            <div className="flex sm:flex-col gap-1.5 sm:w-[76px] shrink-0">
              <button
                type="button"
                onClick={() => onUpdateConfig({ cadMode: 'solidworks', thermalHeatmap: false })}
                className={`flex-1 sm:flex-none flex sm:flex-col items-center justify-center gap-1 px-2 py-2.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  config.cadMode === 'solidworks' && !config.thermalHeatmap
                    ? 'bg-[#FFC400] text-[#142238] border-[#eab308]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Box className="w-4 h-4" />
                CAD
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ cadMode: 'catia', thermalHeatmap: true })}
                className={`flex-1 sm:flex-none flex sm:flex-col items-center justify-center gap-1 px-2 py-2.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  config.thermalHeatmap
                    ? 'bg-[#FFC400] text-[#142238] border-[#eab308]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Activity className="w-4 h-4" />
                Simulate
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ sectionCut: !config.sectionCut })}
                className={`flex-1 sm:flex-none flex sm:flex-col items-center justify-center gap-1 px-2 py-2.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  config.sectionCut
                    ? 'bg-[#FFC400] text-[#142238] border-[#eab308]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Layers className="w-4 h-4" />
                Section
              </button>
              <button
                type="button"
                onClick={() => onExport('csv')}
                className="flex-1 sm:flex-none flex sm:flex-col items-center justify-center gap-1 px-2 py-2.5 rounded-lg text-[11px] font-semibold border bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                BOM
              </button>
            </div>

            {/* Live Graphite 3D CAD Viewport + Key Specs sidebar */}
            <div className="relative flex-1 min-w-0">
              <CadViewport
                config={config}
                machine={activeMachine}
                material={activeMaterial}
                telemetry={telemetry}
                t={tCad}
                heightClass="h-[310px] sm:h-[340px]"
                hideTopSpec
                onToggleWireframe={() => onUpdateConfig({ wireframe: !config.wireframe })}
                onToggleExploded={() => onUpdateConfig({ exploded: !config.exploded })}
                onToggleAutoRotate={() => onUpdateConfig({ autoRotate: !config.autoRotate })}
                onToggleArVr={() => onUpdateConfig({ arVrMode: !config.arVrMode })}
                onToggleHeatmap={() => onUpdateConfig({ thermalHeatmap: !config.thermalHeatmap })}
                onToggleSectionCut={() => onUpdateConfig({ sectionCut: !config.sectionCut })}
                onRegisterStlExporter={onRegisterStlExporter}
              />

              {/* Compact top-left mode label */}
              <div className="pointer-events-none absolute top-3 left-3 rounded-lg bg-[#0e141c]/90 border border-slate-700/75 px-2.5 py-1.5 text-[11px] font-mono-num text-[#FFC400]">
                {config.cadMode === 'autocad'
                  ? 'AutoCAD Drafting'
                  : config.cadMode === 'catia'
                    ? 'CATIA Simulation'
                    : 'SolidWorks 3D'}{' '}
                · {activeMaterial.shortName}
              </div>

              {/* Compact Key Specs overlay (clearly labeled Est.) */}
              <div className="hidden md:block pointer-events-none absolute top-3 right-3 w-44 rounded-lg bg-[#0e141c]/90 border border-slate-700/75 p-2.5 text-[11px]">
                <div className="font-semibold text-white pb-1 mb-1.5 border-b border-slate-700/70 flex items-center justify-between">
                  <span>Key Specs</span>
                  <span className="text-[9px] text-[#FFC400] font-mono-num">EST.</span>
                </div>
                <div className="space-y-1 font-mono-num text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mass</span>
                    <span>{telemetry.netMassKg} kg</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Ø / W</span>
                    <span>{config.diameterMm} mm</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">H / L</span>
                    <span>{config.heightMm} mm</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">SF (Est.)</span>
                    <span className="text-emerald-300">{telemetry.safetyFactor}×</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 35% AI Engineering Assistant */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-4 flex flex-col">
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

          <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 mb-3">
            {(
              [
                ['design', 'Design'],
                ['analyze', 'Analyze'],
                ['optimize', 'Optimize'],
                ['manufacture', 'Make'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setCopilotMode(mode)}
                className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  copilotMode === mode
                    ? 'bg-[#FFC400] text-[#142238]'
                    : 'text-slate-600 hover:text-[#142238]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700 leading-relaxed mb-3 line-clamp-3">
            {lastAssistantReply}
          </div>

          <div className="space-y-1.5 mb-3 flex-1">
            {COPILOT_PROMPTS[copilotMode].map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={agentBusy}
                onClick={() => onSendAiPrompt(prompt)}
                className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 bg-white hover:border-[#FFC400] hover:bg-amber-50/40 text-xs font-medium text-[#142238] transition-colors cursor-pointer disabled:opacity-50"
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

      {/* Row 3: 65% Featured Marketplace (3 cards) + 35% Quick Actions (2x3 grid) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-[#142238]">
              Featured from Marketplace
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('marketplace')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#142238] hover:text-[#c99700] cursor-pointer whitespace-nowrap"
            >
              View All ({MACHINES.length})
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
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
        </div>

        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-3.5">
          <h2 className="font-display text-sm font-semibold text-[#142238] flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-[#c99700]" />
            Quick Actions
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onExport('csv')}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-[#FFC400] hover:bg-amber-50/40 p-3.5 text-center transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-5 h-5 text-[#c99700]" />
              <span className="text-xs font-semibold text-[#142238]">Generate BOM</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('cad_studio')}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-[#FFC400] hover:bg-amber-50/40 p-3.5 text-center transition-colors cursor-pointer"
            >
              <Calculator className="w-5 h-5 text-[#c99700]" />
              <span className="text-xs font-semibold text-[#142238]">Estimate Cost</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAdd(activeMachine)}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-[#FFC400] hover:bg-amber-50/40 p-3.5 text-center transition-colors cursor-pointer"
            >
              <FileText className="w-5 h-5 text-[#c99700]" />
              <span className="text-xs font-semibold text-[#142238]">Create RFQ</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('supply_chain')}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-[#FFC400] hover:bg-amber-50/40 p-3.5 text-center transition-colors cursor-pointer"
            >
              <Truck className="w-5 h-5 text-[#c99700]" />
              <span className="text-xs font-semibold text-[#142238]">Track Shipment</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('academy')}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-[#FFC400] hover:bg-amber-50/40 p-3.5 text-center transition-colors cursor-pointer"
            >
              <GraduationCap className="w-5 h-5 text-[#c99700]" />
              <span className="text-xs font-semibold text-[#142238]">Continue Course</span>
            </button>
            <button
              type="button"
              onClick={onExportStl}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-[#FFC400] hover:bg-amber-50/40 p-3.5 text-center transition-colors cursor-pointer"
            >
              <Download className="w-5 h-5 text-[#c99700]" />
              <span className="text-xs font-semibold text-[#142238]">Export STL</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
