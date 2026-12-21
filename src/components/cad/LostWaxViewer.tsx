import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Flame, Grid3X3, RefreshCw, Tag } from 'lucide-react';

type CastingVariant = 'dhokra_hollow' | 'chola_solid';

interface LayerRefs {
  coreGroup: THREE.Group;
  patternGroup: THREE.Group;
  layer1Group: THREE.Group;
  layer2Group: THREE.Group;
  layer3Group: THREE.Group;
  calloutObjects: THREE.Object3D[];
  flowArrows: THREE.ArrowHelper[];
  patternMat: THREE.MeshStandardMaterial;
  coreMat: THREE.MeshStandardMaterial;
  l1Mat: THREE.MeshStandardMaterial;
  l2Mat: THREE.MeshStandardMaterial;
  l3Mat: THREE.MeshStandardMaterial;
}

const DEFAULT_CAM = new THREE.Vector3(0, 4.3, 14.2);
const DEFAULT_TARGET = new THREE.Vector3(0.55, 0.25, 0);

function isSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function attach3DCallout(
  parent: THREE.Object3D,
  label: string,
  yOffset: number,
  arrowColor: number,
  disposables: Array<{ dispose: () => void }>,
  calloutBucket: THREE.Object3D[],
) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 116;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(14, 20, 28, 0.92)';
    ctx.strokeStyle = '#FFC400';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(10, 10, 492, 96, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 256, 58);
  }

  const texture = new THREE.CanvasTexture(canvas);
  const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(2.55, 0.58, 1);
  sprite.position.set(0, yOffset + 1.02, 0);
  sprite.renderOrder = 2;

  const arrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0, yOffset + 0.68, 0),
    0.72,
    arrowColor,
    0.22,
    0.13,
  );

  parent.add(sprite, arrow);
  calloutBucket.push(sprite, arrow);
  disposables.push(texture, spriteMat);
}

export function LostWaxViewer() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [explodePct, setExplodePct] = useState(75);
  const [variant, setVariant] = useState<CastingVariant>('dhokra_hollow');
  const [wireframe, setWireframe] = useState(false);
  const [pourGlow, setPourGlow] = useState(false);
  const [showCallouts, setShowCallouts] = useState(true);
  const [fallback, setFallback] = useState(false);

  const stateRef = useRef({ explodePct, variant, wireframe, pourGlow, showCallouts });
  stateRef.current = { explodePct, variant, wireframe, pourGlow, showCallouts };

  const runtimeRef = useRef<{
    layers: LayerRefs;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    applyState: () => void;
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let software = false;
    let renderer: THREE.WebGLRenderer;
    try {
      software = isSoftwareGl();
      renderer = new THREE.WebGLRenderer({ antialias: !software, powerPreference: 'high-performance' });
    } catch {
      setFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(software ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth || 640, mount.clientHeight || 360);
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x161b22);
    scene.fog = new THREE.FogExp2(0x161b22, 0.025);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, (mount.clientWidth || 640) / (mount.clientHeight || 360), 0.1, 100);
    camera.position.copy(DEFAULT_CAM);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !software;
    controls.dampingFactor = 0.08;
    controls.target.copy(DEFAULT_TARGET);
    controls.minDistance = 4;
    controls.maxDistance = 24;

    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.95));
    const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
    key.position.set(6, 10, 8);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffc400, 0.72);
    rim.position.set(-6, 5, -5);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0x38bdf8, 0.75);
    fill.position.set(-5, 2, 6);
    scene.add(fill);

    const grid = new THREE.GridHelper(26, 26, 0x2d3b4f, 0x1f2733);
    grid.position.y = -2.45;
    scene.add(grid);

    const disposables: Array<{ dispose: () => void }> = [];
    const calloutObjects: THREE.Object3D[] = [];

    // 1. Inner Clay Core + Armature Wires
    const coreGroup = new THREE.Group();
    const coreGeo = new THREE.CylinderGeometry(0.56, 0.76, 3.0, 28);
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.95, metalness: 0.04 });
    coreGroup.add(new THREE.Mesh(coreGeo, coreMat));
    const pinGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.85, 8);
    const pinMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.35 });
    for (const y of [-0.7, 0.0, 0.7]) {
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.rotation.z = Math.PI / 2;
      pin.position.y = y;
      coreGroup.add(pin);
    }
    attach3DCallout(coreGroup, '1. Inner Clay Core', 1.85, 0x38bdf8, disposables, calloutObjects);
    scene.add(coreGroup);
    disposables.push(coreGeo, coreMat, pinGeo, pinMat);

    // 2. Wax / Seamless Bronze Casting Pattern + Pouring Sprue & Funnel
    const patternGroup = new THREE.Group();
    const knotGeo = new THREE.TorusKnotGeometry(1.0, 0.23, 96, 14);
    const patternMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.82, roughness: 0.24 });
    patternGroup.add(new THREE.Mesh(knotGeo, patternMat));

    const sprueGeo = new THREE.CylinderGeometry(0.09, 0.12, 1.75, 16);
    const sprueMesh = new THREE.Mesh(sprueGeo, patternMat);
    sprueMesh.position.set(1.22, 0.9, 0);
    patternGroup.add(sprueMesh);

    const funnelGeo = new THREE.ConeGeometry(0.36, 0.52, 20, 1, true);
    const funnelMesh = new THREE.Mesh(funnelGeo, patternMat);
    funnelMesh.rotation.x = Math.PI;
    funnelMesh.position.set(1.22, 1.9, 0);
    patternGroup.add(funnelMesh);

    const gateGeo = new THREE.CylinderGeometry(0.07, 0.08, 0.62, 12);
    const gateMesh = new THREE.Mesh(gateGeo, patternMat);
    gateMesh.rotation.z = Math.PI / 2;
    gateMesh.position.set(0.92, 0.08, 0);
    patternGroup.add(gateMesh);

    attach3DCallout(patternGroup, '2. Dhun Wax / Bronze', 2.05, 0xf59e0b, disposables, calloutObjects);
    scene.add(patternGroup);
    disposables.push(knotGeo, patternMat, sprueGeo, funnelGeo, gateGeo);

    // 3, 4, 5. Three-Tier Cutaway Refractory Clay Shells
    const makeShellGroup = (r: number, h: number, color: number, opacity: number, label: string, yOff: number) => {
      const grp = new THREE.Group();
      const geo = new THREE.CylinderGeometry(r, r, h, 36, 1, true, Math.PI * 0.2, Math.PI * 1.35);
      const mat = new THREE.MeshStandardMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity,
        roughness: 0.88,
        metalness: 0.04,
      });
      grp.add(new THREE.Mesh(geo, mat));
      attach3DCallout(grp, label, yOff, 0xffc400, disposables, calloutObjects);
      disposables.push(geo, mat);
      return { grp, mat };
    };

    const s1 = makeShellGroup(1.56, 3.35, 0x94a3b8, 0.85, '3A. Face Silt (3mm)', 2.0);
    const s2 = makeShellGroup(1.88, 3.72, 0x64748b, 0.72, '3B. Sand-Clay Bridge', 2.25);
    const s3 = makeShellGroup(2.22, 4.1, 0xb45309, 0.68, '3C. Termite Shell', 2.5);

    const wireGeo = new THREE.TorusGeometry(2.24, 0.032, 8, 48, Math.PI * 1.35);
    const wireMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.4 });
    for (const wy of [-1.2, 0, 1.2]) {
      const band = new THREE.Mesh(wireGeo, wireMat);
      band.rotation.x = Math.PI / 2;
      band.rotation.z = -Math.PI * 0.7;
      band.position.y = wy;
      s3.grp.add(band);
    }
    disposables.push(wireGeo, wireMat);

    scene.add(s1.grp, s2.grp, s3.grp);

    // Horizontal Assembly Flow Arrows between exploded stages
    const flowArrows = [
      new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-2.65, -2.1, 0), 1.05, 0xffc400, 0.25, 0.16),
      new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0.15, -2.1, 0), 1.05, 0xffc400, 0.25, 0.16),
      new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(2.45, -2.1, 0), 1.05, 0xffc400, 0.25, 0.16),
    ];
    flowArrows.forEach((a) => scene.add(a));

    const layers: LayerRefs = {
      coreGroup,
      patternGroup,
      layer1Group: s1.grp,
      layer2Group: s2.grp,
      layer3Group: s3.grp,
      calloutObjects,
      flowArrows,
      patternMat,
      coreMat,
      l1Mat: s1.mat,
      l2Mat: s2.mat,
      l3Mat: s3.mat,
    };

    const applyState = () => {
      const st = stateRef.current;
      const f = st.explodePct / 100;
      const isHollow = st.variant === 'dhokra_hollow';
      layers.coreGroup.visible = isHollow;

      layers.coreGroup.position.x = -4.2 * f;
      layers.patternGroup.position.x = (isHollow ? -1.4 : -2.6) * f;
      layers.layer1Group.position.x = 1.4 * f;
      layers.layer2Group.position.x = 3.7 * f;
      layers.layer3Group.position.x = 6.2 * f;

      layers.calloutObjects.forEach((obj) => {
        obj.visible = st.showCallouts;
      });
      layers.flowArrows.forEach((arrow, idx) => {
        arrow.visible = st.showCallouts && f > 0.25 && (idx > 0 || isHollow);
      });

      for (const m of [layers.coreMat, layers.patternMat, layers.l1Mat, layers.l2Mat, layers.l3Mat]) {
        m.wireframe = st.wireframe;
      }

      if (st.pourGlow) {
        layers.patternMat.color.setHex(0xff6b1a);
        layers.patternMat.emissive.setHex(0xea580c);
        layers.patternMat.emissiveIntensity = 0.85;
      } else {
        layers.patternMat.color.setHex(0xf59e0b);
        layers.patternMat.emissive.setHex(0x000000);
        layers.patternMat.emissiveIntensity = 0;
      }
    };

    let disposed = false;
    let rafId = 0;
    const render = () => {
      if (disposed) return;
      controls.update();
      renderer.render(scene, camera);
    };
    const requestRender = () => {
      if (disposed) return;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(render);
    };

    controls.addEventListener('change', requestRender);
    runtimeRef.current = { layers, camera, controls, applyState, requestRender };
    applyState();
    requestRender();

    const ro = new ResizeObserver(() => {
      if (!mount || disposed) return;
      const w = Math.max(240, mount.clientWidth);
      const h = Math.max(220, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(mount);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      runtimeRef.current = null;
    };
  }, []);

  useEffect(() => {
    runtimeRef.current?.applyState();
    runtimeRef.current?.requestRender();
  }, [explodePct, variant, wireframe, pourGlow, showCallouts]);

  const handleReset = () => {
    const rt = runtimeRef.current;
    if (!rt) return;
    rt.camera.position.copy(DEFAULT_CAM);
    rt.controls.target.copy(DEFAULT_TARGET);
    rt.controls.update();
    rt.requestRender();
  };

  const modeLabel =
    explodePct === 0
      ? 'Complete Seamless Assembly'
      : explodePct < 50
        ? 'Partial Layer Integration'
        : 'Exploded Engineering View';

  return (
    <div className="rounded-xl overflow-hidden border border-slate-700/80 bg-[#161B22] text-slate-200">
      <div className="px-3.5 py-2.5 bg-[#0e141c] border-b border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setVariant('dhokra_hollow')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
              variant === 'dhokra_hollow' ? 'bg-[#FFC400] text-[#142238]' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Odisha Dhokra (Hollow)
          </button>
          <button
            type="button"
            onClick={() => setVariant('chola_solid')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
              variant === 'chola_solid' ? 'bg-[#FFC400] text-[#142238]' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Chola Solid (4:4:1)
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowCallouts((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
              showCallouts ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Tag className="w-3 h-3" />
            3D Callouts
          </button>
          <button
            type="button"
            onClick={() => setPourGlow((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
              pourGlow ? 'bg-orange-500/25 text-orange-200 border border-orange-400/50' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Flame className="w-3 h-3" />
            1050°C Pour
          </button>
          <button
            type="button"
            onClick={() => setWireframe((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
              wireframe ? 'bg-[#FFC400]/20 text-[#FFC400] border border-[#FFC400]/45' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Grid3X3 className="w-3 h-3" />
            Mesh
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            Reset
          </button>
        </div>
      </div>

      <div className="relative h-[320px] sm:h-[360px] w-full cad-grid-bg">
        {!fallback ? (
          <div ref={mountRef} className="w-full h-full" />
        ) : (
          <div className="flex h-full items-center justify-center p-4 text-xs text-slate-300">
            WebGL unavailable — inspect the schematic blueprint above.
          </div>
        )}
        <div className="pointer-events-none absolute top-2.5 left-3 rounded-md bg-[#0e141c]/90 border border-slate-700/70 px-2.5 py-1 text-[10px] font-mono-num text-[#FFC400]">
          Mode: {modeLabel}
        </div>
        <div className="pointer-events-none absolute bottom-2.5 left-3 rounded-md bg-[#0e141c]/90 border border-slate-700/70 px-2.5 py-1 text-[10px] font-mono-num text-slate-300">
          Illustrative 3D Cutaway · Drag to orbit labels &amp; arrows
        </div>
      </div>

      <div className="p-3.5 bg-[#0e141c] border-t border-slate-700/80 space-y-2.5">
        <div className="flex items-center gap-3">
          <label htmlFor="lost-wax-explode" className="text-[11px] font-semibold text-white whitespace-nowrap">
            Assembled ↔ Exploded
          </label>
          <input
            id="lost-wax-explode"
            type="range"
            min={0}
            max={100}
            value={explodePct}
            onChange={(e) => setExplodePct(Number(e.target.value))}
            className="flex-1 accent-[#FFC400] cursor-pointer"
          />
          <span className="font-mono-num text-[11px] text-[#FFC400] w-9 text-right">{explodePct}%</span>
        </div>
      </div>
    </div>
  );
}
