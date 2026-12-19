import { CategoryId, Language } from '../types/zephyr';

export interface Translations {
  nav: {
    catalog: string;
    cadStudio: string;
    academy: string;
    tracking: string;
    openAgents: string;
    rfqCart: string;
  };
  toolbar: {
    searchPlaceholder: string;
    voiceCommand: string;
    listening: string;
    deliverTo: string;
    aiSettings: string;
  };
  categories: Record<CategoryId, string>;
  catalog: {
    heading: string;
    subheading: string;
    showingCount: string;
    customizeBtn: string;
    addBtn: string;
    moqLabel: string;
    perUnit: string;
    leadLabel: string;
    noMatches: string;
    resetFilters: string;
    verified: string;
  };
  cad: {
    studioTitle: string;
    dragHint: string;
    solid: string;
    wireframe: string;
    exploded: string;
    assembled: string;
    rotate: string;
    arVr: string;
    heatmap: string;
    resetView: string;
    hideDock: string;
    showDock: string;
    diameter: string;
    height: string;
    thickness: string;
    material: string;
    quantity: string;
    volume: string;
    surfaceArea: string;
    netMass: string;
    safetyFactor: string;
    addConfigured: string;
    fallbackTitle: string;
    fallbackNote: string;
  };
  finance: {
    heading: string;
    bulkTiers: string;
    creditTitle: string;
    freightTitle: string;
    surface: string;
    air: string;
    cratingNote: string;
    subtotal: string;
  };
  agents: {
    tabAgents: string;
    tabChat: string;
    tabExports: string;
    placeholder: string;
    send: string;
    quickActions: string;
    localBadge: string;
    byokBadge: string;
    exportHeading: string;
    exportDoc: string;
    exportCsv: string;
    exportTxt: string;
  };
  tracking: {
    heading: string;
    subheading: string;
    empty: string;
    advanceBtn: string;
    stages: string[];
  };
  cart: {
    title: string;
    empty: string;
    companyName: string;
    companyPlaceholder: string;
    pinCode: string;
    paymentTerm: string;
    freightMode: string;
    placeOrder: string;
    remove: string;
    total: string;
    confirmTitle: string;
    confirmSubtitle: string;
    confirmProceed: string;
    cancel: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    nav: {
      catalog: 'Catalog',
      cadStudio: 'CAD Studio',
      academy: 'Academy',
      tracking: 'Tracking',
      openAgents: 'Open Agents',
      rfqCart: 'RFQ Cart',
    },
    toolbar: {
      searchPlaceholder: 'Search turbojet, BESS, CNC spindle, pump, material...',
      voiceCommand: 'Voice AI',
      listening: 'Listening...',
      deliverTo: 'Deliver to PIN',
      aiSettings: 'AI Settings',
    },
    categories: {
      all: 'All Equipment',
      aerospace: 'Aerospace & Turbines',
      energy: 'BESS & Energy',
      machinery: 'Industrial Machines',
      precision: 'CNC & Foundry',
    },
    catalog: {
      heading: 'Industrial Machinery & Custom CAD Exchange',
      subheading: 'Verified Indian suppliers with real-time 3D parametric pricing, bulk credit lines, and weight-based heavy freight.',
      showingCount: 'equipment listings',
      customizeBtn: 'Customize in 3D',
      addBtn: 'Add to Order',
      moqLabel: 'MOQ',
      perUnit: '/ unit',
      leadLabel: 'Lead',
      noMatches: 'No machinery matches your current filter.',
      resetFilters: 'Reset Filters',
      verified: 'Verified',
    },
    cad: {
      studioTitle: 'Physical-AI 3D CAD Studio',
      dragHint: 'Drag to orbit · Scroll to zoom',
      solid: 'Solid',
      wireframe: 'Wireframe',
      exploded: 'Exploded',
      assembled: 'Assembled',
      rotate: 'Spin',
      arVr: 'AR/VR',
      heatmap: 'Thermal',
      resetView: 'Reset View',
      hideDock: 'Hide Controls',
      showDock: 'Show Controls',
      diameter: 'Diameter / Width',
      height: 'Height / Length',
      thickness: 'Wall / Blade Thickness',
      material: 'Material Grade',
      quantity: 'Order Quantity',
      volume: 'Volume',
      surfaceArea: 'Surface Area',
      netMass: 'Net Mass',
      safetyFactor: 'Safety Factor',
      addConfigured: 'Add Custom Spec to Order',
      fallbackTitle: '2D Blueprint Projection',
      fallbackNote: 'WebGL unavailable — live parametric geometry rendered in CAD vector mode.',
    },
    finance: {
      heading: 'Bulk Credit & Heavy-Freight Quote',
      bulkTiers: 'OfBusiness Bulk Pricing Tiers',
      creditTitle: '30 / 60 / 90-Day Credit Line & EMI',
      freightTitle: 'Delhivery Heavy-Freight Estimate',
      surface: 'Surface Cargo',
      air: 'Air Express',
      cratingNote: 'Includes industrial crate packaging.',
      subtotal: 'Configured Subtotal',
    },
    agents: {
      tabAgents: '5 Agents',
      tabChat: 'Command Console',
      tabExports: 'Specs & Exports',
      placeholder: 'Ask e.g. "Switch to micro-turbojet, aluminum, 5 units, freight to 754202"',
      send: 'Run',
      quickActions: 'Quick commands',
      localBadge: 'Local Demo Mode',
      byokBadge: 'BYOK LLM Active',
      exportHeading: 'Download Engineering & Quote Package',
      exportDoc: 'Word Spec / PO (.doc)',
      exportCsv: 'Excel BOM Quote (.csv)',
      exportTxt: 'Executive Brief (.txt)',
    },
    tracking: {
      heading: 'Delhivery Heavy-Freight Shipment Tracker',
      subheading: 'Live milestones derived from your confirmed B2B orders stored locally in this browser.',
      empty: 'No confirmed shipments yet. Customize a machine and place an RFQ order to track dispatch.',
      advanceBtn: 'Advance Stage',
      stages: [
        'CAD Verified',
        'Foundry & Assembly',
        'Quality Check',
        'Delhivery Transit',
        'Delivered',
      ],
    },
    cart: {
      title: 'Procurement & RFQ Cart',
      empty: 'Your procurement cart is empty.',
      companyName: 'Company / Plant Name',
      companyPlaceholder: 'e.g., Mahanadi Precision Works',
      pinCode: 'Delivery PIN Code',
      paymentTerm: 'OfBusiness Payment Term',
      freightMode: 'Delhivery Freight Mode',
      placeOrder: 'Review & Place B2B Order',
      remove: 'Remove',
      total: 'Estimated Grand Total',
      confirmTitle: 'Confirm Irreversible B2B Order',
      confirmSubtitle: 'Please review all specifications, financing terms, and freight charges before confirming. This commits an order record in local storage.',
      confirmProceed: 'Confirm & Submit Order',
      cancel: 'Cancel',
    },
  },
  hi: {
    nav: {
      catalog: 'कैटलॉग',
      cadStudio: 'CAD स्टूडियो',
      academy: 'एकेडमी',
      tracking: 'ट्रैकिंग',
      openAgents: 'ओपन एजेंट्स',
      rfqCart: 'RFQ कार्ट',
    },
    toolbar: {
      searchPlaceholder: 'टर्बोजेट, BESS, CNC स्पिंडल, पंप या मटेरियल खोजें...',
      voiceCommand: 'वॉइस AI',
      listening: 'सुन रहा है...',
      deliverTo: 'डिलीवरी PIN',
      aiSettings: 'AI सेटिंग्स',
    },
    categories: {
      all: 'सभी मशीनें',
      aerospace: 'एयरोस्पेस व टर्बाइन',
      energy: 'BESS व ऊर्जा',
      machinery: 'इंडस्ट्रियल मशीनें',
      precision: 'CNC व फाउंड्री',
    },
    catalog: {
      heading: 'इंडस्ट्रियल मशीनरी एवं कस्टम CAD एक्सचेंज',
      subheading: 'वेरिफाइड सप्लायर, लाइव 3D पैरामीट्रिक कीमत, बल्क क्रेडिट लाइन और वजन-आधारित हैवी फ्रेट।',
      showingCount: 'मशीन लिस्टिंग',
      customizeBtn: '3D में कस्टमाइज़ करें',
      addBtn: 'ऑर्डर में जोड़ें',
      moqLabel: 'MOQ',
      perUnit: '/ यूनिट',
      leadLabel: 'लीड',
      noMatches: 'इस फ़िल्टर के लिए कोई मशीन नहीं मिली।',
      resetFilters: 'फ़िल्टर रीसेट करें',
      verified: 'सत्यापित',
    },
    cad: {
      studioTitle: 'Physical-AI 3D CAD स्टूडियो',
      dragHint: 'घुमाने के लिए ड्रैग करें · ज़ूम के लिए स्क्रॉल करें',
      solid: 'सॉलिड',
      wireframe: 'वायरफ्रेम',
      exploded: 'विस्तारित',
      assembled: 'संयोजित',
      rotate: 'घुमाएं',
      arVr: 'AR/VR',
      heatmap: 'थर्मल',
      resetView: 'व्यू रीसेट',
      hideDock: 'कंट्रोल छुपाएं',
      showDock: 'कंट्रोल दिखाएं',
      diameter: 'व्यास / चौड़ाई',
      height: 'ऊंचाई / लंबाई',
      thickness: 'दीवार / ब्लेड मोटाई',
      material: 'मटेरियल ग्रेड',
      quantity: 'ऑर्डर मात्रा',
      volume: 'आयतन',
      surfaceArea: 'सतह क्षेत्र',
      netMass: 'कुल वजन',
      safetyFactor: 'सुरक्षा गुणांक',
      addConfigured: 'कस्टम स्पेक ऑर्डर में जोड़ें',
      fallbackTitle: '2D ब्लूप्रिंट प्रोजेक्शन',
      fallbackNote: 'WebGL उपलब्ध नहीं — लाइव पैरामीट्रिक ज्यामिति वेक्टर मोड में दिख रही है।',
    },
    finance: {
      heading: 'बल्क क्रेडिट एवं हैवी-फ्रेट कोट',
      bulkTiers: 'OfBusiness बल्क प्राइसिंग स्लैब',
      creditTitle: '30 / 60 / 90-दिन क्रेडिट लाइन व EMI',
      freightTitle: 'Delhivery हैवी-फ्रेट अनुमान',
      surface: 'सरफेस कार्गो',
      air: 'एयर एक्सप्रेस',
      cratingNote: 'इंडस्ट्रियल क्रेट पैकेजिंग शामिल है।',
      subtotal: 'कस्टमाइज़्ड उप-कुल',
    },
    agents: {
      tabAgents: '5 एजेंट्स',
      tabChat: 'कमांड कंसोल',
      tabExports: 'स्पेक्स व एक्सपोर्ट',
      placeholder: 'लिखें जैसे "माइक्रो-टर्बोजेट दिखाओ, 5 यूनिट, PIN 754202"',
      send: 'चलाएं',
      quickActions: 'त्वरित कमांड',
      localBadge: 'लोकल डेमो मोड',
      byokBadge: 'BYOK LLM सक्रिय',
      exportHeading: 'इंजीनियरिंग एवं कोट पैकेज डाउनलोड करें',
      exportDoc: 'Word स्पेक / PO (.doc)',
      exportCsv: 'Excel BOM कोट (.csv)',
      exportTxt: 'एग्जीक्यूटिव ब्रीफ (.txt)',
    },
    tracking: {
      heading: 'Delhivery हैवी-फ्रेट शिपमेंट ट्रैकर',
      subheading: 'आपके ब्राउज़र में सहेजे गए B2B ऑर्डर के लाइव ट्रैकिंग चरण।',
      empty: 'अभी कोई पुष्टि किया गया ऑर्डर नहीं है। ट्रैकिंग देखने के लिए ऑर्डर जमा करें।',
      advanceBtn: 'अगला चरण',
      stages: [
        'CAD सत्यापित',
        'फाउंड्री व असेंबली',
        'क्वालिटी जांच',
        'Delhivery ट्रांजिट',
        'डिलीवर हुआ',
      ],
    },
    cart: {
      title: 'खरीद एवं RFQ कार्ट',
      empty: 'आपका खरीद कार्ट खाली है।',
      companyName: 'कंपनी / प्लांट का नाम',
      companyPlaceholder: 'उदा. महानदी प्रिसिजन वर्क्स',
      pinCode: 'डिलीवरी PIN कोड',
      paymentTerm: 'OfBusiness भुगतान अवधि',
      freightMode: 'Delhivery फ्रेट मोड',
      placeOrder: 'समीक्षा करें व B2B ऑर्डर दें',
      remove: 'हटाएं',
      total: 'अनुमानित कुल राशि',
      confirmTitle: 'B2B ऑर्डर की पुष्टि करें',
      confirmSubtitle: 'पुष्टि से पहले सभी स्पेसिफिकेशन, क्रेडिट अवधि और फ्रेट शुल्क जांच लें।',
      confirmProceed: 'पुष्टि करें व ऑर्डर जमा करें',
      cancel: 'रद्द करें',
    },
  },
  or: {
    nav: {
      catalog: 'କ୍ୟାଟାଲଗ୍',
      cadStudio: 'CAD ଷ୍ଟୁଡିଓ',
      academy: 'ଏକାଡେମୀ',
      tracking: 'ଟ୍ରାକିଂ',
      openAgents: 'ଓପନ୍ ଏଜେଣ୍ଟ୍',
      rfqCart: 'RFQ କାର୍ଟ',
    },
    toolbar: {
      searchPlaceholder: 'ଟର୍ବୋଜେଟ୍, BESS, CNC ସ୍ପିଣ୍ଡଲ୍, ପମ୍ପ୍ ଖୋଜନ୍ତୁ...',
      voiceCommand: 'ଭଏସ୍ AI',
      listening: 'ଶୁଣୁଛି...',
      deliverTo: 'ଡେଲିଭରି PIN',
      aiSettings: 'AI ସେଟିଙ୍ଗସ୍',
    },
    categories: {
      all: 'ସବୁ ମେସିନ୍',
      aerospace: 'ଏରୋସ୍ପେସ୍ ଓ ଟର୍ବାଇନ୍',
      energy: 'BESS ଓ ଶକ୍ତି',
      machinery: 'ଇଣ୍ଡଷ୍ଟ୍ରିଆଲ୍ ମେସିନ୍',
      precision: 'CNC ଓ ଫାଉଣ୍ଡ୍ରି',
    },
    catalog: {
      heading: 'ଇଣ୍ଡଷ୍ଟ୍ରିଆଲ୍ ମେସିନାରୀ ଓ କଷ୍ଟମ୍ CAD ଏକ୍ସଚେଞ୍ଜ',
      subheading: 'ଭେରିଫାଏଡ୍ ସପ୍ଲାୟର୍, ଲାଇଭ୍ 3D ପାରାମେଟ୍ରିକ୍ ମୂଲ୍ୟ, ବଲ୍କ କ୍ରେଡିଟ୍ ଓ ଓଜନ ଆଧାରିତ ଫ୍ରେଟ୍।',
      showingCount: 'ମେସିନ୍ ଲିଷ୍ଟିଂ',
      customizeBtn: '3D ରେ କଷ୍ଟମାଇଜ୍',
      addBtn: 'ଅର୍ଡର୍‌ରେ ଯୋଡ଼ନ୍ତୁ',
      moqLabel: 'MOQ',
      perUnit: '/ ୟୁନିଟ୍',
      leadLabel: 'ଲିଡ୍',
      noMatches: 'ଏହି ଫିଲ୍ଟର୍ ପାଇଁ କୌଣସି ମେସିନ୍ ମିଳିଲା ନାହିଁ।',
      resetFilters: 'ଫିଲ୍ଟର୍ ରିସେଟ୍',
      verified: 'ସତ୍ୟାପିତ',
    },
    cad: {
      studioTitle: 'Physical-AI 3D CAD ଷ୍ଟୁଡିଓ',
      dragHint: 'ବୁଲାଇବାକୁ ଡ୍ରାଗ୍ କରନ୍ତୁ · ଜୁମ୍ ପାଇଁ ସ୍କ୍ରୋଲ୍ କରନ୍ତୁ',
      solid: 'ସଲିଡ୍',
      wireframe: 'ୱାୟାରଫ୍ରେମ୍',
      exploded: 'ବିସ୍ତାରିତ',
      assembled: 'ସଂଯୋଜିତ',
      rotate: 'ଘୂରାନ୍ତୁ',
      arVr: 'AR/VR',
      heatmap: 'ଥର୍ମାଲ୍',
      resetView: 'ଭ୍ୟୁ ରିସେଟ୍',
      hideDock: 'କଣ୍ଟ୍ରୋଲ୍ ଲୁଚାନ୍ତୁ',
      showDock: 'କଣ୍ଟ୍ରୋଲ୍ ଦେଖାନ୍ତୁ',
      diameter: 'ବ୍ୟାସ / ପ୍ରସ୍ଥ',
      height: 'ଉଚ୍ଚତା / ଦୈର୍ଘ୍ୟ',
      thickness: 'ମୋଟେଇ / ବ୍ଲେଡ୍',
      material: 'ମେଟେରିଆଲ୍ ଗ୍ରେଡ୍',
      quantity: 'ଅର୍ଡର୍ ପରିମାଣ',
      volume: 'ଆୟତନ',
      surfaceArea: 'ପୃଷ୍ଠ କ୍ଷେତ୍ରଫଳ',
      netMass: 'ମୋଟ ଓଜନ',
      safetyFactor: 'ସୁରକ୍ଷା ଗୁଣାଙ୍କ',
      addConfigured: 'କଷ୍ଟମ୍ ସ୍ପେକ୍ ଯୋଡ଼ନ୍ତୁ',
      fallbackTitle: '2D ବ୍ଲୁପ୍ରିଣ୍ଟ୍ ପ୍ରୋଜେକ୍ସନ୍',
      fallbackNote: 'WebGL ଉପଲବ୍ଧ ନାହିଁ — ଭେକ୍ଟର୍ CAD ମୋଡ୍‌ରେ ଜ୍ୟାମିତି ଦେଖାଯାଉଛି।',
    },
    finance: {
      heading: 'ବଲ୍କ କ୍ରେଡିଟ୍ ଓ ହେଭି-ଫ୍ରେଟ୍ କୋଟ୍',
      bulkTiers: 'OfBusiness ବଲ୍କ ମୂଲ୍ୟ ସ୍ତର',
      creditTitle: '30 / 60 / 90-ଦିନ କ୍ରେଡିଟ୍ ଲାଇନ୍ ଓ EMI',
      freightTitle: 'Delhivery ହେଭି-ଫ୍ରେଟ୍ ଆକଳନ',
      surface: 'ସରଫେସ୍ କାର୍ଗୋ',
      air: 'ଏୟାର୍ ଏକ୍ସପ୍ରେସ୍',
      cratingNote: 'ଇଣ୍ଡଷ୍ଟ୍ରିଆଲ୍ କ୍ରେଟ୍ ପ୍ୟାକେଜିଂ ସାମିଲ୍।',
      subtotal: 'ମୋଟ ମୂଲ୍ୟ',
    },
    agents: {
      tabAgents: '5 ଏଜେଣ୍ଟ୍',
      tabChat: 'କମାଣ୍ଡ କନସୋଲ୍',
      tabExports: 'ସ୍ପେକ୍ସ ଓ ଏକ୍ସପୋର୍ଟ',
      placeholder: 'ଲେଖନ୍ତୁ: "BESS ର୍ୟାକ୍ ଦେଖାଅ, 5 ୟୁନିଟ୍, PIN 754202"',
      send: 'ଚଲାନ୍ତୁ',
      quickActions: 'ତ୍ୱରିତ କମାଣ୍ଡ',
      localBadge: 'ଲୋକାଲ୍ ଡେମୋ ମୋଡ୍',
      byokBadge: 'BYOK LLM ସକ୍ରିୟ',
      exportHeading: 'ଇଞ୍ଜିନିୟରିଂ ଓ କୋଟ୍ ପ୍ୟାକେଜ୍ ଡାଉନଲୋଡ୍',
      exportDoc: 'Word ସ୍ପେକ୍ / PO (.doc)',
      exportCsv: 'Excel BOM କୋଟ୍ (.csv)',
      exportTxt: 'ସଂକ୍ଷିପ୍ତ ରିପୋର୍ଟ (.txt)',
    },
    tracking: {
      heading: 'Delhivery ହେଭି-ଫ୍ରେଟ୍ ସିପ୍‌ମେଣ୍ଟ୍ ଟ୍ରାକର୍',
      subheading: 'ବ୍ରାଉଜର୍‌ରେ ସଂରକ୍ଷିତ B2B ଅର୍ଡର୍‌ର ଲାଇଭ୍ ଡିସପ୍ୟାଚ୍ ସ୍ଥିତି।',
      empty: 'ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ନିଶ୍ଚିତ ଅର୍ଡର୍ ନାହିଁ। ଟ୍ରାକିଂ ଦେଖିବାକୁ ଅର୍ଡର୍ କରନ୍ତୁ।',
      advanceBtn: 'ପରବର୍ତ୍ତୀ ସ୍ତର',
      stages: [
        'CAD ସତ୍ୟାପିତ',
        'ଫାଉଣ୍ଡ୍ରି ଓ ଆସେମ୍ବ୍ଲି',
        'କ୍ୱାଲିଟି ଯାଞ୍ଚ',
        'Delhivery ଟ୍ରାନ୍‌ଜିଟ୍',
        'ଡେଲିଭର୍ ହେଲା',
      ],
    },
    cart: {
      title: 'କ୍ରୟ ଓ RFQ କାର୍ଟ',
      empty: 'ଆପଣଙ୍କ କ୍ରୟ କାର୍ଟ ଖାଲି ଅଛି।',
      companyName: 'କମ୍ପାନୀ / ପ୍ଲାଣ୍ଟ୍ ନାମ',
      companyPlaceholder: 'ଉଦା. ମହାନଦୀ ପ୍ରିସିଜନ୍ ୱର୍କ୍ସ',
      pinCode: 'ଡେଲିଭରି PIN କୋଡ୍',
      paymentTerm: 'OfBusiness ଦେୟ ଅବଧି',
      freightMode: 'Delhivery ଫ୍ରେଟ୍ ମୋଡ୍',
      placeOrder: 'ଯାଞ୍ଚ କରି B2B ଅର୍ଡର୍ ଦିଅନ୍ତୁ',
      remove: 'ହଟାନ୍ତୁ',
      total: 'ଆନୁମାନିକ ମୋଟ ମୂଲ୍ୟ',
      confirmTitle: 'B2B ଅର୍ଡର୍ ନିଶ୍ଚିତ କରନ୍ତୁ',
      confirmSubtitle: 'ନିଶ୍ଚିତ କରିବା ପୂର୍ବରୁ ସ୍ପେସିଫିକେସନ୍, କ୍ରେଡିଟ୍ ଓ ଫ୍ରେଟ୍ ଖର୍ଚ୍ଚ ଯାଞ୍ଚ କରନ୍ତୁ।',
      confirmProceed: 'ନିଶ୍ଚିତ କରି ଅର୍ଡର୍ ଦିଅନ୍ତୁ',
      cancel: 'ବାତିଲ୍',
    },
  },
};

export const SPEECH_LOCALES: Record<Language, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  or: 'or-IN',
};
