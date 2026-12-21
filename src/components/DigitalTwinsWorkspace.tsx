import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Car,
  Compass,
  Download,
  FileCode2,
  FileSpreadsheet,
  Flame,
  Info,
  Package,
  Route,
  ShieldAlert,
  Truck,
  X,
} from 'lucide-react';
import { TriModalCorridorVideo3D } from './cad/TriModalCorridorVideo3D';
import { AutoShowroomTurntable3D } from './cad/AutoShowroomTurntable3D';
import { LostWaxViewer } from './cad/LostWaxViewer';

type SubTab = 'corridor' | 'showroom' | 'casting_mcp';

interface BomItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  est_weight_kg: number;
  est_unit_inr: number;
  routing_tier: 'rapid_drone_target' | 'same_day_ground' | 'heavy_freight';
  drone_eligible_requested_target?: boolean;
  carrier_verification_required?: boolean;
}

interface McpLogisticsPayload {
  schema_version: string;
  source_agent: string;
  project_context: {
    module_id: string;
    title?: string;
    cad_assembly_mode: string;
    manufacturing_validation: string;
  };
  bom_items: BomItem[];
  procurement: {
    status: string;
    target_connector: string;
    currency: string;
    rfq_only: boolean;
  };
  logistics: {
    rapid_delivery_target_minutes: number;
    drone_eligibility_verified: boolean;
    order_bundling_requested: boolean;
    secure_pickup_required: boolean;
    origin_hub?: string;
    corridor_concept?: string;
    disclaimer?: string;
  };
  authorization: {
    buyer_approval_required: boolean;
    buyer_approved: boolean;
    allow_automatic_purchase: boolean;
    test_mode: boolean;
  };
}

const CORRIDOR_ZONES = [
  {
    zone: 'Zone 01',
    name: 'BBI Air-Cargo Intermodal Link',
    scope: 'Air-to-rail/barge transfer apron & sorting shed',
    capexCr: 34.0,
    revCrYr: 9.8,
    payback: '3.5 yrs',
  },
  {
    zone: 'Zone 02',
    name: 'Devi River Waterway Dredging & Docks',
    scope: 'Class-V shallow-draft barge terminals & nav markers',
    capexCr: 48.0,
    revCrYr: 11.4,
    payback: '4.2 yrs',
  },
  {
    zone: 'Zone 03',
    name: 'River-Bank Freight Rail (Double Track)',
    scope: 'Dedicated heavy-cargo spur, signaling & passing sidings',
    capexCr: 62.0,
    revCrYr: 15.2,
    payback: '4.1 yrs',
  },
  {
    zone: 'Zone 04',
    name: 'NH/SH Autonomous EV Freight Lane',
    scope: 'Dedicated EV truck corridor, safety barriers & charging bays',
    capexCr: 28.0,
    revCrYr: 7.4,
    payback: '3.8 yrs',
  },
  {
    zone: 'Zone 05',
    name: 'Astaranga Deepwater Port Integration',
    scope: 'Container yard, twin rail-to-port cranes & berth link',
    capexCr: 42.0,
    revCrYr: 9.9,
    payback: '4.2 yrs',
  },
  {
    zone: 'Zone 06',
    name: 'Rasulgarh–Khandagiri 360° Glass Hub',
    scope: '6.0 m motorized rotating glass auto showroom & EV plaza',
    capexCr: 15.0,
    revCrYr: 3.9,
    payback: '3.8 yrs',
  },
];

const ROUTING_META: Record<
  BomItem['routing_tier'],
  { label: string; className: string }
> = {
  rapid_drone_target: {
    label: 'Rapid Drone Target (Unverified)',
    className: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  same_day_ground: {
    label: 'Same-Day Ground',
    className: 'bg-sky-100 text-sky-900 border-sky-300',
  },
  heavy_freight: {
    label: 'Heavy Freight',
    className: 'bg-slate-200 text-slate-800 border-slate-300',
  },
};

export function DigitalTwinsWorkspace() {
  const [subTab, setSubTab] = useState<SubTab>('corridor');
  const [payload, setPayload] = useState<McpLogisticsPayload | null>(null);
  const [schemaText, setSchemaText] = useState<string | null>(null);
  const [schemaModalOpen, setSchemaModalOpen] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (subTab !== 'casting_mcp' || payload) return;
    let active = true;
    fetch('./data/zephyrmart_mcp_logistics.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<McpLogisticsPayload>;
      })
      .then((data) => {
        if (active) setPayload(data);
      })
      .catch(() => {
        if (active) setLoadError('Could not load demo BOM payload from ./data/zephyrmart_mcp_logistics.json.');
      });
    return () => {
      active = false;
    };
  }, [subTab, payload]);

  const handleInspectSchema = async () => {
    if (!schemaText) {
      try {
        const res = await fetch('./schemas/zephyrmart_mcp_bom_logistics.schema.json');
        const txt = await res.text();
        setSchemaText(txt);
      } catch {
        setSchemaText('// Unable to load ./schemas/zephyrmart_mcp_bom_logistics.schema.json');
      }
    }
    setSchemaModalOpen(true);
  };

  const handleDownloadBomJson = () => {
    if (!payload) return;
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zephyrmart_mcp_logistics.json';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleExportRfqCsv = () => {
    if (!payload) return;
    const header = [
      'ID',
      'Material',
      'Category',
      'Qty',
      'Unit',
      'EstWeightKg',
      'EstUnitINR',
      'EstLineINR',
      'RoutingTier',
      'CarrierVerificationRequired',
    ];
    const rows = payload.bom_items.map((it) => [
      it.id,
      `"${it.name.replace(/"/g, '""')}"`,
      `"${it.category.replace(/"/g, '""')}"`,
      it.quantity,
      it.unit,
      it.est_weight_kg,
      it.est_unit_inr,
      Math.round(it.quantity * it.est_unit_inr),
      it.routing_tier,
      it.carrier_verification_required ? 'yes' : 'no',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zephyrmart-madhuchistavidhana-rfq.csv';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const totalCapex = CORRIDOR_ZONES.reduce((s, z) => s + z.capexCr, 0);
  const totalRev = CORRIDOR_ZONES.reduce((s, z) => s + z.revCrYr, 0);
  const bomTotalInr = payload
    ? payload.bom_items.reduce((s, it) => s + it.quantity * it.est_unit_inr, 0)
    : 0;
  const bomTotalWeightKg = payload
    ? payload.bom_items.reduce((s, it) => s + it.est_weight_kg, 0)
    : 0;

  return (
    <div className="space-y-5">
      {/* Header & Sub-tab Navigation */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
            <Compass className="w-3.5 h-3.5 text-[#FFC400]" />
            Physical-AI Infrastructure &amp; Metallurgy Twins
          </div>
          <h1 className="font-display text-2xl font-bold text-[#142238]">
            Digital Twins Studio
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Conceptual corridor fly-through, 360° glass auto showroom configurator, and Lost-Wax MCP BOM logistics bridge.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
          {(
            [
              { id: 'corridor', label: 'Tri-Modal Corridor', icon: Route },
              { id: 'showroom', label: '360° Auto Showroom', icon: Car },
              { id: 'casting_mcp', label: 'Lost-Wax & MCP BOM', icon: Flame },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#FFC400] text-[#142238] shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-tab 1: Tri-Modal Corridor */}
      {subTab === 'corridor' && (
        <div className="space-y-5">
          <TriModalCorridorVideo3D />

          <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_1fr] gap-4">
            {/* CAD Blueprint Reference */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#142238]">
                    Isometric CAD Concept Blueprint
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    CAD DWG NO: IND-TRI-LOG-2026-A · BBI Airport → Devi River → Astaranga Port (~72 km)
                  </p>
                </div>
                <span className="font-mono-num text-[10px] font-semibold px-2 py-1 rounded bg-amber-100 text-amber-900 border border-amber-200 shrink-0">
                  Proposed Concept
                </span>
              </div>
              <div className="bg-[#0c1424] p-2">
                <img
                  src="./assets/aistudio/image_ba4350a4.png"
                  alt="Odisha Tri-Modal Industrial Logistics Corridor isometric CAD concept blueprint"
                  className="w-full h-auto rounded-lg object-contain"
                />
              </div>
              <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                Conceptual visualization only — route alignment, port dredging, and rail spurs are not surveyed, permitted, or government-approved.
              </div>
            </div>

            {/* Engineering Dossier & 6-Zone CAPEX Table */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col gap-4 shadow-sm">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#142238]">
                    6-Zone Engineering Estimate
                  </h3>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    Conceptual Estimate
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Illustrative order-of-magnitude CAPEX, annual revenue potential, and payback breakdown across proposed corridor zones.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5">
                  <div className="text-[10px] font-medium text-amber-800">Total CAPEX</div>
                  <div className="font-mono-num text-sm sm:text-base font-bold text-[#142238]">
                    ₹{totalCapex.toFixed(0)} Cr
                  </div>
                </div>
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5">
                  <div className="text-[10px] font-medium text-emerald-800">Est. Revenue</div>
                  <div className="font-mono-num text-sm sm:text-base font-bold text-[#142238]">
                    ₹{totalRev.toFixed(1)} Cr/yr
                  </div>
                </div>
                <div className="rounded-lg bg-sky-50 border border-sky-200 p-2.5">
                  <div className="text-[10px] font-medium text-sky-800">Est. Payback</div>
                  <div className="font-mono-num text-sm sm:text-base font-bold text-[#142238]">
                    ~{(totalCapex / totalRev).toFixed(1)} yrs
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-[#142238] text-white">
                    <tr>
                      <th className="py-2 px-2.5 font-semibold">Zone</th>
                      <th className="py-2 px-2.5 font-semibold">Proposed Scope</th>
                      <th className="py-2 px-2.5 font-semibold text-right">CAPEX</th>
                      <th className="py-2 px-2.5 font-semibold text-right">Rev/yr</th>
                      <th className="py-2 px-2.5 font-semibold text-right">Payback</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {CORRIDOR_ZONES.map((z) => (
                      <tr key={z.zone} className="hover:bg-slate-50">
                        <td className="py-2 px-2.5 font-mono-num font-bold text-[#142238] whitespace-nowrap">
                          {z.zone}
                        </td>
                        <td className="py-2 px-2.5">
                          <div className="font-semibold text-[#142238]">{z.name}</div>
                          <div className="text-slate-500 text-[10px]">{z.scope}</div>
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono-num whitespace-nowrap">
                          ₹{z.capexCr.toFixed(1)} Cr
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono-num whitespace-nowrap text-emerald-700">
                          ₹{z.revCrYr.toFixed(1)} Cr
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono-num whitespace-nowrap text-slate-600">
                          {z.payback}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                All financial figures above are conceptual engineering estimates for portfolio planning and do not represent DPR-verified budgets or investment advice.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 2: 360° Rotating Glass Auto Showroom */}
      {subTab === 'showroom' && <AutoShowroomTurntable3D />}

      {/* Sub-tab 3: Lost-Wax Digital Twin & MCP BOM Logistics Bridge */}
      {subTab === 'casting_mcp' && (
        <div className="space-y-5">
          {/* Upgraded Lost-Wax Viewer with 3D arrows & rotating sprite labels */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="px-4 py-3 bg-[#142238] text-white flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#FFC400]" />
                <div>
                  <h3 className="font-display text-sm font-semibold">
                    Madhuchistavidhana &amp; Odisha Dhokra 3D Digital Twin
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Exploded-to-assembly cutaway with rotating 3D sprite callouts &amp; directional assembly arrows
                  </p>
                </div>
              </div>
              <span className="font-mono-num text-[10px] px-2 py-1 rounded bg-white/10 text-[#FFC400]">
                IND-CAST-MADHUCHISTAVIDHANA-001
              </span>
            </div>
            <div className="p-3 sm:p-4 bg-[#0f172a]">
              <LostWaxViewer />
            </div>
          </div>

          {/* Agentic Procurement & MCP BOM Panel */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="px-4 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Package className="w-4 h-4 text-[#142238]" />
                  <h3 className="font-display text-base font-bold text-[#142238]">
                    Agentic Procurement &amp; MCP BOM Bridge
                  </h3>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                    Demo Payload · Buyer Approval Required
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  ZephyrMart MCP BOM &amp; Rapid Logistics Schema v1.0 · No Live Amazon MCP or Prime Air API Connected
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleInspectSchema()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#142238] cursor-pointer"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  Inspect BOM Schema (JSON)
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBomJson}
                  disabled={!payload}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-[#142238] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download BOM JSON
                </button>
                <button
                  type="button"
                  onClick={handleExportRfqCsv}
                  disabled={!payload}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFC400] hover:bg-[#eab308] disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-[#142238] cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Export RFQ CSV
                </button>
              </div>
            </div>

            {loadError ? (
              <div className="p-5 flex items-center gap-2 text-xs text-rose-700 bg-rose-50">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {loadError}
              </div>
            ) : !payload ? (
              <div className="p-6 text-xs text-slate-500">Loading demo MCP BOM payload…</div>
            ) : (
              <div className="p-4 sm:p-5 space-y-4">
                {/* Summary Bar */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="text-[10px] text-slate-500">BOM Line Items</div>
                    <div className="font-mono-num text-base font-bold text-[#142238]">
                      {payload.bom_items.length}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="text-[10px] text-slate-500">Est. Total Mass</div>
                    <div className="font-mono-num text-base font-bold text-[#142238]">
                      {bomTotalWeightKg.toFixed(1)} kg
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="text-[10px] text-slate-500">Est. Raw Material</div>
                    <div className="font-mono-num text-base font-bold text-[#142238]">
                      ₹{Math.round(bomTotalInr).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-3">
                    <div className="text-[10px] text-amber-800">Auto-Purchase Gate</div>
                    <div className="font-mono-num text-sm font-bold text-amber-900 flex items-center gap-1 mt-0.5">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Blocked ({payload.authorization.allow_automatic_purchase ? 'On' : 'Off'})
                    </div>
                  </div>
                </div>

                {/* BOM Table with Weight-Based Routing Tier Badges */}
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-100 text-[#142238] border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Part ID</th>
                        <th className="py-2.5 px-3 font-semibold">Material / Role</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Qty</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Est. Weight</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Est. Line INR</th>
                        <th className="py-2.5 px-3 font-semibold">Proposed Routing Tier</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {payload.bom_items.map((item) => {
                        const meta = ROUTING_META[item.routing_tier];
                        return (
                          <tr key={item.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-mono-num text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                              {item.id}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-[#142238]">{item.name}</div>
                              <div className="text-[11px] text-slate-500">{item.category}</div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-num whitespace-nowrap">
                              {item.quantity} {item.unit}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-num whitespace-nowrap">
                              {item.est_weight_kg.toFixed(1)} kg
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-num font-semibold whitespace-nowrap">
                              ₹{Math.round(item.quantity * item.est_unit_inr).toLocaleString('en-IN')}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold ${meta.className}`}
                              >
                                <Truck className="w-3 h-3" />
                                {meta.label}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-600 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    {payload.logistics.disclaimer ??
                      'Demo payload only. Rapid 30-min drone routing (≤ 5 lb target) requires real carrier verification; no live Amazon MCP or Prime Air API is connected.'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* JSON Schema Inspector Modal */}
      {schemaModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
          onClick={() => setSchemaModalOpen(false)}
        >
          <div
            className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#142238] text-white flex items-center justify-between">
              <div className="font-display text-sm font-semibold flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-[#FFC400]" />
                zephyrmart_mcp_bom_logistics.schema.json (v1.0 Demo)
              </div>
              <button
                type="button"
                onClick={() => setSchemaModalOpen(false)}
                className="text-slate-300 hover:text-white cursor-pointer"
                aria-label="Close schema modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto p-4 bg-[#0f172a] text-emerald-200 text-[11px] font-mono leading-relaxed">
              {schemaText ?? 'Loading schema…'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
