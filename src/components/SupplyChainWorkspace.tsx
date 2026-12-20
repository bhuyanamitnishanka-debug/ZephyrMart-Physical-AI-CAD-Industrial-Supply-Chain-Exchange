import { CreditCard, MapPin, ShoppingCart, Truck } from 'lucide-react';
import {
  CartItem,
  FreightQuote,
  OrderRecord,
  TelemetrySnapshot,
} from '../types/zephyr';
import { PIN_ZONES } from '../data/catalog';
import { Translations } from '../data/i18n';
import { formatInr, formatUsd } from '../lib/engineering';
import { ShipmentTracker } from './ShipmentTracker';

interface SupplyChainWorkspaceProps {
  pinCode: string;
  freight: FreightQuote;
  telemetry: TelemetrySnapshot;
  cart: CartItem[];
  orders: OrderRecord[];
  tFin: Translations['finance'];
  tTrack: Translations['tracking'];
  onChangePin: (pin: string) => void;
  onOpenCart: () => void;
  onAdvanceStage: (orderId: string) => void;
}

export function SupplyChainWorkspace({
  pinCode,
  freight,
  telemetry,
  cart,
  orders,
  tFin,
  tTrack,
  onChangePin,
  onOpenCart,
  onAdvanceStage,
}: SupplyChainWorkspaceProps) {
  const cartSubtotal = cart.reduce((s, it) => s + it.unitPriceInr * it.quantity, 0);
  const cartUnits = cart.reduce((s, it) => s + it.quantity, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#142238]">
            Supply Chain, Freight &amp; RFQ Tracker
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Simulated B2B credit terms, weight-based freight quoting, and local browser shipment tracking.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCart}
          className="inline-flex items-center gap-2 rounded-lg bg-[#FFC400] hover:bg-[#eab308] text-[#142238] px-4 py-2 text-xs font-bold cursor-pointer"
        >
          <ShoppingCart className="w-4 h-4" />
          Review RFQ Cart ({cartUnits})
        </button>
      </div>

      {/* 3-Column Sourcing Tools */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#142238] flex items-center gap-1.5">
              <ShoppingCart className="w-4 h-4 text-[#c99700]" />
              Active RFQ Cart
            </h2>
            <span className="text-[10px] font-mono-num text-slate-500">Local</span>
          </div>
          <div className="font-mono-num text-2xl font-bold text-[#142238]">
            {formatInr(cartSubtotal)}
          </div>
          <p className="text-xs text-slate-600">
            {cartUnits} unit(s) across {cart.length} line item(s) awaiting review &amp; confirmation.
          </p>
          <button
            type="button"
            onClick={onOpenCart}
            className="w-full rounded-lg bg-[#142238] hover:bg-[#1e3354] text-white py-2 text-xs font-semibold cursor-pointer"
          >
            Open Checkout Drawer
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#142238] flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-[#c99700]" />
              {tFin.creditTitle}
            </h2>
            <span className="text-[10px] font-mono-num text-slate-500">Est.</span>
          </div>
          <div className="space-y-1.5 text-xs font-mono-num pt-1">
            {telemetry.creditOptions.slice(1).map((opt) => (
              <div key={opt.term} className="flex items-center justify-between border-b border-slate-100 pb-1">
                <span className="text-slate-600">{opt.label}</span>
                <span className="font-semibold text-[#142238]">{formatInr(opt.monthlyEmiInr)}/mo</span>
              </div>
            ))}
          </div>
          <div className="text-[11px] text-slate-500">
            Based on active CAD subtotal ({formatUsd(telemetry.subtotalUsd)} est.).
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#142238] flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-[#c99700]" />
              Heavy-Freight Quote
            </h2>
            <span className="text-[10px] font-mono-num text-slate-500">Est.</span>
          </div>
          <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs">
            <MapPin className="w-3.5 h-3.5 text-[#c99700] shrink-0" />
            <select
              value={PIN_ZONES.some((p) => p.pinCode === pinCode) ? pinCode : 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') onChangePin(e.target.value);
              }}
              className="flex-1 bg-transparent font-mono-num font-semibold text-[#142238] focus:outline-none cursor-pointer"
            >
              {PIN_ZONES.map((z) => (
                <option key={z.pinCode} value={z.pinCode}>
                  {z.pinCode} — {z.city}
                </option>
              ))}
              {!PIN_ZONES.some((p) => p.pinCode === pinCode) && (
                <option value="custom">
                  {freight.pinCode} — {freight.city}
                </option>
              )}
            </select>
          </label>
          <div className="space-y-1 text-xs font-mono-num">
            <div className="flex justify-between">
              <span className="text-slate-600">{tFin.surface} ({freight.surfaceDays})</span>
              <span className="font-semibold text-[#142238]">{formatInr(freight.surfaceInr)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">{tFin.air} ({freight.airDays})</span>
              <span className="font-semibold text-[#142238]">{formatInr(freight.airInr)}</span>
            </div>
            <div className="text-[10px] text-slate-500">
              {freight.chargeableMassKg} kg chargeable · {tFin.cratingNote}
            </div>
          </div>
        </div>
      </div>

      {/* Live 5-Stage Shipment Tracker */}
      <ShipmentTracker orders={orders} t={tTrack} onAdvanceStage={onAdvanceStage} />
    </div>
  );
}
