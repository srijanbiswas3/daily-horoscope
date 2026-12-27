import type { AppLanguage } from '../context/LanguageContext';
import type { BondScore } from './compatibility';
import type { AnyRelationshipStatus, RelationshipType } from './relationshipContext';

export interface RelationshipDetails {
  greenFlags: string[];
  redFlags: string[];
  tipLabel: string;
  tipText: string;
  clashLabel: string;
  clashText: string;
  watchOut: string;
}

const STATUS_SCORE_SHIFT: Record<string, number> = {
  // Love
  dating: 2,
  crush: 5,
  complicated: -7,
  ex: -11,
  // Marriage
  planning: 1,
  married: 4,
  // Work
  cofounders: -3,
  boss_team: -6,
  colleagues: 3,
  client_vendor: -1,
  // Friendship
  new: 2,
  close: 7,
  drifting: -9,
  // Family
  parent_child: -2,
  siblings: 4,
  relatives: -5,
};

function clampScore(n: number): number {
  return Math.min(100, Math.max(20, Math.round(n)));
}

function stableHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Computes a distinct, deterministic compatibility score for each relationship type
 * and sub-status so Love, Marriage, Work, Friendship, and Family never show the same %.
 */
export function getContextScore(params: {
  baseScore: number;
  bondScores?: readonly BondScore[];
  relType: RelationshipType;
  status: AnyRelationshipStatus;
  pairSeed: string;
}): number {
  const { baseScore, bondScores, relType, status, pairSeed } = params;
  const bondByKey = (key: BondScore['key']) =>
    bondScores?.find((b) => b.key === key)?.score;

  let anchor = baseScore;
  if (relType === 'love') {
    anchor = bondByKey('lovers') ?? baseScore;
  } else if (relType === 'marriage') {
    const l = bondByKey('lovers') ?? baseScore;
    const f = bondByKey('family') ?? baseScore;
    anchor = Math.round(l * 0.55 + f * 0.45);
  } else if (relType === 'work') {
    const key: BondScore['key'] =
      status === 'cofounders'
        ? 'business'
        : status === 'boss_team'
        ? 'boss'
        : 'colleague';
    anchor = bondByKey(key) ?? baseScore;
  } else if (relType === 'friendship') {
    anchor = bondByKey('friends') ?? baseScore;
  } else if (relType === 'family') {
    anchor = bondByKey('family') ?? baseScore;
  }

  const statusShift = STATUS_SCORE_SHIFT[status] ?? 0;
  const pairTwist = (stableHash(`${pairSeed}:${relType}:${status}`) % 7) - 3;
  return clampScore(anchor + statusShift + pairTwist);
}

const DETAILS_BY_LANG: Record<
  AppLanguage,
  {
    tipLabels: Record<RelationshipType, string>;
    clashLabel: string;
    byType: Record<
      RelationshipType,
      {
        greenFlags: [string, string];
        redFlags: [string, string];
        tipText: string;
        clashText: string;
        watchOut: string;
      }
    >;
    statusGreenOverride: Partial<Record<AnyRelationshipStatus, string>>;
    statusRedOverride: Partial<Record<AnyRelationshipStatus, string>>;
    statusTipOverride: Partial<Record<AnyRelationshipStatus, string>>;
  }
> = {
  en: {
    tipLabels: {
      love: 'Best date: ',
      marriage: 'Strongest ritual: ',
      work: 'Best collaboration move: ',
      friendship: 'Best hangout: ',
      family: 'Best bonding move: ',
    },
    clashLabel: 'How you clash: ',
    byType: {
      love: {
        greenFlags: [
          'Effortless chemistry and playful banter',
          'Both remember tiny details that matter',
        ],
        redFlags: [
          'Testing loyalty instead of asking directly',
          'Waiting for the other person to text first',
        ],
        tipText: 'Late-night drive, street food walk, or a shared playlist swap.',
        clashText: 'One pulls back into silence while the other over-explains.',
        watchOut: 'Protect the spark by naming needs early before tension builds.',
      },
      marriage: {
        greenFlags: [
          'Shared long-term vision for home and security',
          'Steady teamwork during high-stress weeks',
        ],
        redFlags: [
          'Letting unspoken money or chore rules pile up',
          'Bringing third-party family opinions into couple choices',
        ],
        tipText: 'Monthly money & calendar check-in over dinner with zero phones.',
        clashText: 'Practical expectations collide with how each wants to be reassured.',
        watchOut: 'Repair disagreements within 24 hours instead of keeping score.',
      },
      work: {
        greenFlags: [
          'Complementary execution styles that cover blind spots',
          'Fast momentum when goals and ownership are clear',
        ],
        redFlags: [
          'Blurred ownership over final decisions',
          'Giving blunt feedback in public channels instead of 1:1',
        ],
        tipText: '15-minute Monday alignment doc with clear owners and deadlines.',
        clashText: 'Speed vs. perfectionism creates friction right before deadlines.',
        watchOut: 'Separate project critique from personal ego during reviews.',
      },
      friendship: {
        greenFlags: [
          'Zero-judgment honesty and instant inside jokes',
          'Showing up even when life gets busy or messy',
        ],
        redFlags: [
          'Only reaching out when someone needs a favor',
          'Quiet comparison creeping in around big wins',
        ],
        tipText: 'Unplanned chai/coffee catch-up or a spontaneous weekend errand run.',
        clashText: 'Flaky plans meet mismatched social batteries.',
        watchOut: 'Say when you need quiet recharge time instead of ghosting.',
      },
      family: {
        greenFlags: [
          'Deep loyalty when things genuinely matter',
          'Shared humor that softens generational tension',
        ],
        redFlags: [
          'Repeating old childhood roles in adult conversations',
          'Unsolicited advice replacing real listening',
        ],
        tipText: 'Shared meal where you ask about stories instead of life updates.',
        clashText: 'Care shows up as control, and independence feels like distance.',
        watchOut: 'Hold personal boundaries kindly without turning cold.',
      },
    },
    statusGreenOverride: {
      crush: 'High curiosity and nervous butterflies spark fast momentum',
      complicated: 'Magnetic pull that makes ordinary moments feel electric',
      ex: 'Deep shared history means you read each other effortlessly',
      planning: 'Fresh excitement for building a shared chapter together',
      married: 'Proven rhythm and resilience built through real life',
      cofounders: 'Bold vision paired with shared hunger to build',
      boss_team: 'Strong growth potential when expectations stay transparent',
      client_vendor: 'Professional mutual respect keeps delivery smooth',
      new: 'Easy first impressions and fresh perspectives on both sides',
      drifting: 'Real warmth still sits underneath the silence',
      parent_child: 'Unconditional care anchors the bond across seasons',
      siblings: 'Shared roots and unmatched dark humor in tough times',
    },
    statusRedOverride: {
      crush: 'Over-analyzing reply speed or mixed signals too early',
      complicated: 'Inconsistent effort keeps one person guessing',
      ex: 'Nostalgia can disguise the exact problem that broke things',
      planning: 'Avoidance around finances or in-law expectations',
      married: 'Taking daily effort for granted on autopilot',
      cofounders: 'Two strong egos steering the same budget or roadmap',
      boss_team: 'Micromanagement vs. unclear priorities creating burnout',
      client_vendor: 'Scope creep without written revision limits',
      drifting: 'Waiting for the other person to reach out first',
      parent_child: 'Measuring love through obedience instead of trust',
      siblings: 'Old scorekeeping resurfacing during family decisions',
    },
    statusTipOverride: {
      ex: 'Meet in neutral daylight only if both can name what actually changed.',
      crush: 'Ask one playful open-ended question instead of playing it cool.',
      complicated: 'State clearly what you are available for — and what you are not.',
      cofounders: 'Write a clear RACI split before spending a rupee on the next milestone.',
      boss_team: 'Align on the top 2 priorities every Monday morning.',
      client_vendor: 'Lock written deliverables, timelines, and payment milestones upfront.',
      drifting: 'Send one low-pressure "thought of you" text with no guilt attached.',
    },
  },
  hi: {
    tipLabels: {
      love: 'बेस्ट डेट: ',
      marriage: 'सबसे अच्छा नियम: ',
      work: 'बेहतरीन कार्य तरीका: ',
      friendship: 'बेस्ट हैंगआउट: ',
      family: 'सबसे अच्छा कदम: ',
    },
    clashLabel: 'अनबन का अंदाज़: ',
    byType: {
      love: {
        greenFlags: ['सहज आकर्षण और हल्का-फुल्का मज़ाक', 'छोटी बातों का ध्यान रखना'],
        redFlags: ['सीधे पूछने के बजाय परखना', 'पहले संदेश का इंतज़ार करना'],
        tipText: 'देर शाम की सैर, स्ट्रीट फ़ूड या साझा प्लेलिस्ट।',
        clashText: 'एक चुप हो जाता है और दूसरा ज़रूरत से ज़्यादा समझाने लगता है।',
        watchOut: 'तनाव बढ़ने से पहले अपनी ज़रूरत साफ कह दें।',
      },
      marriage: {
        greenFlags: ['घर और भविष्य के लिए साझा दृष्टिकोण', 'कठिन समय में स्थिर टीमवर्क'],
        redFlags: ['पैसे या घरेलू ज़िम्मेदारियों पर चुप्पी', 'आपसी फैसलों में बाहरी दख़ल'],
        tipText: 'महीने में एक बार बिना फोन के बजट व भविष्य पर शांत चर्चा।',
        clashText: 'व्यावहारिक उम्मीदें भावनात्मक ज़रूरतों से टकराती हैं।',
        watchOut: 'हिसाब रखने के बजाय 24 घंटे में बात सुलझा लें।',
      },
      work: {
        greenFlags: ['एक-दूसरे की कमज़ोरी को पूरा करने वाला अंदाज़', 'स्पष्ट लक्ष्य होने पर तेज़ परिणाम'],
        redFlags: ['अंतिम निर्णय पर अस्पष्ट स्वामित्व', 'सबके सामने तीखा फीडबैक देना'],
        tipText: 'सोमवार को 15 मिनट की स्पष्ट कार्यसूची और डेडलाइन।',
        clashText: 'डेडलाइन के पास गति बनाम परफेक्शन की टकराहट।',
        watchOut: 'काम की आलोचना को व्यक्तिगत अहं से अलग रखें।',
      },
      friendship: {
        greenFlags: ['बिना निर्णय के सच्चाई और साझा हंसी', 'व्यस्त समय में भी साथ निभाना'],
        redFlags: ['सिर्फ काम पड़ने पर याद करना', 'बड़ी सफलता पर मौन तुलना'],
        tipText: 'बिना योजना की चाय या वीकेंड पर एक साथ घूमना।',
        clashText: 'प्लान रद्द होना और ऊर्जा स्तर में अंतर।',
        watchOut: 'गायब होने के बजाय आराम से बता दें कि आराम चाहिए।',
      },
      family: {
        greenFlags: ['ज़रूरत पड़ने पर गहरी वफादारी', 'पीढ़ीगत तनाव हल्का करने वाला हास्य'],
        redFlags: ['बड़े होने पर भी पुरानी भूमिकाएं थोपना', 'सुनने से पहले बिना मांगे सलाह देना'],
        tipText: 'साथ भोजन करते समय पुराने किस्से पूछें, सिर्फ सवाल नहीं।',
        clashText: 'परवाह नियंत्रण लगती है और आज़ादी दूरी।',
        watchOut: 'विनम्रता से अपनी सीमा तय करें।',
      },
    },
    statusGreenOverride: {
      crush: 'तेज़ जिज्ञासा और नई शुरुआत की चिंगारी',
      ex: 'गहरे पुराने अनुभव के कारण बिना कहे समझना',
      cofounders: 'बड़े सपने और निर्माण की साझा भूख',
      drifting: 'खामोशी के नीचे भी पुरानी गर्माहट बाकी है',
    },
    statusRedOverride: {
      ex: 'पुरानी यादें असली समस्या को छुपा सकती हैं',
      boss_team: 'अस्पष्ट प्राथमिकताओं से थकान बढ़ना',
      client_vendor: 'लिखित सीमा के बिना काम बढ़ता जाना',
    },
    statusTipOverride: {
      ex: 'सिर्फ तभी मिलें जब दोनों बता सकें कि सच में क्या बदला है।',
      cofounders: 'अगले खर्च से पहले भूमिकाएं लिखित में तय करें।',
    },
  },
  bn: {
    tipLabels: {
      love: 'সেরা ডেট: ',
      marriage: 'সেরা অভ্যাস: ',
      work: 'সেরা কাজের কৌশল: ',
      friendship: 'সেরা আড্ডা: ',
      family: 'সেরা উদ্যোগ: ',
    },
    clashLabel: 'মতভেদের ধরন: ',
    byType: {
      love: {
        greenFlags: ['সহজ আকর্ষণ ও প্রাণবন্ত খুনসুটি', 'ছোটখাটো পছন্দের খেয়াল রাখা'],
        redFlags: ['সরাসরি না বলে পরীক্ষা করা', 'অন্যের মেসেজের অপেক্ষায় থাকা'],
        tipText: 'সন্ধ্যার হাঁটা, চা বা প্লেলিস্ট বদলানো।',
        clashText: 'একজন চুপ করে যায়, অন্যজন বেশি ব্যাখ্যা করে।',
        watchOut: 'তর্ক জমার আগেই মনের কথা স্পষ্ট বলুন।',
      },
      marriage: {
        greenFlags: ['ভবিষ্যৎ ও সংসার নিয়ে অভিন্ন লক্ষ্য', 'চাপের সময় দৃঢ় দলগত কাজ'],
        redFlags: ['টাকা বা দায়িত্ব নিয়ে নীরবতা', 'যুগল সিদ্ধান্তে তৃতীয় পক্ষের প্রভাব'],
        tipText: 'মাসে একদিন ফোন ছাড়া বাজেট ও পরিকল্পনা নিয়ে ডিনার।',
        clashText: 'বাস্তব প্রত্যাশার সাথে আবেগিক চাহিদার সংঘাত।',
        watchOut: 'অভিমান পুষে না রেখে ২৪ ঘণ্টায় মিটিয়ে নিন।',
      },
      work: {
        greenFlags: ['পরিপূরক কাজের ধরন', 'লক্ষ্য পরিষ্কার হলে দ্রুত সাফল্য'],
        redFlags: ['দায়িত্বের সীমা অস্পষ্ট থাকা', 'সবার সামনে কড়া সমালোচনা'],
        tipText: 'সপ্তাহের শুরুতে ১৫ মিনিটের কাজের তালিকা।',
        clashText: 'ডেডলাইনে গতি বনাম নিখুঁত কাজের দ্বন্দ্ব।',
        watchOut: 'কাজের সমালোচনাকে ব্যক্তিগতভাবে নেবেন না।',
      },
      friendship: {
        greenFlags: ['নিঃসঙ্কোচ সততা ও হাসাহাসি', 'কঠিন সময়ে পাশে থাকা'],
        redFlags: ['শুধু প্রয়োজনে যোগাযোগ করা', 'সফলতায় নীরব তুলনা'],
        tipText: 'হঠাৎ চায়ের আড্ডা বা ছোট ভ্রমণ।',
        clashText: 'প্ল্যান বদল ও ভিন্ন সামাজিক ক্লান্তি।',
        watchOut: 'বিরতির দরকার হলে জানিয়ে নিন।',
      },
      family: {
        greenFlags: ['বিপদে গভীর বিশ্বস্ততা', 'হাস্যরসে দূরত্ব কমে যাওয়া'],
        redFlags: ['পুরোনো তুলনা টেনে আনা', 'শোনার আগে উপদেশ দেওয়া'],
        tipText: 'একসাথে খেতে বসে পুরোনো গল্প শোনা।',
        clashText: 'যত্নকে নিয়ন্ত্রণ মনে হওয়া।',
        watchOut: 'নম্রভাবে নিজের সীমা বজায় রাখুন।',
      },
    },
    statusGreenOverride: {},
    statusRedOverride: {},
    statusTipOverride: {},
  },
  mr: {
    tipLabels: {
      love: 'बेस्ट डेट: ',
      marriage: 'सर्वोत्तम सवय: ',
      work: 'उत्तम कामाची पद्धत: ',
      friendship: 'बेस्ट भेट: ',
      family: 'चांगला उपक्रम: ',
    },
    clashLabel: 'वादाची पद्धत: ',
    byType: {
      love: {
        greenFlags: ['सहज आकर्षण आणि खेळकर संवाद', 'छोट्या गोष्टी लक्षात ठेवणे'],
        redFlags: ['थेट विचारण्याऐवजी परीक्षा घेणे', 'पहिल्या मेसेजची वाट पाहणे'],
        tipText: 'सायंकाळचा फेरफटका किंवा आवडती गाणी शेअर करणे.',
        clashText: 'एक शांत राहतो तर दुसरा खूप स्पष्टीकरण देतो.',
        watchOut: 'तणाव वाढण्यापूर्वी गरज स्पष्ट सांगा.',
      },
      marriage: {
        greenFlags: ['भविष्यासाठी समान दृष्टीकोन', 'कठीण काळात भक्कम साथ'],
        redFlags: ['पैसे व जबाबदारीबाबत मौन', 'निर्णयात बाह्य हस्तक्षेप'],
        tipText: 'महिन्यातून एकदा फोनशिवाय आर्थिक व कौटुंबिक चर्चा.',
        clashText: 'व्यावहारिक अपेक्षा व भावनिक गरजांची टक्कर.',
        watchOut: 'हिशोब ठेवण्यापेक्षा २४ तासांत समेट करा.',
      },
      work: {
        greenFlags: ['पूरक कार्यशैली', 'स्पष्ट उद्दिष्टे असल्यास वेगवान प्रगती'],
        redFlags: ['अस्पष्ट जबाबदारी', 'सर्वांसमोर थेट टीका'],
        tipText: 'सोमवारी १५ मिनिटांची स्पष्ट कामांची यादी.',
        clashText: 'वेग विरुद्ध परिपूर्णतेचा संघर्ष.',
        watchOut: 'कामाची टीका वैयक्तिक घेऊ नका.',
      },
      friendship: {
        greenFlags: ['मोकळी मैत्री आणि हास्य', 'व्यस्त असूनही साथ देणे'],
        redFlags: ['फक्त कामासाठी संपर्क', 'यशावरून तुलना'],
        tipText: 'अचानक चहासाठी भेटणे किंवा फिरायला जाणे.',
        clashText: 'प्लॅन रद्द होणे आणि वेगळा मूड.',
        watchOut: 'वेळ हवा असल्यास स्पष्ट सांगा.',
      },
      family: {
        greenFlags: ['गरजेला भक्कम आधार', 'हसतखेळत संवाद'],
        redFlags: ['जुनी तुलना पुन्हा करणे', 'ऐकण्याआधी सल्ला देणे'],
        tipText: 'जेवताना जुन्या आठवणींवर गप्पा मारा.',
        clashText: 'काळजी म्हणजे नियंत्रण वाटणे.',
        watchOut: 'सौम्यपणे वैयक्तिक मर्यादा जपा.',
      },
    },
    statusGreenOverride: {},
    statusRedOverride: {},
    statusTipOverride: {},
  },
  ta: {
    tipLabels: {
      love: 'சிறந்த டேட்: ',
      marriage: 'சிறந்த பழக்கம்: ',
      work: 'சிறந்த பணி முறை: ',
      friendship: 'சிறந்த சந்திப்பு: ',
      family: 'சிறந்த முயற்சி: ',
    },
    clashLabel: 'கருத்து வேறுபாடு: ',
    byType: {
      love: {
        greenFlags: ['இயல்பான ஈர்ப்பு & நகைச்சுவை', 'சிறிய விவரங்களை நினைவில் வைத்தல்'],
        redFlags: ['நேராகக் கேட்காமல் சோதித்தல்', 'முதல் மெசேஜிற்காக காத்திருத்தல்'],
        tipText: 'மாலை நடைப்பயணம் அல்லது பாடல் பகிர்வு.',
        clashText: 'ஒருவர் மௌனமாகவும் மற்றவர் அதிகம் விளக்குவதாகவும் இருப்பார்.',
        watchOut: 'மன அழுத்தம் வளரும் முன் விருப்பத்தைச் சொல்லுங்கள்.',
      },
      marriage: {
        greenFlags: ['எதிர்காலத்தைப் பற்றிய ஒரே பார்வை', 'சிரமமான நேரத்தில் உறுதி'],
        redFlags: ['பணம், பொறுப்புகள் குறித்த மௌனம்', 'மூன்றாம் நபர் தலையீடு'],
        tipText: 'மாதத்திற்கு ஒருமுறை தொலைபேசி இன்றி நிதி & திட்ட உரையாடல்.',
        clashText: 'நடைமுறை எதிர்பார்ப்புகளுக்கும் உணர்ச்சித் தேவைகளுக்கும் மோதல்.',
        watchOut: 'கணக்குப் பார்க்காமல் 24 மணி நேரத்தில் சமாதானம் செய்யுங்கள்.',
      },
      work: {
        greenFlags: ['ஒன்றுக்கொன்று உதவும் திறன்கள்', 'தெளிவான இலக்கில் வேகமான வளர்ச்சி'],
        redFlags: ['தெளிவற்ற பொறுப்புப் பகிர்வு', 'அனைவர் முன்னும் கடுமையான விமர்சனம்'],
        tipText: 'திங்கள் காலை 15 நிமிட முன்னுரிமைத் திட்டம்.',
        clashText: 'வேகம் vs நேர்த்திக்கான உராய்வு.',
        watchOut: 'வேலை விமர்சனத்தைத் தனிப்பட்டதாக எடுத்துக்கொள்ளாதீர்கள்.',
      },
      friendship: {
        greenFlags: ['தீர்ப்பு இல்லாத நேர்மை', 'பிஸியாக இருந்தாலும் ஆதரவு'],
        redFlags: ['தேவைப்படும்போது மட்டும் தொடர்பு', 'மறைமுக ஒப்பீடு'],
        tipText: 'திடீர் டீ சந்திப்பு அல்லது வார இறுதி உலா.',
        clashText: 'திட்ட மாற்றமும் வெவ்வேறு மனநிலையும்.',
        watchOut: 'ஓய்வு தேவைப்பட்டால் வெளிப்படையாகக் கூறுங்கள்.',
      },
      family: {
        greenFlags: ['தேவையான நேரத்தில் ஆழமான ஆதரவு', 'சிரிப்பால் குறையும் இடைவெளி'],
        redFlags: ['பழைய ஒப்பீடுகள்', 'கேட்காமல் அறிவுரை வழங்குவது'],
        tipText: 'ஒன்றாக உணவருந்தும் போது பழைய கதைகளைப் பேசுங்கள்.',
        clashText: 'அக்கறை கட்டுப்பாடாகத் தெரிவது.',
        watchOut: 'மென்மையாக எல்லைகளைப் பேணுங்கள்.',
      },
    },
    statusGreenOverride: {},
    statusRedOverride: {},
    statusTipOverride: {},
  },
  gu: {
    tipLabels: {
      love: 'બેસ્ટ ડેટ: ',
      marriage: 'શ્રેષ્ઠ નિયમ: ',
      work: 'શ્રેષ્ઠ કાર્ય રીત: ',
      friendship: 'બેસ્ટ મુલાકાત: ',
      family: 'શ્રેષ્ઠ પગલું: ',
    },
    clashLabel: 'મતભેદની રીત: ',
    byType: {
      love: {
        greenFlags: ['સહજ આકર્ષણ અને હળવી મજાક', 'નાની બાબતોની કાળજી'],
        redFlags: ['સીધું પૂછવાને બદલે કસોટી કરવી', 'પહેલા મેસેજની રાહ જોવી'],
        tipText: 'સાંજે ફરવા જવું અથવા પ્લેલિસ્ટ વહેંચવી.',
        clashText: 'એક મૌન થઈ જાય અને બીજું વધુ સમજાવવા લાગે.',
        watchOut: 'તણાવ વધે તે પહેલાં જરૂરિયાત સ્પષ્ટ કરો.',
      },
      marriage: {
        greenFlags: ['ઘર અને ભવિષ્ય માટે સહિયારું સ્વપ્ન', 'મુશ્કેલ સમયમાં મજબૂત સાથ'],
        redFlags: ['પૈસા અને જવાબદારી પર મૌન', 'ત્રીજા પક્ષની દખલ'],
        tipText: 'મહિને એકવાર ફોન વગર બજેટ અને પ્લાન પર વાત.',
        clashText: 'વ્યવહારિક અપેક્ષાઓ અને લાગણીનો ટકરાવ.',
        watchOut: 'હિસાબ રાખવાને બદલે 24 કલાકમાં સમાધાન કરો.',
      },
      work: {
        greenFlags: ['એકબીજાની ખામી પૂરતી કાર્યશૈલી', 'સ્પષ્ટ લક્ષ્યે ઝડપી પ્રગતિ'],
        redFlags: ['અસ્પષ્ટ જવાબદારી', 'સૌની સામે કડક ટીકા'],
        tipText: 'સોમવારે 15 મિનિટનું કામનું આયોજન.',
        clashText: 'ઝડપ વિરુદ્ધ પરફેક્શનની ઘર્ષણ.',
        watchOut: 'કામની ટીકાને અંગત ન બનાવો.',
      },
      friendship: {
        greenFlags: ['નિખાલસ પ્રામાણિકતા અને હાસ્ય', 'વ્યસ્ત સમયમાં પણ સાથ'],
        redFlags: ['ફક્ત કામ પડે ત્યારે યાદ કરવું', 'મૌન સરખામણી'],
        tipText: 'અચાનક ચાની મુલાકાત કે નાની સફર.',
        clashText: 'પ્લાન રદ થવો અને અલગ મૂડ.',
        watchOut: 'આરામ જોઈએ તો કહી દો.',
      },
      family: {
        greenFlags: ['જરૂર પડે ત્યારે અતૂટ સાથ', 'હળવા હાસ્યથી ઘટતો તણાવ'],
        redFlags: ['જૂની તુલના દોહરાવવી', 'સાંભળ્યા વગર સલાહ આપવી'],
        tipText: 'સાથે જમતી વખતે જૂના કિસ્સા પૂછો.',
        clashText: 'કાળજી નિયંત્રણ જેવી લાગવી.',
        watchOut: 'નમ્રતાથી અંગત સીમાઓ જાળવો.',
      },
    },
    statusGreenOverride: {},
    statusRedOverride: {},
    statusTipOverride: {},
  },
};

export function getContextDetails(params: {
  relType: RelationshipType;
  status: AnyRelationshipStatus;
  language: AppLanguage;
}): RelationshipDetails {
  const { relType, status, language } = params;
  const pack = DETAILS_BY_LANG[language] ?? DETAILS_BY_LANG.en;
  const base = pack.byType[relType];
  const greenFirst = pack.statusGreenOverride[status] ?? base.greenFlags[0];
  const redFirst = pack.statusRedOverride[status] ?? base.redFlags[0];
  const tipText = pack.statusTipOverride[status] ?? base.tipText;

  return {
    greenFlags: [greenFirst, base.greenFlags[1]],
    redFlags: [redFirst, base.redFlags[1]],
    tipLabel: pack.tipLabels[relType],
    tipText,
    clashLabel: pack.clashLabel,
    clashText: base.clashText,
    watchOut: base.watchOut,
  };
}
