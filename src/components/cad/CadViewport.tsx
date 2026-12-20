import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { STLExporter } from 'three/addons/exporters/STLExporter.js';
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
  Scissors,
  Download,
} from 'lucide-react';
import { CadConfig, MachineSpec, MaterialSpec, TelemetrySnapshot } from '../../types/zephyr';
import { Translations } from '../../data/i18n';
import { AssemblyHandle, buildMachineAssembly } from './machineAssemblies';
import { BlueprintSvg } from './BlueprintSvg';
import {
  CadExportFormat,
  computePrintabilityMetrics,
  exportCadQueryScript,
  exportFreeCadMacro,
  exportOpenScadSource,
  exportStepFromObject3D,
  PrintabilityMetrics,
} from '../../lib/cadExporters';

export interface CadViewportApi {
  exportFormat: (format: CadExportFormat) => void;
  getPrintability: () => PrintabilityMetrics | null;
}

interface CadViewportProps {
  config: CadConfig;
  machine: MachineSpec;
  material: MaterialSpec;
  telemetry: TelemetrySnapshot;
  t: Translations['cad'];
  heightClass?: string;
  hideTopSpec?: boolean;
  onToggleWireframe: () => void;
  onToggleExploded: () => void;
  onToggleAutoRotate: () => void;
  onToggleArVr: () => void;
  onToggleHeatmap: () => void;
  onToggleSectionCut: () => void;
  onRegisterStlExporter?: (fn: (() => void) | null) => void;
  onRegisterCadApi?: (api: CadViewportApi | null) => void;
}

const DEFAULT_CAM_POS = new THREE.Vector3(3.5, 2.55, 4.2);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.95, 0);

const CAD_BG: Record<CadConfig['cadMode'], number> = {
  autocad: 0x0b1628,
  solidworks: 0x161b22,
  catia: 0x141824,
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
  heightClass = 'h-[340px] sm:h-[370px]',
  hideTopSpec = false,
  onToggleWireframe,
  onToggleExploded,
  onToggleAutoRotate,
  onToggleArVr,
  onToggleHeatmap,
  onToggleSectionCut,
  onRegisterStlExporter,
  onRegisterCadApi,
}: CadViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);

  const stateRef = useRef({
    config,
    machine,
    material,
    telemetry,
    explodeCurrent: config.exploded ? 1 : 0,
    resetCameraGoal: null as null | { pos: THREE.Vector3; target: THREE.Vector3 },
  });
  stateRef.current.config = config;
  stateRef.current.machine = machine;
  stateRef.current.material = material;
  stateRef.current.telemetry = telemetry;

  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    assembly: AssemblyHandle | null;
    arVrRingGroup: THREE.Group;
    sectionGuide: THREE.Mesh;
    clipPlane: THREE.Plane;
    grid: THREE.GridHelper;
    currentKey: string;
    rebuild: () => void;
    updateScaleAndMaterial: () => void;
    requestRender: () => void;
    exportStl: () => void;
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
    renderer.toneMappingExposure = 1.15;
    renderer.localClippingEnabled = true;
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
    const handleContextRestored = () => setWebglFallback(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(CAD_BG[stateRef.current.config.cadMode]);
    scene.fog = new THREE.FogExp2(CAD_BG[stateRef.current.config.cadMode], 0.048);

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
    controls.minDistance = 1.8;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;

    // 3-point warm/cool industrial studio lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x111827, 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.3);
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

    const rimLight = new THREE.DirectionalLight(0xffc400, 0.65);
    rimLight.position.set(-4.5, 4.0, -4.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
    fillLight.position.set(-3.5, 2.5, 4.0);
    scene.add(fillLight);

    // CAD grid floor
    const grid = new THREE.GridHelper(18, 24, 0x2d3b4f, 0x1f2733);
    grid.position.y = -0.005;
    if (grid.material instanceof THREE.Material) {
      grid.material.opacity = 0.65;
      grid.material.transparent = true;
    }
    scene.add(grid);

    // Section-cut clipping plane & translucent guide (AxiomCAD merge)
    const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0.05);
    const guideMat = new THREE.MeshBasicMaterial({
      color: 0xffc400,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const sectionGuide = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.2), guideMat);
    sectionGuide.rotation.y = Math.PI / 2;
    sectionGuide.position.set(0.05, 1.3, 0);
    sectionGuide.visible = stateRef.current.config.sectionCut;
    scene.add(sectionGuide);

    // AR/VR spatial ring platform
    const arVrRingGroup = new THREE.Group();
    const ringMatOuter = new THREE.MeshBasicMaterial({
      color: 0xffc400,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    });
    const ringMatInner = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(2.15, 2.24, 64), ringMatOuter);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.015;
    const innerRing = new THREE.Mesh(new THREE.RingGeometry(1.48, 1.53, 48), ringMatInner);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.02;
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.018, 10, 72), ringMatInner);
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
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(bgHex);
      arVrRingGroup.visible = cfg.arVrMode;
      sectionGuide.visible = cfg.sectionCut;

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

      const activeClips = cfg.sectionCut ? [clipPlane] : [];
      const heatPalette = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x06b6d4, 0x3b82f6];
      let meshIdx = 0;
      assembly.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (mesh.material instanceof THREE.MeshStandardMaterial) {
            mesh.material.wireframe = cfg.wireframe || cfg.cadMode === 'autocad';
            mesh.material.clippingPlanes = activeClips;
            mesh.material.side = cfg.sectionCut ? THREE.DoubleSide : THREE.FrontSide;
            mesh.material.needsUpdate = true;
            if (cfg.thermalHeatmap) {
              const hex = heatPalette[meshIdx % heatPalette.length];
              mesh.material.emissive.setHex(hex);
              mesh.material.emissiveIntensity = 0.5;
              meshIdx++;
            } else if (!assembly.primaryMaterials.includes(mesh.material) && mesh.material.color.getHex() === 0xf59e0b) {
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
      });

      for (const pm of assembly.primaryMaterials) {
        pm.color.set(cfg.thermalHeatmap ? '#f97316' : mat.colorHex);
        pm.metalness = cfg.thermalHeatmap ? 0.25 : mat.metalness;
        pm.roughness = cfg.thermalHeatmap ? 0.5 : mat.roughness;
        pm.wireframe = cfg.wireframe || cfg.cadMode === 'autocad';
        pm.clippingPlanes = activeClips;
        pm.side = cfg.sectionCut ? THREE.DoubleSide : THREE.FrontSide;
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

    const exportStl = () => {
      const ref = sceneRef.current;
      if (!ref?.assembly) return;
      const exporter = new STLExporter();
      const stlData = exporter.parse(ref.assembly.root, { binary: true });
      const blob = new Blob([stlData], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${stateRef.current.machine.sku.toLowerCase()}-preview.stl`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };

    const cadApi: CadViewportApi = {
      exportFormat: (format: CadExportFormat) => {
        const ref = sceneRef.current;
        const { machine: mac, material: mat, config: cfg, telemetry: tel } = stateRef.current;
        if (format === 'stl') {
          exportStl();
          return;
        }
        if (format === 'step') {
          if (ref?.assembly) exportStepFromObject3D(ref.assembly.root, mac, cfg);
          return;
        }
        if (format === 'fcmacro') {
          exportFreeCadMacro(mac, mat, cfg, tel);
          return;
        }
        if (format === 'cadquery') {
          exportCadQueryScript(mac, mat, cfg, tel);
          return;
        }
        exportOpenScadSource(mac, mat, cfg, tel);
      },
      getPrintability: () => {
        const ref = sceneRef.current;
        if (!ref?.assembly) return null;
        return computePrintabilityMetrics(ref.assembly.root, stateRef.current.config);
      },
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
          ref.assembly.root.rotation.y += dt * (cfg.arVrMode ? 0.65 : 0.42);
          for (const sp of ref.assembly.spinTargets) {
            if (cfg.machineId === 'turbojet' || cfg.machineId === 'spindle' || cfg.machineId === 'pump') {
              sp.rotation.x += dt * 4.2;
            } else if (cfg.machineId === 'robot_arm') {
              sp.rotation.y += dt * 0.85;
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
      sectionGuide,
      clipPlane,
      grid,
      currentKey: '',
      rebuild,
      updateScaleAndMaterial: () => applyScaleAndMaterial(sceneRef.current?.assembly ?? null),
      requestRender,
      exportStl,
    };

    onRegisterStlExporter?.(exportStl);
    onRegisterCadApi?.(cadApi);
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
      onRegisterStlExporter?.(null);
      onRegisterCadApi?.(null);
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
      guideMat.dispose();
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
    config.sectionCut,
  ]);

  const handleResetView = () => {
    stateRef.current.resetCameraGoal = {
      pos: DEFAULT_CAM_POS.clone(),
      target: DEFAULT_TARGET.clone(),
    };
    sceneRef.current?.requestRender();
  };

  const handleDownloadStl = () => {
    sceneRef.current?.exportStl();
  };

  const modeLabel =
    config.cadMode === 'autocad'
      ? 'AutoCAD Drafting'
      : config.cadMode === 'catia'
        ? 'CATIA Simulation'
        : 'SolidWorks Parametric';

  return (
    <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-slate-700/80 cad-grid-bg select-none`}>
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
          <div className="absolute bottom-14 left-1/2 -translate-x-1/2 bg-[#161b22]/95 border border-slate-700 text-slate-300 text-xs px-3 py-1.5 rounded-md whitespace-nowrap">
            {t.fallbackNote}
          </div>
        </div>
      )}

      {/* Top overlay spec */}
      {!hideTopSpec && (
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-start justify-between gap-3">
          <div className="bg-[#0e141c]/90 border border-slate-700/70 rounded-lg px-3 py-1.5">
            <div className="text-[11px] font-mono-num text-[#FFC400] tracking-wide">
              {modeLabel} · {material.shortName}
            </div>
            <div className="text-xs font-medium text-slate-100 truncate max-w-[240px]">
              {machine.name.en}
            </div>
          </div>
          <div className="hidden sm:block bg-[#0e141c]/90 border border-slate-700/70 rounded-lg px-2.5 py-1.5 text-right">
            <div className="text-[11px] font-mono-num text-slate-200">
              {telemetry.netMassKg.toFixed(2)} kg · {telemetry.volumeCm3} cm³ (Est.)
            </div>
            <div className="text-[10px] text-slate-400">
              {config.sectionCut ? 'Section Cut Plane Active' : config.thermalHeatmap ? 'Illustrative Thermal Map' : 'Illustrative 3D · Drag to orbit'}
            </div>
          </div>
        </div>
      )}

      {/* Thermal legend when active */}
      {config.thermalHeatmap && (
        <div className="pointer-events-none absolute top-16 right-3 bg-[#0e141c]/90 border border-slate-700/70 rounded-md px-2 py-1 text-[10px] font-mono-num text-slate-200">
          25°C <span className="inline-block w-14 h-1.5 align-middle mx-1 rounded-full bg-gradient-to-r from-blue-500 via-emerald-400 via-yellow-400 to-red-500" /> {material.maxTempC}°C
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex flex-col items-center max-w-[96%] z-10">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="mb-1 inline-flex items-center gap-1 rounded-t-md bg-[#0e141c]/95 border border-slate-700/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          {dockOpen ? t.hideDock : t.showDock}
        </button>

        {dockOpen && (
          <div className="flex flex-wrap justify-center items-center gap-1 bg-[#0e141c]/95 border border-slate-700/80 rounded-lg p-1 shadow-xl">
            <button
              type="button"
              onClick={onToggleWireframe}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.wireframe || config.cadMode === 'autocad'
                  ? 'bg-[#FFC400]/20 text-[#FFC400] border border-[#FFC400]/45'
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
                  ? 'bg-[#FFC400]/20 text-[#FFC400] border border-[#FFC400]/45'
                  : 'text-slate-300 hover:bg-slate-800 border border-transparent'
              }`}
            >
              <Layers className="w-3 h-3" />
              {config.exploded ? t.exploded : t.assembled}
            </button>

            <button
              type="button"
              onClick={onToggleSectionCut}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.sectionCut
                  ? 'bg-[#FFC400]/20 text-[#FFC400] border border-[#FFC400]/45'
                  : 'text-slate-300 hover:bg-slate-800 border border-transparent'
              }`}
              title="AxiomCAD cross-section clipping plane"
            >
              <Scissors className="w-3 h-3" />
              Section
            </button>

            <button
              type="button"
              onClick={onToggleArVr}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.arVrMode
                  ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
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
                  ? 'bg-orange-500/25 text-orange-200 border border-orange-400/50'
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
                  ? 'bg-slate-700/80 text-white border border-slate-500/50'
                  : 'text-slate-300 hover:bg-slate-800 border border-transparent'
              }`}
            >
              <RotateCw className="w-3 h-3" />
              {t.rotate}
            </button>

            {!webglFallback && (
              <button
                type="button"
                onClick={handleDownloadStl}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-semibold bg-[#FFC400] text-[#142238] hover:bg-[#eab308] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Download displayed 3D geometry as STL preview"
              >
                <Download className="w-3 h-3" />
                STL
              </button>
            )}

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
