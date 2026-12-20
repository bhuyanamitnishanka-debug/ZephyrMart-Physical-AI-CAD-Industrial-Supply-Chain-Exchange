import * as THREE from 'three';
import { MachineId, MaterialSpec } from '../../types/zephyr';

export interface AssemblyHandle {
  root: THREE.Group;
  parts: Array<{ object: THREE.Object3D; basePos: THREE.Vector3; explodeOffset: THREE.Vector3 }>;
  spinTargets: THREE.Object3D[];
  primaryMaterials: THREE.MeshStandardMaterial[];
  dispose: () => void;
}

function registerPart(
  parts: AssemblyHandle['parts'],
  root: THREE.Group,
  obj: THREE.Object3D,
  explodeX: number,
  explodeY: number,
  explodeZ: number,
) {
  root.add(obj);
  parts.push({
    object: obj,
    basePos: obj.position.clone(),
    explodeOffset: new THREE.Vector3(explodeX, explodeY, explodeZ),
  });
}

function createBoltRing(
  count: number,
  radius: number,
  boltRadius: number,
  boltHeight: number,
  mat: THREE.Material,
  axis: 'y' | 'x' | 'z' = 'y',
): THREE.InstancedMesh {
  const geo = new THREE.CylinderGeometry(boltRadius, boltRadius, boltHeight, 6);
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    if (axis === 'y') {
      dummy.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
      dummy.rotation.set(0, -a, 0);
    } else if (axis === 'z') {
      dummy.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      dummy.rotation.set(Math.PI / 2, 0, 0);
    } else {
      dummy.position.set(0, Math.cos(a) * radius, Math.sin(a) * radius);
      dummy.rotation.set(0, 0, Math.PI / 2);
    }
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.computeBoundingSphere();
  inst.castShadow = true;
  inst.receiveShadow = true;
  return inst;
}

export function buildMachineAssembly(
  machineId: MachineId,
  materialSpec: MaterialSpec,
  wireframe: boolean,
): AssemblyHandle {
  const root = new THREE.Group();
  const parts: AssemblyHandle['parts'] = [];
  const spinTargets: THREE.Object3D[] = [];
  const primaryMaterials: THREE.MeshStandardMaterial[] = [];

  const primaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(materialSpec.colorHex),
    metalness: materialSpec.metalness,
    roughness: materialSpec.roughness,
    wireframe,
  });
  primaryMaterials.push(primaryMat);

  const darkAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.45,
    roughness: 0.62,
    wireframe,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.96,
    roughness: 0.14,
    wireframe,
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xc8754b,
    metalness: 0.92,
    roughness: 0.22,
    wireframe,
  });

  const accentCyanMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.45,
    metalness: 0.3,
    roughness: 0.4,
    wireframe,
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.08,
    roughness: 0.85,
    wireframe,
  });

  const glowAmberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
    metalness: 0.15,
    roughness: 0.35,
    wireframe,
  });

  if (machineId === 'turbojet') {
    const casingGroup = new THREE.Group();
    const outerShell = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 1.55, 40), primaryMat);
    outerShell.rotation.z = Math.PI / 2;
    outerShell.castShadow = true;
    outerShell.receiveShadow = true;
    casingGroup.add(outerShell);

    const flangeA = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.12, 36), chromeMat);
    flangeA.rotation.z = Math.PI / 2;
    flangeA.position.x = -0.45;
    casingGroup.add(flangeA);

    const flangeBolts = createBoltRing(14, 0.77, 0.032, 0.18, darkAnodizedMat, 'x');
    flangeBolts.position.x = -0.45;
    casingGroup.add(flangeBolts);
    registerPart(parts, root, casingGroup, 0, 0.15, 0);

    // Intake shroud
    const intakePoints = [
      new THREE.Vector2(0.56, 0),
      new THREE.Vector2(0.7, 0.04),
      new THREE.Vector2(0.76, 0.24),
      new THREE.Vector2(0.7, 0.45),
      new THREE.Vector2(0.58, 0.45),
    ];
    const intake = new THREE.Mesh(new THREE.LatheGeometry(intakePoints, 36), chromeMat);
    intake.rotation.z = Math.PI / 2;
    intake.position.x = -0.78;
    intake.castShadow = true;
    registerPart(parts, root, intake, -0.72, 0.15, 0);

    // Compressor rotor fan
    const fanGroup = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.28, 24), darkAnodizedMat);
    hub.rotation.z = Math.PI / 2;
    fanGroup.add(hub);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.46, 24), chromeMat);
    nose.rotation.z = Math.PI / 2;
    nose.position.x = -0.34;
    fanGroup.add(nose);
    const bladeGeo = new THREE.BoxGeometry(0.06, 0.44, 0.11);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.rotation.x = a;
      const blade = new THREE.Mesh(bladeGeo, primaryMat);
      blade.position.y = 0.36;
      blade.rotation.y = 0.42;
      pivot.add(blade);
      fanGroup.add(pivot);
    }
    fanGroup.position.x = -0.95;
    spinTargets.push(fanGroup);
    registerPart(parts, root, fanGroup, -1.25, 0.15, 0);

    // Exhaust nozzle
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.64, 0.85, 36, 1, false), darkAnodizedMat);
    nozzle.rotation.z = -Math.PI / 2;
    nozzle.position.x = 1.15;
    nozzle.castShadow = true;
    registerPart(parts, root, nozzle, 0.82, 0.15, 0);

    const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.62, 24), glowAmberMat);
    innerCone.rotation.z = -Math.PI / 2;
    innerCone.position.x = 1.38;
    registerPart(parts, root, innerCone, 1.25, 0.15, 0);

    // Fuel line tube
    const fuelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, 0.66, 0.2),
      new THREE.Vector3(-0.15, 0.92, 0.28),
      new THREE.Vector3(0.45, 0.86, 0.22),
      new THREE.Vector3(0.75, 0.62, 0.16),
    ]);
    const fuelLine = new THREE.Mesh(new THREE.TubeGeometry(fuelCurve, 28, 0.035, 10, false), copperMat);
    registerPart(parts, root, fuelLine, 0, 0.68, 0.35);

    // Mounting cradle
    const cradle = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 1.48), darkAnodizedMat);
    base.position.set(0.1, -0.92, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    cradle.add(base);
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.26), darkAnodizedMat);
      leg.position.set(0.42, -0.56, side * 0.52);
      leg.castShadow = true;
      cradle.add(leg);
    }
    registerPart(parts, root, cradle, 0, -0.52, 0);
  } else if (machineId === 'bess') {
    // Frame cabinet
    const frameGroup = new THREE.Group();
    const outerBack = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.38, 0.14), darkAnodizedMat);
    outerBack.position.set(0, 1.24, -0.52);
    outerBack.castShadow = true;
    frameGroup.add(outerBack);

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 1.22), darkAnodizedMat);
    topCap.position.set(0, 2.42, 0);
    topCap.castShadow = true;
    frameGroup.add(topCap);

    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.16, 1.24), rubberMat);
    basePlinth.position.set(0, 0.08, 0);
    basePlinth.receiveShadow = true;
    frameGroup.add(basePlinth);

    for (const sx of [-0.71, 0.71]) {
      const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.24, 1.16), darkAnodizedMat);
      sidePanel.position.set(sx, 1.24, 0);
      sidePanel.castShadow = true;
      frameGroup.add(sidePanel);
    }
    registerPart(parts, root, frameGroup, 0, 0, -0.45);

    // 6 LiFePO4 drawer modules
    for (let i = 0; i < 6; i++) {
      const mod = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.26, 0.98), primaryMat);
      body.castShadow = true;
      body.receiveShadow = true;
      mod.add(body);
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.22, 0.06), chromeMat);
      face.position.z = 0.5;
      mod.add(face);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.09), darkAnodizedMat);
      handle.position.set(-0.18, 0, 0.56);
      mod.add(handle);
      const statusBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.02), accentCyanMat);
      statusBar.position.set(0.26, 0.04, 0.54);
      mod.add(statusBar);
      mod.position.set(-0.14, 0.34 + i * 0.33, 0.02);
      registerPart(parts, root, mod, -0.25, (i - 2.5) * 0.09, 0.42 + (i % 2) * 0.22);
    }

    // Copper busbar stack
    const busGroup = new THREE.Group();
    const busMain = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.98, 0.08), copperMat);
    busMain.position.set(0.49, 1.18, 0.38);
    busGroup.add(busMain);
    for (let i = 0; i < 6; i++) {
      const lug = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.14), copperMat);
      lug.position.set(0.42, 0.34 + i * 0.33, 0.38);
      busGroup.add(lug);
    }
    registerPart(parts, root, busGroup, 0.65, 0, 0.25);

    // Top BMS telemetry visor
    const bms = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.08), accentCyanMat);
    bms.position.set(-0.14, 2.26, 0.56);
    registerPart(parts, root, bms, 0, 0.48, 0.45);
  } else if (machineId === 'spindle') {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.48, 36), primaryMat);
    housing.rotation.z = Math.PI / 2;
    housing.castShadow = true;
    housing.receiveShadow = true;
    registerPart(parts, root, housing, 0, 0.1, 0);

    // Cooling fins
    const finGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.06, 36), darkAnodizedMat);
      fin.rotation.z = Math.PI / 2;
      fin.position.x = -0.35 + i * 0.18;
      finGroup.add(fin);
    }
    registerPart(parts, root, finGroup, 0, 0.58, 0);

    // Front mounting collar
    const collar = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.18, 1.18), chromeMat);
    plate.castShadow = true;
    collar.add(plate);
    const bolts = createBoltRing(8, 0.52, 0.04, 0.26, darkAnodizedMat, 'x');
    collar.add(bolts);
    collar.position.x = -0.68;
    registerPart(parts, root, collar, -0.58, 0.1, 0);

    // ER32 collet & end mill (spins!)
    const rotorGroup = new THREE.Group();
    const taper = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.46, 32), chromeMat);
    taper.rotation.z = Math.PI / 2;
    rotorGroup.add(taper);
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 6), darkAnodizedMat);
    nut.rotation.z = Math.PI / 2;
    nut.position.x = -0.32;
    rotorGroup.add(nut);
    const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.48, 16), chromeMat);
    bit.rotation.z = Math.PI / 2;
    bit.position.x = -0.62;
    rotorGroup.add(bit);
    rotorGroup.position.x = -0.96;
    spinTargets.push(rotorGroup);
    registerPart(parts, root, rotorGroup, -1.25, 0.1, 0);

    // Rear encoder & connector
    const rear = new THREE.Group();
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.52, 32), darkAnodizedMat);
    cap.rotation.z = Math.PI / 2;
    rear.add(cap);
    const port = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 16), copperMat);
    port.position.set(0.06, 0.34, 0.32);
    port.rotation.x = Math.PI / 2;
    rear.add(port);
    rear.position.x = 0.98;
    registerPart(parts, root, rear, 0.72, 0.1, 0);
  } else if (machineId === 'press') {
    // Extruded C-frame spine
    const shape = new THREE.Shape();
    shape.moveTo(-0.75, 0);
    shape.lineTo(0.85, 0);
    shape.lineTo(0.85, 2.38);
    shape.lineTo(-0.72, 2.38);
    shape.lineTo(-0.72, 1.88);
    shape.lineTo(0.12, 1.88);
    shape.lineTo(0.12, 0.72);
    shape.lineTo(-0.75, 0.72);
    shape.closePath();

    const frameGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.74,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    frameGeo.translate(0, 0, -0.37);
    const frameMesh = new THREE.Mesh(frameGeo, primaryMat);
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;
    registerPart(parts, root, frameMesh, 0.25, 0, 0);

    // Base skid feet
    const skid = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.14, 1.24), darkAnodizedMat);
    skid.position.set(0.05, 0.07, 0);
    skid.castShadow = true;
    skid.receiveShadow = true;
    registerPart(parts, root, skid, 0, -0.35, 0);

    // Machined worktable
    const table = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.98), chromeMat);
    table.position.set(-0.34, 0.78, 0);
    table.castShadow = true;
    registerPart(parts, root, table, -0.62, -0.05, 0);

    // Hydraulic cylinder & chrome ram
    const ramGroup = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.68, 28), darkAnodizedMat);
    cyl.position.y = 2.48;
    ramGroup.add(cyl);
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.92, 24), chromeMat);
    piston.position.y = 1.66;
    ramGroup.add(piston);
    const die = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 24), chromeMat);
    die.position.y = 1.18;
    ramGroup.add(die);
    ramGroup.position.x = -0.36;
    registerPart(parts, root, ramGroup, -0.58, 0.55, 0);

    // Analog pressure gauge
    const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 24), chromeMat);
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(0.56, 1.98, 0.45);
    registerPart(parts, root, gauge, 0.55, 0.28, 0.58);

    // Hydraulic hose
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.36, 2.75, 0),
      new THREE.Vector3(0.32, 2.86, 0.14),
      new THREE.Vector3(0.95, 2.2, 0.18),
      new THREE.Vector3(0.92, 1.1, 0.12),
    ]);
    const hose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 26, 0.04, 10, false), rubberMat);
    registerPart(parts, root, hose, 0.68, 0.45, 0.22);
  } else if (machineId === 'gearbox') {
    // Flanged outer housing
    const housingGroup = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.72, 40, 1, true), darkAnodizedMat);
    ring.rotation.x = Math.PI / 2;
    ring.material.side = THREE.DoubleSide;
    housingGroup.add(ring);

    const flange = new THREE.Mesh(new THREE.RingGeometry(0.84, 1.24, 36), chromeMat);
    flange.position.z = 0.36;
    housingGroup.add(flange);

    const bolts = createBoltRing(12, 1.1, 0.048, 0.18, chromeMat, 'z');
    bolts.position.z = 0.36;
    housingGroup.add(bolts);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.22, 0.92), darkAnodizedMat);
    foot.position.set(0, -1.04, 0);
    foot.castShadow = true;
    housingGroup.add(foot);
    registerPart(parts, root, housingGroup, 0, -0.25, -0.35);

    // Sun gear + 3 planetary gears
    const gearSet = new THREE.Group();
    const makeGear = (outerR: number, teeth: number, thickness: number, mat: THREE.Material) => {
      const s = new THREE.Shape();
      const innerR = outerR * 0.82;
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? outerR : innerR;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) s.moveTo(x, y);
        else s.lineTo(x, y);
      }
      s.closePath();
      const hole = new THREE.Path();
      hole.absarc(0, 0, outerR * 0.28, 0, Math.PI * 2, true);
      s.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: thickness,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.02,
        bevelSegments: 1,
      });
      geo.translate(0, 0, -thickness / 2);
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true;
      return m;
    };

    const sun = makeGear(0.32, 12, 0.52, primaryMat);
    gearSet.add(sun);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const planet = makeGear(0.34, 12, 0.46, copperMat);
      planet.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0);
      gearSet.add(planet);
    }
    spinTargets.push(gearSet);
    registerPart(parts, root, gearSet, 0, 0, 0.58);

    // Output shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.55, 24), chromeMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.55;
    shaft.castShadow = true;
    registerPart(parts, root, shaft, 0, 0, 1.25);
  } else if (machineId === 'pump') {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.18, 1.05), rubberMat);
    skid.position.set(0, 0.09, 0);
    skid.castShadow = true;
    skid.receiveShadow = true;
    registerPart(parts, root, skid, 0, -0.35, 0);

    // Multistage volute stack
    const stageGroup = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const stage = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 32), chromeMat);
      stage.rotation.z = Math.PI / 2;
      stage.position.set(-0.92 + i * 0.18, 0.68, 0);
      stage.castShadow = true;
      stageGroup.add(stage);
    }
    const inlet = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.42, 24), chromeMat);
    inlet.rotation.z = Math.PI / 2;
    inlet.position.set(-1.16, 0.68, 0);
    stageGroup.add(inlet);
    const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.62, 24), chromeMat);
    outlet.position.set(-0.68, 1.18, 0);
    stageGroup.add(outlet);
    registerPart(parts, root, stageGroup, -0.68, 0.25, 0);

    // Motor housing
    const motorGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.96, 32), primaryMat);
    body.rotation.z = Math.PI / 2;
    body.castShadow = true;
    motorGroup.add(body);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.04, 0.09), darkAnodizedMat);
      fin.position.set(0, Math.cos(a) * 0.47, Math.sin(a) * 0.47);
      fin.rotation.x = -a;
      motorGroup.add(fin);
    }
    const termBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.34), darkAnodizedMat);
    termBox.position.set(0, 0.54, 0);
    motorGroup.add(termBox);
    motorGroup.position.set(0.66, 0.68, 0);
    registerPart(parts, root, motorGroup, 0.65, 0.15, 0);

    // Coupling
    const coupling = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 20), copperMat);
    coupling.rotation.z = Math.PI / 2;
    coupling.position.set(0.02, 0.68, 0);
    spinTargets.push(coupling);
    registerPart(parts, root, coupling, 0, 0.68, 0);
  } else if (machineId === 'furnace') {
    const baseFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.18, 1.38), darkAnodizedMat);
    baseFrame.position.set(0, 0.09, 0);
    baseFrame.castShadow = true;
    baseFrame.receiveShadow = true;
    registerPart(parts, root, baseFrame, 0, -0.35, 0);

    // IGBT Control cabinet
    const cabinet = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.65, 0.92), darkAnodizedMat);
    box.castShadow = true;
    cabinet.add(box);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.04), accentCyanMat);
    screen.position.set(0, 0.44, 0.47);
    cabinet.add(screen);
    cabinet.position.set(0.58, 1.0, 0);
    registerPart(parts, root, cabinet, 0.65, 0.12, 0);

    // Refractory crucible core
    const crucible = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 1.15, 32), primaryMat);
    crucible.position.set(-0.5, 0.78, 0);
    crucible.castShadow = true;
    registerPart(parts, root, crucible, -0.68, 0.22, 0);

    // Glowing billet core
    const billet = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.72, 24), glowAmberMat);
    billet.position.set(-0.5, 1.08, 0);
    registerPart(parts, root, billet, -0.68, 0.95, 0);

    // Helical copper induction coil
    const coilPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const angle = t * Math.PI * 2 * 6;
      coilPts.push(new THREE.Vector3(-0.5 + Math.cos(angle) * 0.48, 0.36 + t * 0.92, Math.sin(angle) * 0.48));
    }
    const coil = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 120, 0.042, 10, false),
      copperMat,
    );
    coil.castShadow = true;
    registerPart(parts, root, coil, -0.68, 0.55, 0.48);
  } else if (machineId === 'turbine_blade') {
    // Fir-tree root base
    const rootShape = new THREE.Shape();
    rootShape.moveTo(-0.42, 0);
    rootShape.lineTo(0.42, 0);
    rootShape.lineTo(0.32, 0.16);
    rootShape.lineTo(0.46, 0.28);
    rootShape.lineTo(0.34, 0.44);
    rootShape.lineTo(0.5, 0.58);
    rootShape.lineTo(0.5, 0.72);
    rootShape.lineTo(-0.5, 0.72);
    rootShape.lineTo(-0.5, 0.58);
    rootShape.lineTo(-0.34, 0.44);
    rootShape.lineTo(-0.46, 0.28);
    rootShape.lineTo(-0.32, 0.16);
    rootShape.closePath();
    const rootGeo = new THREE.ExtrudeGeometry(rootShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    rootGeo.translate(0, 0, -0.36);
    const firRoot = new THREE.Mesh(rootGeo, darkAnodizedMat);
    firRoot.castShadow = true;
    firRoot.receiveShadow = true;
    registerPart(parts, root, firRoot, 0, -0.58, 0);

    // Platform shroud
    const platform = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 1.05), chromeMat);
    platform.position.y = 0.79;
    platform.castShadow = true;
    platform.receiveShadow = true;
    registerPart(parts, root, platform, 0, -0.18, 0);

    // Twisted NACA airfoil stack (stacked segments for investment casting profile)
    const airfoilGroup = new THREE.Group();
    const foilShape = new THREE.Shape();
    foilShape.moveTo(-0.46, 0);
    foilShape.quadraticCurveTo(-0.15, 0.2, 0.48, 0.02);
    foilShape.quadraticCurveTo(0.18, -0.14, -0.46, 0);
    for (let i = 0; i < 6; i++) {
      const segGeo = new THREE.ExtrudeGeometry(foilShape, {
        depth: 0.28,
        bevelEnabled: i === 5,
        bevelThickness: 0.015,
        bevelSize: 0.012,
        bevelSegments: 1,
      });
      segGeo.rotateX(-Math.PI / 2);
      const seg = new THREE.Mesh(segGeo, primaryMat);
      seg.position.y = 0.86 + i * 0.26;
      seg.rotation.y = i * 0.085;
      seg.scale.set(1 - i * 0.03, 1, 1 - i * 0.02);
      seg.castShadow = true;
      airfoilGroup.add(seg);
    }
    registerPart(parts, root, airfoilGroup, 0, 0.35, 0);

    // Internal ceramic core cooling channels
    const coreGroup = new THREE.Group();
    for (const cx of [-0.18, 0.04, 0.24]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 1.62, 12), accentCyanMat);
      tube.position.set(cx, 1.64, 0);
      coreGroup.add(tube);
    }
    registerPart(parts, root, coreGroup, 0, 0.78, 0.62);

    // Tip shroud cap
    const tipCap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.09, 0.42), copperMat);
    tipCap.position.set(0.02, 2.45, 0);
    tipCap.rotation.y = 0.42;
    tipCap.castShadow = true;
    registerPart(parts, root, tipCap, 0, 1.05, 0);
  } else if (machineId === 'hydro_dc') {
    // Concrete/steel submerged foundation pad
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.18, 1.55), rubberMat);
    plinth.position.set(0, 0.09, 0);
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    registerPart(parts, root, plinth, 0, -0.35, 0);

    // Outer modular container shell (semi-open front frame for section/interior view)
    const shellGroup = new THREE.Group();
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.48, 0.1), primaryMat);
    backWall.position.set(0, 0.92, -0.56);
    backWall.castShadow = true;
    shellGroup.add(backWall);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.12, 1.28), darkAnodizedMat);
    roof.position.set(0, 1.72, 0);
    roof.castShadow = true;
    shellGroup.add(roof);
    for (const sx of [-1.1, 1.1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 1.22), primaryMat);
      side.position.set(sx, 0.92, 0);
      side.castShadow = true;
      shellGroup.add(side);
    }
    registerPart(parts, root, shellGroup, 0, 0.25, -0.45);

    // 4 high-density liquid-cooled compute server racks
    for (let i = 0; i < 4; i++) {
      const rack = new THREE.Group();
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.22, 0.72), darkAnodizedMat);
      chassis.castShadow = true;
      rack.add(chassis);
      for (let b = 0; b < 5; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.04), accentCyanMat);
        blade.position.set(0, -0.4 + b * 0.2, 0.37);
        rack.add(blade);
      }
      rack.position.set(-0.72 + i * 0.48, 0.82, 0.02);
      registerPart(parts, root, rack, (i - 1.5) * 0.22, 0, 0.55);
    }

    // Hydro cooling intake/return headers & pump manifold
    const pipeGroup = new THREE.Group();
    const coldHeader = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.38, 20), accentCyanMat);
    coldHeader.rotation.z = Math.PI / 2;
    coldHeader.position.set(0, 1.88, -0.25);
    pipeGroup.add(coldHeader);
    const hotHeader = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.38, 20), copperMat);
    hotHeader.rotation.z = Math.PI / 2;
    hotHeader.position.set(0, 1.88, 0.22);
    pipeGroup.add(hotHeader);
    for (const px of [-0.72, -0.24, 0.24, 0.72]) {
      const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.38, 12), chromeMat);
      drop.position.set(px, 1.66, -0.25);
      pipeGroup.add(drop);
    }
    const hydroDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.85, 24), chromeMat);
    hydroDrum.position.set(1.42, 0.62, 0);
    hydroDrum.castShadow = true;
    pipeGroup.add(hydroDrum);
    registerPart(parts, root, pipeGroup, 0.45, 0.62, 0);
  } else if (machineId === 'robot_arm') {
    // Heavy bolted pedestal base
    const baseGroup = new THREE.Group();
    const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.86, 0.22, 32), darkAnodizedMat);
    basePlate.position.y = 0.11;
    basePlate.castShadow = true;
    basePlate.receiveShadow = true;
    baseGroup.add(basePlate);
    const bolts = createBoltRing(8, 0.68, 0.042, 0.14, chromeMat, 'y');
    bolts.position.y = 0.24;
    baseGroup.add(bolts);
    registerPart(parts, root, baseGroup, 0, -0.35, 0);

    // Rotating turret waist (Axis 1)
    const turret = new THREE.Group();
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.42, 28), primaryMat);
    waist.position.y = 0.42;
    waist.castShadow = true;
    turret.add(waist);
    const shoulderDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.62, 24), darkAnodizedMat);
    shoulderDrum.rotation.x = Math.PI / 2;
    shoulderDrum.position.set(0, 0.72, 0);
    shoulderDrum.castShadow = true;
    turret.add(shoulderDrum);
    const servoRing = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.032, 12, 28), glowAmberMat);
    servoRing.position.set(0, 0.72, 0.31);
    turret.add(servoRing);
    spinTargets.push(turret);
    registerPart(parts, root, turret, 0, 0.05, 0);

    // Lower arm boom (Axis 2)
    const lowerArm = new THREE.Group();
    const armBeam1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.18, 0.32), primaryMat);
    armBeam1.position.set(-0.22, 1.24, 0);
    armBeam1.rotation.z = -0.36;
    armBeam1.castShadow = true;
    lowerArm.add(armBeam1);
    const elbowJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.46, 24), darkAnodizedMat);
    elbowJoint.rotation.x = Math.PI / 2;
    elbowJoint.position.set(-0.42, 1.78, 0);
    lowerArm.add(elbowJoint);
    const elbowAccent = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.5, 20), copperMat);
    elbowAccent.rotation.x = Math.PI / 2;
    elbowAccent.position.set(-0.42, 1.78, 0);
    lowerArm.add(elbowAccent);
    registerPart(parts, root, lowerArm, -0.35, 0.38, 0);

    // Forearm link + wrist servo (Axis 3–5)
    const forearm = new THREE.Group();
    const boom2 = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.2, 0.24), chromeMat);
    boom2.position.set(0.12, 1.98, 0);
    boom2.rotation.z = 0.26;
    boom2.castShadow = true;
    forearm.add(boom2);
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 20), darkAnodizedMat);
    wrist.rotation.z = Math.PI / 2;
    wrist.position.set(0.72, 2.13, 0);
    forearm.add(wrist);
    registerPart(parts, root, forearm, 0.38, 0.65, 0);

    // Parallel gripper end-effector (Axis 6)
    const gripper = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.24), darkAnodizedMat);
    palm.position.set(0.92, 2.13, 0);
    gripper.add(palm);
    for (const fy of [-0.12, 0.12]) {
      const finger = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.08), accentCyanMat);
      finger.position.set(1.1, 2.13 + fy, 0);
      gripper.add(finger);
    }
    registerPart(parts, root, gripper, 0.88, 0.72, 0);
  } else {
    // Custom parametric flanged component
    const flange = new THREE.Group();
    const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.22, 48), primaryMat);
    baseDisc.position.y = 0.11;
    baseDisc.castShadow = true;
    baseDisc.receiveShadow = true;
    flange.add(baseDisc);
    const bolts = createBoltRing(12, 0.92, 0.055, 0.14, darkAnodizedMat, 'y');
    bolts.position.y = 0.26;
    flange.add(bolts);
    registerPart(parts, root, flange, 0, -0.35, 0);

    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 1.08, 40), primaryMat);
    boss.position.y = 0.72;
    boss.castShadow = true;
    registerPart(parts, root, boss, 0, 0.22, 0);

    const ribs = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.38), chromeMat);
      rib.position.set(Math.sin(a) * 0.68, 0.48, Math.cos(a) * 0.68);
      rib.rotation.y = a;
      ribs.add(rib);
    }
    registerPart(parts, root, ribs, 0, 0.45, 0);

    const topCollar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.11, 20, 40), copperMat);
    topCollar.rotation.x = Math.PI / 2;
    topCollar.position.y = 1.28;
    registerPart(parts, root, topCollar, 0, 0.95, 0);
  }

  // Normalize so lowest point sits flush on y = 0
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const minY = box.min.y;
  if (Number.isFinite(minY)) {
    for (const part of parts) {
      part.object.position.y -= minY;
      part.basePos.y -= minY;
    }
  }

  const dispose = () => {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.InstancedMesh).isInstancedMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
      }
    });
    primaryMat.dispose();
    darkAnodizedMat.dispose();
    chromeMat.dispose();
    copperMat.dispose();
    accentCyanMat.dispose();
    rubberMat.dispose();
    glowAmberMat.dispose();
  };

  return { root, parts, spinTargets, primaryMaterials, dispose };
}
