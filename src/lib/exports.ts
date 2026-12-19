import {
  CadConfig,
  EngineeringCourse,
  FreightQuote,
  MachineSpec,
  MaterialSpec,
  TelemetrySnapshot,
} from '../types/zephyr';
import { formatInr, formatUsd } from './engineering';

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportBomCsv(
  machine: MachineSpec,
  material: MaterialSpec,
  config: CadConfig,
  telemetry: TelemetrySnapshot,
  freight: FreightQuote,
): void {
  const rows = [
    ['Field', 'Value'],
    ['Platform', 'ZephyrMart Open Agentic Supply-Chain Exchange'],
    ['SKU', machine.sku],
    ['Equipment', machine.name.en],
    ['Supplier', `${machine.supplier.name} (${machine.supplier.city})`],
    ['Certification', machine.supplier.certification],
    ['Material Grade', material.name],
    ['Diameter / Width (mm)', String(config.diameterMm)],
    ['Height / Length (mm)', String(config.heightMm)],
    ['Wall / Blade Thickness (mm)', String(config.thicknessMm)],
    ['Volume (cm3)', String(telemetry.volumeCm3)],
    ['Surface Area (cm2)', String(telemetry.surfaceAreaCm2)],
    ['Net Mass Each (kg)', String(telemetry.netMassKg)],
    ['Safety Factor', String(telemetry.safetyFactor)],
    ['Tolerance', telemetry.toleranceSpec],
    ['Quantity', String(config.quantity)],
    ['Bulk Discount (%)', String(telemetry.discountPct)],
    ['Unit Price (INR)', String(telemetry.unitPriceInr)],
    ['Unit Price (USD)', telemetry.unitPriceUsd.toFixed(2)],
    ['Subtotal (INR)', String(telemetry.subtotalInr)],
    ['Delivery PIN', `${freight.pinCode} (${freight.city})`],
    ['Surface Freight (INR)', String(freight.surfaceInr)],
    ['Air Freight (INR)', String(freight.airInr)],
    ['Total Surface Estimate (INR)', String(telemetry.subtotalInr + freight.surfaceInr)],
    ['Generated At', new Date().toISOString()],
  ];
  const csv = rows
    .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
    .join('\n');
  triggerDownload(csv, `${machine.sku}-BOM-Quote.csv`, 'text/csv;charset=utf-8');
}

export function exportWordSpec(
  machine: MachineSpec,
  material: MaterialSpec,
  config: CadConfig,
  telemetry: TelemetrySnapshot,
  freight: FreightQuote,
): void {
  const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>${machine.name.en} — Specification</title></head>
<body style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.5; max-width: 780px; margin: 24px auto;">
  <h1 style="margin-bottom: 4px; color: #0f172a;">ZephyrMart Engineering Specification &amp; RFQ</h1>
  <p style="margin-top: 0; color: #475569;">SKU: ${machine.sku} &nbsp;|&nbsp; Generated: ${new Date().toLocaleString('en-IN')}</p>
  <hr style="border: 1px solid #cbd5e1;" />
  <h2>1. Selected Equipment</h2>
  <p><strong>${machine.name.en}</strong> — ${machine.subtitle.en}</p>
  <p>Supplier: ${machine.supplier.name}, ${machine.supplier.city} (${machine.supplier.certification})</p>
  <h2>2. Parametric CAD &amp; Material Telemetry</h2>
  <table border="1" cellspacing="0" cellpadding="8" style="border-collapse: collapse; width: 100%;">
    <tr><th align="left">Parameter</th><th align="left">Value</th></tr>
    <tr><td>Material Grade</td><td>${material.name} (${material.densityGcm3} g/cm³)</td></tr>
    <tr><td>Dimensions (Ø × H × T)</td><td>${config.diameterMm} mm × ${config.heightMm} mm × ${config.thicknessMm} mm</td></tr>
    <tr><td>Volume / Surface Area</td><td>${telemetry.volumeCm3} cm³ / ${telemetry.surfaceAreaCm2} cm²</td></tr>
    <tr><td>Net Mass (per unit)</td><td>${telemetry.netMassKg} kg</td></tr>
    <tr><td>Safety Factor</td><td>${telemetry.safetyFactor}×</td></tr>
    <tr><td>Tolerance Class</td><td>${telemetry.toleranceSpec}</td></tr>
  </table>
  <h2>3. Commercial Bulk Pricing &amp; Delhivery Freight</h2>
  <table border="1" cellspacing="0" cellpadding="8" style="border-collapse: collapse; width: 100%;">
    <tr><td>Quantity</td><td>${config.quantity} unit(s) (${telemetry.discountPct}% bulk discount)</td></tr>
    <tr><td>Unit Price</td><td>${formatInr(telemetry.unitPriceInr)} (${formatUsd(telemetry.unitPriceUsd)})</td></tr>
    <tr><td>Configured Subtotal</td><td><strong>${formatInr(telemetry.subtotalInr)}</strong></td></tr>
    <tr><td>Delivery Destination</td><td>${freight.pinCode} — ${freight.city}, ${freight.state}</td></tr>
    <tr><td>Surface Cargo Freight</td><td>${formatInr(freight.surfaceInr)} (${freight.surfaceDays})</td></tr>
    <tr><td>Air Express Freight</td><td>${formatInr(freight.airInr)} (${freight.airDays})</td></tr>
  </table>
</body>
</html>`;
  triggerDownload(html, `${machine.sku}-Engineering-Spec.doc`, 'application/msword');
}

export function exportExecutiveBrief(
  machine: MachineSpec,
  material: MaterialSpec,
  config: CadConfig,
  telemetry: TelemetrySnapshot,
  freight: FreightQuote,
): void {
  const lines = [
    'ZEPHYRMART — ENGINEERING & SUPPLY-CHAIN EXECUTIVE BRIEF',
    '=======================================================',
    `Date: ${new Date().toLocaleString('en-IN')}`,
    `Equipment: ${machine.name.en} (${machine.sku})`,
    `Supplier: ${machine.supplier.name} · ${machine.supplier.city} (${machine.supplier.certification})`,
    '',
    'PARAMETRIC 3D CAD & PHYSICS',
    `  Material:       ${material.name}`,
    `  Dimensions:     ${config.diameterMm} mm (D) × ${config.heightMm} mm (H) × ${config.thicknessMm} mm (T)`,
    `  Volume:         ${telemetry.volumeCm3} cm³`,
    `  Surface Area:   ${telemetry.surfaceAreaCm2} cm²`,
    `  Net Mass/Unit:  ${telemetry.netMassKg} kg`,
    `  Safety Factor:  ${telemetry.safetyFactor}×`,
    `  Tolerance:      ${telemetry.toleranceSpec}`,
    '',
    'OFBUSINESS BULK & CREDIT SUMMARY',
    `  Order Qty:      ${config.quantity} unit(s) (${telemetry.discountPct}% tier discount)`,
    `  Unit Price:     ${formatInr(telemetry.unitPriceInr)} / ${formatUsd(telemetry.unitPriceUsd)}`,
    `  Subtotal:       ${formatInr(telemetry.subtotalInr)} / ${formatUsd(telemetry.subtotalUsd)}`,
    `  30-Day Credit:  ${formatInr(telemetry.creditOptions[1].totalInr)} (0% MSME net-30)`,
    `  90-Day Credit:  ${formatInr(telemetry.creditOptions[3].monthlyEmiInr)} / mo × 3`,
    '',
    'DELHIVERY HEAVY-FREIGHT QUOTE',
    `  Destination:    ${freight.pinCode} (${freight.city}, ${freight.state})`,
    `  Chargeable Wt:  ${freight.chargeableMassKg} kg`,
    `  Surface Cargo:  ${formatInr(freight.surfaceInr)} (${freight.surfaceDays})`,
    `  Air Express:    ${formatInr(freight.airInr)} (${freight.airDays})`,
    '',
    'OPEN AGENTIC WEB METADATA',
    '  Manifest:       ./agent-manifest.json',
    '  Network Graph:  ./zephyrmart.network.json',
    '  MCP Descriptor: ./agent-mcp.json',
  ];
  triggerDownload(lines.join('\n'), `${machine.sku}-Executive-Brief.txt`, 'text/plain;charset=utf-8');
}

export function exportCourseSyllabus(
  course: EngineeringCourse,
  format: 'doc' | 'csv' | 'txt',
): void {
  const slug = `ZephyrAcademy-${course.id}`;
  if (format === 'csv') {
    const rows = [
      ['Course', course.title.en],
      ['Instructor', course.instructor],
      ['Standard', course.draftingStandard],
      ['CAD Tool Focus', course.cadToolFocus],
      [],
      ['Module #', 'Title', 'Duration (min)', 'Lab Exercise'],
      ...course.modules.map((m, i) => [String(i + 1), m.title, String(m.durationMin), m.labTask]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    triggerDownload(csv, `${slug}-Syllabus.csv`, 'text/csv;charset=utf-8');
    return;
  }

  if (format === 'doc') {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${course.title.en}</title></head>
<body style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.5; max-width: 760px; margin: 24px auto;">
  <h1>${course.title.en}</h1>
  <p><strong>Instructor:</strong> ${course.instructor} &nbsp;|&nbsp; <strong>Level:</strong> ${course.level} &nbsp;|&nbsp; <strong>Duration:</strong> ${course.totalHours}h</p>
  <p><strong>CAD Focus:</strong> ${course.cadToolFocus} &nbsp;|&nbsp; <strong>Drafting Standard:</strong> ${course.draftingStandard}</p>
  <p>${course.summary.en}</p>
  <table border="1" cellspacing="0" cellpadding="8" style="border-collapse: collapse; width: 100%;">
    <tr><th>#</th><th align="left">Module</th><th>Min</th><th align="left">Manual Drafting / CAD Lab</th></tr>
    ${course.modules
      .map(
        (m, i) =>
          `<tr><td>${i + 1}</td><td>${m.title}</td><td>${m.durationMin}</td><td>${m.labTask}</td></tr>`,
      )
      .join('')}
  </table>
</body></html>`;
    triggerDownload(html, `${slug}-Syllabus.doc`, 'application/msword');
    return;
  }

  const lines = [
    course.title.en.toUpperCase(),
    `Instructor: ${course.instructor} | Level: ${course.level} | Hours: ${course.totalHours}`,
    `CAD Focus: ${course.cadToolFocus} | Standard: ${course.draftingStandard}`,
    '',
    ...course.modules.map((m, i) => `${i + 1}. ${m.title} (${m.durationMin}m)\n   Lab: ${m.labTask}`),
  ];
  triggerDownload(lines.join('\n'), `${slug}-Syllabus.txt`, 'text/plain;charset=utf-8');
}

export async function downloadCompanionManifests(): Promise<number> {
  const files = ['agent-manifest.json', 'zephyrmart.network.json'];
  let downloaded = 0;
  for (const file of files) {
    try {
      const res = await fetch(`./${file}`);
      if (!res.ok) continue;
      const text = await res.text();
      triggerDownload(text, file, 'application/json;charset=utf-8');
      downloaded++;
    } catch {
      // Skip unreachable files silently
    }
  }
  return downloaded;
}
