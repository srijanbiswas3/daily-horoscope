import type { AppLanguage } from '../context/LanguageContext';
import type { VargaChartId } from './divisionalCharts';

export interface AstrologyLabels {
  systemVedic: string;
  systemWestern: string;
  westernChartTitle: string;
  vedicChartSuffix: string;
  sunLabel: string;
  moonLabel: string;
  risingLabel: string;
  approxLabel: string;
  rashiLabel: string;
  padaLabel: string;
  noteBothMissing: string;
  noteTimeMissing: string;
  noteCityMissing: string;
  planets: {
    Su: string;
    Mo: string;
    Ma: string;
    Me: string;
    Ju: string;
    Ve: string;
    Sa: string;
    Ra: string;
    Ke: string;
  };
  nodesShort: string;
  varga: Record<VargaChartId, { title: string; purpose: string }>;
  snapshot: {
    sectionTitle: string;
    chartTitle: string;
    activeTransits: string;
    skyToday: string;
    moonIn: string;
    retrograde: string;
    element: string;
    rulingPlanet: string;
    quality: string;
    nextBirthday: string;
    todayBirthday: string;
    birthNumber: string;
    mulank: string;
    lifePath: string;
    nameDestiny: string;
    gateTitle: string;
    gateDesc: string;
  };
  explore: {
    kundliGunaMilan: string;
    compatModesTitle: string;
    compatModesWestern: string;
    compatModesVedic: string;
  };
  share: string;
  settingsTitle: string;
  notMatchingHint: string;
  trySwitchToWestern: string;
  trySwitchToVedic: string;
}

const LABELS: Record<AppLanguage, AstrologyLabels> = {
  en: {
    systemVedic: 'Vedic',
    systemWestern: 'Western',
    westernChartTitle: 'Western Natal Wheel (Tropical)',
    vedicChartSuffix: 'Chart',
    sunLabel: 'Sun',
    moonLabel: 'Moon',
    risingLabel: 'Rising',
    approxLabel: '(approx.)',
    rashiLabel: 'Rashi',
    padaLabel: 'Pada',
    noteBothMissing:
      'Note: Birth time & city not set — houses & Moon Pada use a 12:00 estimate. Add both in You → Settings for exact accuracy.',
    noteTimeMissing:
      'Note: Birth time not set — Moon Pada & house cusps use a 12:00 estimate. Add your birth time in You → Settings.',
    noteCityMissing:
      'Note: Birth city not set — add your birth location in You → Settings for exact local coordinates.',
    planets: {
      Su: 'Sun',
      Mo: 'Moon',
      Ma: 'Mars',
      Me: 'Mercury',
      Ju: 'Jupiter',
      Ve: 'Venus',
      Sa: 'Saturn',
      Ra: 'Rahu',
      Ke: 'Ketu',
    },
    nodesShort: 'Nodes',
    varga: {
      D1: { title: 'Rashi', purpose: 'Core life path, personality & overall chart' },
      D4: { title: 'Chaturthamsa', purpose: 'Home, property, assets & peace of mind' },
      D7: { title: 'Saptamsa', purpose: 'Creativity, children & long-term legacy' },
      D9: { title: 'Navamsa', purpose: 'Marriage, partnerships & inner strength' },
      D10: { title: 'Dashamsa', purpose: 'Career, status, authority & public life' },
      D12: { title: 'Dwadashamsa', purpose: 'Parents, lineage & family roots' },
    },
    snapshot: {
      sectionTitle: 'Your Chart & Cosmic Profile',
      chartTitle: 'Natal Placements & Transits',
      activeTransits: 'Today’s Active Transits',
      skyToday: 'Sky Today',
      moonIn: 'Moon in',
      retrograde: 'Retrograde',
      element: 'Element',
      rulingPlanet: 'Ruling Planet',
      quality: 'Quality',
      nextBirthday: 'Next Birthday',
      todayBirthday: 'Today! 🎂',
      birthNumber: 'Birth Number',
      mulank: 'Mulank',
      lifePath: 'Life Path (Bhagyank)',
      nameDestiny: 'Name Destiny',
      gateTitle: 'Natal Placements & Active Transits',
      gateDesc:
        'Unlock your 5 personal planetary placements, exact degrees, retrogrades, and today’s live sky transits.',
    },
    explore: {
      kundliGunaMilan: 'Kundli Guna Milan',
      compatModesTitle: 'Compatibility Modes',
      compatModesWestern:
        'Compare any two Zodiac signs, Birth Numbers (1–9), or run a Vedic 36-Guna Ashta-Koota Kundli match from birthdates.',
      compatModesVedic:
        'Compare any two Zodiac signs, Mulank (1–9) Graha Maitri, or run a classical 36-Guna Ashta-Koota Kundli match from birthdates.',
    },
    share: 'Share',
    settingsTitle: 'You & Settings',
    notMatchingHint: 'Not matching?',
    trySwitchToWestern: 'Try changing to Western',
    trySwitchToVedic: 'Try changing to Vedic',
  },
  hi: {
    systemVedic: 'वैदिक',
    systemWestern: 'पश्चिमी',
    westernChartTitle: 'पश्चिमी जन्म चक्र (Tropical)',
    vedicChartSuffix: 'चार्ट',
    sunLabel: 'सूर्य',
    moonLabel: 'चंद्र',
    risingLabel: 'लग्न',
    approxLabel: '(अनुमानित)',
    rashiLabel: 'राशि',
    padaLabel: 'पद',
    noteBothMissing:
      'नोट: जन्म समय और शहर नहीं दिया गया है — भाव और चंद्र पद 12:00 के अनुमान से हैं। सटीकता के लिए आप → सेटिंग्स में दोनों जोड़ें।',
    noteTimeMissing:
      'नोट: जन्म समय नहीं दिया गया है — चंद्र पद और भाव 12:00 के अनुमान से हैं। आप → सेटिंग्स में अपना जन्म समय जोड़ें।',
    noteCityMissing:
      'नोट: जन्म शहर नहीं दिया गया है — सटीक अक्षांश-देशांतर के लिए आप → सेटिंग्स में अपना जन्म स्थान जोड़ें।',
    planets: {
      Su: 'सूर्य',
      Mo: 'चंद्र',
      Ma: 'मंगल',
      Me: 'बुध',
      Ju: 'गुरु',
      Ve: 'शुक्र',
      Sa: 'शनि',
      Ra: 'राहु',
      Ke: 'केतु',
    },
    nodesShort: 'छाया ग्रह',
    varga: {
      D1: { title: 'राशि (Rashi)', purpose: 'मुख्य जीवन पथ, व्यक्तित्व और संपूर्ण कुंडली' },
      D4: { title: 'चतुर्थांश', purpose: 'घर, संपत्ति, सुख-साधन और मन की शांति' },
      D7: { title: 'सप्तांश', purpose: 'रचनात्मकता, संतान और दीर्घकालिक विरासत' },
      D9: { title: 'नवांश', purpose: 'विवाह, साझेदारी और आंतरिक शक्ति' },
      D10: { title: 'दशांश', purpose: 'करियर, पद, प्रतिष्ठा और सार्वजनिक जीवन' },
      D12: { title: 'द्वादशांश', purpose: 'माता-पिता, वंश और पारिवारिक जड़ें' },
    },
    snapshot: {
      sectionTitle: 'आपकी कुंडली और कॉस्मिक प्रोफ़ाइल',
      chartTitle: 'जन्म ग्रह स्थिति और गोचर',
      activeTransits: 'आज के सक्रिय गोचर',
      skyToday: 'आज का आकाश',
      moonIn: 'चंद्र स्थिति',
      retrograde: 'वक्री',
      element: 'तत्व',
      rulingPlanet: 'स्वामी ग्रह',
      quality: 'स्वभाव',
      nextBirthday: 'अगला जन्मदिन',
      todayBirthday: 'आज! 🎂',
      birthNumber: 'जन्मांक',
      mulank: 'मूलांक',
      lifePath: 'भाग्यांक (Life Path)',
      nameDestiny: 'नामांक (Destiny)',
      gateTitle: 'जन्म ग्रह स्थिति और सक्रिय गोचर',
      gateDesc:
        'अपने 5 व्यक्तिगत ग्रहों की स्थिति, सटीक डिग्री, वक्री गति और आज के लाइव गोचर अनलॉक करें।',
    },
    explore: {
      kundliGunaMilan: 'कुंडली गुण मिलान',
      compatModesTitle: 'मिलान मोड',
      compatModesWestern:
        'किन्हीं दो राशियों, जन्मांक (1–9), या जन्म तिथि से 36-गुण अष्टकूट कुंडली मिलान की तुलना करें।',
      compatModesVedic:
        'किन्हीं दो राशियों, मूलांक (1–9) ग्रह मैत्री, या जन्म तिथि से शास्त्रीय 36-गुण अष्टकूट कुंडली मिलान देखें।',
    },
    share: 'शेयर करें',
    settingsTitle: 'आप और सेटिंग्स',
    notMatchingHint: 'मेल नहीं खा रहा?',
    trySwitchToWestern: 'पश्चिमी पर स्विच करके देखें',
    trySwitchToVedic: 'वैदिक पर स्विच करके देखें',
  },
  bn: {
    systemVedic: 'বৈদিক',
    systemWestern: 'পাশ্চাত্য',
    westernChartTitle: 'পাশ্চাত্য জন্ম চক্র (Tropical)',
    vedicChartSuffix: 'ছক',
    sunLabel: 'সূর্য',
    moonLabel: 'চন্দ্র',
    risingLabel: 'লগ্ন',
    approxLabel: '(আনুমানিক)',
    rashiLabel: 'রাশি',
    padaLabel: 'পদ',
    noteBothMissing:
      'নোট: জন্ম সময় ও শহর দেওয়া হয়নি — ভাব ও চন্দ্র পদ ১২:০০ অনুমানে দেখানো হয়েছে। সঠিক ফলের জন্য আপনি → সেটিংসে দুটিই যোগ করুন।',
    noteTimeMissing:
      'নোট: জন্ম সময় দেওয়া হয়নি — চন্দ্র পদ ও ভাব ১২:০০ অনুমানে দেখানো হয়েছে। আপনি → সেটিংসে জন্ম সময় যোগ করুন।',
    noteCityMissing:
      'নোট: জন্ম শহর দেওয়া হয়নি — সঠিক স্থানাঙ্কের জন্য আপনি → সেটিংসে জন্মস্থান যোগ করুন।',
    planets: {
      Su: 'সূর্য',
      Mo: 'চন্দ্র',
      Ma: 'মঙ্গল',
      Me: 'বুধ',
      Ju: 'বৃহস্পতি',
      Ve: 'শুক্র',
      Sa: 'শনি',
      Ra: 'রাহু',
      Ke: 'কেতু',
    },
    nodesShort: 'ছায়া গ্রহ',
    varga: {
      D1: { title: 'রাশি (Rashi)', purpose: 'মূল জীবন পথ, ব্যক্তিত্ব ও সামগ্রিক কুষ্ঠি' },
      D4: { title: 'চতুর্থাংশ', purpose: 'বাড়ি, সম্পত্তি ও মানসিক শান্তি' },
      D7: { title: 'সপ্তাংশ', purpose: 'সৃজনশীলতা, সন্তান ও দীর্ঘমেয়াদী উত্তরাধিকার' },
      D9: { title: 'নবাংশ', purpose: 'বিবাহ, অংশীদারিত্ব ও অন্তর্নিহিত শক্তি' },
      D10: { title: 'দশাংশ', purpose: 'কর্মজীবন, পদমর্যাদা ও সামাজিক জীবন' },
      D12: { title: 'দ্বাদশাংশ', purpose: 'বাবা-মা, বংশ ও পারিবারিক শিকড়' },
    },
    snapshot: {
      sectionTitle: 'আপনার কুষ্ঠি ও কসমিক প্রোফাইল',
      chartTitle: 'জন্ম গ্রহ অবস্থান ও গোচর',
      activeTransits: 'আজকের সক্রিয় গোচর',
      skyToday: 'আজকের আকাশ',
      moonIn: 'চন্দ্র অবস্থান',
      retrograde: 'বক্রী',
      element: 'তত্ত্ব',
      rulingPlanet: 'অধিপতি গ্রহ',
      quality: 'প্রকৃতি',
      nextBirthday: 'পরবর্তী জন্মদিন',
      todayBirthday: 'আজ! 🎂',
      birthNumber: 'জন্মাঙ্ক',
      mulank: 'মূলাঙ্ক',
      lifePath: 'ভাগ্যাঙ্ক (Life Path)',
      nameDestiny: 'নামাঙ্ক (Destiny)',
      gateTitle: 'জন্ম গ্রহ অবস্থান ও সক্রিয় গোচর',
      gateDesc:
        'আপনার ৫টি ব্যক্তিগত গ্রহের অবস্থান, সঠিক ডিগ্রি, বক্রী গতি ও আজকের লাইভ গোচর আনলক করুন।',
    },
    explore: {
      kundliGunaMilan: 'কুষ্ঠি গুণ মিলন',
      compatModesTitle: 'মিলন মোড',
      compatModesWestern:
        'যেকোনো দুটি রাশি, জন্মাঙ্ক (১–৯), বা জন্মতারিখ থেকে ৩৬-গুণ অষ্টকূট কুষ্ঠি মিলন দেখুন।',
      compatModesVedic:
        'যেকোনো দুটি রাশি, মূলাঙ্ক (১–৯) গ্রহ মৈত্রী, বা জন্মতারিখ থেকে ৩৬-গুণ অষ্টকূট কুষ্ঠি মিলন দেখুন।',
    },
    share: 'শেয়ার করুন',
    settingsTitle: 'আপনি ও সেটিংস',
    notMatchingHint: 'মিলছে না?',
    trySwitchToWestern: 'পাশ্চাত্য মোডে বদলে দেখুন',
    trySwitchToVedic: 'বৈদিক মোডে বদলে দেখুন',
  },
  mr: {
    systemVedic: 'वैदिक',
    systemWestern: 'पाश्चात्य',
    westernChartTitle: 'पाश्चात्य जन्म चक्र (Tropical)',
    vedicChartSuffix: 'तक्ता',
    sunLabel: 'सूर्य',
    moonLabel: 'चंद्र',
    risingLabel: 'लग्न',
    approxLabel: '(अंदाजे)',
    rashiLabel: 'राशी',
    padaLabel: 'पद',
    noteBothMissing:
      'टीप: जन्म वेळ आणि शहर दिलेले नाही — भाव व चंद्र पद १२:०० अंदाजावर आधारित आहेत. अचूकतेसाठी तुम्ही → सेटिंग्जमध्ये दोन्ही जोडा.',
    noteTimeMissing:
      'टीप: जन्म वेळ दिलेली नाही — चंद्र पद व भाव १२:०० अंदाजावर आधारित आहेत. तुम्ही → सेटिंग्जमध्ये जन्म वेळ जोडा.',
    noteCityMissing:
      'टीप: जन्म शहर दिलेले नाही — अचूक स्थानासाठी तुम्ही → सेटिंग्जमध्ये जन्म ठिकाण जोडा.',
    planets: {
      Su: 'सूर्य',
      Mo: 'चंद्र',
      Ma: 'मंगळ',
      Me: 'बुध',
      Ju: 'गुरू',
      Ve: 'शुक्र',
      Sa: 'शनि',
      Ra: 'राहू',
      Ke: 'केतू',
    },
    nodesShort: 'छाया ग्रह',
    varga: {
      D1: { title: 'राशी (Rashi)', purpose: 'मुख्य जीवन मार्ग, व्यक्तिमत्व आणि संपूर्ण कुंडली' },
      D4: { title: 'चतुर्थांश', purpose: 'घर, मालमत्ता आणि मानसिक शांती' },
      D7: { title: 'सप्तांश', purpose: 'सर्जनशीलता, संतती आणि दीर्घकालीन वारसा' },
      D9: { title: 'नवांश', purpose: 'विवाह, भागीदारी आणि आंतरिक बळ' },
      D10: { title: 'दशांश', purpose: 'करिअर, पद, प्रतिष्ठा आणि सार्वजनिक जीवन' },
      D12: { title: 'द्वादशांश', purpose: 'आई-वडील, वंश आणि कौटुंबिक मुळे' },
    },
    snapshot: {
      sectionTitle: 'तुमची कुंडली आणि कॉस्मिक प्रोफाइल',
      chartTitle: 'जन्म ग्रह स्थिती आणि गोचर',
      activeTransits: 'आजचे सक्रिय गोचर',
      skyToday: 'आजचे आकाश',
      moonIn: 'चंद्र स्थिती',
      retrograde: 'वक्री',
      element: 'तत्व',
      rulingPlanet: 'स्वामी ग्रह',
      quality: 'स्वभाव',
      nextBirthday: 'पुढील वाढदिवस',
      todayBirthday: 'आज! 🎂',
      birthNumber: 'जन्मांक',
      mulank: 'मूलांक',
      lifePath: 'भाग्यांक (Life Path)',
      nameDestiny: 'नामांक (Destiny)',
      gateTitle: 'जन्म ग्रह स्थिती आणि सक्रिय गोचर',
      gateDesc:
        'तुमच्या ५ वैयक्तिक ग्रहांची स्थिती, अचूक अंश, वक्री गती आणि आजचे थेट गोचर अनलॉक करा.',
    },
    explore: {
      kundliGunaMilan: 'कुंडली गुण मिलन',
      compatModesTitle: 'जुळवणी मोड',
      compatModesWestern:
        'कोणत्याही दोन राशी, जन्मांक (१–९), किंवा जन्मतारखेवरून ३६-गुण अष्टकूट कुंडली मिलन पहा.',
      compatModesVedic:
        'कोणत्याही दोन राशी, मूलांक (१–९) ग्रह मैत्री, किंवा जन्मतारखेवरून ३६-गुण अष्टकूट कुंडली मिलन पहा.',
    },
    share: 'शेअर करा',
    settingsTitle: 'तुम्ही आणि सेटिंग्ज',
    notMatchingHint: 'जुळत नाही?',
    trySwitchToWestern: 'पाश्चात्यवर बदलून पहा',
    trySwitchToVedic: 'वैदिकवर बदलून पहा',
  },
  ta: {
    systemVedic: 'வேத',
    systemWestern: 'மேற்கத்திய',
    westernChartTitle: 'மேற்கத்திய பிறப்புச் சக்கரம் (Tropical)',
    vedicChartSuffix: 'கட்டம்',
    sunLabel: 'சூரியன்',
    moonLabel: 'சந்திரன்',
    risingLabel: 'லக்னம்',
    approxLabel: '(தோராயமாக)',
    rashiLabel: 'ராசி',
    padaLabel: 'பாதம்',
    noteBothMissing:
      'குறிப்பு: பிறந்த நேரம் & நகரம் சேர்க்கப்படவில்லை — 12:00 மதிப்பீட்டில் கணக்கிடப்பட்டுள்ளது. துல்லியத்திற்கு நீங்கள் → அமைப்புகளில் சேர்க்கவும்.',
    noteTimeMissing:
      'குறிப்பு: பிறந்த நேரம் சேர்க்கப்படவில்லை — 12:00 மதிப்பீட்டில் கணக்கிடப்பட்டுள்ளது. நீங்கள் → அமைப்புகளில் நேரத்தைச் சேர்க்கவும்.',
    noteCityMissing:
      'குறிப்பு: பிறந்த நகரம் சேர்க்கப்படவில்லை — துல்லியமான இடத்திற்கு நீங்கள் → அமைப்புகளில் சேர்க்கவும்.',
    planets: {
      Su: 'சூரியன்',
      Mo: 'சந்திரன்',
      Ma: 'செவ்வாய்',
      Me: 'புதன்',
      Ju: 'வியாழன்',
      Ve: 'சுக்கிரன்',
      Sa: 'சனி',
      Ra: 'ராகு',
      Ke: 'கேது',
    },
    nodesShort: 'நிழல் கோள்கள்',
    varga: {
      D1: { title: 'ராசி (Rashi)', purpose: 'முக்கிய வாழ்க்கைப் பாதை, ஆளுமை & முழு ஜாதகம்' },
      D4: { title: 'சதுர்த்தாம்சம்', purpose: 'வீடு, சொத்து & மன அமைதி' },
      D7: { title: 'சப்தாம்சம்', purpose: 'படைப்பாற்றல், குழந்தைகள் & நீண்டகால பாரம்பரியம்' },
      D9: { title: 'நவாம்சம்', purpose: 'திருமணம், கூட்டாண்மை & உள் வலிமை' },
      D10: { title: 'தசாம்சம்', purpose: 'தொழில், அந்தஸ்து & பொது வாழ்க்கை' },
      D12: { title: 'துவாதசாம்சம்', purpose: 'பெற்றோர், வம்சம் & குடும்ப வேர்கள்' },
    },
    snapshot: {
      sectionTitle: 'உங்கள் ஜாதகம் & காஸ்மிக் சுயவிவரம்',
      chartTitle: 'பிறப்பு கிரக நிலைகள் & பெயர்ச்சிகள்',
      activeTransits: 'இன்றைய செயலில் உள்ள பெயர்ச்சிகள்',
      skyToday: 'இன்றைய வானம்',
      moonIn: 'சந்திரன் உள்ள ராசி',
      retrograde: 'வக்ரம்',
      element: 'பூதம்',
      rulingPlanet: 'ஆளும் கிரகம்',
      quality: 'தன்மை',
      nextBirthday: 'அடுத்த பிறந்தநாள்',
      todayBirthday: 'இன்று! 🎂',
      birthNumber: 'பிறப்பு எண்',
      mulank: 'மூலாங்கம்',
      lifePath: 'வாழ்க்கைப் பாதை எண்',
      nameDestiny: 'பெயர் எண் (Destiny)',
      gateTitle: 'பிறப்பு கிரக நிலைகள் & பெயர்ச்சிகள்',
      gateDesc:
        'உங்கள் 5 தனிப்பட்ட கிரக நிலைகள், துல்லியமான பாகைகள், வக்ரம் மற்றும் இன்றைய நேரடி பெயர்ச்சிகளைத் திறக்கவும்.',
    },
    explore: {
      kundliGunaMilan: 'குண்டலி குண பொருத்தம்',
      compatModesTitle: 'பொருத்த முறைகள்',
      compatModesWestern:
        'இரண்டு ராசிகள், பிறப்பு எண்கள் (1–9), அல்லது பிறந்த தேதியிலிருந்து 36-குண அஷ்டகூட குண்டலி பொருத்தத்தை ஒப்பிடவும்.',
      compatModesVedic:
        'இரண்டு ராசிகள், மூலாங்கம் (1–9) கிரக நட்பு, அல்லது பிறந்த தேதியிலிருந்து 36-குண அஷ்டகூட குண்டலி பொருத்தத்தைக் காண்க.',
    },
    share: 'பகிரவும்',
    settingsTitle: 'நீங்கள் & அமைப்புகள்',
    notMatchingHint: 'பொருந்தவில்லையா?',
    trySwitchToWestern: 'மேற்கத்தியத்திற்கு மாற்றிப் பாருங்கள்',
    trySwitchToVedic: 'வேதத்திற்கு மாற்றிப் பாருங்கள்',
  },
  gu: {
    systemVedic: 'વૈદિક',
    systemWestern: 'પશ્ચિમી',
    westernChartTitle: 'પશ્ચિમી જન્મ ચક્ર (Tropical)',
    vedicChartSuffix: 'ચાર્ટ',
    sunLabel: 'સૂર્ય',
    moonLabel: 'ચંદ્ર',
    risingLabel: 'લગ્ન',
    approxLabel: '(અંદાજિત)',
    rashiLabel: 'રાશિ',
    padaLabel: 'પદ',
    noteBothMissing:
      'નોંધ: જન્મ સમય અને શહેર ઉમેરાયા નથી — ભાવ અને ચંદ્ર પદ 12:00 અંદાજ પરથી છે. ચોકસાઈ માટે તમે → સેટિંગ્સમાં બંને ઉમેરો.',
    noteTimeMissing:
      'નોંધ: જન્મ સમય ઉમેરાયો નથી — ચંદ્ર પદ અને ભાવ 12:00 અંદાજ પરથી છે. તમે → સેટિંગ્સમાં જન્મ સમય ઉમેરો.',
    noteCityMissing:
      'નોંધ: જન્મ શહેર ઉમેરાયું નથી — ચોક્કસ સ્થાન માટે તમે → સેટિંગ્સમાં જન્મ સ્થળ ઉમેરો.',
    planets: {
      Su: 'સૂર્ય',
      Mo: 'ચંદ્ર',
      Ma: 'મંગળ',
      Me: 'બુધ',
      Ju: 'ગુરુ',
      Ve: 'શુક્ર',
      Sa: 'શનિ',
      Ra: 'રાહુ',
      Ke: 'કેતુ',
    },
    nodesShort: 'છાયા ગ્રહો',
    varga: {
      D1: { title: 'રાશિ (Rashi)', purpose: 'મુખ્ય જીવન માર્ગ, વ્યક્તિત્વ અને સંપૂર્ણ કુંડળી' },
      D4: { title: 'ચતુર્થાંશ', purpose: 'ઘર, મિલકત અને માનસિક શાંતિ' },
      D7: { title: 'સપ્તાંશ', purpose: 'સર્જનાત્મકતા, સંતાન અને લાંબા ગાળાનો વારસો' },
      D9: { title: 'નવાંશ', purpose: 'લગ્ન, ભાગીદારી અને આંતરિક શક્તિ' },
      D10: { title: 'દશાંશ', purpose: 'કારકિર્દી, પ્રતિષ્ઠા અને જાહેર જીવન' },
      D12: { title: 'દ્વાદશાંશ', purpose: 'માતા-પિતા, વંશ અને પારિવારિક મૂળ' },
    },
    snapshot: {
      sectionTitle: 'તમારી કુંડળી અને કોસ્મિક પ્રોફાઇલ',
      chartTitle: 'જન્મ ગ્રહ સ્થિતિ અને ગોચર',
      activeTransits: 'આજના સક્રિય ગોચર',
      skyToday: 'આજનું આકાશ',
      moonIn: 'ચંદ્ર સ્થિતિ',
      retrograde: 'વક્રી',
      element: 'તત્વ',
      rulingPlanet: 'સ્વામી ગ્રહ',
      quality: 'સ્વભાવ',
      nextBirthday: 'આગળનો જન્મદિવસ',
      todayBirthday: 'આજે! 🎂',
      birthNumber: 'જન્માંક',
      mulank: 'મૂલાંક',
      lifePath: 'ભાગ્યાંક (Life Path)',
      nameDestiny: 'નામાંક (Destiny)',
      gateTitle: 'જન્મ ગ્રહ સ્થિતિ અને સક્રિય ગોચર',
      gateDesc:
        'તમારા 5 વ્યક્તિગત ગ્રહોની સ્થિતિ, ચોક્કસ ડિગ્રી, વક્રી ગતિ અને આજના લાઇવ ગોચર અનલોક કરો.',
    },
    explore: {
      kundliGunaMilan: 'કુંડળી ગુણ મિલન',
      compatModesTitle: 'મિલન મોડ',
      compatModesWestern:
        'કોઈપણ બે રાશિ, જન્માંક (1–9), અથવા જન્મતારીખથી 36-ગુણ અષ્ટકૂટ કુંડળી મિલન જુઓ.',
      compatModesVedic:
        'કોઈપણ બે રાશિ, મૂલાંક (1–9) ગ્રહ મૈત્રી, અથવા જન્મતારીખથી 36-ગુણ અષ્ટકૂટ કુંડળી મિલન જુઓ.',
    },
    share: 'શેર કરો',
    settingsTitle: 'તમે અને સેટિંગ્સ',
    notMatchingHint: 'મેળ નથી ખાતું?',
    trySwitchToWestern: 'પશ્ચિમી પર બદલીને જુઓ',
    trySwitchToVedic: 'વૈદિક પર બદલીને જુઓ',
  },
};

export function getAstrologyLabels(language: AppLanguage): AstrologyLabels {
  return LABELS[language] ?? LABELS.en;
}
