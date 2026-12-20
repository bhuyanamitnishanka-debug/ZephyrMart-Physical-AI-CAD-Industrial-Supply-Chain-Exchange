import { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  FileCode2,
  FileSpreadsheet,
  Flame,
  FolderTree,
  Glasses,
  ImagePlus,
  Layers,
  Mic,
  MicOff,
  Printer,
  Scissors,
  Send,
  ShoppingCart,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AgentMessage,
  CadConfig,
  FreightQuote,
  Language,
  MachineId,
  MachineSpec,
  MaterialId,
  MaterialSpec,
  TelemetrySnapshot,
} from '../types/zephyr';
import { MACHINES, MATERIALS } from '../data/catalog';
import { Translations } from '../data/i18n';
import { formatInr, formatUsd } from '../lib/engineering';
import { CadViewport, CadViewportApi } from './cad/CadViewport';
import { CadExportFormat, PrintabilityMetrics } from '../lib/cadExporters';

interface CadStudioWorkspaceProps {
  config: CadConfig;
  machine: MachineSpec;
  material: MaterialSpec;
  telemetry: TelemetrySnapshot;
  freight: FreightQuote;
  lang: Language;
  tCad: Translations['cad'];
  tFin: Translations['finance'];
  messages: AgentMessage[];
  agentBusy: boolean;
  listening: boolean;
  onSelectMachine: (id: MachineId) => void;
  onUpdateConfig: (patch: Partial<CadConfig>) => void;
  onAddConfiguredToCart: () => void;
  onSendPrompt: (text: string) => void;
  onToggleVoice: () => void;
  onExportBom: (format: 'doc' | 'csv' | 'txt') => void;
  onExportStl: () => void;
  onExportCadFormat: (format: CadExportFormat) => void;
  onGetPrintability: () => PrintabilityMetrics | null;
  onRegisterStlExporter: (fn: (() => void) | null) => void;
  onRegisterCadApi: (api: CadViewportApi | null) => void;
}

const ASSEMBLY_TREE: Record<MachineId, string[]> = {
  turbojet: ['Outer Inconel Casing', 'Front Mounting Flange', 'Intake Shroud', '16-Blade Compressor Rotor', 'Exhaust Nozzle & Cone', 'Fuel Line & Cradle'],
  bess: ['Steel Cabinet Frame', '6× LiFePO4 Drawer Modules', 'C110 Copper Busbar Stack', 'BMS Telemetry Visor'],
  spindle: ['Stator Housing', 'Radial Cooling Fins', 'Front Mounting Collar', 'ER32 Collet & End Mill', 'Rear Encoder Cap'],
  press: ['Extruded C-Frame Spine', 'Welded Skid Base', 'Machined Worktable', 'Hydraulic Ram & Die', 'Gauge & High-Pressure Hose'],
  gearbox: ['Flanged Ring Housing', 'Mounting Foot', 'Sun Gear (12T)', '3× Planetary Gears', 'Output Drive Shaft'],
  pump: ['Base Skid Frame', '5-Stage Volute Stack', 'Inlet & Outlet Flanges', 'Finned Motor Housing', 'Flexible Drive Coupling'],
  furnace: ['Heavy Skid Base', 'IGBT Control Cabinet', 'Refractory Crucible', 'Heated Billet Core', '6-Turn Copper Coil'],
  turbine_blade: ['3-Tooth Fir-Tree Root', 'Platform Shroud', 'Twisted NACA Airfoil', 'Ceramic Cooling Channels', 'Tip Shroud Cap'],
  hydro_dc: ['Submerged Foundation Pad', 'Modular Container Shell', '4× Liquid-Cooled Server Racks', 'Cold & Hot Hydro Headers', 'Pressurized Hydro Drum'],
  robot_arm: ['Bolted Pedestal Base', 'Axis-1 Rotary Turret', 'Axis-2 Lower Boom', 'Axis-3/5 Forearm & Wrist', 'Axis-6 Parallel Gripper'],
  custom: ['Bolted Mounting Flange', 'Central Structural Boss', '6× Gusset Ribs', 'Upper Seal Collar'],
};

export function CadStudioWorkspace({
  config,
  machine,
  material,
  telemetry,
  freight,
  lang,
  tCad,
  tFin,
  messages,
  agentBusy,
  listening,
  onSelectMachine,
  onUpdateConfig,
  onAddConfiguredToCart,
  onSendPrompt,
  onToggleVoice,
  onExportBom,
  onExportStl,
  onExportCadFormat,
  onGetPrintability,
  onRegisterStlExporter,
  onRegisterCadApi,
}: CadStudioWorkspaceProps) {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [printStats, setPrintStats] = useState<PrintabilityMetrics | null>(null);
  const [sketchUrl, setSketchUrl] = useState<string | null>(null);
  const [sketchOpacity, setSketchOpacity] = useState(0.45);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [prompt, setPrompt] = useState('');

  const handleSketchUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (sketchUrl) URL.revokeObjectURL(sketchUrl);
    setSketchUrl(URL.createObjectURL(file));
    e.target.value = '';
  };

  const handleClearSketch = () => {
    if (sketchUrl) URL.revokeObjectURL(sketchUrl);
    setSketchUrl(null);
  };

  const handleRefreshPrintability = () => {
    const metrics = onGetPrintability();
    setPrintStats(metrics);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (!cleaned) return;
    onSendPrompt(cleaned);
    setPrompt('');
  };

  const partsList = ASSEMBLY_TREE[config.machineId] ?? ASSEMBLY_TREE.custom;
  const recentMessages = messages.slice(-3);

  return (
    <div className="space-y-4">
      {/* Studio CAD Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['autocad', 'AutoCAD Drafting'],
              ['solidworks', 'SolidWorks 3D'],
              ['catia', 'CATIA Simulation'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() =>
                onUpdateConfig({
                  cadMode: mode,
                  wireframe: mode === 'autocad',
                  thermalHeatmap: mode === 'catia' ? true : config.thermalHeatmap,
                })
              }
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.cadMode === mode
                  ? 'bg-[#142238] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}

          <span className="hidden sm:inline-block h-5 w-px bg-slate-200 mx-1" aria-hidden="true" />

          <button
            type="button"
            onClick={() => onUpdateConfig({ exploded: !config.exploded })}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              config.exploded ? 'bg-[#FFC400] text-[#142238]' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Assembly
          </button>
          <button
            type="button"
            onClick={() => onUpdateConfig({ sectionCut: !config.sectionCut })}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              config.sectionCut ? 'bg-[#FFC400] text-[#142238]' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            Section Cut
          </button>
          <button
            type="button"
            onClick={() => onUpdateConfig({ thermalHeatmap: !config.thermalHeatmap })}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              config.thermalHeatmap ? 'bg-[#FFC400] text-[#142238]' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Thermal
          </button>
          <button
            type="button"
            onClick={() => onUpdateConfig({ arVrMode: !config.arVrMode })}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              config.arVrMode ? 'bg-[#FFC400] text-[#142238]' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Glasses className="w-3.5 h-3.5" />
            AR/VR
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleSketchUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-[#142238] whitespace-nowrap cursor-pointer"
            title="Overlay a local sketch or blueprint image (stays in your browser)"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            Sketch Ref
          </button>
          <button
            type="button"
            onClick={() => onExportBom('csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-[#142238] whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            BOM (.csv)
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFC400] hover:bg-[#eab308] px-3 py-1.5 text-xs font-semibold text-[#142238] whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CAD Pack
              <ChevronDown className="w-3 h-3" />
            </button>
            {exportOpen && (
              <div
                className="absolute right-0 mt-1.5 w-60 rounded-xl bg-white border border-slate-200 shadow-xl z-30 py-1.5 text-xs"
                onMouseLeave={() => setExportOpen(false)}
              >
                <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Yantra-Scan3D Export Pack (Est.)
                </div>
                {(
                  [
                    ['stl', 'STL Mesh Preview', '.stl binary'],
                    ['step', 'STEP AP214 (FACETED_BREP)', '.step Z-up'],
                    ['fcmacro', 'FreeCAD Parametric Macro', '.FCMacro'],
                    ['cadquery', 'CadQuery / TextoCAD Script', '.py'],
                    ['openscad', 'OpenSCAD Parametric Source', '.scad'],
                  ] as Array<[CadExportFormat, string, string]>
                ).map(([fmt, title, ext]) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => {
                      setExportOpen(false);
                      if (fmt === 'stl') onExportStl();
                      else onExportCadFormat(fmt);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-amber-50 flex items-center justify-between gap-2 text-[#142238] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <FileCode2 className="w-3.5 h-3.5 text-[#c99700] shrink-0" />
                      <span className="truncate font-medium">{title}</span>
                    </span>
                    <span className="font-mono-num text-[10px] text-slate-500 shrink-0">{ext}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3-Pane Workstation: 20% Tree | 55% Viewport | 25% Properties */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left Panel (~20% -> 2.5 cols mapped to 3 on xl, crisp compact tree) */}
        <aside className="xl:col-span-3 bg-white border border-slate-200 rounded-xl p-3.5 space-y-4">
          <div>
            <h2 className="font-display text-xs font-semibold text-[#142238] flex items-center gap-1.5 mb-2">
              <FolderTree className="w-3.5 h-3.5 text-[#c99700]" />
              Model Library ({MACHINES.length})
            </h2>
            <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
              {MACHINES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMachine(m.id)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                    m.id === config.machineId
                      ? 'bg-[#142238] text-white font-semibold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{m.name.en}</span>
                  <span className="font-mono-num text-[10px] opacity-70 shrink-0">
                    {m.id === 'hydro_dc' || m.id === 'robot_arm' ? 'AX' : m.sku.slice(3, 5)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">
              Component Tree · {machine.sku}
            </h3>
            <ul className="space-y-1 text-xs text-slate-700">
              {partsList.map((part, idx) => (
                <li
                  key={part}
                  className="flex items-center gap-2 px-2 py-1 rounded bg-slate-50 border border-slate-100"
                >
                  <span className="font-mono-num text-[10px] text-slate-400">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="truncate">{part}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2.5 text-[10px] text-slate-500 leading-relaxed">
              Includes AxiomCAD reference models (Planetary Gearbox, Hydro Data Center, 6-DOF Arm). Geometry and mass values are illustrative only.
            </p>
          </div>
        </aside>

        {/* Center Panel (~55% -> 6 cols on xl): Hero Graphite 3D CAD Viewport */}
        <div className="xl:col-span-6 space-y-3">
          <div className="relative">
            <CadViewport
              config={config}
              machine={machine}
              material={material}
              telemetry={telemetry}
              t={tCad}
              heightClass="h-[420px] lg:h-[510px]"
              onToggleWireframe={() => onUpdateConfig({ wireframe: !config.wireframe })}
              onToggleExploded={() => onUpdateConfig({ exploded: !config.exploded })}
              onToggleAutoRotate={() => onUpdateConfig({ autoRotate: !config.autoRotate })}
              onToggleArVr={() => onUpdateConfig({ arVrMode: !config.arVrMode })}
              onToggleHeatmap={() => onUpdateConfig({ thermalHeatmap: !config.thermalHeatmap })}
              onToggleSectionCut={() => onUpdateConfig({ sectionCut: !config.sectionCut })}
              onRegisterStlExporter={onRegisterStlExporter}
              onRegisterCadApi={onRegisterCadApi}
            />

            {sketchUrl && (
              <>
                <img
                  src={sketchUrl}
                  alt="Uploaded sketch reference overlay"
                  className="pointer-events-none absolute inset-0 w-full h-full object-contain rounded-xl"
                  style={{ opacity: sketchOpacity }}
                />
                <div className="absolute top-14 left-3 z-20 flex items-center gap-2 rounded-lg bg-[#0e141c]/90 border border-slate-700 px-2.5 py-1.5 text-[10px] text-slate-200">
                  <span>Sketch Opacity</span>
                  <input
                    type="range"
                    min={0.1}
                    max={0.9}
                    step={0.05}
                    value={sketchOpacity}
                    onChange={(e) => setSketchOpacity(Number(e.target.value))}
                    className="w-16 accent-[#FFC400]"
                  />
                  <button
                    type="button"
                    onClick={handleClearSketch}
                    className="text-slate-400 hover:text-white cursor-pointer"
                    aria-label="Remove sketch overlay"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Expandable Bottom AI Command Drawer */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="w-full px-4 py-2.5 bg-[#142238] text-white flex items-center justify-between text-xs font-semibold cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#FFC400]" />
                AI CAD Command Drawer (EN · हिन्दी · ଓଡ଼ିଆ)
              </span>
              {drawerOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>

            {drawerOpen && (
              <div className="p-3.5 space-y-2.5">
                <div className="space-y-1.5 max-h-28 overflow-y-auto">
                  {recentMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`text-xs rounded-lg px-3 py-1.5 ${
                        msg.sender === 'user'
                          ? 'bg-slate-100 text-[#142238] font-medium'
                          : 'bg-amber-50/60 border border-amber-200/70 text-slate-700'
                      }`}
                    >
                      <span className="font-mono-num text-[10px] text-slate-500 mr-2">
                        {msg.sender === 'user' ? 'YOU' : 'AI'}
                      </span>
                      {msg.text}
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSubmit} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleVoice}
                    className={`inline-flex items-center justify-center rounded-lg p-2 transition-colors cursor-pointer shrink-0 ${
                      listening
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 text-[#142238] hover:bg-slate-200'
                    }`}
                    aria-label="Toggle voice input"
                  >
                    {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                  <input
                    type="text"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder='e.g. "Switch to 6-DOF robotic arm", "Enable section cut", "Export STL"'
                    className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-[#142238] focus:outline-none focus:ring-2 focus:ring-[#FFC400] focus:bg-white"
                  />
                  <button
                    type="submit"
                    disabled={agentBusy}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFC400] hover:bg-[#eab308] text-[#142238] px-3.5 py-2 text-xs font-semibold cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Run
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel (~25% -> 3 cols on xl): Engineering Properties Panel */}
        <aside className="xl:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <h2 className="font-display text-xs font-semibold text-[#142238] flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-[#c99700]" />
              Properties (Calculated Est.)
            </h2>
            <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
              {telemetry.toleranceSpec}
            </span>
          </div>

          {/* 2x2 Calculated Telemetry */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-[#161B22] text-white p-2.5">
              <div className="text-[10px] text-slate-400">{tCad.volume} (Est.)</div>
              <div className="font-mono-num text-xs font-semibold text-[#FFC400]">
                {telemetry.volumeCm3} cm³
              </div>
            </div>
            <div className="rounded-lg bg-[#161B22] text-white p-2.5">
              <div className="text-[10px] text-slate-400">{tCad.netMass} (Est.)</div>
              <div className="font-mono-num text-xs font-semibold text-white">
                {telemetry.netMassKg} kg
              </div>
            </div>
            <div className="rounded-lg bg-[#161B22] text-white p-2.5">
              <div className="text-[10px] text-slate-400">{tCad.surfaceArea}</div>
              <div className="font-mono-num text-xs font-semibold text-slate-200">
                {telemetry.surfaceAreaCm2} cm²
              </div>
            </div>
            <div className="rounded-lg bg-[#161B22] text-white p-2.5">
              <div className="text-[10px] text-slate-400">{tCad.safetyFactor} (Est.)</div>
              <div className="font-mono-num text-xs font-semibold text-emerald-300">
                {telemetry.safetyFactor}×
              </div>
            </div>
          </div>

          {/* Material */}
          <div>
            <label className="block text-[11px] font-medium text-slate-700 mb-1">
              {tCad.material}
            </label>
            <select
              value={config.materialId}
              onChange={(e) => onUpdateConfig({ materialId: e.target.value as MaterialId })}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#142238] focus:outline-none focus:ring-2 focus:ring-[#FFC400]"
            >
              {MATERIALS.map((mat) => (
                <option key={mat.id} value={mat.id}>
                  {mat.shortName} ({mat.densityGcm3} g/cm³)
                </option>
              ))}
            </select>
          </div>

          {/* Sliders */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-medium text-slate-700">{tCad.diameter}</span>
                <span className="font-mono-num text-[#142238]">{config.diameterMm} mm</span>
              </div>
              <input
                type="range"
                min={machine.dimensionBounds.diameter[0]}
                max={machine.dimensionBounds.diameter[1]}
                value={config.diameterMm}
                onChange={(e) => onUpdateConfig({ diameterMm: Number(e.target.value) })}
                className="w-full accent-[#142238] cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-medium text-slate-700">{tCad.height}</span>
                <span className="font-mono-num text-[#142238]">{config.heightMm} mm</span>
              </div>
              <input
                type="range"
                min={machine.dimensionBounds.height[0]}
                max={machine.dimensionBounds.height[1]}
                value={config.heightMm}
                onChange={(e) => onUpdateConfig({ heightMm: Number(e.target.value) })}
                className="w-full accent-[#142238] cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-medium text-slate-700">{tCad.thickness}</span>
                <span className="font-mono-num text-[#142238]">{config.thicknessMm} mm</span>
              </div>
              <input
                type="range"
                min={machine.dimensionBounds.thickness[0]}
                max={machine.dimensionBounds.thickness[1]}
                value={config.thicknessMm}
                onChange={(e) => onUpdateConfig({ thicknessMm: Number(e.target.value) })}
                className="w-full accent-[#142238] cursor-pointer"
              />
            </div>
          </div>

          {/* Quantity & Estimate */}
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-medium text-slate-700">{tCad.quantity}</label>
              <input
                type="number"
                min={1}
                max={500}
                value={config.quantity}
                onChange={(e) =>
                  onUpdateConfig({ quantity: Math.min(500, Math.max(1, Number(e.target.value) || 1)) })
                }
                className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-mono-num text-[#142238] text-right focus:outline-none focus:ring-2 focus:ring-[#FFC400]"
              />
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 space-y-1 text-[11px] font-mono-num">
              <div className="flex justify-between text-slate-600">
                <span>Est. Unit</span>
                <span>{formatInr(telemetry.unitPriceInr)}</span>
              </div>
              <div className="flex justify-between font-semibold text-[#142238]">
                <span>Subtotal</span>
                <span>{formatInr(telemetry.subtotalInr)}</span>
              </div>
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>{tFin.surface} ({freight.pinCode})</span>
                <span>{formatInr(freight.surfaceInr)}</span>
              </div>
              <div className="text-[10px] text-slate-400">
                Approx. {formatUsd(telemetry.subtotalUsd)} · Illustrative quote
              </div>
            </div>

            <button
              type="button"
              onClick={onAddConfiguredToCart}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#FFC400] hover:bg-[#eab308] text-[#142238] py-2.5 px-3 text-xs font-bold transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              Add Spec to RFQ Cart
            </button>
            <button
              type="button"
              onClick={() => onExportBom('doc')}
              className="w-full rounded-lg border border-slate-300 bg-white hover:bg-slate-50 py-2 px-3 text-xs font-semibold text-[#142238] transition-colors cursor-pointer"
            >
              Download Word Spec ({machine.name[lang].slice(0, 14)}...)
            </button>

            {/* Yantra-Scan3D FDM Printability Estimator */}
            <div className="pt-2.5 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#142238]">
                  <Printer className="w-3.5 h-3.5 text-[#c99700]" />
                  3D Printability Check
                </span>
                <button
                  type="button"
                  onClick={handleRefreshPrintability}
                  className="text-[10px] font-semibold text-[#c99700] hover:text-[#142238] cursor-pointer"
                >
                  {printStats ? 'Recalc' : 'Calculate'}
                </button>
              </div>
              {printStats ? (
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-[10px] font-mono-num space-y-1 text-slate-700">
                  <div className="flex justify-between">
                    <span>Envelope</span>
                    <span>
                      {printStats.bboxMm.x}×{printStats.bboxMm.y}×{printStats.bboxMm.z} mm
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>PLA / PETG (Est.)</span>
                    <span>
                      {printStats.plaWeightG}g / {printStats.petgWeightG}g
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Est. Print Time</span>
                    <span>
                      {Math.floor(printStats.estPrintMinutes / 60)}h {printStats.estPrintMinutes % 60}m
                    </span>
                  </div>
                  <div className={`pt-0.5 text-[10px] font-sans ${printStats.bedFitOk ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {printStats.fitNote}
                  </div>
                </div>
              ) : (
                <p className="text-[10px] text-slate-500">
                  Compute signed-triangle volume, mm bounds, and est. PLA/PETG print time directly in the browser.
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
