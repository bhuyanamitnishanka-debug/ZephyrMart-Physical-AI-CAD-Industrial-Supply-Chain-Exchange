import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Car,
  Download,
  Grid,
  Layers,
  Moon,
  Pause,
  Play,
  Sun,
} from 'lucide-react';

interface VehicleTrim {
  id: 'ev_fastback' | 'ev_crossover' | 'hybrid_tourer';
  label: string;
  inspiration: string;
  baseInr: number;
  baseUsd: number;
  rangeKm: number;
  batteryKwh: number;
  colors: Array<{ name: string; hex: string }>;
}

const VEHICLE_TRIMS: VehicleTrim[] = [
  {
    id: 'ev_fastback',
    label: 'Aero Fastback EV',
    inspiration: 'IONIQ-Inspired Concept',
    baseInr: 4490000,
    baseUsd: 53800,
    rangeKm: 580,
    batteryKwh: 77.4,
    colors: [
      { name: 'Cyber Gold', hex: '#FFC400' },
      { name: 'Matte Graphite', hex: '#334155' },
      { name: 'Glacier White', hex: '#e2e8f0' },
    ],
  },
  {
    id: 'ev_crossover',
    label: 'Urban EV Crossover',
    inspiration: 'Next-Gen EV Concept',
    baseInr: 3650000,
    baseUsd: 43700,
    rangeKm: 495,
    batteryKwh: 66.0,
    colors: [
      { name: 'Electric Teal', hex: '#0d9488' },
      { name: 'Ocean Cobalt', hex: '#0284c7' },
      { name: 'Signal Silver', hex: '#cbd5e1' },
    ],
  },
  {
    id: 'hybrid_tourer',
    label: 'Hybrid Touring SUV',
    inspiration: 'AWD Range-Extender Concept',
    baseInr: 4120000,
    baseUsd: 49400,
    rangeKm: 920,
    batteryKwh: 22.8,
    colors: [
      { name: 'Copper Bronze', hex: '#b45309' },
      { name: 'Deep Navy', hex: '#1e3a5f' },
      { name: 'Slate Pearl', hex: '#64748b' },
    ],
  },
];

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function AutoShowroomTurntable3D() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [trimId, setTrimId] = useState<VehicleTrim['id']>('ev_fastback');
  const [colorHex, setColorHex] = useState('#FFC400');
  const [rotating, setRotating] = useState(true);
  const [exploded, setExploded] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [nightMode, setNightMode] = useState(true);
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [tradeInPct, setTradeInPct] = useState(20);
  const [inquiryNote, setInquiryNote] = useState<string | null>(null);

  const activeTrim = useMemo(
    () => VEHICLE_TRIMS.find((t) => t.id === trimId) ?? VEHICLE_TRIMS[0],
    [trimId],
  );

  const tradeInValueInr = Math.round(activeTrim.baseInr * (tradeInPct / 100));
  const netInr = activeTrim.baseInr - tradeInValueInr;
  const netUsd = Math.round(activeTrim.baseUsd * (1 - tradeInPct / 100));

  const stateRef = useRef({
    rotating: true,
    exploded: false,
    wireframe: false,
    nightMode: true,
    colorHex: '#FFC400',
    trimId: 'ev_fastback' as VehicleTrim['id'],
  });

  useEffect(() => {
    stateRef.current = { rotating, exploded, wireframe, nightMode, colorHex, trimId };
  }, [rotating, exploded, wireframe, nightMode, colorHex, trimId]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f172a');

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    camera.position.set(8.5, 4.4, 9.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.target.set(0, 1.35, 0);
    controls.minDistance = 5.2;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI * 0.49;

    const hemi = new THREE.HemisphereLight('#e2f1ff', '#1e293b', 0.95);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#ffffff', 2.2);
    keyLight.position.set(8, 12, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.0);
    rimLight.position.set(-8, 6, -8);
    scene.add(rimLight);

    // Outer plaza floor
    const plazaMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9, metalness: 0.1 });
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(18, 64), plazaMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = -0.05;
    scene.add(plaza);

    // 6.0m Motorized Rotating Glass Pavilion (inspired by NH-16 Zone 06)
    const pavilion = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.65 });
    const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.95, 0.34, 48), baseMat);
    basePlinth.position.y = 0.17;
    pavilion.add(basePlinth);

    const glowRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.45, 0.06, 12, 64),
      new THREE.MeshBasicMaterial({ color: '#FFC400' }),
    );
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = 0.35;
    pavilion.add(glowRing);

    const glassCylMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const glassWall = new THREE.Mesh(
      new THREE.CylinderGeometry(3.38, 3.38, 3.6, 48, 1, true),
      glassCylMat,
    );
    glassWall.position.y = 2.12;
    pavilion.add(glassWall);

    // Structural glass mullions
    const mullionMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.35, metalness: 0.8 });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.65, 0.08), mullionMat);
      m.position.set(Math.cos(ang) * 3.4, 2.12, Math.sin(ang) * 3.4);
      pavilion.add(m);
    }

    const roof = new THREE.Mesh(new THREE.CylinderGeometry(3.65, 3.5, 0.26, 48), baseMat);
    roof.position.y = 4.02;
    pavilion.add(roof);

    scene.add(pavilion);

    // Rotating Turntable Platform + Composite Multi-Part EV/Hybrid Concept Car
    const turntable = new THREE.Group();
    turntable.position.y = 0.36;
    scene.add(turntable);

    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(3.0, 3.0, 0.1, 48),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3, metalness: 0.72 }),
    );
    deck.position.y = 0.05;
    turntable.add(deck);

    const carWireMats: THREE.MeshStandardMaterial[] = [];
    const mkCarMat = (opts: THREE.MeshStandardMaterialParameters) => {
      const m = new THREE.MeshStandardMaterial(opts);
      carWireMats.push(m);
      return m;
    };

    const bodyPaintMat = mkCarMat({ color: '#FFC400', roughness: 0.22, metalness: 0.74 });
    const trimMat = mkCarMat({ color: '#0f172a', roughness: 0.55, metalness: 0.35 });
    const batteryMat = mkCarMat({
      color: '#10b981',
      roughness: 0.38,
      metalness: 0.5,
      emissive: '#064e3b',
      emissiveIntensity: 0.35,
    });
    const alloyMat = mkCarMat({ color: '#e2e8f0', roughness: 0.22, metalness: 0.9 });
    const glassMat = mkCarMat({ color: '#0c192c', roughness: 0.08, metalness: 0.6, transparent: true, opacity: 0.85 });

    // Layer 1: Chassis & Floorpan
    const chassisGroup = new THREE.Group();
    const chassisSlab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 1.85), trimMat);
    chassisSlab.position.y = 0.42;
    chassisGroup.add(chassisSlab);
    turntable.add(chassisGroup);

    // Layer 2: HV Battery Pack
    const batteryGroup = new THREE.Group();
    const battPack = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.18, 1.48), batteryMat);
    battPack.position.y = 0.54;
    batteryGroup.add(battPack);
    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 1.5), alloyMat);
      rib.position.set(i * 0.52, 0.54, 0);
      batteryGroup.add(rib);
    }
    turntable.add(batteryGroup);

    // Layer 3: Sculpted Lower Body Shell + Headlights
    const bodyGroup = new THREE.Group();
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.66, 1.92), bodyPaintMat);
    mainBody.position.y = 0.84;
    bodyGroup.add(mainBody);
    const hoodBevel = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 1.82), bodyPaintMat);
    hoodBevel.position.set(1.52, 1.15, 0);
    hoodBevel.rotation.z = -0.14;
    bodyGroup.add(hoodBevel);
    const lightBarFront = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.09, 1.65),
      new THREE.MeshBasicMaterial({ color: '#e0f2fe' }),
    );
    lightBarFront.position.set(2.16, 0.94, 0);
    bodyGroup.add(lightBarFront);
    const lightBarRear = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.09, 1.65),
      new THREE.MeshBasicMaterial({ color: '#ef4444' }),
    );
    lightBarRear.position.set(-2.16, 0.94, 0);
    bodyGroup.add(lightBarRear);
    turntable.add(bodyGroup);

    // Layer 4: Glass Canopy / Cabin Greenhouse
    const cabinGroup = new THREE.Group();
    const cabinMesh = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.58, 1.58), glassMat);
    cabinMesh.position.set(-0.18, 1.44, 0);
    cabinGroup.add(cabinMesh);
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 1.5), bodyPaintMat);
    roofCap.position.set(-0.22, 1.74, 0);
    cabinGroup.add(roofCap);
    turntable.add(cabinGroup);

    // Layer 5: 4 Multi-part Wheels
    const wheelGroups: Array<{ group: THREE.Group; baseZ: number }> = [];
    const tireGeom = new THREE.CylinderGeometry(0.38, 0.38, 0.26, 24);
    const rimGeom = new THREE.CylinderGeometry(0.24, 0.24, 0.28, 18);
    [
      [1.35, 0.98],
      [1.35, -0.98],
      [-1.35, 0.98],
      [-1.35, -0.98],
    ].forEach(([wx, wz]) => {
      const wg = new THREE.Group();
      const tire = new THREE.Mesh(tireGeom, trimMat);
      tire.rotation.x = Math.PI / 2;
      wg.add(tire);
      const rim = new THREE.Mesh(rimGeom, alloyMat);
      rim.rotation.x = Math.PI / 2;
      wg.add(rim);
      wg.position.set(wx, 0.44, wz);
      turntable.add(wg);
      wheelGroups.push({ group: wg, baseZ: wz });
    });

    let frameId = 0;
    let explodeT = 0;
    let lastNow = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 6);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function tick(now: number) {
      const dt = Math.min((now - lastNow) / 1000, 0.25);
      lastNow = now;
      const st = stateRef.current;

      if (st.rotating) turntable.rotation.y += dt * 0.55;

      // Update paint color and trim silhouette
      bodyPaintMat.color.set(st.colorHex);
      const isSuv = st.trimId === 'hybrid_tourer';
      const isCross = st.trimId === 'ev_crossover';
      cabinMesh.scale.set(isSuv ? 1.15 : isCross ? 1.05 : 1.0, isSuv ? 1.24 : isCross ? 1.1 : 1.0, 1);
      roofCap.position.y = isSuv ? 1.88 : isCross ? 1.8 : 1.74;

      // Smooth exploded assembly offset
      const targetExplode = st.exploded ? 1 : 0;
      explodeT += (targetExplode - explodeT) * Math.min(dt * 6, 1);
      chassisGroup.position.y = -explodeT * 0.05;
      batteryGroup.position.y = explodeT * 0.42;
      bodyGroup.position.y = explodeT * 1.05;
      cabinGroup.position.y = explodeT * 1.72;
      wheelGroups.forEach(({ group, baseZ }) => {
        group.position.z = baseZ + Math.sign(baseZ) * explodeT * 0.65;
      });

      // Mood & wireframe
      const bgHex = st.nightMode ? '#0f172a' : '#e2e8f0';
      if ((scene.background as THREE.Color).getHexString() !== bgHex.slice(1)) {
        scene.background = new THREE.Color(bgHex);
        plazaMat.color.set(st.nightMode ? '#111827' : '#cbd5e1');
        keyLight.intensity = st.nightMode ? 2.2 : 2.8;
      }
      carWireMats.forEach((m) => {
        if (m.wireframe !== st.wireframe) m.wireframe = st.wireframe;
      });

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(() => tick(performance.now()));
      else frameId = requestAnimationFrame(tick);
    }

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    frameId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', onResize);
      if (isSoftwareGl) clearTimeout(frameId);
      else cancelAnimationFrame(frameId);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, []);

  const handleExportInquiry = () => {
    const payload = {
      schema_version: '1.0.0-concept',
      mode: 'concept_configurator_no_live_dealer_api',
      showroom_hub: 'NH-16 Zone 06 · 6.0m Rotating Glass Pavilion Concept',
      selected_vehicle: activeTrim.label,
      inspiration: activeTrim.inspiration,
      exterior_color: colorHex,
      range_km_est: activeTrim.rangeKm,
      battery_kwh_est: activeTrim.batteryKwh,
      illustrative_price_inr: activeTrim.baseInr,
      illustrative_price_usd: activeTrim.baseUsd,
      trade_in_discount_pct: tradeInPct,
      estimated_net_inr: netInr,
      estimated_net_usd: netUsd,
      disclaimer:
        'Illustrative concept quote generated locally in browser. No live dealer inventory, financing approval, or external API is connected.',
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zephyrmart-auto-inquiry-${activeTrim.id}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    setInquiryNote(`Downloaded concept inquiry JSON for ${activeTrim.label}.`);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-4">
      {/* Left: 3D Rotating Glass Pavilion Viewport */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#142238] text-white">
          <div className="flex items-center gap-2 min-w-0">
            <Car className="w-4 h-4 text-[#FFC400] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-sm font-semibold truncate">
                360° Rotating Glass Auto Showroom
              </h3>
              <p className="text-[11px] text-slate-300 truncate">
                NH-16 Zone 06 Concept · 6.0 m Motorized Turntable Pavilion
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRotating((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
            >
              {rotating ? <Pause className="w-3.5 h-3.5 text-[#FFC400]" /> : <Play className="w-3.5 h-3.5 text-[#FFC400]" />}
              {rotating ? 'Pause' : 'Spin'}
            </button>
            <button
              type="button"
              onClick={() => setExploded((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[11px] font-medium cursor-pointer ${
                exploded
                  ? 'border-[#FFC400] bg-[#FFC400] text-[#142238]'
                  : 'border-white/15 bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Explode Chassis
            </button>
            <button
              type="button"
              onClick={() => setWireframe((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[11px] font-medium cursor-pointer ${
                wireframe
                  ? 'border-[#FFC400] bg-[#FFC400] text-[#142238]'
                  : 'border-white/15 bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              Wireframe
            </button>
            <button
              type="button"
              onClick={() => setNightMode((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
            >
              {nightMode ? <Sun className="w-3.5 h-3.5 text-[#FFC400]" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div className="relative h-[440px] w-full bg-[#161B22]">
          <div ref={containerRef} className="w-full h-full" />
          <div className="pointer-events-none absolute top-3 left-3 rounded-md bg-[#0b1220]/80 border border-white/15 px-2.5 py-1 text-[10px] font-mono-num text-slate-200">
            {exploded ? 'EXPLODED: CANOPY · BODY · HV BATTERY · CHASSIS · WHEELS' : 'ASSEMBLED PAVILION VIEW'}
          </div>
        </div>
      </div>

      {/* Right: Concept Retail Configurator (Honest Label) */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-sm">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="font-display text-base font-bold text-[#142238]">
                Concept Retail Configurator
              </h4>
              <p className="text-[11px] text-amber-700 font-medium mt-0.5">
                Concept Configurator — No Live Dealer API Connected
              </p>
            </div>
            <div className="inline-flex rounded-md border border-slate-200 overflow-hidden text-[11px] font-semibold">
              {(['INR', 'USD'] as const).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setCurrency(cur)}
                  className={`px-2.5 py-1 cursor-pointer ${
                    currency === cur ? 'bg-[#142238] text-white' : 'bg-white text-slate-600'
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>
          </div>

          {/* Model Selection */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Select Concept Vehicle
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {VEHICLE_TRIMS.map((trim) => {
                const selected = trim.id === trimId;
                return (
                  <button
                    key={trim.id}
                    type="button"
                    onClick={() => {
                      setTrimId(trim.id);
                      setColorHex(trim.colors[0].hex);
                    }}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#FFC400] bg-amber-50/70'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-[#142238]">{trim.label}</div>
                      <div className="text-[10px] text-slate-500">{trim.inspiration}</div>
                    </div>
                    <div className="font-mono-num text-xs font-semibold text-[#142238]">
                      {currency === 'INR'
                        ? `₹${(trim.baseInr / 100000).toFixed(2)}L`
                        : `$${trim.baseUsd.toLocaleString()}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Exterior Paint */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Exterior Finish
            </div>
            <div className="flex flex-wrap gap-2">
              {activeTrim.colors.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setColorHex(c.hex)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    colorHex === c.hex
                      ? 'border-[#142238] bg-slate-100 text-[#142238] font-semibold'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-slate-400"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Spec Grid */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
              <div className="text-[10px] text-slate-500">Est. Range</div>
              <div className="font-mono-num text-sm font-bold text-[#142238]">{activeTrim.rangeKm} km</div>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
              <div className="text-[10px] text-slate-500">HV Pack (Est.)</div>
              <div className="font-mono-num text-sm font-bold text-[#142238]">{activeTrim.batteryKwh} kWh</div>
            </div>
          </div>

          {/* Trade-In Valuation Slider */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#142238]">Simulated Trade-In Offset</span>
              <span className="font-mono-num font-bold text-teal-700">{tradeInPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={45}
              step={1}
              value={tradeInPct}
              onChange={(e) => setTradeInPct(Number(e.target.value))}
              aria-label="Simulated trade-in percentage"
              className="w-full accent-[#FFC400] cursor-pointer"
            />
          </div>

          {/* Price Summary */}
          <div className="rounded-lg bg-[#142238] text-white p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span>Illustrative Retail Price</span>
              <span className="font-mono-num">
                {currency === 'INR'
                  ? `₹${activeTrim.baseInr.toLocaleString('en-IN')}`
                  : `$${activeTrim.baseUsd.toLocaleString()}`}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-emerald-300">
              <span>Simulated Trade-In</span>
              <span className="font-mono-num">
                -{currency === 'INR'
                  ? `₹${tradeInValueInr.toLocaleString('en-IN')}`
                  : `$${Math.round(activeTrim.baseUsd * (tradeInPct / 100)).toLocaleString()}`}
              </span>
            </div>
            <div className="border-t border-white/15 pt-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold">Est. Net Balance</span>
              <span className="font-mono-num text-base font-bold text-[#FFC400]">
                {currency === 'INR'
                  ? `₹${netInr.toLocaleString('en-IN')}`
                  : `$${netUsd.toLocaleString()}`}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={handleExportInquiry}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#FFC400] hover:bg-[#eab308] text-[#142238] py-2.5 text-xs font-bold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download Dealer Inquiry JSON
          </button>
          {inquiryNote && (
            <p className="text-[11px] text-center text-emerald-700 font-medium">{inquiryNote}</p>
          )}
        </div>
      </div>
    </div>
  );
}
