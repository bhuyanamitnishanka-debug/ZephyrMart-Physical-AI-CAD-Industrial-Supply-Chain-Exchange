import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Bot,
  Globe,
  Info,
  Menu,
  Mic,
  MicOff,
  Search,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import {
  AgentId,
  AgentMessage,
  AgentStatus,
  AiProviderConfig,
  CadConfig,
  CadMode,
  CartItem,
  CategoryId,
  CourseDisciplineId,
  FinancingTerm,
  FreightMode,
  Language,
  MachineId,
  MachineSpec,
  MaterialId,
  OrderRecord,
  WorkspaceTab,
} from './types/zephyr';
import {
  DEFAULT_AGENTS,
  getMachineById,
  getMaterialById,
  MACHINES,
  USD_RATE,
} from './data/catalog';
import { ENGINEERING_COURSES } from './data/courses';
import { SPEECH_LOCALES, TRANSLATIONS } from './data/i18n';
import { computeFreightQuote, computeTelemetry } from './lib/engineering';
import {
  downloadCompanionManifests,
  exportBomCsv,
  exportCourseSyllabus,
  exportExecutiveBrief,
  exportWordSpec,
} from './lib/exports';
import { parseLocalCommand, runByokLlmCommand } from './lib/agentEngine';
import { CadExportFormat, PrintabilityMetrics } from './lib/cadExporters';
import { CadViewportApi } from './components/cad/CadViewport';
import { SidebarNav } from './components/SidebarNav';
import { OverviewDashboard } from './components/OverviewDashboard';
import { CadStudioWorkspace } from './components/CadStudioWorkspace';
import { SupplyChainWorkspace } from './components/SupplyChainWorkspace';
import { CatalogCard } from './components/CatalogCard';
import { AgentConsole } from './components/AgentConsole';
import { CartDrawer } from './components/CartDrawer';
import { OrderConfirmModal } from './components/OrderConfirmModal';
import { AiSettingsModal } from './components/AiSettingsModal';
import { EngineeringAcademy } from './components/EngineeringAcademy';
import { DigitalTwinsWorkspace } from './components/DigitalTwinsWorkspace';

const STORAGE_KEY = 'zephyrmart_state_v1';

interface PersistedState {
  lang: Language;
  pinCode: string;
  companyName: string;
  financingTerm: FinancingTerm;
  freightMode: FreightMode;
  cadConfig: CadConfig;
  cart: CartItem[];
  orders: OrderRecord[];
  aiConfig: AiProviderConfig;
  completedModuleIds: string[];
}

const DEFAULT_CAD_CONFIG: CadConfig = {
  machineId: 'turbojet',
  diameterMm: MACHINES[0].baseDimensions.diameterMm,
  heightMm: MACHINES[0].baseDimensions.heightMm,
  thicknessMm: MACHINES[0].baseDimensions.thicknessMm,
  materialId: MACHINES[0].defaultMaterial,
  quantity: 1,
  wireframe: false,
  exploded: false,
  autoRotate: true,
  cadMode: 'solidworks',
  arVrMode: false,
  thermalHeatmap: false,
  sectionCut: false,
};

const DEFAULT_AI_CONFIG: AiProviderConfig = {
  mode: 'local',
  preset: 'otari',
  baseUrl: 'https://api.otari.ai/api/v1',
  model: 'alibaba/qwen3.8-flash',
  apiKey: '',
};

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        lang: parsed.lang === 'hi' || parsed.lang === 'or' ? parsed.lang : 'en',
        pinCode: typeof parsed.pinCode === 'string' && parsed.pinCode.length === 6 ? parsed.pinCode : '754202',
        companyName: typeof parsed.companyName === 'string' ? parsed.companyName : '',
        financingTerm: parsed.financingTerm ?? 'credit_30',
        freightMode: parsed.freightMode ?? 'surface',
        cadConfig: { ...DEFAULT_CAD_CONFIG, ...(parsed.cadConfig ?? {}) },
        cart: Array.isArray(parsed.cart) ? parsed.cart : [],
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        aiConfig: { ...DEFAULT_AI_CONFIG, ...(parsed.aiConfig ?? {}) },
        completedModuleIds: Array.isArray(parsed.completedModuleIds) ? parsed.completedModuleIds : [],
      };
    }
  } catch {
    // Fallback to clean default state
  }
  return {
    lang: 'en',
    pinCode: '754202',
    companyName: '',
    financingTerm: 'credit_30',
    freightMode: 'surface',
    cadConfig: DEFAULT_CAD_CONFIG,
    cart: [],
    orders: [],
    aiConfig: DEFAULT_AI_CONFIG,
    completedModuleIds: [],
  };
}

function nowTime(): string {
  return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

declare global {
  interface Window {
    ZephyrBridge?: Record<string, (args?: Record<string, unknown>) => unknown>;
    ZephyrAgentNetwork?: Record<string, unknown>;
    ZephyrApp?: Record<string, unknown>;
    SpeechRecognition?: new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    webkitSpeechRecognition?: Window['SpeechRecognition'];
  }
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const [lang, setLang] = useState<Language>(initial.lang);
  const [pinCode, setPinCode] = useState(initial.pinCode);
  const [companyName, setCompanyName] = useState(initial.companyName);
  const [financingTerm, setFinancingTerm] = useState<FinancingTerm>(initial.financingTerm);
  const [freightMode, setFreightMode] = useState<FreightMode>(initial.freightMode);
  const [cadConfig, setCadConfig] = useState<CadConfig>(initial.cadConfig);
  const [cart, setCart] = useState<CartItem[]>(initial.cart);
  const [orders, setOrders] = useState<OrderRecord[]>(initial.orders);
  const [aiConfig, setAiConfig] = useState<AiProviderConfig>(initial.aiConfig);
  const [completedModuleIds, setCompletedModuleIds] = useState<string[]>(initial.completedModuleIds);
  const [activeCourseId, setActiveCourseId] = useState<CourseDisciplineId>('layout_engineering');

  const [category, setCategory] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [agentBusy, setAgentBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const stlExporterRef = useRef<(() => void) | null>(null);
  const cadApiRef = useRef<CadViewportApi | null>(null);

  const [agents, setAgents] = useState<AgentStatus[]>(() =>
    DEFAULT_AGENTS.map((a) => ({
      ...a,
      state: 'ready',
      lastAction: 'Standby in browser runtime',
    })),
  );

  const [messages, setMessages] = useState<AgentMessage[]>(() => [
    {
      id: 'welcome-1',
      sender: 'assistant',
      agentLabel: 'ZephyrMart Orchestrator',
      text: 'Instant Local Demo Mode is active. Ask in English, हिन्दी, or ଓଡ଼ିଆ to load CAD models (including AxiomCAD Hydro Data Center & 6-DOF Arm), toggle section cuts, export STL/BOM, or open Engineering Academy courses.',
      timestamp: nowTime(),
      toolsUsed: ['website_get_catalog_state'],
    },
  ]);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const handleRegisterStlExporter = useCallback((fn: (() => void) | null) => {
    stlExporterRef.current = fn;
  }, []);

  const handleRegisterCadApi = useCallback((api: CadViewportApi | null) => {
    cadApiRef.current = api;
  }, []);

  const triggerStlExport = useCallback(() => {
    if (stlExporterRef.current) {
      stlExporterRef.current();
      showToast('Downloaded illustrative 3D geometry preview (.stl)');
    } else {
      setActiveTab('cad_studio');
      showToast('Open the 3D CAD Studio viewport to download STL.');
    }
  }, [showToast]);

  const triggerCadExport = useCallback(
    (format: CadExportFormat) => {
      if (cadApiRef.current) {
        cadApiRef.current.exportFormat(format);
        const labelMap: Record<CadExportFormat, string> = {
          stl: '.stl mesh preview',
          step: '.step AP214 preview',
          fcmacro: 'FreeCAD .FCMacro',
          cadquery: 'CadQuery .py script',
          openscad: 'OpenSCAD .scad source',
        };
        showToast(`Downloaded ${labelMap[format]} (illustrative)`);
      } else {
        setActiveTab('cad_studio');
        showToast('Open AI CAD Studio to export 3D files.');
      }
    },
    [showToast],
  );

  const handleGetPrintability = useCallback((): PrintabilityMetrics | null => {
    if (!cadApiRef.current) return null;
    return cadApiRef.current.getPrintability();
  }, []);

  // Persist user state to browser localStorage
  useEffect(() => {
    const payload: PersistedState = {
      lang,
      pinCode,
      companyName,
      financingTerm,
      freightMode,
      cadConfig,
      cart,
      orders,
      aiConfig,
      completedModuleIds,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [lang, pinCode, companyName, financingTerm, freightMode, cadConfig, cart, orders, aiConfig, completedModuleIds]);

  const t = TRANSLATIONS[lang];
  const activeMachine = getMachineById(cadConfig.machineId);
  const activeMaterial = getMaterialById(cadConfig.materialId);
  const telemetry = useMemo(
    () => computeTelemetry(cadConfig, activeMachine, activeMaterial),
    [cadConfig, activeMachine, activeMaterial],
  );
  const activeFreight = useMemo(
    () => computeFreightQuote(telemetry.netMassKg * cadConfig.quantity, pinCode),
    [telemetry.netMassKg, cadConfig.quantity, pinCode],
  );

  const filteredMachines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MACHINES.filter((m) => {
      if (category !== 'all' && m.category !== category) return false;
      if (!q) return true;
      return (
        m.name.en.toLowerCase().includes(q) ||
        m.name.hi.toLowerCase().includes(q) ||
        m.name.or.toLowerCase().includes(q) ||
        m.subtitle.en.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        m.supplier.name.toLowerCase().includes(q) ||
        m.specs.join(' ').toLowerCase().includes(q)
      );
    });
  }, [category, searchQuery]);

  const totalModules = useMemo(
    () => ENGINEERING_COURSES.reduce((sum, c) => sum + c.modules.length, 0),
    [],
  );

  const markAgents = useCallback((ids: AgentId[], summary: string) => {
    if (ids.length === 0) return;
    setAgents((prev) =>
      prev.map((a) =>
        ids.includes(a.id) ? { ...a, state: 'done', lastAction: summary } : a,
      ),
    );
  }, []);

  const selectMachine = useCallback(
    (machineId: MachineId) => {
      const m = getMachineById(machineId);
      setCadConfig((prev) => ({
        ...prev,
        machineId: m.id,
        diameterMm: m.baseDimensions.diameterMm,
        heightMm: m.baseDimensions.heightMm,
        thicknessMm: m.baseDimensions.thicknessMm,
        materialId: m.defaultMaterial,
        quantity: m.moq,
      }));
      markAgents(['cad_geometry'], `Loaded ${m.name.en}`);
    },
    [markAgents],
  );

  const addItemToCart = useCallback(
    (machine: MachineSpec, cfg: CadConfig, tel: typeof telemetry) => {
      const mat = getMaterialById(cfg.materialId);
      const itemId = `${machine.id}-${mat.id}-${cfg.diameterMm}x${cfg.heightMm}x${cfg.thicknessMm}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.id === itemId);
        if (existing) {
          return prev.map((i) =>
            i.id === itemId
              ? { ...i, quantity: i.quantity + cfg.quantity, unitPriceInr: tel.unitPriceInr, unitPriceUsd: tel.unitPriceUsd }
              : i,
          );
        }
        return [
          ...prev,
          {
            id: itemId,
            machineId: machine.id,
            machineName: machine.name.en,
            materialId: mat.id,
            materialName: mat.shortName,
            diameterMm: cfg.diameterMm,
            heightMm: cfg.heightMm,
            thicknessMm: cfg.thicknessMm,
            quantity: cfg.quantity,
            netMassKgEach: tel.netMassKg,
            unitPriceInr: tel.unitPriceInr,
            unitPriceUsd: tel.unitPriceUsd,
          },
        ];
      });
      markAgents(['ofbusiness_credit'], `Added ${cfg.quantity}× ${machine.name.en} to RFQ cart`);
      showToast(`Added ${cfg.quantity}× ${machine.name[lang]} to RFQ cart`);
    },
    [lang, markAgents, showToast],
  );

  const handleQuickAddMachine = (machine: MachineSpec) => {
    const baselineCfg: CadConfig = {
      machineId: machine.id,
      diameterMm: machine.baseDimensions.diameterMm,
      heightMm: machine.baseDimensions.heightMm,
      thicknessMm: machine.baseDimensions.thicknessMm,
      materialId: machine.defaultMaterial,
      quantity: machine.moq,
      wireframe: false,
      exploded: false,
      autoRotate: true,
      cadMode: 'solidworks',
      arVrMode: false,
      thermalHeatmap: false,
      sectionCut: false,
    };
    const tel = computeTelemetry(baselineCfg, machine);
    addItemToCart(machine, baselineCfg, tel);
  };

  const handleExport = useCallback(
    (format: 'doc' | 'csv' | 'txt') => {
      if (format === 'csv') {
        exportBomCsv(activeMachine, activeMaterial, cadConfig, telemetry, activeFreight);
      } else if (format === 'doc') {
        exportWordSpec(activeMachine, activeMaterial, cadConfig, telemetry, activeFreight);
      } else {
        exportExecutiveBrief(activeMachine, activeMaterial, cadConfig, telemetry, activeFreight);
      }
      markAgents(['multilingual_voice'], `Exported ${format.toUpperCase()} spec package`);
      showToast(`Downloaded ${activeMachine.sku} report (.${format})`);
    },
    [activeMachine, activeMaterial, cadConfig, telemetry, activeFreight, markAgents, showToast],
  );

  const speakResponse = useCallback(
    (text: string, targetLang: Language) => {
      if (!('speechSynthesis' in window) || !text) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = SPEECH_LOCALES[targetLang];
        utter.rate = 1.02;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore speech synthesis errors on restricted environments
      }
    },
    [],
  );

  const executeAgentCommand = useCallback(
    async (promptText: string, shouldSpeak = false) => {
      const userMsg: AgentMessage = {
        id: `u-${Date.now()}`,
        sender: 'user',
        agentLabel: 'You',
        text: promptText,
        timestamp: nowTime(),
      };
      setMessages((prev) => [...prev.slice(-24), userMsg]);
      setAgentBusy(true);

      try {
        const result =
          aiConfig.mode === 'byok' && aiConfig.apiKey.trim()
            ? await runByokLlmCommand(promptText, aiConfig, cadConfig, telemetry, activeFreight, lang)
            : parseLocalCommand(promptText, cadConfig, telemetry, activeFreight, lang);

        const m = result.mutations;
        let nextCfg = { ...cadConfig };
        if (m.selectMachine) {
          const target = getMachineById(m.selectMachine);
          nextCfg = {
            ...nextCfg,
            machineId: target.id,
            diameterMm: target.baseDimensions.diameterMm,
            heightMm: target.baseDimensions.heightMm,
            thicknessMm: target.baseDimensions.thicknessMm,
            materialId: m.materialId ?? target.defaultMaterial,
          };
        }
        if (m.materialId) nextCfg.materialId = m.materialId;
        if (typeof m.diameterMm === 'number') {
          const bounds = getMachineById(nextCfg.machineId).dimensionBounds.diameter;
          nextCfg.diameterMm = Math.min(bounds[1], Math.max(bounds[0], m.diameterMm));
        }
        if (typeof m.heightMm === 'number') {
          const bounds = getMachineById(nextCfg.machineId).dimensionBounds.height;
          nextCfg.heightMm = Math.min(bounds[1], Math.max(bounds[0], m.heightMm));
        }
        if (typeof m.thicknessMm === 'number') {
          const bounds = getMachineById(nextCfg.machineId).dimensionBounds.thickness;
          nextCfg.thicknessMm = Math.min(bounds[1], Math.max(bounds[0], m.thicknessMm));
        }
        if (typeof m.quantity === 'number') nextCfg.quantity = Math.min(500, Math.max(1, m.quantity));
        if (typeof m.wireframe === 'boolean') nextCfg.wireframe = m.wireframe;
        if (typeof m.exploded === 'boolean') nextCfg.exploded = m.exploded;
        if (m.cadMode) nextCfg.cadMode = m.cadMode;
        if (typeof m.arVrMode === 'boolean') nextCfg.arVrMode = m.arVrMode;
        if (typeof m.thermalHeatmap === 'boolean') nextCfg.thermalHeatmap = m.thermalHeatmap;
        if (typeof m.sectionCut === 'boolean') nextCfg.sectionCut = m.sectionCut;

        setCadConfig(nextCfg);
        if (m.openCourseId) {
          setActiveCourseId(m.openCourseId);
          setActiveTab('academy');
        }
        if (m.exportStl) {
          window.setTimeout(() => triggerStlExport(), 120);
        }
        if (m.pinCode && /^\d{6}$/.test(m.pinCode)) setPinCode(m.pinCode);
        if (m.language) setLang(m.language);
        if (m.addToCart) {
          const targetMac = getMachineById(nextCfg.machineId);
          const targetTel = computeTelemetry(nextCfg, targetMac);
          addItemToCart(targetMac, nextCfg, targetTel);
        }
        if (m.exportFormat) {
          handleExport(m.exportFormat);
        }
        if (m.openOrderConfirm) {
          if (cart.length > 0) setConfirmOpen(true);
          else setCartOpen(true);
        }

        markAgents(result.activeAgents, result.replyText.slice(0, 56));
        setMessages((prev) => [
          ...prev.slice(-24),
          {
            id: `a-${Date.now()}`,
            sender: 'assistant',
            agentLabel: result.agentLabel,
            text: result.replyText,
            timestamp: nowTime(),
            toolsUsed: result.toolsUsed,
          },
        ]);
        if (shouldSpeak) {
          speakResponse(result.speakText, m.language ?? lang);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to reach LLM provider.';
        setMessages((prev) => [
          ...prev.slice(-24),
          {
            id: `e-${Date.now()}`,
            sender: 'assistant',
            agentLabel: 'System Notice',
            text: `${message} Local Demo Mode remains available in AI Settings.`,
            timestamp: nowTime(),
            isError: true,
          },
        ]);
      } finally {
        setAgentBusy(false);
      }
    },
    [
      aiConfig,
      cadConfig,
      telemetry,
      activeFreight,
      lang,
      addItemToCart,
      handleExport,
      cart.length,
      markAgents,
      speakResponse,
      triggerStlExport,
    ],
  );

  const handleVoiceToggle = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      showToast('Voice recognition is not supported in this browser. Type commands instead.');
      return;
    }
    if (listening) {
      setListening(false);
      return;
    }
    try {
      const rec = new Recognition();
      rec.lang = SPEECH_LOCALES[lang];
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          void executeAgentCommand(transcript, true);
        }
      };
      rec.onerror = () => {
        setListening(false);
        showToast('Could not capture voice audio. Check microphone permission.');
      };
      rec.onend = () => setListening(false);
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      showToast('Unable to start microphone input.');
    }
  };

  const handleConfirmOrder = () => {
    if (cart.length === 0) {
      setConfirmOpen(false);
      return;
    }
    const subtotalInr = cart.reduce((s, it) => s + it.unitPriceInr * it.quantity, 0);
    const totalMassKg = cart.reduce((s, it) => s + it.netMassKgEach * it.quantity, 0);
    const fq = computeFreightQuote(totalMassKg || 1, pinCode);
    const freightCostInr = freightMode === 'air' ? fq.airInr : fq.surfaceInr;
    const feePct = financingTerm === 'credit_90' ? 0.028 : financingTerm === 'credit_60' ? 0.015 : 0;
    const totalInr = subtotalInr + freightCostInr + Math.round(subtotalInr * feePct);

    const newOrder: OrderRecord = {
      id: `RFQ-${Math.floor(10000 + Math.random() * 89999)}`,
      trackingId: `DLV-${Math.floor(10000000 + Math.random() * 89999999)}`,
      createdAt: new Date().toISOString(),
      companyName: companyName.trim() || 'Industrial Buyer',
      pinCode: fq.pinCode,
      city: fq.city,
      financingTerm,
      freightMode,
      freightCostInr,
      subtotalInr,
      totalInr,
      totalUsd: totalInr / USD_RATE,
      totalMassKg: Number(totalMassKg.toFixed(2)),
      stageIndex: 0,
      items: [...cart],
    };

    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    setConfirmOpen(false);
    setCartOpen(false);
    setActiveTab('supply_chain');
    markAgents(['delhivery_logistics', 'ofbusiness_credit'], `Order ${newOrder.id} confirmed (${newOrder.trackingId})`);
    showToast(`Order ${newOrder.id} confirmed · Tracking ${newOrder.trackingId}`);
  };

  const handleAdvanceStage = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, stageIndex: Math.min(4, o.stageIndex + 1) } : o)),
    );
  };

  // Expose window.ZephyrAgentNetwork and window.ZephyrApp for Open Agentic Web conformance
  useEffect(() => {
    window.ZephyrAgentNetwork = {
      specVersion: '0.3',
      name: 'zephyrmart_exchange',
      manifestUrl: './agent-manifest.json',
      networkUrl: './zephyrmart.network.json',
      get_catalog_state: () => ({
        catalog: MACHINES.map((m) => ({
          id: m.id,
          sku: m.sku,
          name: m.name.en,
          category: m.category,
          moq: m.moq,
        })),
        activeTab,
        activeConfig: cadConfig,
        telemetry,
        freight: activeFreight,
        cartCount: cart.reduce((s, i) => s + i.quantity, 0),
        orderCount: orders.length,
        language: lang,
      }),
      select_machine: (machineId: MachineId) => {
        selectMachine(machineId);
        setActiveTab('cad_studio');
        return { ok: true, machineId };
      },
      update_cad_parameters: (patch: Partial<CadConfig>) => {
        setCadConfig((prev) => ({ ...prev, ...patch }));
        return { ok: true };
      },
      calculate_freight: (pin: string) => {
        const clean = String(pin).replace(/\D/g, '').slice(0, 6);
        setPinCode(clean);
        return computeFreightQuote(telemetry.netMassKg * cadConfig.quantity, clean);
      },
      switch_language: (nextLang: Language) => {
        if (nextLang === 'en' || nextLang === 'hi' || nextLang === 'or') {
          setLang(nextLang);
          return { ok: true, language: nextLang };
        }
        return { ok: false };
      },
      add_to_cart: (qty?: number) => {
        const cfg = qty ? { ...cadConfig, quantity: Math.max(1, qty) } : cadConfig;
        const tel = computeTelemetry(cfg, activeMachine, activeMaterial);
        addItemToCart(activeMachine, cfg, tel);
        return { ok: true, subtotalInr: tel.subtotalInr };
      },
      export_report: (format: 'doc' | 'csv' | 'txt') => {
        handleExport(format);
        return { ok: true, format };
      },
      place_b2b_order: () => {
        if (cart.length === 0) return { ok: false, reason: 'Cart is empty' };
        setConfirmOpen(true);
        return { ok: true, awaitingConfirmation: true };
      },
      set_cad_mode: (mode: CadMode) => {
        setCadConfig((prev) => ({ ...prev, cadMode: mode, wireframe: mode === 'autocad' }));
        setActiveTab('cad_studio');
        return { ok: true, mode };
      },
      open_course: (courseId: CourseDisciplineId) => {
        setActiveCourseId(courseId);
        setActiveTab('academy');
        return { ok: true, courseId };
      },
    };

    window.ZephyrApp = {
      getState: () => ({
        activeTab,
        language: lang,
        pinCode,
        cadConfig,
        telemetry,
        freight: activeFreight,
        activeCourseId,
        completedModuleCount: completedModuleIds.length,
        cartCount: cart.reduce((s, i) => s + i.quantity, 0),
        orderCount: orders.length,
      }),
      updateCostEstimate: (qty: number, matId?: MaterialId) => {
        setCadConfig((prev) => ({
          ...prev,
          quantity: Math.max(1, qty),
          materialId: matId ?? prev.materialId,
        }));
      },
      setLanguage: (nextLang: Language) => setLang(nextLang),
      setCadMode: (mode: CadMode) => {
        setCadConfig((prev) => ({ ...prev, cadMode: mode }));
        setActiveTab('cad_studio');
      },
      openCourse: (courseId: CourseDisciplineId) => {
        setActiveCourseId(courseId);
        setActiveTab('academy');
      },
      openTab: (tab: WorkspaceTab) => setActiveTab(tab),
      exportReport: (format: 'doc' | 'csv' | 'txt') => handleExport(format),
      exportStl: () => triggerStlExport(),
      exportCad: (format: CadExportFormat) => triggerCadExport(format),
    };
    window.ZephyrBridge = {
      getCatalogState: (params = {}) => {
        const categoryFilter = typeof params.category === 'string' ? params.category : undefined;
        const orderIdFilter = typeof params.order_id === 'string' ? params.order_id : undefined;
        const machines = MACHINES.filter((m) =>
          !categoryFilter || categoryFilter === 'all' ? true : m.category === categoryFilter,
        ).map((m) => ({
          id: m.id,
          sku: m.sku,
          name: m.name.en,
          category: m.category,
          defaultMaterial: m.defaultMaterial,
          baseDimensions: m.baseDimensions,
        }));
        const matchedOrders = orderIdFilter
          ? orders.filter((o) => o.id === orderIdFilter || o.trackingId === orderIdFilter)
          : orders;
        return {
          machines,
          activeCadConfig: cadConfig,
          telemetry,
          cart,
          orders: matchedOrders,
          pinCode,
          financingTerm,
          freightMode,
        };
      },

      updateCadParameters: (params = {}) => {
        let nextMachine = activeMachine;
        if (typeof params.machineId === 'string') {
          const valid = MACHINES.find((m) => m.id === params.machineId);
          if (valid) {
            nextMachine = valid;
            selectMachine(valid.id);
          }
        }
        const patch: Partial<CadConfig> = {};
        if (typeof params.materialId === 'string') patch.materialId = params.materialId as MaterialId;
        if (typeof params.diameterMm === 'number') patch.diameterMm = params.diameterMm;
        if (typeof params.heightMm === 'number') patch.heightMm = params.heightMm;
        if (typeof params.thicknessMm === 'number') patch.thicknessMm = params.thicknessMm;
        if (typeof params.quantity === 'number') patch.quantity = Math.min(500, Math.max(1, params.quantity));
        if (typeof params.wireframe === 'boolean') patch.wireframe = params.wireframe;
        if (typeof params.exploded === 'boolean') patch.exploded = params.exploded;
        if (typeof params.thermalHeatmap === 'boolean') patch.thermalHeatmap = params.thermalHeatmap;
        if (typeof params.sectionCut === 'boolean') patch.sectionCut = params.sectionCut;

        setCadConfig((prev) => ({ ...prev, ...patch }));
        setActiveTab('cad_studio');
        return {
          status: 'updated',
          machineId: nextMachine.id,
          applied: patch,
        };
      },

      calculateFreightAndCredit: (params = {}) => {
        const nextPin = typeof params.pinCode === 'string' ? params.pinCode.replace(/\D/g, '').slice(0, 6) || pinCode : pinCode;
        const nextTerm: FinancingTerm =
          params.financingTerm === 'instant' ||
          params.financingTerm === 'credit_30' ||
          params.financingTerm === 'credit_60' ||
          params.financingTerm === 'credit_90'
            ? params.financingTerm
            : financingTerm;
        const nextMode: FreightMode =
          params.freightMode === 'surface' || params.freightMode === 'air' ? params.freightMode : freightMode;
        const nextQty = typeof params.quantity === 'number' ? Math.min(500, Math.max(1, params.quantity)) : cadConfig.quantity;

        if (typeof params.pinCode === 'string') setPinCode(nextPin);
        if (params.financingTerm) setFinancingTerm(nextTerm);
        if (params.freightMode) setFreightMode(nextMode);
        if (typeof params.quantity === 'number') {
          setCadConfig((prev) => ({ ...prev, quantity: nextQty }));
        }

        const nextConfig = { ...cadConfig, quantity: nextQty };
        const nextTelemetry = computeTelemetry(nextConfig, activeMachine, activeMaterial);
        const totalMassKg = nextTelemetry.netMassKg * nextQty;
        const nextFreight = computeFreightQuote(totalMassKg, nextPin);

        return {
          status: 'calculated',
          pinCode: nextPin,
          financingTerm: nextTerm,
          freightMode: nextMode,
          totalMassKg: Number(totalMassKg.toFixed(2)),
          telemetry: nextTelemetry,
          freightQuote: nextFreight,
          selectedCreditOption:
            nextTelemetry.creditOptions.find((c) => c.term === nextTerm) ?? nextTelemetry.creditOptions[0],
        };
      },

      placeB2bOrder: (params = {}) => {
        if (typeof params.companyName === 'string') setCompanyName(params.companyName);
        if (typeof params.pinCode === 'string') setPinCode(params.pinCode.replace(/\D/g, '').slice(0, 6) || pinCode);
        if (
          params.financingTerm === 'instant' ||
          params.financingTerm === 'credit_30' ||
          params.financingTerm === 'credit_60' ||
          params.financingTerm === 'credit_90'
        ) {
          setFinancingTerm(params.financingTerm);
        }

        // Ensure at least the currently configured CAD machine is in the cart before opening confirmation
        if (cart.length === 0) {
          addItemToCart(activeMachine, cadConfig, telemetry);
        }

        // Trigger ZephyrMart's native OrderConfirmModal for human-in-the-loop confirmation
        setCartOpen(true);
        setConfirmOpen(true);

        return {
          status: 'awaiting_modal_confirmation',
          companyName: typeof params.companyName === 'string' ? params.companyName : companyName,
          pinCode: typeof params.pinCode === 'string' ? params.pinCode : pinCode,
        };
      },
    };
  }, [
    activeTab,
    cadConfig,
    telemetry,
    activeFreight,
    cart,
    orders,
    lang,
    pinCode,
    financingTerm,
    freightMode,
    companyName,
    activeCourseId,
    completedModuleIds.length,
    selectMachine,
    activeMachine,
    activeMaterial,
    addItemToCart,
    handleExport,
    triggerStlExport,
    triggerCadExport,
  ]);

  const totalCartUnits = cart.reduce((s, i) => s + i.quantity, 0);
  const lastAssistantReply =
    [...messages].reverse().find((m) => m.sender === 'assistant')?.text ??
    'Ask to modify dimensions, switch materials, toggle section cut, or estimate shipping.';

  return (
    <div className="min-h-screen flex bg-[#F4F6F9] text-[#142238]">
      {/* Persistent Left Cockpit Sidebar (#142238) */}
      <SidebarNav
        activeTab={activeTab}
        mobileOpen={mobileMenuOpen}
        counts={{
          machines: MACHINES.length,
          rfqUnits: totalCartUnits,
          orders: orders.length,
          completedModules: completedModuleIds.length,
          totalModules,
        }}
        onSelectTab={setActiveTab}
        onSelectProject={(machineId) => {
          selectMachine(machineId);
          setActiveTab('cad_studio');
        }}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
      />

      {/* Right Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top 72px Navigation Bar */}
        <header className="sticky top-0 z-20 h-[68px] bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-[#142238] hover:bg-slate-50 cursor-pointer shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (activeTab !== 'marketplace') setActiveTab('marketplace');
              }}
              className="relative flex-1 max-w-xl min-w-0"
            >
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab === 'overview' && e.target.value.trim().length > 1) {
                    setActiveTab('marketplace');
                  }
                }}
                placeholder="Search equipment, CAD models, AxiomCAD, Digital Twins..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-[#142238] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FFC400] focus:bg-white"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Language Switcher */}
            <label className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-[#142238]">
              <Globe className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={lang}
                onChange={(e) => {
                  const next = e.target.value as Language;
                  setLang(next);
                  markAgents(['multilingual_voice'], `Switched UI language to ${next.toUpperCase()}`);
                }}
                className="bg-transparent focus:outline-none cursor-pointer"
                aria-label="Language"
              >
                <option value="en">EN</option>
                <option value="hi">हिन्दी</option>
                <option value="or">ଓଡ଼ିଆ</option>
              </select>
            </label>

            {/* Demo Transparency / Notifications */}
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="relative p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
              title="Demo data & simulation notice"
              aria-label="Open demo data notice"
            >
              <Bell className="w-4 h-4" />
            </button>

            {/* Industrial Yellow RFQ Cart Button */}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFC400] hover:bg-[#eab308] text-[#142238] px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>RFQ ({totalCartUnits})</span>
            </button>

            {/* Profile / AI Settings */}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="hidden md:inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-left cursor-pointer"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#142238] text-white shrink-0">
                <User className="w-3.5 h-3.5" />
              </span>
              <span className="leading-tight">
                <span className="block text-xs font-semibold text-[#142238]">
                  {aiConfig.mode === 'byok' ? 'BYOK LLM' : 'Demo Mode'}
                </span>
                <span className="block text-[10px] text-slate-500">Engineer</span>
              </span>
            </button>
          </div>
        </header>

        {/* Active Workspace View */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5">
          {activeTab === 'overview' && (
            <OverviewDashboard
              config={cadConfig}
              activeMachine={activeMachine}
              activeMaterial={activeMaterial}
              telemetry={telemetry}
              lang={lang}
              tCad={t.cad}
              tCatalog={t.catalog}
              rfqUnits={totalCartUnits}
              orderCount={orders.length}
              completedModules={completedModuleIds.length}
              totalModules={totalModules}
              agentBusy={agentBusy}
              lastAssistantReply={lastAssistantReply}
              onUpdateConfig={(patch) => setCadConfig((prev) => ({ ...prev, ...patch }))}
              onSelectMachine={selectMachine}
              onQuickAdd={handleQuickAddMachine}
              onNavigateTab={setActiveTab}
              onSendAiPrompt={(txt) => void executeAgentCommand(txt, false)}
              onExport={handleExport}
              onExportStl={triggerStlExport}
              onExportCadFormat={triggerCadExport}
              onRegisterStlExporter={handleRegisterStlExporter}
              onRegisterCadApi={handleRegisterCadApi}
            />
          )}

          {activeTab === 'marketplace' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#142238]">
                    Industrial Marketplace
                  </h1>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Demo catalog including AxiomCAD reference models. Pricing and lead times are illustrative estimates.
                  </p>
                </div>
                <span className="font-mono-num text-xs text-slate-500">
                  {filteredMachines.length} of {MACHINES.length} listings
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'aerospace', 'energy', 'machinery', 'precision'] as CategoryId[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      category === cat
                        ? 'bg-[#142238] text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {t.categories[cat]}
                  </button>
                ))}
              </div>

              {filteredMachines.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 px-6 text-center">
                  <p className="text-sm text-slate-600">{t.catalog.noMatches}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCategory('all');
                      setSearchQuery('');
                    }}
                    className="mt-3 rounded-lg bg-[#142238] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e3354] cursor-pointer"
                  >
                    {t.catalog.resetFilters}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredMachines.map((machine) => (
                    <CatalogCard
                      key={machine.id}
                      machine={machine}
                      lang={lang}
                      isSelected={cadConfig.machineId === machine.id}
                      t={t.catalog}
                      onInspect={(m) => {
                        selectMachine(m.id);
                        setActiveTab('cad_studio');
                      }}
                      onQuickAdd={handleQuickAddMachine}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'cad_studio' && (
            <CadStudioWorkspace
              config={cadConfig}
              machine={activeMachine}
              material={activeMaterial}
              telemetry={telemetry}
              freight={activeFreight}
              lang={lang}
              tCad={t.cad}
              tFin={t.finance}
              messages={messages}
              agentBusy={agentBusy}
              listening={listening}
              onSelectMachine={selectMachine}
              onUpdateConfig={(patch) => setCadConfig((prev) => ({ ...prev, ...patch }))}
              onAddConfiguredToCart={() => addItemToCart(activeMachine, cadConfig, telemetry)}
              onSendPrompt={(txt) => void executeAgentCommand(txt, false)}
              onToggleVoice={handleVoiceToggle}
              onExportBom={handleExport}
              onExportStl={triggerStlExport}
              onExportCadFormat={triggerCadExport}
              onGetPrintability={handleGetPrintability}
              onRegisterStlExporter={handleRegisterStlExporter}
              onRegisterCadApi={handleRegisterCadApi}
            />
          )}

          {activeTab === 'digital_twins' && <DigitalTwinsWorkspace />}

          {activeTab === 'academy' && (
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#142238]">
                  Engineering Academy
                </h1>
                <p className="text-sm text-slate-600 mt-0.5">
                  8 hands-on engineering disciplines including Layout Engineering, linked directly to interactive 3D CAD labs.
                </p>
              </div>
              <EngineeringAcademy
                lang={lang}
                activeCourseId={activeCourseId}
                completedModuleIds={completedModuleIds}
                onSelectCourse={setActiveCourseId}
                onToggleModule={(modId) =>
                  setCompletedModuleIds((prev) =>
                    prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId],
                  )
                }
                onLoadLabInCad={(machineId, materialId, title) => {
                  const target = getMachineById(machineId);
                  setCadConfig((prev) => ({
                    ...prev,
                    machineId: target.id,
                    diameterMm: target.baseDimensions.diameterMm,
                    heightMm: target.baseDimensions.heightMm,
                    thicknessMm: target.baseDimensions.thicknessMm,
                    materialId,
                  }));
                  markAgents(['cad_geometry'], `Loaded ${title} lab assembly`);
                  showToast(`Loaded ${target.name[lang]} for ${title}`);
                  setActiveTab('cad_studio');
                }}
                onExportSyllabus={(course, format) => {
                  exportCourseSyllabus(course, format);
                  showToast(`Downloaded ${course.shortLabel} syllabus (.${format})`);
                }}
              />
            </div>
          )}

          {activeTab === 'supply_chain' && (
            <SupplyChainWorkspace
              pinCode={pinCode}
              freight={activeFreight}
              telemetry={telemetry}
              cart={cart}
              orders={orders}
              tFin={t.finance}
              tTrack={t.tracking}
              onChangePin={setPinCode}
              onOpenCart={() => setCartOpen(true)}
              onAdvanceStage={handleAdvanceStage}
            />
          )}

          {activeTab === 'ai_agents' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#142238]">
                    AI Agent Center
                  </h1>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Multi-agent command console with EN / हिन्दी / ଓଡ଼ିଆ voice input and Open Agentic Web manifests.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleVoiceToggle}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                    listening
                      ? 'bg-rose-600 text-white'
                      : 'bg-[#142238] hover:bg-[#1e3354] text-white'
                  }`}
                >
                  {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-[#FFC400]" />}
                  {listening ? t.toolbar.listening : t.toolbar.voiceCommand}
                </button>
              </div>
              <div id="assistant">
                <div id="agent-app" data-ns-slot="chat">
                  <AgentConsole
                    agents={agents}
                    messages={messages}
                    aiConfig={aiConfig}
                    isBusy={agentBusy}
                    t={t.agents}
                    onSendCommand={(txt) => void executeAgentCommand(txt, false)}
                    onExport={handleExport}
                    onDownloadManifests={() => {
                      void downloadCompanionManifests().then((count) =>
                        showToast(`Downloaded ${count} Open Agentic Web manifest file(s)`),
                      );
                    }}
                    onOpenSettings={() => setSettingsOpen(true)}
                  />
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Clean Footer with honest demo disclosure & Open Agentic Web manifests */}
        <footer className="mt-8 border-t border-slate-200 bg-white">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
            <div>
              ZephyrMart · Demo &amp; illustrative engineering sandbox (local browser storage; no real orders or certified FEA).
            </div>
            <div className="flex flex-wrap items-center gap-4 font-mono-num">
              <a href="./agent-manifest.json" target="_blank" rel="noreferrer" className="hover:text-[#142238]">
                agent-manifest.json
              </a>
              <a href="./zephyrmart.network.json" target="_blank" rel="noreferrer" className="hover:text-[#142238]">
                zephyrmart.network.json
              </a>
              <a href="./agent-mcp.json" target="_blank" rel="noreferrer" className="hover:text-[#142238]">
                agent-mcp.json
              </a>
              <a href="./site-actions.js" target="_blank" rel="noreferrer" className="hover:text-[#142238]">
                site-actions.js
              </a>
            </div>
          </div>
        </footer>
      </div>

      {/* Floating AI Copilot Shortcut (outside AI Center & Overview) */}
      {activeTab !== 'ai_agents' && activeTab !== 'overview' && (
        <button
          type="button"
          onClick={() => setActiveTab('ai_agents')}
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full bg-[#142238] hover:bg-[#1e3354] text-white px-4 py-2.5 text-xs font-semibold shadow-xl border border-[#FFC400]/60 cursor-pointer"
          aria-label="Open AI Agent Center"
        >
          <Bot className="w-4 h-4 text-[#FFC400]" />
          <span className="hidden sm:inline">AI Copilot</span>
        </button>
      )}

      {/* Demo Data & Transparency Modal */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#142238] text-white flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold flex items-center gap-2">
                <Info className="w-4 h-4 text-[#FFC400]" />
                Demo Scope &amp; Data Disclaimers
              </h2>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="text-slate-300 hover:text-white cursor-pointer"
                aria-label="Close notice"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-700 leading-relaxed">
              <p>
                <strong>Illustrative 3D &amp; AxiomCAD Models:</strong> Geometry (including the Planetary Gearbox, Hydro Data Center, and 6-DOF Robotic Arm), section cuts, thermal overlays, and STL exports are illustrative client-side previews — not certified FEA or production CAD/CAM output.
              </p>
              <p>
                <strong>Calculated Estimates:</strong> Mass, volume, surface area, safety factor, unit pricing, bulk credit EMI, and freight costs are approximate client-side formulas for demonstration.
              </p>
              <p>
                <strong>Sample Marketplace &amp; Local RFQs:</strong> Supplier names, certifications, and tracking milestones are sample demo records stored solely in your browser&apos;s local storage. No real payments or shipments are processed.
              </p>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="w-full rounded-lg bg-[#FFC400] hover:bg-[#eab308] text-[#142238] py-2 text-xs font-bold cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drawers & Modals */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        companyName={companyName}
        pinCode={pinCode}
        financingTerm={financingTerm}
        freightMode={freightMode}
        t={t.cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={(itemId, delta) =>
          setCart((prev) =>
            prev
              .map((it) => (it.id === itemId ? { ...it, quantity: Math.max(0, it.quantity + delta) } : it))
              .filter((it) => it.quantity > 0),
          )
        }
        onRemove={(id) => setCart((prev) => prev.filter((it) => it.id !== id))}
        onChangeCompany={setCompanyName}
        onChangePin={setPinCode}
        onChangeFinancing={setFinancingTerm}
        onChangeFreightMode={setFreightMode}
        onRequestConfirm={() => setConfirmOpen(true)}
      />

      <OrderConfirmModal
        open={confirmOpen}
        items={cart}
        companyName={companyName}
        pinCode={pinCode}
        financingTerm={financingTerm}
        freightMode={freightMode}
        t={t.cart}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirmOrder}
      />

      <AiSettingsModal
        open={settingsOpen}
        config={aiConfig}
        onClose={() => setSettingsOpen(false)}
        onChange={(next) => {
          setAiConfig(next);
          showToast(
            next.mode === 'local'
              ? 'Switched to Instant Local Demo Mode'
              : `Connected BYOK config (${next.preset.toUpperCase()})`,
          );
        }}
      />

      {/* Transient toast */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-[#142238] text-white px-4 py-2.5 text-xs font-medium shadow-xl border border-[#FFC400]/50">
          {toast}
        </div>
      )}
    </div>
  );
}
