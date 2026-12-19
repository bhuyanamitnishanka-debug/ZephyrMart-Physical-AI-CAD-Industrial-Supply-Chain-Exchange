import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Layers,
  RotateCw,
  Grid3X3,
  Box,
  RefreshCw,
  Glasses,
  Flame,
} from 'lucide-react';
import { CadConfig, MachineSpec, MaterialSpec, TelemetrySnapshot } from '../../types/zephyr';
import { Translations } from '../../data/i18n';
import { AssemblyHandle, buildMachineAssembly } from './machineAssemblies';
import { BlueprintSvg } from './BlueprintSvg';

interface CadViewportProps {
  config: CadConfig;
  machine: MachineSpec;
  material: MaterialSpec;
  telemetry: TelemetrySnapshot;
  t: Translations['cad'];
  onToggleWireframe: () => void;
  onToggleExploded: () => void;
  onToggleAutoRotate: () => void;
  onToggleArVr: () => void;
  onToggleHeatmap: () => void;
}

const DEFAULT_CAM_POS = new THREE.Vector3(3.4, 2.55, 4.15);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.95, 0);

const CAD_BG: Record<CadConfig['cadMode'], number> = {
  autocad: 0x050d1a,
  solidworks: 0x0c1626,
  catia: 0x101322,
};

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function CadViewport({
  config,
  machine,
  material,
  telemetry,
  t,
  onToggleWireframe,
  onToggleExploded,
  onToggleAutoRotate,
  onToggleArVr,
  onToggleHeatmap,
}: CadViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);

  const stateRef = useRef({
    config,
    machine,
    material,
    explodeCurrent: config.exploded ? 1 : 0,
    resetCameraGoal: null as null | { pos: THREE.Vector3; target: THREE.Vector3 },
  });
  stateRef.current.config = config;
  stateRef.current.machine = machine;
  stateRef.current.material = material;

  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    assembly: AssemblyHandle | null;
    arVrRingGroup: THREE.Group;
    grid: THREE.GridHelper;
    currentKey: string;
    rebuild: () => void;
    updateScaleAndMaterial: () => void;
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let isSoftwareGl = false;
    let renderer: THREE.WebGLRenderer;
    try {
      isSoftwareGl = detectSoftwareGl();
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(mount.clientWidth || 640, mount.clientHeight || 360);
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFallback(true);
    };
    const handleContextRestored = () => {
      setWebglFallback(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(CAD_BG[stateRef.current.config.cadMode]);
    scene.fog = new THREE.FogExp2(CAD_BG[stateRef.current.config.cadMode], 0.052);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      (mount.clientWidth || 640) / (mount.clientHeight || 360),
      0.1,
      80,
    );
    camera.position.copy(DEFAULT_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.target.copy(DEFAULT_TARGET);
    controls.minDistance = 2.0;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;

    // 3-point warm/cool studio rig
    const hemi = new THREE.HemisphereLight(0xcbe5ff, 0x0f172a, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.25);
    keyLight.position.set(5, 7.5, 4.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
    rimLight.position.set(-4.5, 3.8, -5.0);
    scene.add(rimLight);

    // Blueprint grid floor
    const grid = new THREE.GridHelper(18, 24, 0x1e3a5f, 0x132033);
    grid.position.y = -0.005;
    if (grid.material instanceof THREE.Material) {
      grid.material.opacity = 0.6;
      grid.material.transparent = true;
    }
    scene.add(grid);

    // AR/VR spatial ring platform (toggled by arVrMode)
    const arVrRingGroup = new THREE.Group();
    const ringMatOuter = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const ringMatInner = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
    });
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(2.15, 2.24, 64), ringMatOuter);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.015;
    const innerRing = new THREE.Mesh(new THREE.RingGeometry(1.48, 1.53, 48), ringMatInner);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.02;
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.018, 10, 72), ringMatOuter);
    haloRing.position.y = 1.25;
    arVrRingGroup.add(outerRing, innerRing, haloRing);
    arVrRingGroup.visible = stateRef.current.config.arVrMode;
    scene.add(arVrRingGroup);

    // Contact shadow plane
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(128, 128, 14, 128, 128, 120);
      grad.addColorStop(0, 'rgba(0,0,0,0.58)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 256, 256);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 4.6),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.004;
    scene.add(shadowPlane);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const applyScaleAndMaterial = (assembly: AssemblyHandle | null) => {
      const cfg = stateRef.current.config;
      const bgHex = CAD_BG[cfg.cadMode];
      scene.background = new THREE.Color(bgHex);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(bgHex);
      }
      arVrRingGroup.visible = cfg.arVrMode;

      if (!assembly) return;
      const { machine: mac, material: mat } = stateRef.current;
      const dScale = THREE.MathUtils.clamp(cfg.diameterMm / mac.baseDimensions.diameterMm, 0.58, 1.52);
      const hScale = THREE.MathUtils.clamp(cfg.heightMm / mac.baseDimensions.heightMm, 0.6, 1.48);
      const tScale = THREE.MathUtils.clamp(cfg.thicknessMm / mac.baseDimensions.thicknessMm, 0.72, 1.38);

      if (mac.id === 'turbojet' || mac.id === 'spindle' || mac.id === 'pump') {
        assembly.root.scale.set(hScale, dScale, dScale * (0.88 + 0.12 * tScale));
      } else {
        assembly.root.scale.set(dScale, hScale, dScale * (0.88 + 0.12 * tScale));
      }

      const heatPalette = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x06b6d4, 0x3b82f6];
      let meshIdx = 0;
      assembly.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (mesh.material instanceof THREE.MeshStandardMaterial) {
            mesh.material.wireframe = cfg.wireframe || cfg.cadMode === 'autocad';
            if (cfg.thermalHeatmap) {
              const hex = heatPalette[meshIdx % heatPalette.length];
              mesh.material.emissive.setHex(hex);
              mesh.material.emissiveIntensity = 0.52;
              meshIdx++;
            } else {
              if (!assembly.primaryMaterials.includes(mesh.material) && mesh.material.color.getHex() === 0xf59e0b) {
                mesh.material.emissive.setHex(0xd97706);
                mesh.material.emissiveIntensity = 0.9;
              } else if (mesh.material.color.getHex() === 0x0ea5e9) {
                mesh.material.emissive.setHex(0x0369a1);
                mesh.material.emissiveIntensity = 0.45;
              } else {
                mesh.material.emissive.setHex(0x000000);
                mesh.material.emissiveIntensity = 0;
              }
            }
          }
        }
      });

      for (const pm of assembly.primaryMaterials) {
        pm.color.set(cfg.thermalHeatmap ? '#f97316' : mat.colorHex);
        pm.metalness = cfg.thermalHeatmap ? 0.25 : mat.metalness;
        pm.roughness = cfg.thermalHeatmap ? 0.5 : mat.roughness;
        pm.wireframe = cfg.wireframe || cfg.cadMode === 'autocad';
      }
    };

    const rebuild = () => {
      if (!sceneRef.current) return;
      if (sceneRef.current.assembly) {
        scene.remove(sceneRef.current.assembly.root);
        sceneRef.current.assembly.dispose();
      }
      const { config: cfg, material: mat } = stateRef.current;
      const next = buildMachineAssembly(cfg.machineId, mat, cfg.wireframe || cfg.cadMode === 'autocad');
      scene.add(next.root);
      sceneRef.current.assembly = next;
      sceneRef.current.currentKey = cfg.machineId;
      applyScaleAndMaterial(next);
    };

    let renderBusy = false;
    let renderDirty = false;
    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const stepAndRender = (dt: number) => {
      const ref = sceneRef.current;
      const cfg = stateRef.current.config;
      if (ref?.assembly) {
        const targetExp = cfg.exploded ? 1 : 0;
        stateRef.current.explodeCurrent = THREE.MathUtils.damp(
          stateRef.current.explodeCurrent,
          targetExp,
          5.5,
          dt,
        );
        for (const p of ref.assembly.parts) {
          p.object.position.copy(p.basePos).addScaledVector(p.explodeOffset, stateRef.current.explodeCurrent);
        }
        if (cfg.autoRotate && !isSoftwareGl) {
          ref.assembly.root.rotation.y += dt * (cfg.arVrMode ? 0.65 : 0.45);
          for (const sp of ref.assembly.spinTargets) {
            if (cfg.machineId === 'turbojet' || cfg.machineId === 'spindle' || cfg.machineId === 'pump') {
              sp.rotation.x += dt * 4.2;
            } else {
              sp.rotation.z += dt * 1.15;
            }
          }
        }
      }
      if (cfg.arVrMode && !isSoftwareGl) {
        arVrRingGroup.rotation.y -= dt * 0.35;
      }

      if (stateRef.current.resetCameraGoal) {
        camera.position.lerp(stateRef.current.resetCameraGoal.pos, 1 - Math.exp(-6 * dt));
        controls.target.lerp(stateRef.current.resetCameraGoal.target, 1 - Math.exp(-6 * dt));
        if (camera.position.distanceTo(stateRef.current.resetCameraGoal.pos) < 0.03) {
          stateRef.current.resetCameraGoal = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        renderDirty = false;
        stepAndRender(dt);

        const expPending =
          Math.abs(stateRef.current.explodeCurrent - (stateRef.current.config.exploded ? 1 : 0)) > 0.01;
        const camPending = stateRef.current.resetCameraGoal !== null;
        const spinning = (stateRef.current.config.autoRotate || stateRef.current.config.arVrMode) && !isSoftwareGl;

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || expPending || camPending || spinning)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('start', () => {
      stateRef.current.resetCameraGoal = null;
    });
    controls.addEventListener('change', requestRender);

    sceneRef.current = {
      scene,
      camera,
      controls,
      assembly: null,
      arVrRingGroup,
      grid,
      currentKey: '',
      rebuild,
      updateScaleAndMaterial: () => applyScaleAndMaterial(sceneRef.current?.assembly ?? null),
      requestRender,
    };

    rebuild();
    if (!isSoftwareGl) renderer.compile(scene, camera);
    requestRender();

    const resizeObserver = new ResizeObserver(() => {
      if (!mount || disposed) return;
      const w = Math.max(200, mount.clientWidth);
      const h = Math.max(200, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(mount);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      if (sceneRef.current?.assembly) {
        scene.remove(sceneRef.current.assembly.root);
        sceneRef.current.assembly.dispose();
      }
      ringMatOuter.dispose();
      ringMatInner.dispose();
      shadowTex.dispose();
      renderer.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const ref = sceneRef.current;
    if (!ref) return;
    if (ref.currentKey !== config.machineId) {
      ref.rebuild();
    } else {
      ref.updateScaleAndMaterial();
    }
    ref.requestRender();
  }, [
    config.machineId,
    config.diameterMm,
    config.heightMm,
    config.thicknessMm,
    config.materialId,
    config.wireframe,
    config.exploded,
    config.autoRotate,
    config.cadMode,
    config.arVrMode,
    config.thermalHeatmap,
  ]);

  const handleResetView = () => {
    stateRef.current.resetCameraGoal = {
      pos: DEFAULT_CAM_POS.clone(),
      target: DEFAULT_TARGET.clone(),
    };
    sceneRef.current?.requestRender();
  };

  const modeLabel =
    config.cadMode === 'autocad'
      ? 'AutoCAD Drafting'
      : config.cadMode === 'catia'
        ? 'CATIA Simulation'
        : 'SolidWorks Parametric';

  return (
    <div className="relative w-full h-[340px] sm:h-[370px] rounded-xl overflow-hidden border border-slate-800 cad-grid-bg select-none">
      {!webglFallback ? (
        <div ref={mountRef} className="w-full h-full" />
      ) : (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-4">
          <BlueprintSvg
            machineId={config.machineId}
            diameterMm={config.diameterMm}
            heightMm={config.heightMm}
            thicknessMm={config.thicknessMm}
            className="w-full h-full object-contain"
          />
          <div className="absolute bottom-14 left-1/2 -translate-x-1/2 bg-slate-900/95 border border-slate-700 text-slate-300 text-xs px-3 py-1.5 rounded-md whitespace-nowrap">
            {t.fallbackNote}
          </div>
        </div>
      )}

      {/* Top overlay spec */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-start justify-between gap-3">
        <div className="bg-[#0b1120]/90 border border-slate-700/70 rounded-lg px-3 py-1.5">
          <div className="text-[11px] font-mono-num text-cyan-400 tracking-wide">
            {modeLabel} · {material.shortName}
          </div>
          <div className="text-xs font-medium text-slate-100 truncate max-w-[240px]">
            {machine.name.en}
          </div>
        </div>
        <div className="hidden sm:block bg-[#0b1120]/90 border border-slate-700/70 rounded-lg px-2.5 py-1.5 text-right">
          <div className="text-[11px] font-mono-num text-slate-200">
            {telemetry.netMassKg.toFixed(2)} kg · {telemetry.volumeCm3} cm³
          </div>
          <div className="text-[10px] text-slate-400">
            {config.thermalHeatmap ? 'Thermal FEA Overlay' : t.dragHint}
          </div>
        </div>
      </div>

      {/* Thermal legend when active */}
      {config.thermalHeatmap && (
        <div className="pointer-events-none absolute top-16 right-3 bg-[#0b1120]/90 border border-slate-700/70 rounded-md px-2 py-1 text-[10px] font-mono-num text-slate-200">
          25°C <span className="inline-block w-14 h-1.5 align-middle mx-1 rounded-full bg-gradient-to-r from-blue-500 via-emerald-400 via-yellow-400 to-red-500" /> {material.maxTempC}°C
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex flex-col items-center max-w-[96%] z-10">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="mb-1 inline-flex items-center gap-1 rounded-t-md bg-[#0b1120]/95 border border-slate-700/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          {dockOpen ? t.hideDock : t.showDock}
        </button>

        {dockOpen && (
          <div className="flex flex-wrap justify-center items-center gap-1 bg-[#0b1120]/95 border border-slate-700/80 rounded-lg p-1 shadow-xl">
            <button
              type="button"
              onClick={onToggleWireframe}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.wireframe || config.cadMode === 'autocad'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-300 hover:bg-slate-800 border border-transparent'
              }`}
            >
              {config.wireframe || config.cadMode === 'autocad' ? <Grid3X3 className="w-3 h-3" /> : <Box className="w-3 h-3" />}
              {config.wireframe || config.cadMode === 'autocad' ? t.wireframe : t.solid}
            </button>

            <button
              type="button"
              onClick={onToggleExploded}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.exploded
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-300 hover:bg-slate-800 border border-transparent'
              }`}
            >
              <Layers className="w-3 h-3" />
              {config.exploded ? t.exploded : t.assembled}
            </button>

            <button
              type="button"
              onClick={onToggleArVr}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.arVrMode
                  ? 'bg-teal-500/25 text-teal-200 border border-teal-400/50'
                  : 'text-slate-300 hover:bg-slate-800 border border-transparent'
              }`}
            >
              <Glasses className="w-3 h-3" />
              {t.arVr}
            </button>

            <button
              type="button"
              onClick={onToggleHeatmap}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.thermalHeatmap
                  ? 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                  : 'text-slate-300 hover:bg-slate-800 border border-transparent'
              }`}
            >
              <Flame className="w-3 h-3" />
              {t.heatmap}
            </button>

            <button
              type="button"
              onClick={onToggleAutoRotate}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.autoRotate
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-300 hover:bg-slate-800 border border-transparent'
              }`}
            >
              <RotateCw className="w-3 h-3" />
              {t.rotate}
            </button>

            <button
              type="button"
              onClick={handleResetView}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium text-slate-300 hover:bg-slate-800 border border-transparent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              {t.resetView}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
