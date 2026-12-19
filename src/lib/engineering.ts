import {
  BulkTier,
  CadConfig,
  CreditOption,
  FinancingTerm,
  FreightQuote,
  MachineSpec,
  MaterialSpec,
  TelemetrySnapshot,
} from '../types/zephyr';
import { getMachineById, getMaterialById, lookupPinZone, USD_RATE } from '../data/catalog';

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount < 100 ? 2 : 0,
  }).format(amount);
}

export function getBulkDiscountPct(qty: number): number {
  if (qty >= 20) return 14;
  if (qty >= 5) return 7;
  return 0;
}

export function computeTelemetry(
  config: CadConfig,
  machineArg?: MachineSpec,
  materialArg?: MaterialSpec,
): TelemetrySnapshot {
  const machine = machineArg ?? getMachineById(config.machineId);
  const material = materialArg ?? getMaterialById(config.materialId);

  const dCm = config.diameterMm / 10;
  const hCm = config.heightMm / 10;
  const tCm = config.thicknessMm / 10;

  const grossCylVol = Math.PI * Math.pow(dCm / 2, 2) * hCm;
  const thicknessRatio = Math.min(1.55, Math.max(0.55, tCm / (machine.baseDimensions.thicknessMm / 10)));
  const volumeCm3 = Math.max(40, grossCylVol * machine.shapeFillFactor * (0.68 + 0.32 * thicknessRatio));
  const surfaceAreaCm2 = Math.PI * dCm * hCm + 2 * Math.PI * Math.pow(dCm / 2, 2) * (0.9 + 0.25 * machine.shapeFillFactor);
  const netMassKg = Math.max(0.25, (volumeCm3 * material.densityGcm3) / 1000);

  const baseScaleRatio =
    (config.diameterMm / machine.baseDimensions.diameterMm) *
    (config.heightMm / machine.baseDimensions.heightMm);
  const rawMaterialCostInr = Math.round(netMassKg * material.rateInrPerKg);
  const sizeAdjustedFabInr = machine.baseFabricationInr * (0.55 + 0.45 * Math.sqrt(Math.max(0.25, baseScaleRatio)));
  const baseUnitPriceInr = Math.round(
    (sizeAdjustedFabInr + rawMaterialCostInr * machine.manufacturingMultiplier) / 100,
  ) * 100;

  const tiersSpec: Array<{ label: string; minQty: number; maxQty: number | null; discountPct: number }> = [
    { label: '1–4 units', minQty: 1, maxQty: 4, discountPct: 0 },
    { label: '5–19 units', minQty: 5, maxQty: 19, discountPct: 7 },
    { label: '20+ units', minQty: 20, maxQty: null, discountPct: 14 },
  ];

  const bulkTiers: BulkTier[] = tiersSpec.map((t) => {
    const unitPriceInr = Math.round(baseUnitPriceInr * (1 - t.discountPct / 100));
    return {
      ...t,
      unitPriceInr,
      unitPriceUsd: unitPriceInr / USD_RATE,
    };
  });

  const discountPct = getBulkDiscountPct(config.quantity);
  const unitPriceInr = Math.round(baseUnitPriceInr * (1 - discountPct / 100));
  const unitPriceUsd = unitPriceInr / USD_RATE;
  const subtotalInr = unitPriceInr * config.quantity;
  const subtotalUsd = subtotalInr / USD_RATE;

  const strengthIndex = material.yieldStrengthMpa / 280;
  const thicknessBonus = Math.min(1.8, config.thicknessMm / machine.baseDimensions.thicknessMm);
  const safetyFactor = Math.min(6.4, Math.max(1.15, Number((1.35 * strengthIndex * (0.65 + 0.35 * thicknessBonus)).toFixed(2))));

  const toleranceSpec =
    config.machineId === 'spindle' || config.machineId === 'turbojet'
      ? '±0.005 mm ISO IT5'
      : config.machineId === 'gearbox' || config.machineId === 'custom'
        ? '±0.02 mm ISO IT7'
        : '±0.10 mm ISO 2768-m';

  const creditSpecs: Array<{ term: FinancingTerm; days: number; label: string; interestPct: number; months: number; dueNote: string }> = [
    { term: 'instant', days: 0, label: 'Instant Buy', interestPct: 0, months: 1, dueNote: 'Immediate dispatch' },
    { term: 'credit_30', days: 30, label: '30-Day Credit', interestPct: 0, months: 1, dueNote: '0% MSME net-30' },
    { term: 'credit_60', days: 60, label: '60-Day Credit', interestPct: 1.5, months: 2, dueNote: '1.5% facility fee' },
    { term: 'credit_90', days: 90, label: '90-Day Credit', interestPct: 2.8, months: 3, dueNote: '2.8% facility fee' },
  ];

  const creditOptions: CreditOption[] = creditSpecs.map((c) => {
    const totalInr = Math.round(subtotalInr * (1 + c.interestPct / 100));
    return {
      term: c.term,
      days: c.days,
      label: c.label,
      interestPct: c.interestPct,
      totalInr,
      monthlyEmiInr: Math.round(totalInr / c.months),
      dueNote: c.dueNote,
    };
  });

  return {
    volumeCm3: Number(volumeCm3.toFixed(1)),
    surfaceAreaCm2: Number(surfaceAreaCm2.toFixed(1)),
    netMassKg: Number(netMassKg.toFixed(2)),
    safetyFactor,
    toleranceSpec,
    rawMaterialCostInr,
    baseUnitPriceInr,
    discountPct,
    unitPriceInr,
    unitPriceUsd,
    subtotalInr,
    subtotalUsd,
    bulkTiers,
    creditOptions,
  };
}

export function computeFreightQuote(totalMassKg: number, pinCode: string): FreightQuote {
  const zone = lookupPinZone(pinCode);
  const volumetricBuffer = totalMassKg * 1.12;
  const chargeableMassKg = Number(Math.max(1, volumetricBuffer).toFixed(1));
  const cratingInr = totalMassKg >= 60 ? 2200 : totalMassKg >= 15 ? 950 : 380;
  const surfaceInr = Math.round(Math.max(zone.minSurfaceInr, chargeableMassKg * zone.surfaceRatePerKg) + cratingInr);
  const airInr = Math.round(Math.max(zone.minAirInr, chargeableMassKg * zone.airRatePerKg) + cratingInr);

  return {
    pinCode: zone.pinCode,
    city: zone.city,
    state: zone.state,
    hubDistanceKm: zone.hubDistanceKm,
    chargeableMassKg,
    surfaceInr,
    airInr,
    surfaceDays: zone.surfaceDays,
    airDays: zone.airDays,
    cratingInr,
  };
}
