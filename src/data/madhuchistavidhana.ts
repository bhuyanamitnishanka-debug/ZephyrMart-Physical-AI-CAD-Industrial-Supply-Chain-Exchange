export interface ClayLayerComparison {
  layer: string;
  cholaSpec: string;
  dhokraSpec: string;
  functionText: string;
}

export const MADHUCHISTAVIDHANA_META = {
  processId: 'IND-CAST-MADHUCHISTAVIDHANA-001',
  title: 'Madhuchistavidhana & Odisha Dhokra Lost-Wax Casting',
  subtitle:
    'Traditional Indian investment casting encoded as a structured CAD/AI reference schema with 3D exploded-layer visualization.',
  blueprintImage: './assets/aistudio/image_4dd3c6b1.png',
  jsonUrl: './data/madhuchistavidhana_cad.json',
  pourTempC: 1050,
  alloyRatio: 'Copper 82% · Brass 15% · Lead 3%',
};

export const CLAY_COAT_ARCHITECTURE: ClayLayerComparison[] = [
  {
    layer: 'Coat 1: Face Coat',
    cholaSpec:
      '~3 mm paste of fine Kaveri riverbed alluvial silt (vandal mann), charred paddy husk, and cow dung.',
    dhokraSpec:
      'Fine river silt mixed with coal powder and water, gently pressed onto extruded wax threads.',
    functionText:
      'Captures sub-millimeter details and forms a smooth, non-reactive refractory interface against molten metal.',
  },
  {
    layer: 'Coat 2: Intermediate Coat',
    cholaSpec: '12.5–50 mm blend of paddy-field clay and fine silica sand (sun-dried 2–3 days).',
    dhokraSpec: 'Second coat of fine river soil slurry applied after 2–3 hours of initial air drying.',
    functionText:
      'Builds structural wall thickness and bridges thermal expansion between the face coat and outer backing.',
  },
  {
    layer: 'Coat 3: Structural Backing',
    cholaSpec:
      'Coarse sand and clay reinforced with iron rods and binding wires for large monumental idols.',
    dhokraSpec: 'Red termite-mound soil (anthill clay) mixed with uncharred rice husk.',
    functionText:
      'Provides tensile strength and gas permeability — rice husk burns out during firing to form micro-vents.',
  },
];

export const PROCESS_STAGES_EN = [
  {
    step: 1,
    title: 'Core & Wax Pattern Engineering',
    flow: 'Beeswax (4) + Dammar Resin/Jhuna (4) + Oil (1) → Filtered → Sculpted / 1 mm Dhokra Filaments',
    note: 'Pure wax is too soft alone; Sal resin (Jhuna) adds tensile rigidity while groundnut or mustard oil provides elasticity for Pichki / Thassa wire extrusion over a clay core.',
  },
  {
    step: 2,
    title: 'Three-Tier Refractory Shell Assembly',
    flow: 'Coat 1: Fine Silt + Ash (3 mm) → Coat 2: Sand-Clay Thermal Bridge → Coat 3: Termite Mound + Rice Husk',
    note: 'Graded shell layers prevent thermal shock cracking while burnt rice husk creates micro-vents so trapped hot air escapes cleanly.',
  },
  {
    step: 3,
    title: 'Dewaxing & Gravity Metallurgical Pour',
    flow: 'Dried Shell → Thermal Dewaxing → Negative Cavity → ~1050 °C Gravity Pour → Cooling & Breakout',
    note: 'Continuous gravity pouring of bronze/Panchaloha fills every fine undercut without welding or parting lines.',
  },
];

export const PROCESS_STAGES_OR = [
  {
    step: 1,
    title: 'ପର୍ଯ୍ୟାୟ ୧: ମୂଳ ଢାଞ୍ଚା ଏବଂ ମହମ ମିଶ୍ରଣ',
    flow: 'ଶୁଦ୍ଧ ମହୁମହମ (୪) + ଝୁଣା (୪) + ତେଲ (୧) → ତରଳାଇ ଛାଣିବା → 3D ମଡେଲ୍ / ୧ ମିମି ଡୋକରା ସୂତା',
    note: 'ଶାଳ ଗଛର ଅଠା (ଝୁଣା) ପ୍ୟାଟର୍ନକୁ ଶକ୍ତ ରଖେ ଏବଂ ବାଦାମ ବା ସୋରିଷ ତେଲ ଏହାକୁ ନମନୀୟ କରେ। ଓଡ଼ିଶାର ଡୋକରା ଶିଳ୍ପରେ ମାଟିର କୋର୍ ଉପରେ ୧ ମିମି ମହମ ସୂତା ଗୁଡ଼ାଇ ହାଲୁକା ଢାଞ୍ଚା ତିଆରି ହୁଏ।',
  },
  {
    step: 2,
    title: 'ପର୍ଯ୍ୟାୟ ୨: ତ୍ରି-ସ୍ତରୀୟ ମାଟି କବଚ ନିର୍ମାଣ',
    flow: 'ସ୍ତର ୧: ପଟୁମାଟି + କୋଇଲା/ତୁଷ ପାଉଁଶ (3 mm) → ସ୍ତର ୨: ବାଲି + ଚିକିଟା ମାଟି → ସ୍ତର ୩: ଉଇହୁଙ୍କା ମାଟି + କଞ୍ଚା ଧାନ ତୁଷ',
    note: 'ଉଇହୁଙ୍କା ମାଟି ଓ କଞ୍ଚା ଧାନ ତୁଷ ଗରମ କଲାବେଳେ ପୋଡ଼ିଯାଇ ସୂକ୍ଷ୍ମ ଛିଦ୍ର ସୃଷ୍ଟି କରେ, ଯାହା ଭିତରର ବାୟୁକୁ ବାହାର କରି ବବଲ୍ ରୋକେ।',
  },
  {
    step: 3,
    title: 'ପର୍ଯ୍ୟାୟ ୩: ମହମ ନିଷ୍କାସନ ଏବଂ ଧାତୁ ଢାଲଣ',
    flow: 'ଶୁଖିଲା ସାଞ୍ଚା → ଉତ୍ତାପ ଦ୍ୱାରା ମହମ ନିଷ୍କାସନ → ଶୂନ୍ୟସ୍ଥାନ → ~1050°C କଂସା ଢାଲଣ → ଥଣ୍ଡା ଓ ସାଞ୍ଚା ଭାଙ୍ଗିବା',
    note: 'ମାଧ୍ୟାକର୍ଷଣ ଶକ୍ତିରେ କଂସା (ତମ୍ବା ୮୨%, ପିତ୍ତଳ ୧୫%, ସୀସା ୩%) ଢାଳିଲେ ବିନା କୌଣସି ୱେଲ୍ଡିଂରେ ଏକ ଅଖଣ୍ଡ ମୂର୍ତ୍ତି ପ୍ରସ୍ତୁତ ହୁଏ।',
  },
];
