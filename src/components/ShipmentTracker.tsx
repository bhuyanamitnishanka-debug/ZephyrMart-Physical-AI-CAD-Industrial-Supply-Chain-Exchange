import { ArrowRight, CheckCircle2, Truck } from 'lucide-react';
import { OrderRecord } from '../types/zephyr';
import { Translations } from '../data/i18n';
import { formatInr } from '../lib/engineering';

interface ShipmentTrackerProps {
  orders: OrderRecord[];
  t: Translations['tracking'];
  onAdvanceStage: (orderId: string) => void;
}

export function ShipmentTracker({ orders, t, onAdvanceStage }: ShipmentTrackerProps) {
  return (
    <section
      id="tracking"
      className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">{t.heading}</h2>
          <p className="text-xs text-slate-600 mt-0.5">{t.subheading}</p>
        </div>
        {orders.length > 0 && (
          <span className="font-mono-num text-xs text-slate-500">
            {orders.length} order{orders.length === 1 ? '' : 's'}
          </span>
        )}
      </div>

      {orders.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-xs text-slate-500">
          {t.empty}
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono-num text-slate-900 font-semibold">
                    <Truck className="w-4 h-4 text-teal-700" />
                    <span>{order.trackingId}</span>
                    <span className="text-slate-400">·</span>
                    <span>{order.id}</span>
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    {order.companyName} · PIN {order.pinCode} ({order.city}) ·{' '}
                    {order.freightMode === 'air' ? 'Air Express' : 'Surface Cargo'} ·{' '}
                    {order.totalMassKg.toFixed(1)} kg
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono-num text-sm font-semibold text-slate-900">
                    {formatInr(order.totalInr)}
                  </div>
                  {order.stageIndex < 4 ? (
                    <button
                      type="button"
                      onClick={() => onAdvanceStage(order.id)}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
                    >
                      {t.advanceBtn} <ArrowRight className="w-3 h-3" />
                    </button>
                  ) : (
                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700">
                      <CheckCircle2 className="w-3 h-3" />
                      {t.stages[4]}
                    </span>
                  )}
                </div>
              </div>

              {/* 5-stage stepper */}
              <div className="grid grid-cols-5 gap-1.5 pt-1">
                {t.stages.map((label, idx) => {
                  const done = idx <= order.stageIndex;
                  const current = idx === order.stageIndex;
                  return (
                    <div key={label} className="space-y-1.5">
                      <div
                        className={`h-1.5 rounded-full transition-colors ${
                          done ? (current ? 'bg-teal-600' : 'bg-slate-800') : 'bg-slate-200'
                        }`}
                      />
                      <div
                        className={`text-[10px] leading-tight ${
                          done ? 'text-slate-900 font-semibold' : 'text-slate-400'
                        }`}
                      >
                        {label}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
