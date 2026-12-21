import { useState } from 'react';
import { Box, ShoppingCart } from 'lucide-react';
import { Language, MachineSpec } from '../types/zephyr';
import { Translations } from '../data/i18n';
import { computeTelemetry, formatInr, formatUsd } from '../lib/engineering';
import { BlueprintSvg } from './cad/BlueprintSvg';

interface CatalogCardProps {
  machine: MachineSpec;
  lang: Language;
  isSelected: boolean;
  compact?: boolean;
  t: Translations['catalog'];
  onInspect: (machine: MachineSpec) => void;
  onQuickAdd: (machine: MachineSpec) => void;
}

export function CatalogCard({
  machine,
  lang,
  isSelected,
  compact = false,
  t,
  onInspect,
  onQuickAdd,
}: CatalogCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const baselineTelemetry = computeTelemetry(
    {
      machineId: machine.id,
      diameterMm: machine.baseDimensions.diameterMm,
      heightMm: machine.baseDimensions.heightMm,
      thicknessMm: machine.baseDimensions.thicknessMm,
      materialId: machine.defaultMaterial,
      quantity: machine.moq,
      wireframe: false,
      exploded: false,
      autoRotate: true,
      cadMode: 'solidworks',
      arVrMode: false,
      thermalHeatmap: false,
      sectionCut: false,
    },
    machine,
  );

  return (
    <article
      data-part-id={machine.id}
      data-part-sku={machine.sku}
      data-part-title={machine.name.en}
      className={`group flex flex-col bg-white rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 ${
        isSelected
          ? 'ring-2 ring-[#FFC400] shadow-md border border-transparent'
          : 'border border-slate-200 hover:border-slate-300 hover:shadow-md'
      }`}
    >
      {/* Uniform 4:3 media frame */}
      <button
        type="button"
        onClick={() => onInspect(machine)}
        className={`relative ${compact ? 'aspect-[16/10]' : 'aspect-[4/3]'} w-full overflow-hidden bg-slate-100 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]`}
        aria-label={`${t.customizeBtn}: ${machine.name[lang]}`}
      >
        {machine.imageUrl && !imgFailed ? (
          <img
            src={machine.imageUrl}
            alt={machine.name[lang]}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <BlueprintSvg
            machineId={machine.id}
            diameterMm={machine.baseDimensions.diameterMm}
            heightMm={machine.baseDimensions.heightMm}
            thicknessMm={machine.baseDimensions.thicknessMm}
          />
        )}
      </button>

      {/* Clean consolidated card body (no duplicated specs/prices) */}
      <div className={`flex flex-1 flex-col ${compact ? 'p-3' : 'p-4'}`}>
        {!compact && (
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <span className="truncate">{machine.supplier.name}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num text-[10px] text-slate-500 whitespace-nowrap shrink-0">
              {machine.supplier.certification}
            </span>
          </div>
        )}

        <h3
          className={`${compact ? 'text-[13px]' : 'mt-1 text-[15px]'} font-display font-bold text-[#142238] leading-snug line-clamp-1`}
        >
          {machine.name[lang]}
        </h3>

        <div className="mt-1 flex items-baseline gap-2">
          <span
            className={`font-mono-num ${compact ? 'text-sm' : 'text-[17px]'} font-semibold text-[#142238]`}
          >
            {formatInr(baselineTelemetry.unitPriceInr)}
          </span>
          <span className="font-mono-num text-[11px] text-slate-500">
            {formatUsd(baselineTelemetry.unitPriceUsd)} est.
          </span>
        </div>

        {/* Up to 3 clean specs */}
        <ul className={`mt-2 space-y-0.5 ${compact ? 'text-[11px]' : 'text-xs'} text-slate-600`}>
          {machine.specs.slice(0, 3).map((spec) => (
            <li key={spec} className="truncate">
              {spec}
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-3 flex flex-col gap-2">
          {compact ? (
            <button
              type="button"
              onClick={() => onInspect(machine)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-[#FFC400] hover:bg-[#FFC400] px-3 py-2 text-xs font-semibold text-[#142238] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Box className="w-3.5 h-3.5 shrink-0" />
              Customize in CAD
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onInspect(machine)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-[#142238] text-white'
                    : 'bg-[#FFC400] text-[#142238] hover:bg-[#eab308]'
                }`}
              >
                <Box className="w-3.5 h-3.5 shrink-0" />
                Customize in CAD
              </button>
              <button
                type="button"
                data-add-part={machine.id}
                onClick={() => onQuickAdd(machine)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-[#142238] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                {t.addBtn}
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
