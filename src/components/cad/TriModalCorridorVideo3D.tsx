import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  Car,
  Download,
  Grid,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Video,
} from 'lucide-react';

const DURATION_SEC = 25;

interface Chapter {
  id: number;
  start: number;
  end: number;
  title: string;
  subtitle: string;
  camPos: [number, number, number];
  target: [number, number, number];
}

const CHAPTERS: Chapter[] = [
  {
    id: 0,
    start: 0,
    end: 6.5,
    title: '01 · BBI Air-Cargo Hub',
    subtitle:
      'High-value prototypes and freight transfer conceptually from Biju Patnaik International Airport (BBI) onto linked rail and river shuttles.',
    camPos: [-35, 14, 21],
    target: [-22, 1, 0],
  },
  {
    id: 1,
    start: 6.5,
    end: 13,
    title: '02 · Frontline 360° Showroom & Devi River',
    subtitle:
      'Flagship 6.0 m rotating glass auto showroom positioned directly in front of the elevated river-bank railway and IS 16014 gabion riverfront promenade.',
    camPos: [-11, 8.5, 14],
    target: [-3.5, 2.0, -2.5],
  },
  {
    id: 2,
    start: 13,
    end: 19,
    title: '03 · BCPPER Tech Belt & Solar Logistics',
    subtitle:
      'Mid-rise glass tech towers, solar-roofed industrial warehouses, and eco-villas sit behind the river-bank freight rail and Bhubaneswar–Puri NH/SH expressway.',
    camPos: [7, 11.5, 24],
    target: [2, 1.8, 9.5],
  },
  {
    id: 3,
    start: 19,
    end: 25,
    title: '04 · Astaranga All-Weather Port (~72 km)',
    subtitle:
      'Conceptual deepwater container terminal linking air, river barge, freight rail, and highway EV cargo unification for coastal export.',
    camPos: [35, 15, 22],
    target: [22, 1.5, -1],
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

function makeLabelSprite(text: string, bg: string, border: string, widthPx = 560): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(10, 12, canvas.width - 20, canvas.height - 24, 16);
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 25px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(widthPx / 56, 1.72, 1);
  return sprite;
}

function getChapterForTime(t: number): Chapter {
  for (let i = CHAPTERS.length - 1; i >= 0; i--) {
    if (t >= CHAPTERS[i].start) return CHAPTERS[i];
  }
  return CHAPTERS[0];
}

export function TriModalCorridorVideo3D() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [timeSec, setTimeSec] = useState(0);
  const [nightMode, setNightMode] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [manualOrbit, setManualOrbit] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordNote, setRecordNote] = useState<string | null>(null);

  const stateRef = useRef({
    playing: true,
    timeSec: 0,
    nightMode: true,
    wireframe: false,
    manualOrbit: false,
    resetCamera: false,
    focusShowroom: false,
  });
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    stateRef.current.playing = playing;
    stateRef.current.nightMode = nightMode;
    stateRef.current.wireframe = wireframe;
    stateRef.current.manualOrbit = manualOrbit;
  }, [playing, nightMode, wireframe, manualOrbit]);

  const activeChapter = useMemo(() => getChapterForTime(timeSec), [timeSec]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c1424');
    scene.fog = new THREE.Fog('#0c1424', 58, 140);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 380);
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 280);
    camera.position.set(...CHAPTERS[0].camPos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    canvasRef.current = renderer.domElement;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.target.set(...CHAPTERS[0].target);
    controls.minDistance = 7;
    controls.maxDistance = 90;
    controls.maxPolarAngle = Math.PI * 0.485;
    const onControlStart = () => {
      stateRef.current.manualOrbit = true;
      setManualOrbit(true);
    };
    controls.addEventListener('start', onControlStart);

    // Lighting rig
    const hemiLight = new THREE.HemisphereLight('#c8e1ff', '#1b2940', 0.95);
    scene.add(hemiLight);
    const sunLight = new THREE.DirectionalLight('#fff7e0', 2.0);
    sunLight.position.set(28, 36, 26);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    scene.add(sunLight);
    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.95);
    rimLight.position.set(-28, 16, -24);
    scene.add(rimLight);

    const wireMaterials: THREE.MeshStandardMaterial[] = [];
    const regMat = (opts: THREE.MeshStandardMaterialParameters) => {
      const m = new THREE.MeshStandardMaterial(opts);
      wireMaterials.push(m);
      return m;
    };

    // Extended landscape ground plane
    const groundMat = regMat({ color: '#101d2e', roughness: 0.92, metalness: 0.06 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(190, 140), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.35;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(120, 48, '#243b5e', '#1a2c47');
    grid.position.y = -0.32;
    scene.add(grid);

    // Corridor base slab spanning BBI (-30) to Astaranga (+30) and Real Estate (+18 z)
    const deckMat = regMat({ color: '#1b293d', roughness: 0.85, metalness: 0.14 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(66, 0.35, 32), deckMat);
    deck.position.set(0, -0.18, 4.5);
    deck.receiveShadow = true;
    scene.add(deck);

    // 1. Devi River Class-V Inland Waterway (z = -8.4)
    const waterMat = regMat({
      color: '#0e7490',
      roughness: 0.16,
      metalness: 0.38,
      emissive: '#073b54',
      emissiveIntensity: 0.32,
    });
    const river = new THREE.Mesh(new THREE.BoxGeometry(62, 0.22, 6.2), waterMat);
    river.position.set(0, -0.02, -8.4);
    scene.add(river);

    // IS 16014 Polymer-Coated Gabion Promenade & Retaining Wall along riverfront (z = -5.1)
    const gabionMat = regMat({ color: '#64748b', roughness: 0.9, metalness: 0.15 });
    const gabionWall = new THREE.Mesh(new THREE.BoxGeometry(60, 0.72, 0.55), gabionMat);
    gabionWall.position.set(0, 0.25, -5.2);
    scene.add(gabionWall);

    const promenadeMat = regMat({ color: '#475569', roughness: 0.86, metalness: 0.08 });
    const promenade = new THREE.Mesh(new THREE.BoxGeometry(60, 0.16, 1.5), promenadeMat);
    promenade.position.set(0, 0.12, -4.25);
    scene.add(promenade);

    // Botanical Green Buffer Trees (InstancedMesh along riverfront promenade & eco-villas)
    const trunkMat = regMat({ color: '#5c4033', roughness: 0.95, metalness: 0.0 });
    const foliageMat = regMat({ color: '#15803d', roughness: 0.82, metalness: 0.02 });
    const treePositions: Array<[number, number]> = [];
    for (let x = -18; x <= 18; x += 2.6) {
      if (Math.abs(x + 3.5) > 4.2) treePositions.push([x, -4.25]);
    }
    for (let x = -15; x <= 17; x += 3.2) {
      treePositions.push([x, 15.2]);
    }
    const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.14, 0.85, 6), trunkMat, treePositions.length);
    const crownInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.58, 1.35, 7), foliageMat, treePositions.length);
    const dummy = new THREE.Object3D();
    treePositions.forEach(([tx, tz], i) => {
      const s = 0.85 + (i % 4) * 0.1;
      dummy.position.set(tx, 0.55 * s, tz);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tx, 1.35 * s, tz);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i, dummy.matrix);
    });
    scene.add(trunkInst, crownInst);

    // 2. Elevated River-Bank Dedicated Double-Track Freight Railway (z = 1.1)
    const ballastMat = regMat({ color: '#334155', roughness: 0.94, metalness: 0.05 });
    const viaduct = new THREE.Mesh(new THREE.BoxGeometry(60, 0.42, 3.0), ballastMat);
    viaduct.position.set(0, 0.82, 1.1);
    scene.add(viaduct);
    const pillarGeom = new THREE.BoxGeometry(0.65, 0.85, 2.2);
    const pillars = new THREE.InstancedMesh(pillarGeom, gabionMat, 14);
    for (let i = 0; i < 14; i++) {
      dummy.position.set(-26 + i * 4.0, 0.25, 1.1);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pillars.setMatrixAt(i, dummy.matrix);
    }
    scene.add(pillars);

    const steelRailMat = regMat({ color: '#cbd5e1', roughness: 0.26, metalness: 0.9 });
    [-0.95, -0.35, 0.35, 0.95].forEach((zOff) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(60, 0.08, 0.08), steelRailMat);
      rail.position.set(0, 1.07, 1.1 + zOff);
      scene.add(rail);
    });

    // 3. Bhubaneswar-Puri NH/SH Expressway & EV Freight Lane (z = 5.4)
    const roadMat = regMat({ color: '#1f2937', roughness: 0.82, metalness: 0.12 });
    const road = new THREE.Mesh(new THREE.BoxGeometry(60, 0.2, 4.4), roadMat);
    road.position.set(0, 0.02, 5.4);
    scene.add(road);

    const dashMat = new THREE.MeshBasicMaterial({ color: '#FFC400' });
    for (let x = -27; x <= 27; x += 3.2) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.14), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.13, 5.4);
      scene.add(dash);
    }

    // =========================================================================
    // FRONTLINE 360° ROTATING GLASS AUTO SHOWROOM (BETWEEN DEVI RIVER & RAIL)
    // =========================================================================
    const showroomGroup = new THREE.Group();
    showroomGroup.position.set(-3.5, 0.06, -1.95);
    const glassMat = regMat({
      color: '#7dd3fc',
      roughness: 0.08,
      metalness: 0.22,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    const baseRing = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.65, 0.42, 40),
      regMat({ color: '#1e293b', roughness: 0.4, metalness: 0.65 }),
    );
    baseRing.position.y = 0.21;
    showroomGroup.add(baseRing);

    const glassTower = new THREE.Mesh(
      new THREE.CylinderGeometry(3.15, 3.15, 4.4, 40, 1, true),
      glassMat,
    );
    glassTower.position.y = 2.6;
    showroomGroup.add(glassTower);

    // Glowing architectural tier rings (multi-level rotating showcase)
    [1.45, 2.75, 4.05, 4.82].forEach((ry, idx) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.18, idx === 3 ? 0.09 : 0.06, 10, 48),
        new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? '#FFC400' : '#38bdf8' }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      showroomGroup.add(ring);
    });

    const roofCap = new THREE.Mesh(
      new THREE.CylinderGeometry(3.35, 3.25, 0.28, 40),
      regMat({ color: '#0f172a', roughness: 0.35, metalness: 0.72 }),
    );
    roofCap.position.y = 4.92;
    showroomGroup.add(roofCap);

    // Skybridge connector to rail station platform
    const skybridge = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.7, 2.5),
      glassMat,
    );
    skybridge.position.set(0.0, 2.1, 2.75);
    showroomGroup.add(skybridge);

    // Rotating EV cars on multiple showroom levels
    const showroomTurntable = new THREE.Group();
    [0.52, 1.82, 3.12].forEach((yLvl, lvlIdx) => {
      const carColor = lvlIdx === 0 ? '#FFC400' : lvlIdx === 1 ? '#e2e8f0' : '#38bdf8';
      const carBody = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 0.48, 0.98),
        regMat({ color: carColor, roughness: 0.2, metalness: 0.75 }),
      );
      carBody.position.set(lvlIdx % 2 === 0 ? 0 : 0.2, yLvl, 0);
      carBody.rotation.y = (lvlIdx * Math.PI) / 3;
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.38, 0.82),
        regMat({ color: '#0f172a', roughness: 0.1, metalness: 0.45 }),
      );
      cabin.position.y = 0.38;
      carBody.add(cabin);
      showroomTurntable.add(carBody);
    });
    showroomGroup.add(showroomTurntable);
    scene.add(showroomGroup);

    // =========================================================================
    // BCPPER MASTER-PLANNED REAL-ESTATE ZONE (BEHIND RAIL & EXPRESSWAY)
    // =========================================================================
    const realEstateGroup = new THREE.Group();
    const towerGlassMat = regMat({ color: '#0284c7', roughness: 0.18, metalness: 0.78 });
    const concreteMat = regMat({ color: '#cbd5e1', roughness: 0.72, metalness: 0.12 });
    const solarMat = regMat({ color: '#1d4ed8', roughness: 0.22, metalness: 0.88 });

    // 3 Mid-Rise Glass Tech Towers (x = -10.5, -4.5, +1.5, z = 10.6)
    [
      [-10.5, 6.2],
      [-4.5, 7.8],
      [1.5, 5.6],
    ].forEach(([tx, th]) => {
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, th, 2.8), towerGlassMat);
      body.position.set(tx, th / 2, 10.6);
      realEstateGroup.add(body);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.28, 3.0), concreteMat);
      crown.position.set(tx, th + 0.14, 10.6);
      realEstateGroup.add(crown);
    });

    // 2 Solar-Roofed Industrial Logistics Warehouses (x = 7.8, 13.8, z = 10.8)
    [7.8, 13.8].forEach((wx) => {
      const wh = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.65, 3.4), concreteMat);
      wh.position.set(wx, 0.82, 10.8);
      realEstateGroup.add(wh);
      const solarRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.1, 3.0), solarMat);
      solarRoof.position.set(wx, 1.7, 10.8);
      realEstateGroup.add(solarRoof);
    });

    // Eco-Residential Villas Cluster (behind tech belt, z = 16.5)
    [-9, -5.8, -2.6, 6.2, 9.4, 12.6].forEach((vx, idx) => {
      const vh = 1.15 + (idx % 2) * 0.35;
      const villa = new THREE.Mesh(new THREE.BoxGeometry(2.1, vh, 1.8), concreteMat);
      villa.position.set(vx, vh / 2, 16.4);
      realEstateGroup.add(villa);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.12, 1.95), foliageMat);
      roof.position.set(vx, vh + 0.06, 16.4);
      realEstateGroup.add(roof);
    });
    scene.add(realEstateGroup);

    // =========================================================================
    // BBI AIRPORT HUB (LEFT, x = -24) & ASTARANGA PORT (RIGHT, x = +24)
    // =========================================================================
    const bbiGroup = new THREE.Group();
    const terminalMat = regMat({ color: '#0d9488', roughness: 0.32, metalness: 0.55 });
    const terminalMain = new THREE.Mesh(new THREE.BoxGeometry(7.0, 2.2, 4.6), terminalMat);
    terminalMain.position.set(-24, 1.1, 3.6);
    bbiGroup.add(terminalMain);
    const terminalRoof = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.32, 5.2), steelRailMat);
    terminalRoof.position.set(-24, 2.35, 3.6);
    bbiGroup.add(terminalRoof);
    const atcBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 5.2, 12), gabionMat);
    atcBase.position.set(-26.8, 2.6, -1.6);
    bbiGroup.add(atcBase);
    const atcCab = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.75, 1.1, 12), glassMat);
    atcCab.position.set(-26.8, 5.6, -1.6);
    bbiGroup.add(atcCab);
    const runway = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.08, 2.0), roadMat);
    runway.position.set(-24, 0.08, 9.6);
    bbiGroup.add(runway);
    const planeMat = regMat({ color: '#e2e8f0', roughness: 0.28, metalness: 0.65 });
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 3.0, 12), planeMat);
    fuse.rotation.z = Math.PI / 2;
    fuse.position.set(-22.5, 0.52, 9.6);
    bbiGroup.add(fuse);
    const wings = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 3.3), planeMat);
    wings.position.set(-22.6, 0.56, 9.6);
    bbiGroup.add(wings);
    scene.add(bbiGroup);

    // Astaranga All-Weather Sea Port (x = +24)
    const portGroup = new THREE.Group();
    const berth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.9, 9.0), ballastMat);
    berth.position.set(24, 0.25, -3.2);
    portGroup.add(berth);
    ['#FFC400', '#0284c7', '#ea580c', '#10b981'].forEach((hex, idx) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 1.1, 1.15),
        regMat({ color: hex, roughness: 0.55, metalness: 0.25 }),
      );
      box.position.set(21.2 + (idx % 2) * 2.8, 1.25 + Math.floor(idx / 2) * 1.12, -0.5);
      portGroup.add(box);
    });
    const craneMat = regMat({ color: '#f59e0b', roughness: 0.4, metalness: 0.55 });
    [22, 26].forEach((cx) => {
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 6.2, 0.32), craneMat);
      legL.position.set(cx, 3.4, -6.2);
      portGroup.add(legL);
      const legR = legL.clone();
      legR.position.z = -3.4;
      portGroup.add(legR);
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 7.0), craneMat);
      boom.position.set(cx, 6.4, -5.8);
      portGroup.add(boom);
    });
    const vesselHull = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 1.1, 2.3),
      regMat({ color: '#7f1d1d', roughness: 0.55, metalness: 0.35 }),
    );
    vesselHull.position.set(24, 0.38, -8.4);
    portGroup.add(vesselHull);
    scene.add(portGroup);

    // Animated Vehicles
    const bargeGroup = new THREE.Group();
    const bargeHull = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.52, 1.8),
      regMat({ color: '#0369a1', roughness: 0.42, metalness: 0.45 }),
    );
    bargeHull.position.y = 0.28;
    bargeGroup.add(bargeHull);
    const bLoad1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.72, 1.25), regMat({ color: '#FFC400', roughness: 0.5, metalness: 0.2 }));
    bLoad1.position.set(-0.9, 0.85, 0);
    const bLoad2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.72, 1.25), regMat({ color: '#38bdf8', roughness: 0.5, metalness: 0.2 }));
    bLoad2.position.set(0.9, 0.85, 0);
    bargeGroup.add(bLoad1, bLoad2);
    bargeGroup.position.set(-14, 0.05, -8.4);
    scene.add(bargeGroup);

    const trainGroup = new THREE.Group();
    const loco = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.12, 1.02), regMat({ color: '#dc2626', roughness: 0.32, metalness: 0.58 }));
    loco.position.set(2.4, 0.76, 0);
    trainGroup.add(loco);
    ['#e2e8f0', '#0284c7', '#f59e0b'].forEach((c, idx) => {
      const car = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.94, 0.98), regMat({ color: c, roughness: 0.48, metalness: 0.3 }));
      car.position.set(-0.8 - idx * 2.85, 0.66, 0);
      trainGroup.add(car);
    });
    trainGroup.position.set(-10, 0.96, 1.1);
    scene.add(trainGroup);

    const truckGroup = new THREE.Group();
    const trailer = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.06, 1.02), regMat({ color: '#a855f7', roughness: 0.3, metalness: 0.45 }));
    trailer.position.set(-0.55, 0.74, 0);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.84, 0.98), regMat({ color: '#f8fafc', roughness: 0.2, metalness: 0.65 }));
    cab.position.set(1.55, 0.63, 0);
    truckGroup.add(trailer, cab);
    truckGroup.position.set(-16, 0.08, 4.5);
    scene.add(truckGroup);

    // 3D Callout Pointers & Labels
    const lblBbi = makeLabelSprite('BBI AIRPORT CARGO HUB', '#0f172a', '#2dd4bf', 480);
    lblBbi.position.set(-24, 8.2, 2.2);
    scene.add(lblBbi);

    const lblShowroom = makeLabelSprite('FRONTLINE 360° SHOWROOM · RAIL FRONTAGE', '#0f172a', '#FFC400', 690);
    lblShowroom.position.set(-3.5, 7.6, -1.95);
    scene.add(lblShowroom);

    const showroomArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, -1, 0),
      new THREE.Vector3(-3.5, 6.75, -1.95),
      1.55,
      0xffc400,
      0.42,
      0.26,
    );
    scene.add(showroomArrow);

    const lblRealEstate = makeLabelSprite('BCPPER TECH TOWERS & SOLAR PARKS', '#0f172a', '#38bdf8', 590);
    lblRealEstate.position.set(3.0, 9.6, 11.2);
    scene.add(lblRealEstate);

    const lblPort = makeLabelSprite('ASTARANGA PORT (~72 km)', '#0f172a', '#f59e0b', 480);
    lblPort.position.set(24, 8.8, -3.2);
    scene.add(lblPort);

    const camGoal = new THREE.Vector3();
    const targetGoal = new THREE.Vector3();

    let frameId = 0;
    let lastNow = performance.now();
    let lastUiSync = 0;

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

    function applyEnvironmentMood() {
      const isNight = stateRef.current.nightMode;
      const bg = isNight ? '#0c1424' : '#dbeafe';
      if ((scene.background as THREE.Color).getHexString() !== bg.slice(1)) {
        scene.background = new THREE.Color(bg);
        scene.fog = new THREE.Fog(bg, 58, 140);
        hemiLight.intensity = isNight ? 0.95 : 1.55;
        sunLight.intensity = isNight ? 1.9 : 2.6;
        groundMat.color.set(isNight ? '#101d2e' : '#cbd5e1');
        deckMat.color.set(isNight ? '#1b293d' : '#94a3b8');
      }
      const wf = stateRef.current.wireframe;
      wireMaterials.forEach((m) => {
        if (m.wireframe !== wf) m.wireframe = wf;
      });
    }

    function tick(now: number) {
      const dt = Math.min((now - lastNow) / 1000, 0.25);
      lastNow = now;

      if (stateRef.current.playing) {
        stateRef.current.timeSec = (stateRef.current.timeSec + dt) % DURATION_SEC;
      }

      const t = stateRef.current.timeSec;
      const progress = t / DURATION_SEC;

      bargeGroup.position.x = -20 + progress * 38;
      bargeGroup.position.y = 0.05 + Math.sin(t * 2.2) * 0.05;
      trainGroup.position.x = -20 + ((progress * 1.18) % 1) * 40;
      truckGroup.position.x = -21 + ((progress * 1.38) % 1) * 42;
      showroomTurntable.rotation.y += dt * 0.85;

      if (stateRef.current.resetCamera) {
        stateRef.current.manualOrbit = false;
        stateRef.current.resetCamera = false;
      }
      if (stateRef.current.focusShowroom) {
        stateRef.current.focusShowroom = false;
        stateRef.current.manualOrbit = false;
        stateRef.current.timeSec = 7.0;
        setTimeSec(7.0);
        setManualOrbit(false);
      }

      if (!stateRef.current.manualOrbit) {
        const ch = getChapterForTime(stateRef.current.timeSec);
        camGoal.set(...ch.camPos);
        targetGoal.set(...ch.target);
        camera.position.lerp(camGoal, Math.min(dt * 1.9, 1));
        controls.target.lerp(targetGoal, Math.min(dt * 2.3, 1));
      }

      applyEnvironmentMood();
      controls.update();
      renderer.render(scene, camera);

      if (now - lastUiSync > 120) {
        lastUiSync = now;
        setTimeSec(stateRef.current.timeSec);
      }

      if (isSoftwareGl) afterDraw(() => tick(performance.now()));
      else frameId = requestAnimationFrame(tick);
    }

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 380);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    frameId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      if (isSoftwareGl) clearTimeout(frameId);
      else cancelAnimationFrame(frameId);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        } else if (obj instanceof THREE.Sprite) {
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
      renderer.dispose();
      canvasRef.current = null;
    };
  }, []);

  const handleToggleRecording = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }

    if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported('video/webm')) {
      setRecordNote('Your browser does not support WebM canvas recording. Use scrub/orbit controls directly.');
      return;
    }

    try {
      setRecordNote(null);
      recordedChunksRef.current = [];
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'zephyrmart-bcpper-trimodal-corridor.webm';
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        setRecordNote('Saved WebM animation clip (conceptual BCPPER corridor walkthrough).');
      };
      recorderRef.current = recorder;
      stateRef.current.timeSec = 0;
      stateRef.current.manualOrbit = false;
      stateRef.current.playing = true;
      setPlaying(true);
      setManualOrbit(false);
      recorder.start();
      setRecording(true);
    } catch {
      setRecordNote('Could not start WebM recording in this browser context.');
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#142238] text-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <Video className="w-4 h-4 text-[#FFC400] shrink-0" />
          <div className="min-w-0">
            <h3 className="font-display text-sm font-semibold leading-tight truncate">
              BCPPER Tri-Modal Corridor &amp; Real-Estate 3D Walkthrough
            </h3>
            <p className="text-[11px] text-slate-300 truncate">
              Proposed Conceptual Corridor · Not Surveyed, Permitted, or Operational
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              stateRef.current.focusShowroom = true;
            }}
            className="inline-flex items-center gap-1 rounded-md border border-[#FFC400]/50 bg-[#FFC400]/15 hover:bg-[#FFC400]/25 text-[#FFC400] px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
          >
            <Car className="w-3.5 h-3.5" />
            Showroom Frontage
          </button>
          <button
            type="button"
            onClick={() => setNightMode((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
          >
            {nightMode ? <Sun className="w-3.5 h-3.5 text-[#FFC400]" /> : <Moon className="w-3.5 h-3.5" />}
            {nightMode ? 'Day' : 'Night'}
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
            onClick={() => {
              stateRef.current.resetCamera = true;
              setManualOrbit(false);
            }}
            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            Auto Camera
          </button>
          <button
            type="button"
            onClick={handleToggleRecording}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
              recording
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'bg-[#FFC400] text-[#142238] hover:bg-[#eab308]'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            {recording ? 'Stop & Save .webm' : 'Export .webm'}
          </button>
        </div>
      </div>

      {/* 3D Viewport */}
      <div className="relative h-[450px] w-full bg-[#161B22]">
        <div ref={containerRef} className="w-full h-full" />

        {/* Live Subtitle Overlay */}
        <div className="pointer-events-none absolute left-3 right-3 bottom-3 sm:left-4 sm:right-auto sm:max-w-xl rounded-lg bg-[#0b1220]/88 border border-white/15 px-3.5 py-2.5 backdrop-blur-sm text-white">
          <div className="flex items-center justify-between gap-3 text-[10px] font-mono-num uppercase tracking-wider text-[#FFC400]">
            <span>{activeChapter.title}</span>
            <span className="text-slate-300">{manualOrbit ? 'Manual orbit' : 'Guided fly-through'}</span>
          </div>
          <p className="text-xs text-slate-200 mt-1 leading-snug">{activeChapter.subtitle}</p>
        </div>

        <div className="pointer-events-none absolute top-3 right-3 rounded-md bg-[#0b1220]/80 border border-white/15 px-2.5 py-1 text-[10px] font-mono-num text-amber-200">
          IND-TRI-LOG-2026-A · BCPPER Concept
        </div>
      </div>

      {/* Playback & Chapter Scrubber */}
      <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 space-y-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#142238] hover:bg-[#1e3354] text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            {playing ? <Pause className="w-3.5 h-3.5 text-[#FFC400]" /> : <Play className="w-3.5 h-3.5 text-[#FFC400]" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => {
              stateRef.current.timeSec = 0;
              stateRef.current.resetCamera = true;
              setTimeSec(0);
              setManualOrbit(false);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#142238] px-2.5 py-1.5 text-xs font-medium cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart
          </button>
          <input
            type="range"
            min={0}
            max={DURATION_SEC}
            step={0.1}
            value={timeSec}
            onChange={(e) => {
              const next = parseFloat(e.target.value);
              stateRef.current.timeSec = next;
              setTimeSec(next);
            }}
            aria-label="Corridor animation timeline"
            className="flex-1 min-w-[160px] accent-[#FFC400] cursor-pointer"
          />
          <span className="font-mono-num text-xs text-slate-600 w-20 text-right">
            {timeSec.toFixed(1)}s / {DURATION_SEC}s
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CHAPTERS.map((ch) => {
            const active = activeChapter.id === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  stateRef.current.timeSec = ch.start + 0.1;
                  stateRef.current.resetCamera = true;
                  setTimeSec(ch.start + 0.1);
                  setManualOrbit(false);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FFC400] text-[#142238]'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {ch.title}
              </button>
            );
          })}
        </div>

        {recordNote && (
          <p className="text-[11px] text-slate-600 bg-white border border-slate-200 rounded-md px-3 py-1.5">
            {recordNote}
          </p>
        )}
      </div>
    </div>
  );
}
