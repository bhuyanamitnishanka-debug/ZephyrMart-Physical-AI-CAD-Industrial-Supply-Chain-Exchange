import { useState } from 'react';
import { Box, ShoppingCart, Star, CheckCircle2 } from 'lucide-react';
import { Language, MachineSpec } from '../types/zephyr';
import { Translations } from '../data/i18n';
import { computeTelemetry, formatInr, formatUsd } from '../lib/engineering';
import { BlueprintSvg } from './cad/BlueprintSvg';

interface CatalogCardProps {
  machine: MachineSpec;
  lang: Language;
  isSelected: boolean;
  t: Translations['catalog'];
  onInspect: (machine: MachineSpec) => void;
  onQuickAdd: (machine: MachineSpec) => void;
}

export function CatalogCard({
  machine,
  lang,
  isSelected,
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
    },
    machine,
  );

  return (
    <article
      className={`group flex flex-col bg-white rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 ${
        isSelected
          ? 'ring-2 ring-teal-600 shadow-md border border-transparent'
          : 'border border-slate-200 hover:shadow-md'
      }`}
    >
      {/* Uniform 4:3 media frame */}
      <button
        type="button"
        onClick={() => onInspect(machine)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-slate-200 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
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

      {/* Card body — clean hierarchy, unboxed metadata separated by bullets */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1 text-teal-700">
            <CheckCircle2 className="w-3 h-3 shrink-0" />
            {t.verified}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{machine.supplier.certification}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-0.5 font-mono-num text-slate-700">
            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
            {machine.rating.toFixed(1)}
          </span>
        </div>

        <h3 className="mt-1.5 font-display text-[15px] font-semibold text-slate-900 leading-snug">
          {machine.name[lang]}
        </h3>

        <p className="mt-1 text-xs text-slate-600 line-clamp-2 leading-relaxed">
          {machine.subtitle[lang]}
        </p>

        <div className="mt-2.5 text-[11px] text-slate-500 truncate">
          {machine.supplier.name} · {machine.supplier.city}
        </div>

        <div className="mt-1.5 text-[11px] font-mono-num text-slate-600 truncate">
          {machine.specs.join(' · ')}
        </div>

        {/* Baseline aligned pricing + actions */}
        <div className="mt-auto pt-3 border-t border-slate-100 flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="font-mono-num text-[17px] font-semibold text-slate-900">
                {formatInr(baselineTelemetry.unitPriceInr)}
              </span>
              <span className="ml-1 text-[11px] text-slate-500">{t.perUnit}</span>
            </div>
            <div className="text-[11px] font-mono-num text-slate-500 whitespace-nowrap">
              {formatUsd(baselineTelemetry.unitPriceUsd)} · {t.moqLabel} {machine.moq}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onInspect(machine)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              <Box className="w-3.5 h-3.5 shrink-0" />
              {t.customizeBtn}
            </button>
            <button
              type="button"
              onClick={() => onQuickAdd(machine)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
              {t.addBtn}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
