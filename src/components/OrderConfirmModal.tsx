import { AlertTriangle, X } from 'lucide-react';
import { CartItem, FinancingTerm, FreightMode } from '../types/zephyr';
import { Translations } from '../data/i18n';
import { computeFreightQuote, formatInr, formatUsd } from '../lib/engineering';
import { USD_RATE } from '../data/catalog';

interface OrderConfirmModalProps {
  open: boolean;
  items: CartItem[];
  companyName: string;
  pinCode: string;
  financingTerm: FinancingTerm;
  freightMode: FreightMode;
  t: Translations['cart'];
  onCancel: () => void;
  onConfirm: () => void;
}

const TERM_LABELS: Record<FinancingTerm, string> = {
  instant: 'Instant Buy (0% fee)',
  credit_30: '30-Day MSME Credit (0% fee)',
  credit_60: '60-Day MSME Credit (1.5% fee)',
  credit_90: '90-Day MSME Credit (2.8% fee)',
};

export function OrderConfirmModal({
  open,
  items,
  companyName,
  pinCode,
  financingTerm,
  freightMode,
  t,
  onCancel,
  onConfirm,
}: OrderConfirmModalProps) {
  if (!open) return null;

  const subtotalInr = items.reduce((sum, it) => sum + it.unitPriceInr * it.quantity, 0);
  const totalMassKg = items.reduce((sum, it) => sum + it.netMassKgEach * it.quantity, 0);
  const freight = computeFreightQuote(totalMassKg || 1, pinCode);
  const freightCostInr = freightMode === 'air' ? freight.airInr : freight.surfaceInr;
  const feePct = financingTerm === 'credit_90' ? 0.028 : financingTerm === 'credit_60' ? 0.015 : 0;
  const grandTotalInr = subtotalInr + freightCostInr + Math.round(subtotalInr * feePct);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-order-title"
    >
      <div className="absolute inset-0 bg-slate-950/65" onClick={onCancel} />
      <div className="relative z-10 w-full max-w-lg rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 id="confirm-order-title" className="font-display text-base font-semibold">
              {t.confirmTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-slate-300 hover:text-white cursor-pointer"
            aria-label={t.cancel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm text-slate-700">
          <p className="text-xs leading-relaxed text-slate-600">{t.confirmSubtitle}</p>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Buyer / Plant</span>
              <span className="font-semibold text-slate-900">
                {companyName.trim() || 'Demo Industrial Buyer'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Delivery Corridor</span>
              <span className="font-mono-num text-slate-900">
                {freight.pinCode} · {freight.city} ({freightMode === 'air' ? 'Air' : 'Surface'})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Financing Term</span>
              <span className="font-semibold text-slate-900">{TERM_LABELS[financingTerm]}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Chargeable Mass</span>
              <span className="font-mono-num text-slate-900">{freight.chargeableMassKg} kg</span>
            </div>
          </div>

          <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {items.map((item) => (
              <div key={item.id} className="px-3.5 py-2 flex justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">
                    {item.quantity}× {item.machineName}
                  </div>
                  <div className="text-slate-500 font-mono-num">{item.materialName}</div>
                </div>
                <span className="font-mono-num font-semibold text-slate-900 shrink-0">
                  {formatInr(item.unitPriceInr * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-baseline justify-between pt-2 border-t border-slate-200">
            <span className="font-semibold text-slate-900">{t.total}</span>
            <div className="text-right">
              <div className="font-mono-num text-lg font-bold text-slate-900">
                {formatInr(grandTotalInr)}
              </div>
              <div className="font-mono-num text-[11px] text-slate-500">
                {formatUsd(grandTotalInr / USD_RATE)}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 bg-slate-50 border-t border-slate-200">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 cursor-pointer"
          >
            {t.confirmProceed}
          </button>
        </div>
      </div>
    </div>
  );
}
