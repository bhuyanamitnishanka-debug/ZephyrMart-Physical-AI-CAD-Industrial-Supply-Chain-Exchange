import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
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
      'Proposed intermodal transfer link from Biju Patnaik International Airport (BBI) toward eastern coastal freight lanes.',
    camPos: [-36, 15, 22],
    target: [-22, 1, 0],
  },
  {
    id: 1,
    start: 6.5,
    end: 13,
    title: '02 · Devi River Waterway & Freight Rail',
    subtitle:
      'Conceptual parallel Class-V shallow-draft barge waterway and double-track river-bank heavy cargo rail corridor.',
    camPos: [-8, 13, 25],
    target: [-4, 0.5, 0],
  },
  {
    id: 2,
    start: 13,
    end: 19,
    title: '03 · Zone 06 Interchange & 360° Glass Hub',
    subtitle:
      'Proposed Rasulgarh-Khandagiri NH/SH interchange featuring a 6.0 m motorized rotating glass auto showroom & EV freight lane.',
    camPos: [8, 10, 18],
    target: [3, 1.5, 1.5],
  },
  {
    id: 3,
    start: 19,
    end: 25,
    title: '04 · Astaranga All-Weather Port (~72 km)',
    subtitle:
      'Conceptual deepwater container terminal linking inland air, rail, river barge, and EV expressway cargo unification.',
    camPos: [36, 16, 24],
    target: [22, 1.5, 0],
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

function makeLabelSprite(text: string, bg: string, border: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(12, 12, canvas.width - 24, canvas.height - 24, 16);
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 28px Inter, system-ui, sans-serif';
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
  sprite.scale.set(9.5, 1.8, 1);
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
    scene.fog = new THREE.Fog('#0c1424', 52, 125);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 260);
    camera.position.set(...CHAPTERS[0].camPos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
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
    controls.minDistance = 8;
    controls.maxDistance = 85;
    controls.maxPolarAngle = Math.PI * 0.485;
    const onControlStart = () => {
      stateRef.current.manualOrbit = true;
      setManualOrbit(true);
    };
    controls.addEventListener('start', onControlStart);

    // Lighting rig
    const hemiLight = new THREE.HemisphereLight('#c8e1ff', '#1b2940', 0.9);
    scene.add(hemiLight);
    const sunLight = new THREE.DirectionalLight('#ffffff', 2.0);
    sunLight.position.set(24, 34, 22);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    scene.add(sunLight);
    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.9);
    rimLight.position.set(-28, 14, -20);
    scene.add(rimLight);

    const wireMaterials: THREE.MeshStandardMaterial[] = [];
    const regMat = (opts: THREE.MeshStandardMaterialParameters) => {
      const m = new THREE.MeshStandardMaterial(opts);
      wireMaterials.push(m);
      return m;
    };

    // Extended ground plane & subtle grid
    const groundMat = regMat({ color: '#111c2d', roughness: 0.92, metalness: 0.06 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 120), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.35;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(110, 44, '#243b5e', '#1a2c47');
    grid.position.y = -0.32;
    scene.add(grid);

    // Corridor base slab (72 km conceptual spine: x from -30 to +30)
    const deckMat = regMat({ color: '#1b273a', roughness: 0.85, metalness: 0.15 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(64, 0.35, 19), deckMat);
    deck.position.set(0, -0.18, 0);
    deck.receiveShadow = true;
    scene.add(deck);

    // 1. Devi River Waterway (z = -5.5)
    const waterMat = regMat({
      color: '#0d6e96',
      roughness: 0.16,
      metalness: 0.35,
      emissive: '#073b54',
      emissiveIntensity: 0.35,
    });
    const river = new THREE.Mesh(new THREE.BoxGeometry(58, 0.22, 5.2), waterMat);
    river.position.set(0, -0.02, -5.4);
    scene.add(river);

    // Embankment walls
    const bankMat = regMat({ color: '#475569', roughness: 0.88, metalness: 0.1 });
    [-8.15, -2.65].forEach((zPos) => {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(58, 0.4, 0.35), bankMat);
      bank.position.set(0, 0.12, zPos);
      scene.add(bank);
    });

    // 2. River-Bank Dedicated Freight Rail (z = 0.0)
    const ballastMat = regMat({ color: '#334155', roughness: 0.95, metalness: 0.05 });
    const railBed = new THREE.Mesh(new THREE.BoxGeometry(58, 0.22, 3.0), ballastMat);
    railBed.position.set(0, 0.02, 0.0);
    scene.add(railBed);

    const steelRailMat = regMat({ color: '#cbd5e1', roughness: 0.28, metalness: 0.88 });
    [-0.95, -0.35, 0.35, 0.95].forEach((zOff) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(58, 0.1, 0.08), steelRailMat);
      rail.position.set(0, 0.16, zOff);
      scene.add(rail);
    });

    // Rail ties (InstancedMesh)
    const tieGeom = new THREE.BoxGeometry(0.18, 0.05, 2.5);
    const ties = new THREE.InstancedMesh(tieGeom, bankMat, 48);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 48; i++) {
      dummy.position.set(-28 + i * 1.19, 0.13, 0);
      dummy.updateMatrix();
      ties.setMatrixAt(i, dummy.matrix);
    }
    scene.add(ties);

    // 3. NH/SH Expressway & EV Freight Lane (z = 5.4)
    const roadMat = regMat({ color: '#1f2937', roughness: 0.82, metalness: 0.12 });
    const road = new THREE.Mesh(new THREE.BoxGeometry(58, 0.2, 4.6), roadMat);
    road.position.set(0, 0.02, 5.4);
    scene.add(road);

    const dashMat = new THREE.MeshBasicMaterial({ color: '#FFC400' });
    for (let x = -26; x <= 26; x += 3.2) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.14), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.13, 5.4);
      scene.add(dash);
    }

    // Overpass bridge at Zone 06
    const bridgeMat = regMat({ color: '#64748b', roughness: 0.65, metalness: 0.28 });
    const overpass = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, 19.5), bridgeMat);
    overpass.position.set(3, 3.6, -1.2);
    scene.add(overpass);
    [-8.6, 8.2].forEach((zPos) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.8, 0.9), bridgeMat);
      pillar.position.set(3, 1.7, zPos);
      scene.add(pillar);
    });

    // BBI Airport Hub (x = -24)
    const bbiGroup = new THREE.Group();
    const terminalMat = regMat({ color: '#0d9488', roughness: 0.32, metalness: 0.55 });
    const glassMat = regMat({
      color: '#7dd3fc',
      roughness: 0.1,
      metalness: 0.2,
      transparent: true,
      opacity: 0.65,
    });
    const terminalMain = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.2, 4.6), terminalMat);
    terminalMain.position.set(-24, 1.1, 1.8);
    bbiGroup.add(terminalMain);
    const terminalRoof = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.35, 5.2), steelRailMat);
    terminalRoof.position.set(-24, 2.35, 1.8);
    bbiGroup.add(terminalRoof);
    const atcBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 5.4, 12), bankMat);
    atcBase.position.set(-26.8, 2.7, -1.6);
    bbiGroup.add(atcBase);
    const atcCab = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.75, 1.1, 12), glassMat);
    atcCab.position.set(-26.8, 5.7, -1.6);
    bbiGroup.add(atcCab);
    // Runway strip
    const runway = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.08, 2.0), roadMat);
    runway.position.set(-24, 0.08, 7.6);
    bbiGroup.add(runway);
    // Parked stylized cargo aircraft
    const planeMat = regMat({ color: '#e2e8f0', roughness: 0.3, metalness: 0.65 });
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 3.0, 12), planeMat);
    fuse.rotation.z = Math.PI / 2;
    fuse.position.set(-22.5, 0.52, 7.6);
    bbiGroup.add(fuse);
    const wings = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 3.4), planeMat);
    wings.position.set(-22.6, 0.56, 7.6);
    bbiGroup.add(wings);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.75, 0.1), terminalMat);
    tail.position.set(-23.85, 0.82, 7.6);
    bbiGroup.add(tail);
    scene.add(bbiGroup);

    // Mid-Corridor Zone 06 Rotating Glass Auto Showroom (x = 3, z = 5.4 side plaza)
    const showroomGroup = new THREE.Group();
    showroomGroup.position.set(3, 0.15, 5.4);
    const baseRing = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.45, 0.38, 36),
      regMat({ color: '#1e293b', roughness: 0.45, metalness: 0.6 }),
    );
    showroomGroup.add(baseRing);
    const glowRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.05, 0.08, 12, 48),
      new THREE.MeshBasicMaterial({ color: '#FFC400' }),
    );
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = 0.22;
    showroomGroup.add(glowRing);
    const glassCylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(2.9, 2.9, 3.2, 36, 1, true),
      glassMat,
    );
    glassCylinder.position.y = 1.75;
    showroomGroup.add(glassCylinder);
    const topCap = new THREE.Mesh(
      new THREE.CylinderGeometry(3.1, 3.0, 0.28, 36),
      regMat({ color: '#0f172a', roughness: 0.35, metalness: 0.7 }),
    );
    topCap.position.y = 3.4;
    showroomGroup.add(topCap);

    // Rotating display EV car inside showroom
    const turntable = new THREE.Group();
    turntable.position.y = 0.32;
    const carBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.55, 1.08),
      regMat({ color: '#FFC400', roughness: 0.22, metalness: 0.72 }),
    );
    carBody.position.y = 0.4;
    turntable.add(carBody);
    const carCabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.45, 0.92),
      regMat({ color: '#0f172a', roughness: 0.12, metalness: 0.4 }),
    );
    carCabin.position.set(-0.1, 0.85, 0);
    turntable.add(carCabin);
    showroomGroup.add(turntable);
    scene.add(showroomGroup);

    // Astaranga All-Weather Sea Port (x = 24)
    const portGroup = new THREE.Group();
    const berth = new THREE.Mesh(
      new THREE.BoxGeometry(9.5, 0.9, 8.8),
      regMat({ color: '#334155', roughness: 0.86, metalness: 0.15 }),
    );
    berth.position.set(24, 0.25, -2.5);
    portGroup.add(berth);

    // Container stacks
    const stackColors = ['#FFC400', '#0284c7', '#ea580c', '#10b981'];
    stackColors.forEach((hex, idx) => {
      const mat = regMat({ color: hex, roughness: 0.55, metalness: 0.25 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 1.15), mat);
      box.position.set(21.2 + (idx % 2) * 2.8, 1.25 + Math.floor(idx / 2) * 1.12, 0.1);
      portGroup.add(box);
    });

    // Twin Gantry Cranes
    const craneMat = regMat({ color: '#f59e0b', roughness: 0.42, metalness: 0.55 });
    [22, 26].forEach((cx) => {
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 6.2, 0.32), craneMat);
      legL.position.set(cx, 3.4, -4.8);
      portGroup.add(legL);
      const legR = legL.clone();
      legR.position.z = -2.2;
      portGroup.add(legR);
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 6.8), craneMat);
      boom.position.set(cx, 6.4, -4.6);
      portGroup.add(boom);
    });

    // Cargo Vessel moored at port
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 1.1, 2.3),
      regMat({ color: '#7f1d1d', roughness: 0.55, metalness: 0.35 }),
    );
    hull.position.set(24, 0.38, -6.2);
    portGroup.add(hull);
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.2, 1.8),
      regMat({ color: '#e2e8f0', roughness: 0.4, metalness: 0.2 }),
    );
    bridge.position.set(27, 1.8, -6.2);
    portGroup.add(bridge);
    scene.add(portGroup);

    // Animated Vehicles
    // 1. Shallow-draft Cargo Barge (Devi River)
    const bargeGroup = new THREE.Group();
    const bargeHull = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.52, 1.75),
      regMat({ color: '#0369a1', roughness: 0.42, metalness: 0.45 }),
    );
    bargeHull.position.y = 0.28;
    bargeGroup.add(bargeHull);
    const bargeCargo1 = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.72, 1.25),
      regMat({ color: '#FFC400', roughness: 0.5, metalness: 0.2 }),
    );
    bargeCargo1.position.set(-0.9, 0.85, 0);
    bargeGroup.add(bargeCargo1);
    const bargeCargo2 = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.72, 1.25),
      regMat({ color: '#38bdf8', roughness: 0.5, metalness: 0.2 }),
    );
    bargeCargo2.position.set(0.9, 0.85, 0);
    bargeGroup.add(bargeCargo2);
    bargeGroup.position.set(-14, 0.05, -5.4);
    scene.add(bargeGroup);

    // 2. Heavy Freight Rail Train (Double Track)
    const trainGroup = new THREE.Group();
    const locoMat = regMat({ color: '#dc2626', roughness: 0.32, metalness: 0.58 });
    const loco = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.15, 1.05), locoMat);
    loco.position.set(2.4, 0.78, 0);
    trainGroup.add(loco);
    const carColors = ['#e2e8f0', '#0284c7', '#f59e0b'];
    carColors.forEach((c, idx) => {
      const car = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.96, 1.0),
        regMat({ color: c, roughness: 0.48, metalness: 0.3 }),
      );
      car.position.set(-0.8 - idx * 2.9, 0.68, 0);
      trainGroup.add(car);
    });
    trainGroup.position.set(-10, 0.08, 0.65);
    scene.add(trainGroup);

    // 3. Autonomous EV Freight Truck (Expressway)
    const truckGroup = new THREE.Group();
    const trailer = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.08, 1.05),
      regMat({ color: '#a855f7', roughness: 0.3, metalness: 0.45 }),
    );
    trailer.position.set(-0.55, 0.76, 0);
    truckGroup.add(trailer);
    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.85, 0.98),
      regMat({ color: '#f8fafc', roughness: 0.2, metalness: 0.65 }),
    );
    cab.position.set(1.55, 0.65, 0);
    truckGroup.add(cab);
    truckGroup.position.set(-16, 0.08, 4.4);
    scene.add(truckGroup);

    // Clean elevated 3D labels
    const lblBbi = makeLabelSprite('BBI AIRPORT CARGO HUB', '#0f172a', '#2dd4bf');
    lblBbi.position.set(-24, 8.2, 1.2);
    scene.add(lblBbi);

    const lblWater = makeLabelSprite('DEVI RIVER WATERWAY', '#0f172a', '#38bdf8');
    lblWater.position.set(-7, 4.6, -5.8);
    scene.add(lblWater);

    const lblHub = makeLabelSprite('ZONE 06 · 360° GLASS HUB', '#0f172a', '#FFC400');
    lblHub.position.set(3, 6.2, 5.4);
    scene.add(lblHub);

    const lblPort = makeLabelSprite('ASTARANGA PORT (~72 km)', '#0f172a', '#f59e0b');
    lblPort.position.set(24, 8.8, -2.5);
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
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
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
        scene.fog = new THREE.Fog(bg, 52, 125);
        hemiLight.intensity = isNight ? 0.9 : 1.5;
        sunLight.intensity = isNight ? 1.8 : 2.6;
        groundMat.color.set(isNight ? '#111c2d' : '#cbd5e1');
        deckMat.color.set(isNight ? '#1b273a' : '#94a3b8');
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

      // Move tri-modal corridor vehicles smoothly along east-west spine
      bargeGroup.position.x = -19 + progress * 36;
      bargeGroup.position.y = 0.05 + Math.sin(t * 2.2) * 0.06;
      trainGroup.position.x = -20 + ((progress * 1.15) % 1) * 40;
      truckGroup.position.x = -21 + ((progress * 1.35) % 1) * 42;
      turntable.rotation.y += dt * 0.95;

      // Camera fly-through unless user orbited manually
      if (stateRef.current.resetCamera) {
        stateRef.current.manualOrbit = false;
        stateRef.current.resetCamera = false;
      }
      if (!stateRef.current.manualOrbit) {
        const ch = getChapterForTime(t);
        camGoal.set(...ch.camPos);
        targetGoal.set(...ch.target);
        camera.position.lerp(camGoal, Math.min(dt * 1.8, 1));
        controls.target.lerp(targetGoal, Math.min(dt * 2.2, 1));
      }

      applyEnvironmentMood();
      controls.update();
      renderer.render(scene, camera);

      if (now - lastUiSync > 120) {
        lastUiSync = now;
        setTimeSec(t);
      }

      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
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
        a.download = 'zephyrmart-trimodal-corridor-concept.webm';
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        setRecordNote('Saved WebM animation clip (conceptual corridor walkthrough).');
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
              Tri-Modal Corridor 3D Walkthrough
            </h3>
            <p className="text-[11px] text-slate-300 truncate">
              Proposed Conceptual Corridor — Illustrative Animation Only (Not Surveyed, Permitted, or Operational)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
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
      <div className="relative h-[430px] w-full bg-[#161B22]">
        <div ref={containerRef} className="w-full h-full" />

        {/* Live Subtitle Overlay */}
        <div className="pointer-events-none absolute left-3 right-3 bottom-3 sm:left-4 sm:right-auto sm:max-w-lg rounded-lg bg-[#0b1220]/85 border border-white/15 px-3.5 py-2.5 backdrop-blur-sm text-white">
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num uppercase tracking-wider text-[#FFC400]">
            <span>{activeChapter.title}</span>
            <span>{manualOrbit ? 'Manual Orbit' : 'Guided Fly-Through'}</span>
          </div>
          <p className="text-xs text-slate-200 mt-1 leading-snug">{activeChapter.subtitle}</p>
        </div>

        {/* Status badge top-right */}
        <div className="pointer-events-none absolute top-3 right-3 rounded-md bg-[#0b1220]/80 border border-amber-400/40 px-2.5 py-1 text-[10px] font-mono-num text-amber-200">
          DWG: IND-TRI-LOG-2026-A · CONCEPT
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
