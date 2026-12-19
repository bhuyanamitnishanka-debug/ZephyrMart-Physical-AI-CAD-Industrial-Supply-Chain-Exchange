import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Search, Settings, ShoppingCart, MapPin } from 'lucide-react';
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
} from './types/zephyr';
import {
  DEFAULT_AGENTS,
  getMachineById,
  getMaterialById,
  lookupPinZone,
  MACHINES,
  PIN_ZONES,
  USD_RATE,
} from './data/catalog';
import { SPEECH_LOCALES, TRANSLATIONS } from './data/i18n';
import { computeFreightQuote, computeTelemetry, formatInr } from './lib/engineering';
import {
  downloadCompanionManifests,
  exportBomCsv,
  exportCourseSyllabus,
  exportExecutiveBrief,
  exportWordSpec,
} from './lib/exports';
import { parseLocalCommand, runByokLlmCommand } from './lib/agentEngine';
import { CatalogCard } from './components/CatalogCard';
import { CadCustomizerPanel } from './components/CadCustomizerPanel';
import { AgentConsole } from './components/AgentConsole';
import { ShipmentTracker } from './components/ShipmentTracker';
import { CartDrawer } from './components/CartDrawer';
import { OrderConfirmModal } from './components/OrderConfirmModal';
import { AiSettingsModal } from './components/AiSettingsModal';
import { EngineeringAcademy } from './components/EngineeringAcademy';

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
  const [activeCourseId, setActiveCourseId] = useState<CourseDisciplineId>('investment_casting');

  const [category, setCategory] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [agentBusy, setAgentBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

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
      text: 'Instant Local Demo Mode is active. Speak or type in English, हिन्दी, or ଓଡ଼ିଆ to reshape the 3D CAD assembly, compare bulk credit terms, calculate freight by PIN code, or add items to your B2B RFQ cart.',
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
      if (window.innerWidth < 1024) {
        document.getElementById('cad-studio')?.scrollIntoView({ behavior: 'smooth' });
      }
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

        setCadConfig(nextCfg);
        if (m.openCourseId) {
          setActiveCourseId(m.openCourseId);
          document.getElementById('academy')?.scrollIntoView({ behavior: 'smooth' });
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
    [aiConfig, cadConfig, telemetry, activeFreight, lang, addItemToCart, handleExport, cart.length, markAgents, speakResponse],
  );

  const handleVoiceToggle = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      showToast('Voice recognition is not supported in this browser. Type commands in the console.');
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
    markAgents(['delhivery_logistics', 'ofbusiness_credit'], `Order ${newOrder.id} confirmed (${newOrder.trackingId})`);
    showToast(`Order ${newOrder.id} confirmed · Tracking ${newOrder.trackingId}`);
    document.getElementById('tracking')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAdvanceStage = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, stageIndex: Math.min(4, o.stageIndex + 1) } : o)),
    );
  };

  // Expose window.ZephyrAgentNetwork for Open Agentic Web conformance & external inspection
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
        activeConfig: cadConfig,
        telemetry,
        freight: activeFreight,
        cartCount: cart.reduce((s, i) => s + i.quantity, 0),
        orderCount: orders.length,
        language: lang,
      }),
      select_machine: (machineId: MachineId) => {
        selectMachine(machineId);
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
        return { ok: true, mode };
      },
      open_course: (courseId: CourseDisciplineId) => {
        setActiveCourseId(courseId);
        document.getElementById('academy')?.scrollIntoView({ behavior: 'smooth' });
        return { ok: true, courseId };
      },
    };

    window.ZephyrApp = {
      getState: () => ({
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
      setCadMode: (mode: CadMode) => setCadConfig((prev) => ({ ...prev, cadMode: mode })),
      openCourse: (courseId: CourseDisciplineId) => setActiveCourseId(courseId),
      exportReport: (format: 'doc' | 'csv' | 'txt') => handleExport(format),
    };
  }, [
    cadConfig,
    telemetry,
    activeFreight,
    cart,
    orders.length,
    lang,
    pinCode,
    activeCourseId,
    completedModuleIds.length,
    selectMachine,
    activeMachine,
    activeMaterial,
    addItemToCart,
    handleExport,
  ]);

  const totalCartUnits = cart.reduce((s, i) => s + i.quantity, 0);
  const currentPinInfo = lookupPinZone(pinCode);

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#catalog"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            ZephyrMart
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <a href="#catalog" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              {t.nav.catalog}
            </a>
            <a href="#cad-studio" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              {t.nav.cadStudio}
            </a>
            <a href="#academy" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              {t.nav.academy}
            </a>
            <a href="#tracking" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              {t.nav.tracking}
            </a>
            <a href="#open-agents-panel" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              {t.nav.openAgents}
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 hover:bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>
              {t.nav.rfqCart} ({totalCartUnits})
            </span>
          </button>
        </div>
      </header>

      {/* Workspace Action Toolbar (below header) */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-2.5">
          {/* Search */}
          <div className="relative flex-1 min-w-[210px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.toolbar.searchPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white"
            />
          </div>

          {/* Push-to-Talk Voice AI */}
          <button
            type="button"
            onClick={handleVoiceToggle}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              listening
                ? 'bg-rose-600 text-white'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            {listening ? t.toolbar.listening : t.toolbar.voiceCommand}
          </button>

          {/* Language Switcher */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200 shrink-0">
            {(
              [
                ['en', 'EN'],
                ['hi', 'हिन्दी'],
                ['or', 'ଓଡ଼ିଆ'],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => {
                  setLang(code);
                  markAgents(['multilingual_voice'], `Switched UI language to ${label}`);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === code
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* PIN Freight Selector */}
          <label className="hidden xl:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 shrink-0">
            <MapPin className="w-3.5 h-3.5 text-teal-700 shrink-0" />
            <span className="text-slate-500">{t.toolbar.deliverTo}:</span>
            <select
              value={PIN_ZONES.some((p) => p.pinCode === pinCode) ? pinCode : 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') setPinCode(e.target.value);
              }}
              className="bg-transparent font-mono-num font-semibold text-slate-900 focus:outline-none cursor-pointer"
            >
              {PIN_ZONES.map((z) => (
                <option key={z.pinCode} value={z.pinCode}>
                  {z.pinCode} ({z.city})
                </option>
              ))}
              {!PIN_ZONES.some((p) => p.pinCode === pinCode) && (
                <option value="custom">
                  {currentPinInfo.pinCode} ({currentPinInfo.city})
                </option>
              )}
            </select>
          </label>

          {/* AI Settings */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-slate-600" />
            {t.toolbar.aiSettings}
          </button>
        </div>
      </div>

      {/* Main Split Workstation */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          {/* Left Column (54%): Light B2B Machinery Catalog + Tracking */}
          <div id="catalog" className="w-full lg:w-[54%] space-y-5">
            <div>
              <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 text-balance">
                {t.catalog.heading}
              </h1>
              <p className="mt-1 text-sm text-slate-600 max-w-2xl leading-relaxed">
                {t.catalog.subheading}
              </p>
            </div>

            {/* Category filter tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                {(
                  ['all', 'aerospace', 'energy', 'machinery', 'precision'] as CategoryId[]
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      category === cat
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.categories[cat]}
                  </button>
                ))}
              </div>
              <span className="font-mono-num text-xs text-slate-500 whitespace-nowrap">
                {filteredMachines.length} {t.catalog.showingCount}
              </span>
            </div>

            {/* Product Grid */}
            {filteredMachines.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 px-6 text-center">
                <p className="text-sm text-slate-600">{t.catalog.noMatches}</p>
                <button
                  type="button"
                  onClick={() => {
                    setCategory('all');
                    setSearchQuery('');
                  }}
                  className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  {t.catalog.resetFilters}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredMachines.map((machine) => (
                  <CatalogCard
                    key={machine.id}
                    machine={machine}
                    lang={lang}
                    isSelected={cadConfig.machineId === machine.id}
                    t={t.catalog}
                    onInspect={(m) => selectMachine(m.id)}
                    onQuickAdd={handleQuickAddMachine}
                  />
                ))}
              </div>
            )}

            {/* Engineering Academy & Manual Drafting Lab (7 Disciplines) */}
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
                document.getElementById('cad-studio')?.scrollIntoView({ behavior: 'smooth' });
              }}
              onExportSyllabus={(course, format) => {
                exportCourseSyllabus(course, format);
                showToast(`Downloaded ${course.shortLabel} syllabus (.${format})`);
              }}
            />

            {/* Live Shipment Tracker */}
            <ShipmentTracker
              orders={orders}
              t={t.tracking}
              onAdvanceStage={handleAdvanceStage}
            />
          </div>

          {/* Right Column (46%): Sticky Physical-AI CAD Studio + Multi-Agent Console */}
          <div className="w-full lg:w-[46%] lg:sticky lg:top-4 space-y-4">
            <CadCustomizerPanel
              config={cadConfig}
              machine={activeMachine}
              material={activeMaterial}
              telemetry={telemetry}
              freight={activeFreight}
              lang={lang}
              tCad={t.cad}
              tFin={t.finance}
              onUpdateConfig={(patch) => setCadConfig((prev) => ({ ...prev, ...patch }))}
              onAddConfiguredToCart={() => addItemToCart(activeMachine, cadConfig, telemetry)}
            />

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
        </div>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <div>ZephyrMart · Physical-AI CAD &amp; Industrial Supply-Chain Exchange</div>
          <div className="flex flex-wrap items-center gap-4 font-mono-num">
            <a href="./agent-manifest.json" target="_blank" rel="noreferrer" className="hover:text-slate-900">
              agent-manifest.json
            </a>
            <a href="./zephyrmart.network.json" target="_blank" rel="noreferrer" className="hover:text-slate-900">
              zephyrmart.network.json
            </a>
            <a href="./agent-mcp.json" target="_blank" rel="noreferrer" className="hover:text-slate-900">
              agent-mcp.json
            </a>
            <span>Local Demo &amp; BYOK Ready · {formatInr(activeFreight.surfaceInr)} base lane</span>
          </div>
        </div>
      </footer>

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
        onRemove={(itemId) => setCart((prev) => prev.filter((it) => it.id !== itemId))}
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
        onChange={setAiConfig}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Transient Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-lg bg-slate-900 text-white text-xs font-medium px-4 py-2.5 shadow-xl border border-slate-700"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
