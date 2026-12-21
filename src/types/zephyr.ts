export type Language = 'en' | 'hi' | 'or';

export type WorkspaceTab =
  | 'overview'
  | 'marketplace'
  | 'cad_studio'
  | 'digital_twins'
  | 'academy'
  | 'supply_chain'
  | 'ai_agents';

export type MachineId =
  | 'turbojet'
  | 'bess'
  | 'spindle'
  | 'press'
  | 'gearbox'
  | 'pump'
  | 'furnace'
  | 'turbine_blade'
  | 'hydro_dc'
  | 'robot_arm'
  | 'custom';

export type CadMode = 'autocad' | 'solidworks' | 'catia';

export type MaterialId =
  | 'inconel_718'
  | 'ti_6al_4v'
  | 'al_6061_t6'
  | 'en8_steel'
  | 'lifepo4_pack'
  | 'phosphor_bronze'
  | 'copper_c110'
  | 'abs_industrial';

export type CategoryId =
  | 'all'
  | 'aerospace'
  | 'energy'
  | 'machinery'
  | 'precision';

export type FinancingTerm = 'instant' | 'credit_30' | 'credit_60' | 'credit_90';
export type FreightMode = 'surface' | 'air';

export interface LocalizedText {
  en: string;
  hi: string;
  or: string;
}

export interface MaterialSpec {
  id: MaterialId;
  name: string;
  shortName: string;
  densityGcm3: number;
  yieldStrengthMpa: number;
  maxTempC: number;
  rateInrPerKg: number;
  colorHex: string;
  metalness: number;
  roughness: number;
  finishNote: string;
}

export interface MachineSpec {
  id: MachineId;
  sku: string;
  category: Exclude<CategoryId, 'all'>;
  name: LocalizedText;
  subtitle: LocalizedText;
  supplier: {
    name: string;
    city: string;
    certification: string;
    responseHrs: number;
  };
  rating: number;
  reviews: number;
  moq: number;
  defaultMaterial: MaterialId;
  baseDimensions: {
    diameterMm: number;
    heightMm: number;
    thicknessMm: number;
  };
  dimensionBounds: {
    diameter: [number, number];
    height: [number, number];
    thickness: [number, number];
  };
  shapeFillFactor: number;
  manufacturingMultiplier: number;
  baseFabricationInr: number;
  leadTimeDays: number;
  specs: string[];
  imageUrl?: string;
}

export interface CadConfig {
  machineId: MachineId;
  diameterMm: number;
  heightMm: number;
  thicknessMm: number;
  materialId: MaterialId;
  quantity: number;
  wireframe: boolean;
  exploded: boolean;
  autoRotate: boolean;
  cadMode: CadMode;
  arVrMode: boolean;
  thermalHeatmap: boolean;
  sectionCut: boolean;
}

export interface BulkTier {
  label: string;
  minQty: number;
  maxQty: number | null;
  discountPct: number;
  unitPriceInr: number;
  unitPriceUsd: number;
}

export interface CreditOption {
  term: FinancingTerm;
  days: number;
  label: string;
  interestPct: number;
  totalInr: number;
  monthlyEmiInr: number;
  dueNote: string;
}

export interface TelemetrySnapshot {
  volumeCm3: number;
  surfaceAreaCm2: number;
  netMassKg: number;
  safetyFactor: number;
  toleranceSpec: string;
  rawMaterialCostInr: number;
  baseUnitPriceInr: number;
  discountPct: number;
  unitPriceInr: number;
  unitPriceUsd: number;
  subtotalInr: number;
  subtotalUsd: number;
  bulkTiers: BulkTier[];
  creditOptions: CreditOption[];
}

export interface PinZone {
  pinCode: string;
  city: string;
  state: string;
  hubDistanceKm: number;
  surfaceRatePerKg: number;
  airRatePerKg: number;
  minSurfaceInr: number;
  minAirInr: number;
  surfaceDays: string;
  airDays: string;
}

export interface FreightQuote {
  pinCode: string;
  city: string;
  state: string;
  hubDistanceKm: number;
  chargeableMassKg: number;
  surfaceInr: number;
  airInr: number;
  surfaceDays: string;
  airDays: string;
  cratingInr: number;
}

export interface CartItem {
  id: string;
  machineId: MachineId;
  machineName: string;
  materialId: MaterialId;
  materialName: string;
  diameterMm: number;
  heightMm: number;
  thicknessMm: number;
  quantity: number;
  netMassKgEach: number;
  unitPriceInr: number;
  unitPriceUsd: number;
}

export interface OrderRecord {
  id: string;
  trackingId: string;
  createdAt: string;
  companyName: string;
  pinCode: string;
  city: string;
  financingTerm: FinancingTerm;
  freightMode: FreightMode;
  freightCostInr: number;
  subtotalInr: number;
  totalInr: number;
  totalUsd: number;
  totalMassKg: number;
  stageIndex: number; // 0..4
  items: CartItem[];
}

export type AgentId =
  | 'cad_geometry'
  | 'physics_bom'
  | 'ofbusiness_credit'
  | 'delhivery_logistics'
  | 'multilingual_voice';

export interface AgentStatus {
  id: AgentId;
  label: string;
  role: string;
  state: 'ready' | 'active' | 'done';
  lastAction: string;
}

export interface AgentMessage {
  id: string;
  sender: 'user' | 'assistant';
  agentLabel: string;
  text: string;
  timestamp: string;
  toolsUsed?: string[];
  isError?: boolean;
}

export type AiProviderPreset = 'otari' | 'openrouter' | 'gemini' | 'custom';

export interface AiProviderConfig {
  mode: 'local' | 'byok';
  preset: AiProviderPreset;
  baseUrl: string;
  model: string;
  apiKey: string;
}

export type CourseDisciplineId =
  | 'industrial'
  | 'layout_engineering'
  | 'mechanical'
  | 'electrical'
  | 'investment_casting'
  | 'chemical'
  | 'adhesive'
  | 'additive_3d';

export interface CourseModule {
  id: string;
  title: string;
  durationMin: number;
  labTask: string;
}

export interface EngineeringCourse {
  id: CourseDisciplineId;
  title: LocalizedText;
  shortLabel: string;
  instructor: string;
  level: string;
  totalHours: number;
  summary: LocalizedText;
  cadToolFocus: string;
  draftingStandard: string;
  linkedMachineId: MachineId;
  linkedMaterialId: MaterialId;
  modules: CourseModule[];
}
