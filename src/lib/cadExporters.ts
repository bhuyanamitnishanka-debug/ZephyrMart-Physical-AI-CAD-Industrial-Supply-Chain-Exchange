import * as THREE from 'three';
import { CadConfig, MachineSpec, MaterialSpec, TelemetrySnapshot } from '../types/zephyr';

export interface PrintabilityMetrics {
  bboxMm: { x: number; y: number; z: number };
  triangleCount: number;
  meshVolumeCm3: number;
  plaWeightG: number;
  petgWeightG: number;
  estPrintMinutes: number;
  bedFitOk: boolean;
  fitNote: string;
}

export type CadExportFormat = 'stl' | 'step' | 'fcmacro' | 'cadquery' | 'openscad';

function triggerDownload(content: string | Blob, filename: string, mimeType: string): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function getWorldTriangles(root: THREE.Object3D): {
  triangles: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3]>;
  box: THREE.Box3;
} {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const triangles: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3]> = [];

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const geom = mesh.geometry as THREE.BufferGeometry;
    const pos = geom.getAttribute('position');
    if (!pos) return;
    const index = geom.getIndex();
    const mat = mesh.matrixWorld;

    const readVec = (idx: number) =>
      new THREE.Vector3(pos.getX(idx), pos.getY(idx), pos.getZ(idx)).applyMatrix4(mat);

    if (index) {
      for (let i = 0; i < index.count; i += 3) {
        triangles.push([
          readVec(index.getX(i)),
          readVec(index.getX(i + 1)),
          readVec(index.getX(i + 2)),
        ]);
      }
    } else {
      for (let i = 0; i < pos.count; i += 3) {
        if (i + 2 >= pos.count) break;
        triangles.push([readVec(i), readVec(i + 1), readVec(i + 2)]);
      }
    }
  });

  return { triangles, box };
}

/**
 * Estimates FDM 3D-printability metrics from a Three.js Object3D using
 * signed-triangle volume normalized to the target CAD bounding dimensions (mm).
 * Note: Illustrative client-side estimate only (not a sliced G-code guarantee).
 */
export function computePrintabilityMetrics(
  root: THREE.Object3D,
  config: CadConfig,
): PrintabilityMetrics {
  const { triangles, box } = getWorldTriangles(root);
  const rawSize = new THREE.Vector3();
  box.getSize(rawSize);
  const maxRaw = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
  const targetMaxMm = Math.max(config.diameterMm, config.heightMm, 40);
  const scaleMm = targetMaxMm / maxRaw;

  let signedVolRaw = 0;
  const cross = new THREE.Vector3();
  for (const [a, b, c] of triangles) {
    cross.crossVectors(b, c);
    signedVolRaw += a.dot(cross) / 6;
  }

  const volMm3 = Math.abs(signedVolRaw) * Math.pow(scaleMm, 3);
  const meshVolumeCm3 = Math.max(1, Number((volMm3 / 1000).toFixed(1)));

  // Effective FDM fill factor for typical 20% gyroid infill + 3 perimeters
  const effectiveVolCm3 = Math.max(1.5, meshVolumeCm3 * 0.34);
  const plaWeightG = Math.round(effectiveVolCm3 * 1.24);
  const petgWeightG = Math.round(effectiveVolCm3 * 1.27);
  // Rough 0.2mm layer volumetric deposition rate (~4.5 cm3/hr -> ~13 min/cm3 effective)
  const estPrintMinutes = Math.max(18, Math.round(effectiveVolCm3 * 3.2));

  const bboxMm = {
    x: Math.round(rawSize.x * scaleMm),
    y: Math.round(rawSize.z * scaleMm),
    z: Math.round(rawSize.y * scaleMm),
  };

  const bedFitOk = bboxMm.x <= 250 && bboxMm.y <= 250 && bboxMm.z <= 250;
  const fitNote = bedFitOk
    ? 'Fits standard 250×250×250 mm desktop bed'
    : 'Exceeds 250 mm bed — scale down or split assembly';

  return {
    bboxMm,
    triangleCount: triangles.length,
    meshVolumeCm3,
    plaWeightG,
    petgWeightG,
    estPrintMinutes,
    bedFitOk,
    fitNote,
  };
}

/**
 * Exports a lightweight ISO-10303-21 AP214 ASCII STEP file (FACETED_BREP)
 * converting Three.js Y-up coordinates into standard CAD Z-up millimeters.
 */
export function exportStepFromObject3D(
  root: THREE.Object3D,
  machine: MachineSpec,
  config: CadConfig,
): number {
  const { triangles, box } = getWorldTriangles(root);
  const rawSize = new THREE.Vector3();
  box.getSize(rawSize);
  const maxRaw = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
  const targetMaxMm = Math.max(config.diameterMm, config.heightMm, 40);
  const scaleMm = targetMaxMm / maxRaw;

  // Cap face count so browser downloads stay instant and CAD viewers open cleanly
  const MAX_FACES = 1400;
  const step = Math.max(1, Math.ceil(triangles.length / MAX_FACES));
  const sampled = triangles.filter((_, idx) => idx % step === 0);

  let nextId = 1;
  const lines: string[] = [];
  const add = (expr: string) => {
    const id = nextId++;
    lines.push(`#${id}=${expr};`);
    return id;
  };

  const pointMap = new Map<string, number>();
  const getPointId = (v: THREE.Vector3) => {
    // Convert Three.js Y-up -> CAD Z-up: (x, -z, y)
    const x = Number((v.x * scaleMm).toFixed(3));
    const y = Number((-v.z * scaleMm).toFixed(3));
    const z = Number((v.y * scaleMm).toFixed(3));
    const key = `${x},${y},${z}`;
    const cached = pointMap.get(key);
    if (cached) return cached;
    const pid = add(`CARTESIAN_POINT('',(${x},${y},${z}))`);
    pointMap.set(key, pid);
    return pid;
  };

  const originId = add(`CARTESIAN_POINT('',(0.,0.,0.))`);
  const zDirId = add(`DIRECTION('',(0.,0.,1.))`);
  const xDirId = add(`DIRECTION('',(1.,0.,0.))`);
  const axisId = add(`AXIS2_PLACEMENT_3D('',#${originId},#${zDirId},#${xDirId})`);

  const faceIds: number[] = [];
  for (const [a, b, c] of sampled) {
    const p1 = getPointId(a);
    const p2 = getPointId(b);
    const p3 = getPointId(c);
    if (p1 === p2 || p2 === p3 || p1 === p3) continue;
    const loopId = add(`POLY_LOOP('',(#${p1},#${p2},#${p3}))`);
    const boundId = add(`FACE_OUTER_BOUND('',#${loopId},.T.)`);
    // Compute plane normal in Z-up frame
    const az = new THREE.Vector3(a.x, -a.z, a.y);
    const bz = new THREE.Vector3(b.x, -b.z, b.y);
    const cz = new THREE.Vector3(c.x, -c.z, c.y);
    const n = new THREE.Vector3().subVectors(bz, az).cross(new THREE.Vector3().subVectors(cz, az));
    if (n.lengthSq() < 1e-10) continue;
    n.normalize();
    const nDir = add(
      `DIRECTION('',(${n.x.toFixed(5)},${n.y.toFixed(5)},${n.z.toFixed(5)}))`,
    );
    const plAxis = add(`AXIS2_PLACEMENT_3D('',#${p1},#${nDir},$)`);
    const plane = add(`PLANE('',#${plAxis})`);
    faceIds.push(add(`ADVANCED_FACE('',(#${boundId}),#${plane},.T.)`));
  }

  const shellId = add(`CLOSED_SHELL('',(${faceIds.map((id) => `#${id}`).join(',')}))`);
  const brepId = add(`FACETED_BREP('${machine.sku}',#${shellId})`);
  const shapeRepId = nextId;
  const ctxId = nextId + 1;
  const uncId = nextId + 2;
  const lenUnitId = nextId + 3;
  const angUnitId = nextId + 4;
  const solidUnitId = nextId + 5;
  add(`FACETED_BREP_SHAPE_REPRESENTATION('${machine.sku}',(#${brepId},#${axisId}),#${ctxId})`);
  add(
    `(GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#${uncId})) GLOBAL_UNIT_ASSIGNED_CONTEXT((#${lenUnitId},#${angUnitId},#${solidUnitId})) REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY'))`,
  );
  add(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-03),#${lenUnitId},'distance_accuracy_value','confusion accuracy')`);
  add(`(LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.))`);
  add(`(NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.))`);
  add(`(NAMED_UNIT(*) SOLID_ANGLE_UNIT() SI_UNIT($,.STERADIAN.))`);
  void shapeRepId;

  const nowIso = new Date().toISOString().replace(/\.\d+Z$/, '');
  const header = [
    'ISO-10303-21;',
    'HEADER;',
    `FILE_DESCRIPTION(('ZephyrMart x Yantra-Scan3D Illustrative FACETED_BREP STEP Preview (${machine.name.en})'),'2;1');`,
    `FILE_NAME('${machine.sku.toLowerCase()}-preview.step','${nowIso}',('ZephyrMart CAD Studio'),('ZephyrMart Open Engineering Exchange'),'Yantra-Scan3D Client Exporter','ZephyrMart Browser v2.0','Illustrative preview only');`,
    `FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));`,
    'ENDSEC;',
    'DATA;',
    ...lines,
    'ENDSEC;',
    'END-ISO-10303-21;',
  ].join('\n');

  triggerDownload(header, `${machine.sku.toLowerCase()}-preview.step`, 'application/step');
  return faceIds.length;
}

/**
 * Generates an editable FreeCAD Python macro (.FCMacro) encoding the parametric envelope.
 */
export function exportFreeCadMacro(
  machine: MachineSpec,
  material: MaterialSpec,
  config: CadConfig,
  telemetry: TelemetrySnapshot,
): void {
  const safeName = machine.sku.replace(/[^A-Za-z0-9_]/g, '_');
  const script = `# -*- coding: utf-8 -*-
# ZephyrMart x Yantra-Scan3D — FreeCAD Parametric Macro (.FCMacro)
# Equipment: ${machine.name.en} (${machine.sku})
# Material:  ${material.name} (${material.densityGcm3} g/cm3)
# Est. Mass: ${telemetry.netMassKg} kg | Est. SF: ${telemetry.safetyFactor}x (Illustrative only)
#
# Run inside FreeCAD: Macro -> Macros... -> Execute

import FreeCAD as App
import Part

DIAMETER_MM = ${config.diameterMm}
HEIGHT_MM = ${config.heightMm}
WALL_THICKNESS_MM = ${config.thicknessMm}

doc = App.newDocument("${safeName}")

outer = Part.makeCylinder(DIAMETER_MM / 2.0, HEIGHT_MM)
inner_radius = max(4.0, (DIAMETER_MM / 2.0) - WALL_THICKNESS_MM)
inner = Part.makeCylinder(inner_radius, HEIGHT_MM)
shell = outer.cut(inner)

flange = Part.makeCylinder((DIAMETER_MM / 2.0) + max(8.0, WALL_THICKNESS_MM * 1.4), max(8.0, WALL_THICKNESS_MM * 1.2))
flange_bore = Part.makeCylinder(inner_radius, max(8.0, WALL_THICKNESS_MM * 1.2))
flange_ring = flange.cut(flange_bore)

assembly = shell.fuse(flange_ring)
obj = doc.addObject("Part::Feature", "${safeName}_Envelope")
obj.Shape = assembly
obj.Label = "${machine.name.en} (Illustrative Envelope)"

doc.recompute()
try:
    import FreeCADGui as Gui
    Gui.ActiveDocument.ActiveView.viewAxonometric()
    Gui.SendMsgToActiveView("ViewFit")
except Exception:
    pass
`;
  triggerDownload(script, `${machine.sku.toLowerCase()}-freecad.FCMacro`, 'text/x-python;charset=utf-8');
}

/**
 * Generates an editable CadQuery / TextoCAD Python script (.py).
 */
export function exportCadQueryScript(
  machine: MachineSpec,
  material: MaterialSpec,
  config: CadConfig,
  telemetry: TelemetrySnapshot,
): void {
  const script = `"""
ZephyrMart x Yantra-Scan3D — CadQuery / TextoCAD Parametric Script
Equipment: ${machine.name.en} (${machine.sku})
Material:  ${material.name} (${material.densityGcm3} g/cm3)
Est. Mass: ${telemetry.netMassKg} kg | Volume: ${telemetry.volumeCm3} cm3 | SF (Est.): ${telemetry.safetyFactor}x

Note: Illustrative parametric envelope for prototyping and education.
Install: pip install cadquery
"""
import cadquery as cq

DIAMETER_MM = ${config.diameterMm}
HEIGHT_MM = ${config.heightMm}
THICKNESS_MM = ${config.thicknessMm}
BORE_MM = max(8.0, DIAMETER_MM - 2.0 * THICKNESS_MM)
FLANGE_OD_MM = DIAMETER_MM + max(16.0, THICKNESS_MM * 2.4)
FLANGE_H_MM = max(8.0, THICKNESS_MM * 1.2)

body = (
    cq.Workplane("XY")
    .circle(DIAMETER_MM / 2.0)
    .circle(BORE_MM / 2.0)
    .extrude(HEIGHT_MM)
)

flange = (
    cq.Workplane("XY")
    .circle(FLANGE_OD_MM / 2.0)
    .circle(BORE_MM / 2.0)
    .extrude(FLANGE_H_MM)
    .faces(">Z")
    .workplane()
    .polarArray((FLANGE_OD_MM + DIAMETER_MM) / 4.0, 0, 360, 6)
    .circle(max(3.0, THICKNESS_MM * 0.25))
    .cutThruAll()
)

result = body.union(flange)

if __name__ == "__main__":
    cq.exporters.export(result, "${machine.sku.toLowerCase()}.step")
    cq.exporters.export(result, "${machine.sku.toLowerCase()}.stl")
`;
  triggerDownload(script, `${machine.sku.toLowerCase()}-cadquery.py`, 'text/x-python;charset=utf-8');
}

/**
 * Generates an editable OpenSCAD parametric source file (.scad).
 */
export function exportOpenScadSource(
  machine: MachineSpec,
  material: MaterialSpec,
  config: CadConfig,
  telemetry: TelemetrySnapshot,
): void {
  const script = `// ZephyrMart x Yantra-Scan3D — OpenSCAD Parametric Source
// Equipment: ${machine.name.en} (${machine.sku})
// Material:  ${material.name} (${material.densityGcm3} g/cm3)
// Est. Mass: ${telemetry.netMassKg} kg | Est. SF: ${telemetry.safetyFactor}x (Illustrative only)

$fn = 64;

diameter_mm   = ${config.diameterMm};
height_mm     = ${config.heightMm};
thickness_mm  = ${config.thicknessMm};
bolt_count    = 6;

inner_d = max(8, diameter_mm - 2 * thickness_mm);
flange_od = diameter_mm + max(16, thickness_mm * 2.4);
flange_h = max(8, thickness_mm * 1.2);
bolt_circle = (flange_od + diameter_mm) / 2;

module envelope() {
  union() {
    // Primary cylindrical shell
    difference() {
      cylinder(d = diameter_mm, h = height_mm);
      translate([0, 0, -0.5])
        cylinder(d = inner_d, h = height_mm + 1);
    }
    // Bolted mounting flange
    difference() {
      cylinder(d = flange_od, h = flange_h);
      translate([0, 0, -0.5])
        cylinder(d = inner_d, h = flange_h + 1);
      for (i = [0 : bolt_count - 1]) {
        angle = i * (360 / bolt_count);
        translate([
          (bolt_circle / 2) * cos(angle),
          (bolt_circle / 2) * sin(angle),
          -0.5
        ])
          cylinder(d = max(5, thickness_mm * 0.45), h = flange_h + 1);
      }
    }
  }
}

envelope();
`;
  triggerDownload(script, `${machine.sku.toLowerCase()}-model.scad`, 'text/plain;charset=utf-8');
}
