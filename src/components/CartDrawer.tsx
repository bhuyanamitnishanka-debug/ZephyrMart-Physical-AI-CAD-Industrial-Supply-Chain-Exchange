import { Minus, Plus, Trash2, X } from 'lucide-react';
import { CartItem, FinancingTerm, FreightMode } from '../types/zephyr';
import { Translations } from '../data/i18n';
import { PIN_ZONES } from '../data/catalog';
import { computeFreightQuote, formatInr, formatUsd } from '../lib/engineering';
import { USD_RATE } from '../data/catalog';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  companyName: string;
  pinCode: string;
  financingTerm: FinancingTerm;
  freightMode: FreightMode;
  t: Translations['cart'];
  onClose: () => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onRemove: (itemId: string) => void;
  onChangeCompany: (val: string) => void;
  onChangePin: (val: string) => void;
  onChangeFinancing: (term: FinancingTerm) => void;
  onChangeFreightMode: (mode: FreightMode) => void;
  onRequestConfirm: () => void;
}

export function CartDrawer({
  open,
  items,
  companyName,
  pinCode,
  financingTerm,
  freightMode,
  t,
  onClose,
  onUpdateQty,
  onRemove,
  onChangeCompany,
  onChangePin,
  onChangeFinancing,
  onChangeFreightMode,
  onRequestConfirm,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotalInr = items.reduce((sum, it) => sum + it.unitPriceInr * it.quantity, 0);
  const totalMassKg = items.reduce((sum, it) => sum + it.netMassKgEach * it.quantity, 0);
  const freight = computeFreightQuote(totalMassKg || 1, pinCode);
  const freightCostInr = items.length > 0 ? (freightMode === 'air' ? freight.airInr : freight.surfaceInr) : 0;
  const feePct = financingTerm === 'credit_90' ? 0.028 : financingTerm === 'credit_60' ? 0.015 : 0;
  const creditFeeInr = Math.round(subtotalInr * feePct);
  const grandTotalInr = subtotalInr + freightCostInr + creditFeeInr;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={t.title}>
      <div className="absolute inset-0 bg-slate-950/50" onClick={onClose} />
      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-slate-200">
        <div className="flex items-center justify-between px-5 py-4 bg-slate-900 text-white">
          <h2 className="font-display text-base font-semibold">
            {t.title} ({items.reduce((s, i) => s + i.quantity, 0)})
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {items.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">{t.empty}</div>
          ) : (
            <>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {items.map((item) => (
                  <div key={item.id} className="p-3.5 bg-white space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{item.machineName}</div>
                        <div className="text-[11px] font-mono-num text-slate-500">
                          {item.materialName} · Ø{item.diameterMm}×{item.heightMm} mm · {item.netMassKgEach} kg ea
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label={t.remove}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center border border-slate-200 rounded-md">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, -1)}
                          className="p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-xs font-mono-num font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, 1)}
                          className="p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-right">
                        <div className="font-mono-num text-sm font-semibold text-slate-900">
                          {formatInr(item.unitPriceInr * item.quantity)}
                        </div>
                        <div className="font-mono-num text-[11px] text-slate-500">
                          {formatUsd((item.unitPriceInr * item.quantity) / USD_RATE)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.companyName}
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => onChangeCompany(e.target.value)}
                    placeholder={t.companyPlaceholder}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t.pinCode}
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={pinCode}
                      onChange={(e) => onChangePin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      list="zephyr-pin-list"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                    <datalist id="zephyr-pin-list">
                      {PIN_ZONES.map((z) => (
                        <option key={z.pinCode} value={z.pinCode}>
                          {z.city}, {z.state}
                        </option>
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t.freightMode}
                    </label>
                    <select
                      value={freightMode}
                      onChange={(e) => onChangeFreightMode(e.target.value as FreightMode)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    >
                      <option value="surface">Surface ({freight.surfaceDays})</option>
                      <option value="air">Air Express ({freight.airDays})</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.paymentTerm}
                  </label>
                  <select
                    value={financingTerm}
                    onChange={(e) => onChangeFinancing(e.target.value as FinancingTerm)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    <option value="instant">Instant Buy (0% fee)</option>
                    <option value="credit_30">30-Day MSME Credit (0% fee)</option>
                    <option value="credit_60">60-Day MSME Credit (1.5% fee)</option>
                    <option value="credit_90">90-Day MSME Credit (2.8% fee)</option>
                  </select>
                </div>
              </div>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-slate-200 p-5 bg-slate-50 space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Equipment subtotal ({totalMassKg.toFixed(1)} kg)</span>
                <span className="font-mono-num">{formatInr(subtotalInr)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delhivery {freightMode === 'air' ? 'Air' : 'Surface'} ({freight.city})</span>
                <span className="font-mono-num">{formatInr(freightCostInr)}</span>
              </div>
              {creditFeeInr > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>OfBusiness credit facility fee</span>
                  <span className="font-mono-num">{formatInr(creditFeeInr)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-semibold text-slate-900">
                <span>{t.total}</span>
                <span className="font-mono-num">
                  {formatInr(grandTotalInr)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onRequestConfirm}
              className="w-full rounded-lg bg-teal-600 py-2.5 px-4 text-sm font-semibold text-white hover:bg-teal-700 transition-colors cursor-pointer"
            >
              {t.placeOrder}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
