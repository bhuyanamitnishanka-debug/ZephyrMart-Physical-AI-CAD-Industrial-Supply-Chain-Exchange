import { ShoppingCart, Truck, CreditCard } from 'lucide-react';
import {
  CadConfig,
  FreightQuote,
  Language,
  MachineSpec,
  MaterialId,
  MaterialSpec,
  TelemetrySnapshot,
} from '../types/zephyr';
import { MATERIALS } from '../data/catalog';
import { Translations } from '../data/i18n';
import { formatInr, formatUsd } from '../lib/engineering';
import { CadViewport } from './cad/CadViewport';

interface CadCustomizerPanelProps {
  config: CadConfig;
  machine: MachineSpec;
  material: MaterialSpec;
  telemetry: TelemetrySnapshot;
  freight: FreightQuote;
  lang: Language;
  tCad: Translations['cad'];
  tFin: Translations['finance'];
  onUpdateConfig: (patch: Partial<CadConfig>) => void;
  onAddConfiguredToCart: () => void;
}

export function CadCustomizerPanel({
  config,
  machine,
  material,
  telemetry,
  freight,
  lang,
  tCad,
  tFin,
  onUpdateConfig,
  onAddConfiguredToCart,
}: CadCustomizerPanelProps) {
  return (
    <section
      id="cad-studio"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Panel header */}
      <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold truncate">{tCad.studioTitle}</h2>
          <p className="text-[11px] text-slate-300 truncate">
            {machine.name[lang]} · {telemetry.toleranceSpec}
          </p>
        </div>
        <div className="text-right shrink-0">
          <div className="font-mono-num text-sm font-semibold text-cyan-300">
            {formatInr(telemetry.unitPriceInr)}
          </div>
          <div className="font-mono-num text-[10px] text-slate-400">
            {formatUsd(telemetry.unitPriceUsd)} / unit
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* CAD Mode Switcher (AutoCAD / SolidWorks / CATIA) */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200">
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
                  wireframe: mode === 'autocad' ? true : false,
                  thermalHeatmap: mode === 'catia' ? true : config.thermalHeatmap,
                })
              }
              className={`px-2 py-1.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap truncate cursor-pointer ${
                config.cadMode === mode
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Interactive Three.js 3D CAD Viewport */}
        <CadViewport
          config={config}
          machine={machine}
          material={material}
          telemetry={telemetry}
          t={tCad}
          onToggleWireframe={() => onUpdateConfig({ wireframe: !config.wireframe })}
          onToggleExploded={() => onUpdateConfig({ exploded: !config.exploded })}
          onToggleAutoRotate={() => onUpdateConfig({ autoRotate: !config.autoRotate })}
          onToggleArVr={() => onUpdateConfig({ arVrMode: !config.arVrMode })}
          onToggleHeatmap={() => onUpdateConfig({ thermalHeatmap: !config.thermalHeatmap })}
          onToggleSectionCut={() => onUpdateConfig({ sectionCut: !config.sectionCut })}
        />

        {/* 4-column live physical telemetry strip */}
        <div className="grid grid-cols-4 gap-2 bg-slate-950 text-white rounded-lg p-3">
          <div>
            <div className="text-[10px] text-slate-400">{tCad.volume}</div>
            <div className="font-mono-num text-xs sm:text-sm font-semibold text-cyan-300">
              {telemetry.volumeCm3} cm³
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">{tCad.surfaceArea}</div>
            <div className="font-mono-num text-xs sm:text-sm font-semibold text-slate-100">
              {telemetry.surfaceAreaCm2} cm²
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">{tCad.netMass}</div>
            <div className="font-mono-num text-xs sm:text-sm font-semibold text-white">
              {telemetry.netMassKg} kg
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">{tCad.safetyFactor}</div>
            <div className="font-mono-num text-xs sm:text-sm font-semibold text-emerald-300">
              {telemetry.safetyFactor}×
            </div>
          </div>
        </div>

        {/* Parametric sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="font-medium text-slate-700">{tCad.diameter}</span>
              <span className="font-mono-num text-slate-900">{config.diameterMm} mm</span>
            </div>
            <input
              type="range"
              min={machine.dimensionBounds.diameter[0]}
              max={machine.dimensionBounds.diameter[1]}
              value={config.diameterMm}
              onChange={(e) => onUpdateConfig({ diameterMm: Number(e.target.value) })}
              className="w-full accent-teal-600 cursor-pointer"
            />
          </div>
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="font-medium text-slate-700">{tCad.height}</span>
              <span className="font-mono-num text-slate-900">{config.heightMm} mm</span>
            </div>
            <input
              type="range"
              min={machine.dimensionBounds.height[0]}
              max={machine.dimensionBounds.height[1]}
              value={config.heightMm}
              onChange={(e) => onUpdateConfig({ heightMm: Number(e.target.value) })}
              className="w-full accent-teal-600 cursor-pointer"
            />
          </div>
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="font-medium text-slate-700">{tCad.thickness}</span>
              <span className="font-mono-num text-slate-900">{config.thicknessMm} mm</span>
            </div>
            <input
              type="range"
              min={machine.dimensionBounds.thickness[0]}
              max={machine.dimensionBounds.thickness[1]}
              value={config.thicknessMm}
              onChange={(e) => onUpdateConfig({ thicknessMm: Number(e.target.value) })}
              className="w-full accent-teal-600 cursor-pointer"
            />
          </div>
        </div>

        {/* Material & Quantity row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-700 mb-1">
              {tCad.material}
            </label>
            <select
              value={config.materialId}
              onChange={(e) => onUpdateConfig({ materialId: e.target.value as MaterialId })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {MATERIALS.map((mat) => (
                <option key={mat.id} value={mat.id}>
                  {mat.name} ({mat.densityGcm3} g/cm³ · ₹{mat.rateInrPerKg}/kg)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-700 mb-1">
              {tCad.quantity}
            </label>
            <input
              type="number"
              min={1}
              max={500}
              value={config.quantity}
              onChange={(e) =>
                onUpdateConfig({ quantity: Math.min(500, Math.max(1, Number(e.target.value) || 1)) })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
        </div>

        {/* OfBusiness Bulk Tiers + Credit EMI + Delhivery Heavy-Freight */}
        <div className="pt-3 border-t border-slate-200 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-900">{tFin.bulkTiers}</h3>
            <span className="font-mono-num text-xs font-semibold text-teal-700">
              {tFin.subtotal}: {formatInr(telemetry.subtotalInr)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {telemetry.bulkTiers.map((tier) => {
              const active =
                config.quantity >= tier.minQty && (tier.maxQty === null || config.quantity <= tier.maxQty);
              return (
                <button
                  key={tier.label}
                  type="button"
                  onClick={() => onUpdateConfig({ quantity: tier.minQty })}
                  className={`text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-500 bg-amber-50 text-slate-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-[10px] font-medium text-slate-600">
                    {tier.label}
                    {tier.discountPct > 0 ? ` · -${tier.discountPct}%` : ''}
                  </div>
                  <div className="font-mono-num text-xs font-semibold mt-0.5">
                    {formatInr(tier.unitPriceInr)}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
              <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                <CreditCard className="w-3.5 h-3.5 text-amber-600" />
                {tFin.creditTitle}
              </div>
              <div className="font-mono-num text-[11px] text-slate-700 flex justify-between">
                <span>30-Day (0%)</span>
                <span>{formatInr(telemetry.creditOptions[1].totalInr)}</span>
              </div>
              <div className="font-mono-num text-[11px] text-slate-700 flex justify-between">
                <span>60-Day (2 EMI)</span>
                <span>{formatInr(telemetry.creditOptions[2].monthlyEmiInr)}/mo</span>
              </div>
              <div className="font-mono-num text-[11px] text-slate-700 flex justify-between">
                <span>90-Day (3 EMI)</span>
                <span>{formatInr(telemetry.creditOptions[3].monthlyEmiInr)}/mo</span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
              <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                <Truck className="w-3.5 h-3.5 text-teal-700" />
                PIN {freight.pinCode} · {freight.city}
              </div>
              <div className="font-mono-num text-[11px] text-slate-700 flex justify-between">
                <span>{tFin.surface} ({freight.surfaceDays})</span>
                <span>{formatInr(freight.surfaceInr)}</span>
              </div>
              <div className="font-mono-num text-[11px] text-slate-700 flex justify-between">
                <span>{tFin.air} ({freight.airDays})</span>
                <span>{formatInr(freight.airInr)}</span>
              </div>
              <div className="text-[10px] text-slate-500">
                {freight.chargeableMassKg} kg chargeable · {tFin.cratingNote}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onAddConfiguredToCart}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 py-2.5 px-4 text-sm font-semibold text-white hover:bg-teal-700 transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            {tCad.addConfigured} · {formatInr(telemetry.subtotalInr)}
          </button>
        </div>
      </div>
    </section>
  );
}
