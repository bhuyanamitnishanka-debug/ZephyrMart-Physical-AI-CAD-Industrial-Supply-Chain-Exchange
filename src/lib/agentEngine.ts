import {
  AgentId,
  AiProviderConfig,
  CadConfig,
  CadMode,
  CourseDisciplineId,
  FreightQuote,
  Language,
  MachineId,
  MaterialId,
  TelemetrySnapshot,
} from '../types/zephyr';
import { getMachineById, getMaterialById, lookupPinZone } from '../data/catalog';
import { formatInr } from './engineering';

export interface AgentActionResult {
  replyText: string;
  speakText: string;
  agentLabel: string;
  toolsUsed: string[];
  activeAgents: AgentId[];
  mutations: {
    selectMachine?: MachineId;
    materialId?: MaterialId;
    diameterMm?: number;
    heightMm?: number;
    thicknessMm?: number;
    quantity?: number;
    wireframe?: boolean;
    exploded?: boolean;
    cadMode?: CadMode;
    arVrMode?: boolean;
    thermalHeatmap?: boolean;
    sectionCut?: boolean;
    exportStl?: boolean;
    openCourseId?: CourseDisciplineId;
    pinCode?: string;
    language?: Language;
    addToCart?: boolean;
    exportFormat?: 'doc' | 'csv' | 'txt';
    openOrderConfirm?: boolean;
  };
}

export function parseLocalCommand(
  rawPrompt: string,
  currentConfig: CadConfig,
  currentTelemetry: TelemetrySnapshot,
  currentFreight: FreightQuote,
  currentLang: Language,
): AgentActionResult {
  const q = rawPrompt.toLowerCase();
  const mutations: AgentActionResult['mutations'] = {};
  const toolsUsed: string[] = [];
  const activeAgents: AgentId[] = [];
  const notes: string[] = [];

  // 1. Language switch detection (EN / HI / OR)
  if (/hindi|हिन्दी|हिंदी|हिं/.test(q)) {
    mutations.language = 'hi';
    activeAgents.push('multilingual_voice');
    toolsUsed.push('website_switch_language');
    notes.push('UI switched to हिन्दी (Hindi).');
  } else if (/odia|oriya|ଓଡ଼ିଆ|ଓଡିଆ/.test(q)) {
    mutations.language = 'or';
    activeAgents.push('multilingual_voice');
    toolsUsed.push('website_switch_language');
    notes.push('UI switched to ଓଡ଼ିଆ (Odia).');
  } else if (/english|इंग्लिश|ଇଂରାଜୀ/.test(q)) {
    mutations.language = 'en';
    activeAgents.push('multilingual_voice');
    toolsUsed.push('website_switch_language');
    notes.push('UI switched to English.');
  }

  // 2. Machine selection
  const machineMatchers: Array<[RegExp, MachineId]> = [
    [/hydro.*data|data center|axiom.*hydro|हाइड्रो/, 'hydro_dc'],
    [/robot.*arm|6-?dof|manipulator|रोबोटिक|ରୋବୋଟିକ୍/, 'robot_arm'],
    [/turbine blade|investment.*blade|airfoil|टर्बाइन ब्लेड|ଟର୍ବାଇନ୍ ବ୍ଲେଡ୍/, 'turbine_blade'],
    [/turbojet|jet|turbine|टर्बोजेट|टर्बाइन|ଟର୍ବୋଜେଟ୍|ଟର୍ବାଇନ୍/, 'turbojet'],
    [/bess|battery|storage|बैटरी|ବ୍ୟାଟେରୀ/, 'bess'],
    [/spindle|cnc|स्पिंडल|ସ୍ପିଣ୍ଡଲ୍/, 'spindle'],
    [/press|hydraulic|प्रेस|ପ୍ରେସ୍/, 'press'],
    [/gear|planetary|गियर|ଗିଅର/, 'gearbox'],
    [/pump|centrifugal|पंप|ପମ୍ପ୍/, 'pump'],
    [/furnace|induction|billet|फर्नेस|ଫର୍ନେସ୍/, 'furnace'],
    [/custom|flange|cylinder|कस्टम|କଷ୍ଟମ୍/, 'custom'],
  ];
  let matchedMachineId: MachineId | undefined;
  for (const [regex, id] of machineMatchers) {
    if (regex.test(q)) {
      matchedMachineId = id;
      break;
    }
  }
  if (matchedMachineId) {
    mutations.selectMachine = matchedMachineId;
    activeAgents.push('cad_geometry');
    toolsUsed.push('website_select_machine');
    notes.push(`Loaded ${getMachineById(matchedMachineId).name.en} into 3D CAD viewport.`);
  }

  // 3. Material selection
  const materialMatchers: Array<[RegExp, MaterialId]> = [
    [/inconel|इनकोनेल/, 'inconel_718'],
    [/titanium|ti-6al|टाइटेनियम/, 'ti_6al_4v'],
    [/aluminum|aluminium|al 6061|एल्यूमीनियम|ଆଲୁମିନିୟମ୍/, 'al_6061_t6'],
    [/steel|en8|स्टील|ଷ୍ଟିଲ୍/, 'en8_steel'],
    [/lifepo4|lfp|lithium/, 'lifepo4_pack'],
    [/bronze|ब्राँज|कांसा|ବ୍ରୋଞ୍ଜ୍/, 'phosphor_bronze'],
    [/copper|कॉपर|तांबा|କପର୍/, 'copper_c110'],
    [/abs|polymer|प्लास्टिक/, 'abs_industrial'],
  ];
  for (const [regex, matId] of materialMatchers) {
    if (regex.test(q)) {
      mutations.materialId = matId;
      activeAgents.push('physics_bom');
      if (!toolsUsed.includes('website_update_cad_parameters')) {
        toolsUsed.push('website_update_cad_parameters');
      }
      notes.push(`Updated material to ${getMaterialById(matId).name}.`);
      break;
    }
  }

  // 4. Wireframe / Exploded toggles
  if (/wireframe|वायरफ्रेम|ୱାୟାରଫ୍ରେମ୍/.test(q)) {
    mutations.wireframe = true;
    activeAgents.push('cad_geometry');
    if (!toolsUsed.includes('website_update_cad_parameters')) toolsUsed.push('website_update_cad_parameters');
    notes.push('Enabled CAD wireframe rendering.');
  } else if (/solid|सॉलिड|ସଲିଡ୍/.test(q)) {
    mutations.wireframe = false;
    activeAgents.push('cad_geometry');
    if (!toolsUsed.includes('website_update_cad_parameters')) toolsUsed.push('website_update_cad_parameters');
    notes.push('Switched back to solid PBR shading.');
  }
  if (/explode|exploded|विस्तारित|ବିସ୍ତାରିତ/.test(q)) {
    mutations.exploded = true;
    activeAgents.push('cad_geometry');
    if (!toolsUsed.includes('website_update_cad_parameters')) toolsUsed.push('website_update_cad_parameters');
    notes.push('Activated exploded assembly view.');
  } else if (/assemble|assembled|collapse|संयोजित/.test(q)) {
    mutations.exploded = false;
    activeAgents.push('cad_geometry');
    if (!toolsUsed.includes('website_update_cad_parameters')) toolsUsed.push('website_update_cad_parameters');
    notes.push('Collapsed assembly back to nominal fit.');
  }

  // 4b. CAD Mode (AutoCAD / SolidWorks / CATIA), AR/VR, Thermal Heatmap
  if (/autocad|2d draft|drafting mode/.test(q)) {
    mutations.cadMode = 'autocad';
    mutations.wireframe = true;
    activeAgents.push('cad_geometry');
    notes.push('Switched viewport to AutoCAD Drafting wireframe preset.');
  } else if (/solidworks|parametric mode/.test(q)) {
    mutations.cadMode = 'solidworks';
    mutations.wireframe = false;
    activeAgents.push('cad_geometry');
    notes.push('Switched viewport to SolidWorks Parametric 3D mode.');
  } else if (/catia|dassault|simulation mode/.test(q)) {
    mutations.cadMode = 'catia';
    mutations.thermalHeatmap = true;
    activeAgents.push('cad_geometry', 'physics_bom');
    notes.push('Switched viewport to CATIA Simulation mode with thermal overlay.');
  }

  if (/ar\/vr|ar vr|spatial|\bvr\b|\bar\b/.test(q)) {
    mutations.arVrMode = true;
    activeAgents.push('cad_geometry');
    notes.push('Activated AR/VR spatial simulation ring stage.');
  }
  if (/thermal|heat\s*map|heatmap|stress map|थर्मल|ଥର୍ମାଲ୍/.test(q)) {
    mutations.thermalHeatmap = true;
    activeAgents.push('physics_bom');
    notes.push('Enabled thermal/stress heat-map overlay.');
  }
  if (/section\s*cut|cross.?section|cutaway/.test(q)) {
    mutations.sectionCut = true;
    activeAgents.push('cad_geometry');
    notes.push('Enabled cross-section clipping plane (AxiomCAD section cut).');
  }
  if (/\bstl\b|download.*stl|export.*stl/.test(q)) {
    mutations.exportStl = true;
    activeAgents.push('cad_geometry');
    notes.push('Triggered STL geometry preview download.');
  }

  // 4c. Engineering Academy courses
  const courseMatchers: Array<[RegExp, CourseDisciplineId, string]> = [
    [/layout engineering|facility layout|site.*layout|pipe.?rack|plot plan|layout.*course/, 'layout_engineering', 'Layout Engineering'],
    [/investment casting.*course|casting course|wax die/, 'investment_casting', 'Investment Casting'],
    [/industrial.*course|plant layout/, 'industrial', 'Industrial Engineering'],
    [/mechanical.*course|gd&t/, 'mechanical', 'Mechanical Engineering'],
    [/electrical.*course|single-line|sld/, 'electrical', 'Electrical Engineering'],
    [/chemical.*course|p&id/, 'chemical', 'Chemical Engineering'],
    [/adhesive|bonding.*course/, 'adhesive', 'Adhesive & Bonding'],
    [/3d print|additive|dfam/, 'additive_3d', '3D Printing / DFAM'],
  ];
  for (const [rx, cid, label] of courseMatchers) {
    if (rx.test(q)) {
      mutations.openCourseId = cid;
      activeAgents.push('multilingual_voice');
      notes.push(`Opened ${label} course inside the Engineering Academy.`);
      break;
    }
  }

  // 5. Quantity detection
  const qtyMatch = q.match(/(\d+)\s*(?:unit|units|pcs|piece|pieces|यूनिट|ୟୁନିଟ୍)/);
  if (qtyMatch) {
    const qty = Math.min(200, Math.max(1, Number(qtyMatch[1])));
    mutations.quantity = qty;
    activeAgents.push('ofbusiness_credit');
    if (!toolsUsed.includes('website_update_cad_parameters')) toolsUsed.push('website_update_cad_parameters');
    notes.push(`Set bulk order quantity to ${qty} unit(s).`);
  }

  // 6. PIN code / Freight detection
  const pinMatch = q.match(/\b([1-9]\d{5})\b/);
  let pinLabel = '';
  if (pinMatch) {
    mutations.pinCode = pinMatch[1];
    const zone = lookupPinZone(pinMatch[1]);
    pinLabel = `${zone.pinCode} (${zone.city})`;
    activeAgents.push('delhivery_logistics');
    toolsUsed.push('website_calculate_freight');
    notes.push(`Calculated Delhivery heavy-freight corridor for ${pinLabel}.`);
  } else if (/freight|shipping|delhivery|salipur|cuttack|bhubaneswar|mumbai|delhi/.test(q)) {
    const cityMap: Array<[RegExp, string]> = [
      [/salipur|cuttack/, '754202'],
      [/bhubaneswar/, '751001'],
      [/mumbai/, '400001'],
      [/delhi/, '110001'],
      [/bengaluru|bangalore/, '560001'],
      [/chennai/, '600001'],
    ];
    for (const [rx, pin] of cityMap) {
      if (rx.test(q)) {
        mutations.pinCode = pin;
        break;
      }
    }
    const targetPin = mutations.pinCode ?? currentFreight.pinCode;
    const zone = lookupPinZone(targetPin);
    activeAgents.push('delhivery_logistics');
    toolsUsed.push('website_calculate_freight');
    notes.push(
      `Freight to ${zone.pinCode} (${zone.city}): Surface ${formatInr(currentFreight.surfaceInr)} (${zone.surfaceDays}) or Air ${formatInr(currentFreight.airInr)} (${zone.airDays}).`,
    );
  }

  // 7. Diameter / Height parsing
  const diaMatch = q.match(/diameter\s*(\d{2,4})|व्यास\s*(\d{2,4})/);
  if (diaMatch) {
    mutations.diameterMm = Number(diaMatch[1] || diaMatch[2]);
    activeAgents.push('cad_geometry');
    if (!toolsUsed.includes('website_update_cad_parameters')) toolsUsed.push('website_update_cad_parameters');
    notes.push(`Scaled diameter to ${mutations.diameterMm} mm.`);
  }

  // 8. Cart / Order / Export actions
  if (/add to cart|add to order|cart|कार्ट|କାର୍ଟ/.test(q)) {
    mutations.addToCart = true;
    activeAgents.push('ofbusiness_credit');
    toolsUsed.push('website_add_to_cart');
    notes.push('Added configured machine to your B2B procurement cart.');
  }

  if (/export.*csv|excel|bom sheet/.test(q)) {
    mutations.exportFormat = 'csv';
    activeAgents.push('multilingual_voice');
    toolsUsed.push('website_export_report');
    notes.push('Exported Excel BOM & quote CSV sheet.');
  } else if (/export.*doc|word|spec doc/.test(q)) {
    mutations.exportFormat = 'doc';
    activeAgents.push('multilingual_voice');
    toolsUsed.push('website_export_report');
    notes.push('Exported formal Word (.doc) engineering specification.');
  } else if (/export|report|brief|रिपोर्ट|ରିପୋର୍ଟ/.test(q)) {
    mutations.exportFormat = 'txt';
    activeAgents.push('multilingual_voice');
    toolsUsed.push('website_export_report');
    notes.push('Exported engineering executive brief (.txt).');
  }

  if (/place order|checkout|submit rfq|confirm order|buy now/.test(q)) {
    mutations.openOrderConfirm = true;
    activeAgents.push('ofbusiness_credit');
    toolsUsed.push('website_place_b2b_order');
    notes.push('Opened the mandatory confirmation dialog before committing the irreversible B2B order.');
  }

  // 9. Cost / Credit inquiry fallback
  if (/cost|price|credit|emi|quote|ofbusiness|कीमत|ମୂଲ୍ୟ/.test(q) && !notes.some((n) => n.includes('Subtotal'))) {
    activeAgents.push('ofbusiness_credit', 'physics_bom');
    if (!toolsUsed.includes('website_get_catalog_state')) toolsUsed.push('website_get_catalog_state');
    notes.push(
      `Current quote: ${formatInr(currentTelemetry.unitPriceInr)}/unit × ${currentConfig.quantity} = ${formatInr(currentTelemetry.subtotalInr)} (${currentTelemetry.discountPct}% bulk tier). 30-day credit is 0% fee; 90-day EMI is ${formatInr(currentTelemetry.creditOptions[3].monthlyEmiInr)}/mo.`,
    );
  }

  if (notes.length === 0) {
    const activeMachine = getMachineById(currentConfig.machineId);
    const activeMat = getMaterialById(currentConfig.materialId);
    activeAgents.push('physics_bom');
    toolsUsed.push('website_get_catalog_state');
    const summary = `Active spec: ${activeMachine.name.en} in ${activeMat.shortName} · Mass ${currentTelemetry.netMassKg} kg · Unit price ${formatInr(currentTelemetry.unitPriceInr)} · Freight to ${currentFreight.pinCode} (${currentFreight.city}) ${formatInr(currentFreight.surfaceInr)}. Try commands like "Switch to micro-turbojet, titanium, 5 units, freight to 754202" or "Explode view".`;
    return {
      replyText: summary,
      speakText: `Active machine is ${activeMachine.name.en}, weight ${currentTelemetry.netMassKg} kilograms.`,
      agentLabel: 'ZephyrMart Orchestrator',
      toolsUsed,
      activeAgents,
      mutations,
    };
  }

  const finalLang = mutations.language ?? currentLang;
  const replyText = notes.join(' ');
  const speakText =
    finalLang === 'hi'
      ? `अपडेट पूरा हुआ। ${notes[0]}`
      : finalLang === 'or'
        ? `ଅପଡେଟ୍ ସମ୍ପୂର୍ଣ୍ଣ ହେଲା।`
        : notes.slice(0, 2).join(' ');

  return {
    replyText,
    speakText,
    agentLabel: 'ZephyrMart Orchestrator',
    toolsUsed,
    activeAgents: Array.from(new Set(activeAgents)),
    mutations,
  };
}

export async function runByokLlmCommand(
  prompt: string,
  provider: AiProviderConfig,
  currentConfig: CadConfig,
  currentTelemetry: TelemetrySnapshot,
  currentFreight: FreightQuote,
  currentLang: Language,
): Promise<AgentActionResult> {
  if (!provider.apiKey.trim() || !provider.baseUrl.trim()) {
    throw new Error('Enter a valid API key and provider URL in AI Settings, or switch to Local Demo Mode.');
  }

  const endpoint = `${provider.baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const systemPrompt = `You are the ZephyrMart Orchestrator Agent for an industrial machinery B2B marketplace and 3D CAD studio.
Current state:
- Machine: ${currentConfig.machineId} (${getMachineById(currentConfig.machineId).name.en})
- Material: ${currentConfig.materialId} (${getMaterialById(currentConfig.materialId).shortName})
- Dimensions: diameter ${currentConfig.diameterMm}mm, height ${currentConfig.heightMm}mm, thickness ${currentConfig.thicknessMm}mm
- Quantity: ${currentConfig.quantity}, Net mass each: ${currentTelemetry.netMassKg}kg, Unit price: INR ${currentTelemetry.unitPriceInr}
- Freight PIN: ${currentFreight.pinCode} (${currentFreight.city}), Surface: INR ${currentFreight.surfaceInr}, Air: INR ${currentFreight.airInr}
- Language: ${currentLang}

Respond strictly with valid JSON matching:
{
  "reply": "concise plain-text answer grounded in the numbers above",
  "mutations": {
    "selectMachine": optional ("turbojet"|"bess"|"spindle"|"press"|"gearbox"|"pump"|"furnace"|"custom"),
    "materialId": optional ("inconel_718"|"ti_6al_4v"|"al_6061_t6"|"en8_steel"|"lifepo4_pack"|"phosphor_bronze"|"copper_c110"|"abs_industrial"),
    "quantity": optional number,
    "pinCode": optional 6-digit string,
    "wireframe": optional boolean,
    "exploded": optional boolean,
    "language": optional ("en"|"hi"|"or"),
    "addToCart": optional boolean,
    "exportFormat": optional ("doc"|"csv"|"txt"),
    "openOrderConfirm": optional boolean
  }
}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${provider.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: provider.model || 'alibaba/qwen3.8-flash',
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    throw new Error(`Provider returned HTTP ${res.status}. ${bodyText.slice(0, 140)}`);
  }

  const data = await res.json();
  const content: string = data?.choices?.[0]?.message?.content ?? '';
  const cleaned = content.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();

  try {
    const parsed = JSON.parse(cleaned);
    const muts = parsed?.mutations ?? {};
    const toolsUsed: string[] = [];
    const activeAgents: AgentId[] = [];
    if (muts.selectMachine) {
      toolsUsed.push('website_select_machine');
      activeAgents.push('cad_geometry');
    }
    if (muts.materialId || muts.wireframe !== undefined || muts.exploded !== undefined || muts.quantity) {
      toolsUsed.push('website_update_cad_parameters');
      activeAgents.push('physics_bom');
    }
    if (muts.pinCode) {
      toolsUsed.push('website_calculate_freight');
      activeAgents.push('delhivery_logistics');
    }
    if (muts.language) {
      toolsUsed.push('website_switch_language');
      activeAgents.push('multilingual_voice');
    }
    if (muts.addToCart) {
      toolsUsed.push('website_add_to_cart');
      activeAgents.push('ofbusiness_credit');
    }
    if (muts.exportFormat) {
      toolsUsed.push('website_export_report');
      activeAgents.push('multilingual_voice');
    }
    if (muts.openOrderConfirm) {
      toolsUsed.push('website_place_b2b_order');
      activeAgents.push('ofbusiness_credit');
    }
    return {
      replyText: String(parsed?.reply || content),
      speakText: String(parsed?.reply || '').slice(0, 140),
      agentLabel: `${provider.preset.toUpperCase()} · Orchestrator`,
      toolsUsed: toolsUsed.length > 0 ? toolsUsed : ['website_get_catalog_state'],
      activeAgents: activeAgents.length > 0 ? activeAgents : ['cad_geometry', 'physics_bom'],
      mutations: muts,
    };
  } catch {
    return {
      replyText: content || 'Response received from connected LLM provider.',
      speakText: 'Response ready.',
      agentLabel: `${provider.preset.toUpperCase()} · Orchestrator`,
      toolsUsed: ['website_get_catalog_state'],
      activeAgents: ['multilingual_voice'],
      mutations: {},
    };
  }
}
