import type { AppLanguage } from '../context/LanguageContext';
import type { KootaItem } from './kundliMatch';
import { getZodiacSignById, type ZodiacSignId } from './zodiac';

export type DimensionPairMeta =
  | { mode: 'zodiac'; signA: ZodiacSignId; signB: ZodiacSignId }
  | { mode: 'mulank'; mulankA: number; mulankB: number }
  | { mode: 'kundli'; kootas: readonly KootaItem[] };

export type RelationshipType = 'love' | 'marriage' | 'work' | 'friendship' | 'family';
export type LoveStatus = 'dating' | 'crush' | 'complicated' | 'ex';
export type MarriageStatus = 'planning' | 'married';
export type WorkStatus = 'cofounders' | 'boss_team' | 'colleagues' | 'client_vendor';
export type FriendshipStatus = 'new' | 'close' | 'drifting';
export type FamilyStatus = 'parent_child' | 'siblings' | 'relatives';

export type AnyRelationshipStatus =
  | LoveStatus
  | MarriageStatus
  | WorkStatus
  | FriendshipStatus
  | FamilyStatus;

export interface DimensionScore {
  key: 'emotional' | 'attraction' | 'communication' | 'values';
  label: string;
  planetHint: string;
  score: number;
  basis?: string;
}

export interface ScoreTier {
  label: string;
  description: string;
  tone: 'high' | 'good' | 'mixed' | 'low';
}

export const RELATIONSHIP_TYPES: readonly { id: RelationshipType; emoji: string }[] = [
  { id: 'love', emoji: '💕' },
  { id: 'marriage', emoji: '💍' },
  { id: 'work', emoji: '💼' },
  { id: 'friendship', emoji: '🤝' },
  { id: 'family', emoji: '🏡' },
] as const;

export const RELATIONSHIP_SUBOPTIONS: Record<RelationshipType, readonly AnyRelationshipStatus[]> = {
  love: ['dating', 'crush', 'complicated', 'ex'],
  marriage: ['planning', 'married'],
  work: ['cofounders', 'boss_team', 'colleagues', 'client_vendor'],
  friendship: ['new', 'close', 'drifting'],
  family: ['parent_child', 'siblings', 'relatives'],
} as const;

export const DEFAULT_STATUS_BY_TYPE: Record<RelationshipType, AnyRelationshipStatus> = {
  love: 'dating',
  marriage: 'planning',
  work: 'colleagues',
  friendship: 'close',
  family: 'siblings',
};

interface ContextStrings {
  whatToCheck: string;
  step2Headings: Record<RelationshipType, string>;
  personLabels: Record<RelationshipType, [string, string]>;
  wordingNote: string;
  dimensionsTitle: string;
  types: Record<RelationshipType, string>;
  statusLabels: Record<string, string>;
  dims: Record<DimensionScore['key'], { label: string; hint: string }>;
  tiers: Record<ScoreTier['tone'], { label: string; description: string }>;
  verdicts: Record<string, string>;
}

const I18N: Record<AppLanguage, ContextStrings> = {
  en: {
    whatToCheck: 'What would you like to check?',
    step2Headings: {
      love: 'About this relationship',
      marriage: 'About this marriage',
      work: 'About this working relationship',
      friendship: 'About this friendship',
      family: 'About this family bond',
    },
    personLabels: {
      love: ['First person', 'Second person'],
      marriage: ['Groom', 'Bride'],
      work: ['First person', 'Second person'],
      friendship: ['You', 'Your friend'],
      family: ['You', 'Family member'],
    },
    wordingNote: 'Sets the wording of your result — never changes your score.',
    dimensionsTitle: '4 Core Dimensions',
    types: {
      love: 'Love',
      marriage: 'Marriage',
      work: 'Work',
      friendship: 'Friendship',
      family: 'Family',
    },
    statusLabels: {
      dating: 'Dating or together',
      crush: 'Crush',
      complicated: 'It’s complicated',
      ex: 'Ex',
      planning: 'Planning to marry',
      married: 'Already married',
      cofounders: 'Co-founders',
      boss_team: 'Boss & team member',
      colleagues: 'Colleagues',
      client_vendor: 'Client & vendor',
      new: 'New friends',
      close: 'Close friends',
      drifting: 'Drifting apart',
      parent_child: 'Parent & child',
      siblings: 'Siblings',
      relatives: 'Relatives',
    },
    dims: {
      emotional: { label: 'Emotional', hint: 'Moon' },
      attraction: { label: 'Chemistry', hint: 'Venus & Mars' },
      communication: { label: 'Communication', hint: 'Mercury' },
      values: { label: 'Shared Values', hint: 'Jupiter' },
    },
    tiers: {
      high: {
        label: 'Strong natural match',
        description: 'Your energies support each other across most areas.',
      },
      good: {
        label: 'Good match',
        description: 'Solid connection with 1–2 areas that benefit from patience.',
      },
      mixed: {
        label: 'Mixed balance',
        description: 'Real strengths and real friction in roughly equal measure.',
      },
      low: {
        label: 'Needs conscious effort',
        description: 'Major style differences — clear communication matters most.',
      },
    },
    verdicts: {
      love_dating:
        'As a couple, {A} and {B} click best when affection stays consistent and small misunderstandings are cleared quickly instead of simmering.',
      love_crush:
        'There is real spark between {A} and {B}. Keep the early vibe playful, ask curious questions, and watch how actions line up with texts.',
      love_complicated:
        'Between {A} and {B}, strong pull meets mixed timing. Name what you actually want out loud before reading into quiet pauses.',
      love_ex:
        'With an ex dynamic, {A} and {B} easily replay old patterns. Check whether real habits changed—or if nostalgia is doing the talking.',
      marriage_planning:
        'Before tying the knot, {A} and {B} benefit most from aligning on daily routines, family expectations, finances, and how you repair after arguments.',
      marriage_married:
        'In an ongoing marriage, {A} and {B} stay strongest by protecting date-night warmth, sharing mental load fairly, and keeping appreciation vocal.',
      work_cofounders:
        'As co-founders, {A} and {B} scale fastest when ownership is written down, spending rules are aligned, and strategic disagreements stay ego-free.',
      work_boss_team:
        'Between boss and team member, {A} and {B} click when priorities are explicit, feedback lands calmly, and autonomy grows alongside trust.',
      work_colleagues:
        'As colleagues, {A} and {B} deliver smoothly with clear handoffs, realistic timelines, and calling out blockers early before deadlines crunch.',
      work_client_vendor:
        'As client and vendor, {A} and {B} stay drama-free with written scope, milestone check-ins, and transparent expectations on revisions and payment.',
      friendship_new:
        'As new friends, {A} and {B} build momentum through shared curiosity, low-pressure hangouts, and seeing who matches energy consistently.',
      friendship_close:
        'As close friends, {A} and {B} shine when honesty feels safe, boundaries are respected, and you genuinely hype each other’s wins.',
      friendship_drifting:
        'In a drifting friendship, {A} and {B} may just be in different seasons. One honest check-in tells you whether to reconnect softly or let it rest.',
      family_parent_child:
        'Between parent and child, {A} and {B} grow closer when guidance leaves room for independence and feelings are heard without instant lecturing.',
      family_siblings:
        'As siblings, {A} and {B} thrive once old comparisons fade and you show up as adult allies who respect each other’s pace.',
      family_relatives:
        'As extended family, {A} and {B} stay warm with light expectations, clear boundaries around personal choices, and zero unsolicited scoring.',
    },
  },
  hi: {
    whatToCheck: 'आप क्या जांचना चाहते हैं?',
    step2Headings: {
      love: 'इस रिश्ते के बारे में',
      marriage: 'इस विवाह के बारे में',
      work: 'इस कार्य संबंध के बारे में',
      friendship: 'इस दोस्ती के बारे में',
      family: 'इस पारिवारिक रिश्ते के बारे में',
    },
    personLabels: {
      love: ['पहला व्यक्ति', 'दूसरा व्यक्ति'],
      marriage: ['वर (Groom)', 'वधू (Bride)'],
      work: ['पहला व्यक्ति', 'दूसरा व्यक्ति'],
      friendship: ['आप', 'आपका मित्र'],
      family: ['आप', 'परिजन'],
    },
    wordingNote: 'यह केवल परिणाम की भाषा बदलता है — स्कोर नहीं बदलता।',
    dimensionsTitle: '4 मुख्य आयाम',
    types: {
      love: 'प्रेम',
      marriage: 'विवाह',
      work: 'कार्य',
      friendship: 'दोस्ती',
      family: 'परिवार',
    },
    statusLabels: {
      dating: 'डेटिंग / साथ हैं',
      crush: 'क्रश',
      complicated: 'उलझा रिश्ता',
      ex: 'एक्स (Ex)',
      planning: 'शादी की योजना',
      married: 'पहले से विवाहित',
      cofounders: 'को-फाउंडर्स',
      boss_team: 'बॉस व टीम मेंबर',
      colleagues: 'सहकर्मी',
      client_vendor: 'क्लाइंट व वेंडर',
      new: 'नए दोस्त',
      close: 'करीबी दोस्त',
      drifting: 'दूरी बढ़ रही है',
      parent_child: 'माता-पिता व संतान',
      siblings: 'भाई-बहन',
      relatives: 'रिश्तेदार',
    },
    dims: {
      emotional: { label: 'भावनात्मक जुड़ाव', hint: 'चंद्र' },
      attraction: { label: 'आकर्षण / केमिस्ट्री', hint: 'शुक्र व मंगल' },
      communication: { label: 'संवाद', hint: 'बुध' },
      values: { label: 'साझा मूल्य', hint: 'गुरु' },
    },
    tiers: {
      high: { label: 'मज़बूत स्वाभाविक मेल', description: 'अधिकांश पहलुओं में आपकी ऊर्जा एक-दूसरे का साथ देती है।' },
      good: { label: 'अच्छा मेल', description: 'बेहतर जुड़ाव है, बस 1–2 बातों में धैर्य रखें।' },
      mixed: { label: 'मिला-जुला संतुलन', description: 'मज़बूती और टकराव लगभग बराबर स्तर पर हैं।' },
      low: { label: 'सचेत प्रयास ज़रूरी', description: 'स्वभाव में बड़े अंतर हैं — स्पष्ट संवाद सबसे ज़रूरी है।' },
    },
    verdicts: {
      love_dating: 'रिश्ते में {A} और {B} तब सबसे अच्छा चलते हैं जब प्यार में निरंतरता रहे और छोटी ग़लतफ़हमियां तुरंत सुलझा ली जाएं।',
      love_crush: '{A} और {B} के बीच अच्छी चिंगारी है। शुरुआत हल्की रखें और देखें कि शब्द और व्यवहार कितने मिलते हैं।',
      love_complicated: '{A} और {B} के बीच गहरा खिंचाव और असमान टाइमिंग है। खामोशी का अंदाज़ा लगाने के बजाय सीधे बताएं कि आप क्या चाहते हैं।',
      love_ex: 'एक्स के रूप में {A} और {B} पुराने पैटर्न दोहराते हैं। परखें कि सच में आदतें बदली हैं या सिर्फ पुरानी यादें खींच रही हैं।',
      marriage_planning: 'शादी से पहले {A} और {B} के लिए दिनचर्या, पारिवारिक अपेक्षाएं, वित्त और विवाद सुलझाने के तरीके पर सहमति बनाना ज़रूरी है।',
      marriage_married: 'विवाहित जीवन में {A} और {B} आपसी समय, ज़िम्मेदारियों के संतुलन और खुलकर सराहना से रिश्ते को गहरा रख सकते हैं।',
      work_cofounders: 'को-फाउंडर के रूप में {A} और {B} स्पष्ट भूमिकाओं, साझा बजट नियमों और बिना अहं की बहस से तेज़ी से आगे बढ़ते हैं।',
      work_boss_team: 'बॉस व टीम मेंबर के रूप में {A} और {B} स्पष्ट प्राथमिकताओं, शांत फीडबैक और बढ़ते भरोसे से बढ़िया काम करते हैं।',
      work_colleagues: 'सहकर्मियों के रूप में {A} और {B} स्पष्ट हैंडऑफ, व्यावहारिक समयसीमा और समय रहते समस्या बताने से सफल रहते हैं।',
      work_client_vendor: 'क्लाइंट व वेंडर के बीच {A} और {B} लिखित स्कोप, माइलस्टोन चेक-इन और पारदर्शी भुगतान से सुगम काम करते हैं।',
      friendship_new: 'नए दोस्तों के रूप में {A} और {B} सहज मुलाकातों और समान ऊर्जा के भरोसे गहराते हैं।',
      friendship_close: 'करीबी दोस्तों के रूप में {A} और {B} ईमानदारी, सीमाओं के सम्मान और एक-दूसरे की खुशियों से मज़बूत रहते हैं।',
      friendship_drifting: 'बढ़ती दूरी में {A} और {B} बस अलग दौर में हो सकते हैं। एक ईमानदार संदेश से स्पष्ट हो जाएगा कि फिर जुड़ना है या विराम देना है।',
      family_parent_child: 'माता-पिता व संतान के रूप में {A} और {B} तब करीब आते हैं जब सलाह के साथ आज़ादी और सुने जाने का अहसास हो।',
      family_siblings: 'भाई-बहन के रूप में {A} और {B} पुरानी तुलना छोड़कर एक-दूसरे के सफ़र का साथ देने पर बेहतरीन रहते हैं।',
      family_relatives: 'रिश्तेदारों में {A} और {B} हल्की अपेक्षाओं और व्यक्तिगत निर्णयों के सम्मान से मधुर संबंध बनाए रखते हैं।',
    },
  },
  bn: {
    whatToCheck: 'আপনি কী যাচাই করতে চান?',
    step2Headings: {
      love: 'এই সম্পর্ক সম্পর্কে',
      marriage: 'এই বিবাহ সম্পর্কে',
      work: 'এই কাজের সম্পর্ক সম্পর্কে',
      friendship: 'এই বন্ধুত্ব সম্পর্কে',
      family: 'এই পারিবারিক সম্পর্ক সম্পর্কে',
    },
    personLabels: {
      love: ['প্রথম ব্যক্তি', 'দ্বিতীয় ব্যক্তি'],
      marriage: ['পাত্র (Groom)', 'পাত্রী (Bride)'],
      work: ['প্রথম ব্যক্তি', 'দ্বিতীয় ব্যক্তি'],
      friendship: ['আপনি', 'আপনার বন্ধু'],
      family: ['আপনি', 'পরিবারের সদস্য'],
    },
    wordingNote: 'এটি শুধু ফলাফলের ভাষা বদলায় — স্কোর বদলায় না।',
    dimensionsTitle: '৪টি মূল দিক',
    types: { love: 'প্রেম', marriage: 'বিবাহ', work: 'কাজ', friendship: 'বন্ধুত্ব', family: 'পরিবার' },
    statusLabels: {
      dating: 'ডেটিং / একসাথে', crush: 'ক্রাশ', complicated: 'জটিল সম্পর্ক', ex: 'প্রাক্তন (Ex)',
      planning: 'বিয়ের পরিকল্পনা', married: 'বিবাহিত',
      cofounders: 'কো-ফাউন্ডার', boss_team: 'বস ও টিম মেম্বার', colleagues: 'সহকর্মী', client_vendor: 'ক্লায়েন্ট ও ভেন্ডর',
      new: 'নতুন বন্ধু', close: 'ঘনিষ্ঠ বন্ধু', drifting: 'দূরত্ব বাড়ছে',
      parent_child: 'মা-বাবা ও সন্তান', siblings: 'ভাই-বোন', relatives: 'আত্মীয়',
    },
    dims: {
      emotional: { label: 'আবেগিক সংযোগ', hint: 'চন্দ্র' },
      attraction: { label: 'আকর্ষণ / কেমিস্ট্রি', hint: 'শুক্র ও মঙ্গল' },
      communication: { label: 'যোগাযোগ', hint: 'বুধ' },
      values: { label: 'মূল্যবোধের মিল', hint: 'বৃহস্পতি' },
    },
    tiers: {
      high: { label: 'দারুণ স্বাভাবিক মিল', description: 'বেশিরভাগ ক্ষেত্রেই আপনারা পরস্পরকে সহজভাবে সমর্থন করেন।' },
      good: { label: 'ভালো মিল', description: 'মজবুত বন্ধন, শুধু ১–২টি বিষয়ে একটু ধৈর্য দরকার।' },
      mixed: { label: 'মিশ্র ভারসাম্য', description: 'শক্তি ও মতপার্থক্য প্রায় সমান পরিমাণে রয়েছে।' },
      low: { label: 'সচেতন প্রচেষ্টা দরকার', description: 'দৃষ্টিভঙ্গিতে পার্থক্য বেশি — স্পষ্ট কথাবার্তাই সবচেয়ে জরুরি।' },
    },
    verdicts: {
      love_dating: 'সম্পর্কে {A} ও {B} সবচেয়ে ভালো থাকে যখন ভালোবাসা ধারাবাহিক হয় এবং ছোট ভুল বোঝাবুঝি দ্রুত মিটিয়ে নেওয়া হয়।',
      love_crush: '{A} ও {B}-এর মধ্যে স্পষ্ট আকর্ষণ আছে। শুরুটা হালকা রাখুন এবং দেখুন কথা ও কাজ কতটা মেলে।',
      love_complicated: '{A} ও {B}-এর মধ্যে টান ও সময়ের অসামঞ্জস্য রয়েছে। নীরবতার অর্থ অনুমান না করে নিজের চাওয়া স্পষ্ট বলুন।',
      love_ex: 'প্রাক্তন সম্পর্কের ক্ষেত্রে {A} ও {B} পুরোনো অভ্যাসেই ফিরে যেতে পারে। দেখুন সত্যিই কিছু বদলেছে কি না, নাকি শুধু স্মৃতি টানছে।',
      marriage_planning: 'বিয়ের আগে {A} ও {B}-এর জন্য দৈনন্দিন রুটিন, পারিবারিক প্রত্যাশা ও আর্থিক পরিকল্পনা নিয়ে খোলামেলা কথা বলা জরুরি।',
      marriage_married: 'বিবাহিত জীবনে {A} ও {B} একসাথে সময় কাটানো, দায়িত্ব ভাগ করা ও প্রশংসার মাধ্যমে বন্ধন আরও গভীর করে।',
      work_cofounders: 'কো-ফাউন্ডার হিসেবে {A} ও {B} স্পষ্ট দায়িত্ব, বাজেট নিয়ম ও অহংমুক্ত আলোচনায় দ্রুত এগিয়ে যায়।',
      work_boss_team: 'বস ও টিম মেম্বার হিসেবে {A} ও {B} পরিষ্কার লক্ষ্য, শান্ত ফিডব্যাক ও পারস্পরিক বিশ্বাসে ভালো ফল পায়।',
      work_colleagues: 'সহকর্মী হিসেবে {A} ও {B} সময়মতো কাজ ভাগ করে ও বাধা আগেই জানিয়ে মসৃণভাবে কাজ করে।',
      work_client_vendor: 'ক্লায়েন্ট ও ভেন্ডর হিসেবে {A} ও {B} লিখিত কাজের পরিধি ও স্বচ্ছ যোগাযোগে নিশ্চিন্তে কাজ করে।',
      friendship_new: 'নতুন বন্ধু হিসেবে {A} ও {B} হালকা আড্ডা ও নিয়মিত যোগাযোগে ধীরে ধীরে ঘনিষ্ঠ হয়।',
      friendship_close: 'ঘনিষ্ঠ বন্ধু হিসেবে {A} ও {B} সততা, সীমা রক্ষা ও পরস্পরের সাফল্য উদযাপনে সবচেয়ে ভালো থাকে।',
      friendship_drifting: 'দূরত্ব বাড়লেও {A} ও {B} হয়তো আলাদা সময় পার করছে। একটি আন্তরিক খোঁজ নিলেই পরের পথ পরিষ্কার হবে।',
      family_parent_child: 'মা-বাবা ও সন্তানের মধ্যে {A} ও {B} স্বাধীনতা ও সহমর্মিতার মাধ্যমে আরও কাছে আসে।',
      family_siblings: 'ভাই-বোন হিসেবে {A} ও {B} পুরোনো তুলনা ভুলে পরস্পরের পাশে দাঁড়ালে সম্পর্ক মজবুত হয়।',
      family_relatives: 'আত্মীয়দের মধ্যে {A} ও {B} সীমা ও সম্মান বজায় রাখলে শান্তি ও উষ্ণতা থাকে।',
    },
  },
  mr: {
    whatToCheck: 'तुम्हाला काय तपासायचे आहे?',
    step2Headings: {
      love: 'या नात्याबद्दल', marriage: 'या विवाहाबद्दल', work: 'या कामाच्या नात्याबद्दल', friendship: 'या मैत्रीबद्दल', family: 'या कौटुंबिक नात्याबद्दल',
    },
    personLabels: {
      love: ['पहिली व्यक्ती', 'दुसरी व्यक्ती'], marriage: ['वर (Groom)', 'वधू (Bride)'], work: ['पहिली व्यक्ती', 'दुसरी व्यक्ती'], friendship: ['तुम्ही', 'तुमचा मित्र'], family: ['तुम्ही', 'कुटुंब सदस्य'],
    },
    wordingNote: 'हे फक्त निकालाची भाषा बदलते — गुण बदलत नाहीत.',
    dimensionsTitle: '४ मुख्य पैलू',
    types: { love: 'प्रेम', marriage: 'विवाह', work: 'काम', friendship: 'मैत्री', family: 'कुटुंब' },
    statusLabels: {
      dating: 'डेटिंग / एकत्र', crush: 'क्रश', complicated: 'गुंतागुंतीचे', ex: 'एक्स (Ex)',
      planning: 'लग्नाचे नियोजन', married: 'विवाहित',
      cofounders: 'को-फाउंडर्स', boss_team: 'बॉस व टीम मेंबर', colleagues: 'सहकारी', client_vendor: 'क्लायंट व व्हेंडर',
      new: 'नवीन मित्र', close: 'जवळचे मित्र', drifting: 'अंतर वाढत आहे',
      parent_child: 'पालक व अपत्य', siblings: 'भावंडे', relatives: 'नातेवाईक',
    },
    dims: {
      emotional: { label: 'भावनिक बंध', hint: 'चंद्र' }, attraction: { label: 'आकर्षण / केमिस्ट्री', hint: 'शुक्र व मंगळ' }, communication: { label: 'संवाद', hint: 'बुध' }, values: { label: 'सामायिक मूल्ये', hint: 'गुरू' },
    },
    tiers: {
      high: { label: 'मजबूत नैसर्गिक जुळणी', description: 'बहुतांश गोष्टींमध्ये तुम्ही एकमेकांना सहज साथ देता.' },
      good: { label: 'चांगली जुळणी', description: 'बंध मजबूत आहे, फक्त १–२ गोष्टींत संयम ठेवा.' },
      mixed: { label: 'मिश्र संतुलन', description: 'जमेच्या बाजू आणि मतभेद जवळपास समप्रमाणात आहेत.' },
      low: { label: 'जाणीवपूर्वक प्रयत्न हवेत', description: 'स्वभावात मोठा फरक आहे — स्पष्ट संवाद खूप महत्त्वाचा आहे.' },
    },
    verdicts: {
      love_dating: 'नात्यात {A} आणि {B} तेव्हा छान चालतात जेव्हा प्रेम सातत्यपूर्ण राहते आणि छोटे गैरसमज लगेच मिटवले जातात.',
      love_crush: '{A} आणि {B} मध्ये स्पष्ट आकर्षण आहे. सुरुवातीला संवाद हलका ठेवा आणि शब्द व कृती जुळतात का पहा.',
      love_complicated: '{A} आणि {B} मध्ये ओढ आणि वेळेचा गोंधळ आहे. शांततेचा अर्थ लावण्यापेक्षा स्पष्ट बोला.',
      love_ex: 'एक्स नात्यात {A} आणि {B} जुन्या सवयी पुन्हा आणू शकतात. खरंच बदल झाला आहे का, की फक्त आठवणी बोलत आहेत ते तपासा.',
      marriage_planning: 'लग्नापूर्वी {A} आणि {B} यांनी दिनचर्या, कौटुंबिक अपेक्षा आणि आर्थिक बाबींवर स्पष्ट चर्चा करणे उत्तम ठरेल.',
      marriage_married: 'विवाहित जीवनात {A} आणि {B} एकत्र वेळ घालवून, जबाबदाऱ्या वाटून व कौतुक करून नाते घट्ट ठेवतात.',
      work_cofounders: 'को-फाउंडर म्हणून {A} आणि {B} स्पष्ट भूमिका आणि अहंरहित संवादाने वेगाने प्रगती करतात.',
      work_boss_team: 'बॉस व टीम मेंबर म्हणून {A} आणि {B} स्पष्ट उद्दिष्टे आणि शांत फीडबॅकने उत्तम कार्य करतात.',
      work_colleagues: 'सहकारी म्हणून {A} आणि {B} स्पष्ट समन्वय आणि वेळेवर अद्यतनांमुळे यशस्वी होतात.',
      work_client_vendor: 'क्लायंट व व्हेंडर म्हणून {A} आणि {B} लेखी अटी व पारदर्शक देवाणघेवाणीमुळे तणावमुक्त काम करतात.',
      friendship_new: 'नवीन मित्र म्हणून {A} आणि {B} मोकळ्या गप्पा आणि समान उत्साहाने जवळ येतात.',
      friendship_close: 'जवळचे मित्र म्हणून {A} आणि {B} प्रामाणिकपणा आणि मर्यादा जपून नाते टिकवतात.',
      friendship_drifting: 'अंतर वाढत असताना {A} आणि {B} फक्त वेगळ्या टप्प्यावर असू शकतात. एका मनापासूनच्या संदेशाने स्पष्टता येईल.',
      family_parent_child: 'पालक व अपत्यामध्ये {A} आणि {B} स्वातंत्र्य व समजून घेण्यातून अधिक जोडले जातात.',
      family_siblings: 'भावंडे म्हणून {A} आणि {B} जुनी तुलना सोडून एकमेकांचे आधारस्तंभ बनतात.',
      family_relatives: 'नातेवाईकांमध्ये {A} आणि {B} वैयक्तिक मर्यादा जपून सलोखा ठेवतात.',
    },
  },
  ta: {
    whatToCheck: 'நீங்கள் எதைச் சரிபார்க்க விரும்புகிறீர்கள்?',
    step2Headings: {
      love: 'இந்த உறவைப் பற்றி', marriage: 'இந்த திருமணத்தைப் பற்றி', work: 'இந்த பணி உறவைப் பற்றி', friendship: 'இந்த நட்பைப் பற்றி', family: 'இந்த குடும்ப உறவைப் பற்றி',
    },
    personLabels: {
      love: ['முதல் நபர்', 'இரண்டாம் நபர்'], marriage: ['மணமகன் (Groom)', 'மணமகள் (Bride)'], work: ['முதல் நபர்', 'இரண்டாம் நபர்'], friendship: ['நீங்கள்', 'உங்கள் நண்பர்'], family: ['நீங்கள்', 'குடும்ப உறுப்பினர்'],
    },
    wordingNote: 'இது முடிவின் வார்த்தைகளை மட்டுமே மாற்றும் — மதிப்பெண்ணை மாற்றாது.',
    dimensionsTitle: '4 முக்கிய பரிமாணங்கள்',
    types: { love: 'காதல்', marriage: 'திருமணம்', work: 'வேலை', friendship: 'நட்பு', family: 'குடும்பம்' },
    statusLabels: {
      dating: 'காதல் / ஒன்றாக', crush: 'க்ரஷ்', complicated: 'சிக்கலானது', ex: 'முன்னாள் (Ex)',
      planning: 'திருமணத் திட்டம்', married: 'திருமணமானவர்கள்',
      cofounders: 'இணை நிறுவனர்', boss_team: 'மேலதிகாரி & குழு', colleagues: 'சக ஊழியர்கள்', client_vendor: 'வாடிக்கையாளர் & விற்பனையாளர்',
      new: 'புதிய நண்பர்கள்', close: 'நெருங்கிய நண்பர்கள்', drifting: 'இடைவெளி',
      parent_child: 'பெற்றோர் & குழந்தை', siblings: 'உடன்பிறப்புகள்', relatives: 'உறவினர்கள்',
    },
    dims: {
      emotional: { label: 'உணர்ச்சிப் பிணைப்பு', hint: 'சந்திரன்' }, attraction: { label: 'ஈர்ப்பு / கெமிஸ்ட்ரி', hint: 'சுக்கிரன் & செவ்வாய்' }, communication: { label: 'தொடர்பு', hint: 'புதன்' }, values: { label: 'பகிரப்பட்ட மதிப்புகள்', hint: 'வியாழன்' },
    },
    tiers: {
      high: { label: 'வலுவான இயற்கை பொருத்தம்', description: 'பெரும்பாலான விஷயங்களில் நீங்கள் ஒருவரையொருவர் ஆதரிக்கிறீர்கள்.' },
      good: { label: 'நல்ல பொருத்தம்', description: 'நல்ல பிணைப்பு; 1–2 பகுதிகளில் பொறுமை உதவும்.' },
      mixed: { label: 'கலவையான சமநிலை', description: 'பலமும் உராய்வும் சம அளவில் உள்ளன.' },
      low: { label: 'கவனமான முயற்சி தேவை', description: 'முக்கிய வேறுபாடுகள் உள்ளன — வெளிப்படையான பேச்சு அவசியம்.' },
    },
    verdicts: {
      love_dating: 'காதலில் {A} மற்றும் {B} இருவரும் அன்பில் நிலைத்தன்மையும் சிறிய தவறான புரிதல்களை உடனே தீர்ப்பதும் இருந்தால் சிறப்பாகச் செயல்படுவார்கள்.',
      love_crush: '{A} மற்றும் {B} இடையே தெளிவான ஈர்ப்பு உள்ளது. தொடக்கத்தில் இலகுவாகப் பழகி வார்த்தையும் செயலும் பொருந்துகிறதா பாருங்கள்.',
      love_complicated: '{A} மற்றும் {B} இடையே ஈர்ப்பும் நேர வேறுபாடும் உள்ளன. விருப்பத்தை வெளிப்படையாகப் பேசுங்கள்.',
      love_ex: 'முன்னாள் உறவில் {A} மற்றும் {B} பழைய பழக்கங்களையே பிரதிபலிக்கலாம். உண்மையான மாற்றம் உள்ளதா எனக் கவனியுங்கள்.',
      marriage_planning: 'திருமணத்திற்கு முன் {A} மற்றும் {B} அன்றாட பழக்கம், குடும்ப எதிர்பார்ப்பு மற்றும் நிதித் திட்டமிடலைப் பகிர்ந்து பேசுவது நல்லது.',
      marriage_married: 'திருமண வாழ்வில் {A} மற்றும் {B} இணைந்து நேரம் செலவிட்டு, பொறுப்புகளைப் பகிர்வதால் பிணைப்பு வலுப்பெறும்.',
      work_cofounders: 'இணை நிறுவனர்களாக {A} மற்றும் {B} தெளிவான பொறுப்பு மற்றும் திறந்த விவாதத்தால் வேகமாக வளர்வார்கள்.',
      work_boss_team: 'மேலதிகாரி மற்றும் குழு உறுப்பினராக {A} மற்றும் {B} தெளிவான இலக்கும் அமைதியான கருத்துப் பரிமாற்றமும் இருந்தால் சிறப்பார்கள்.',
      work_colleagues: 'சக ஊழியர்களாக {A} மற்றும் {B} சரியான காலக்கெடுவும் நேரடிப் பகிர்வும் மூலம் எளிதாக இணைவார்கள்.',
      work_client_vendor: 'வாடிக்கையாளர் மற்றும் விற்பனையாளராக {A} மற்றும் {B} எழுத்துப்பூர்வ ஒப்பந்தமும் வெளிப்படைத்தன்மையும் மூலம் சிறப்பாகச் செயல்படுவார்கள்.',
      friendship_new: 'புதிய நண்பர்களாக {A} மற்றும் {B} எளிமையான சந்திப்புகளின் மூலம் இயல்பாக இணைவார்கள்.',
      friendship_close: 'நெருங்கிய நண்பர்களாக {A} மற்றும் {B} நேர்மையும் மரியாதையும் மூலம் நீடிப்பார்கள்.',
      friendship_drifting: 'இடைவெளி ஏற்படும்போது {A} மற்றும் {B} வெவ்வேறு கட்டங்களில் இருக்கலாம்; ஒரு நேர்மையான நலம் விசாரிப்பு தெளிவு தரும்.',
      family_parent_child: 'பெற்றோர் மற்றும் குழந்தைக்கு இடையே {A} மற்றும் {B} சுதந்திரத்தையும் அன்பையும் சமநிலைப்படுத்தினால் நெருக்கம் கூடும்.',
      family_siblings: 'உடன்பிறப்புகளாக {A} மற்றும் {B} ஒப்பீடுகளைக் கடந்து ஒருவருக்கொருவர் ஆதரவாக இருப்பார்கள்.',
      family_relatives: 'உறவினர்களாக {A} மற்றும் {B} எல்லைகளை மதித்தால் இணக்கம் நிலைக்கும்.',
    },
  },
  gu: {
    whatToCheck: 'તમે શું તપાસવા માંગો છો?',
    step2Headings: {
      love: 'આ સંબંધ વિશે', marriage: 'આ લગ્ન વિશે', work: 'આ કામના સંબંધ વિશે', friendship: 'આ મિત્રતા વિશે', family: 'આ પારિવારિક સંબંધ વિશે',
    },
    personLabels: {
      love: ['પ્રથમ વ્યક્તિ', 'બીજી વ્યક્તિ'], marriage: ['વર (Groom)', 'કન્યા (Bride)'], work: ['પ્રથમ વ્યક્તિ', 'બીજી વ્યક્તિ'], friendship: ['તમે', 'તમારો મિત્ર'], family: ['તમે', 'પરિવારના સભ્ય'],
    },
    wordingNote: 'આ ફક્ત પરિણામની ભાષા બદલે છે — સ્કોર બદલાતો નથી.',
    dimensionsTitle: '4 મુખ્ય પાસાં',
    types: { love: 'પ્રેમ', marriage: 'લગ્ન', work: 'કામ', friendship: 'મિત્રતા', family: 'પરિવાર' },
    statusLabels: {
      dating: 'ડેટિંગ / સાથે', crush: 'ક્રશ', complicated: 'ગૂંચવાયેલું', ex: 'એક્સ (Ex)',
      planning: 'લગ્નની તૈયારી', married: 'પરિણીત',
      cofounders: 'કો-ફાઉન્ડર્સ', boss_team: 'બોસ અને ટીમ', colleagues: 'સહકર્મીઓ', client_vendor: 'ક્લાયન્ટ અને વેન્ડર',
      new: 'નવા મિત્રો', close: 'નજીકના મિત્રો', drifting: 'અંતર વધી રહ્યું છે',
      parent_child: 'માતા-પિતા અને સંતાન', siblings: 'ભાઈ-બહેન', relatives: 'સગા-સંબંધી',
    },
    dims: {
      emotional: { label: 'ભાવનાત્મક જોડાણ', hint: 'ચંદ્ર' }, attraction: { label: 'આકર્ષણ / કેમિસ્ટ્રી', hint: 'શુક્ર અને મંગળ' }, communication: { label: 'સંવાદ', hint: 'બુધ' }, values: { label: 'સહિયારા મૂલ્યો', hint: 'ગુરુ' },
    },
    tiers: {
      high: { label: 'મજબૂત કુદરતી મેળ', description: 'મોટાભાગના પાસાંઓમાં તમારી ઊર્જા એકબીજાને ટેકો આપે છે.' },
      good: { label: 'સારો મેળ', description: 'સારું જોડાણ છે, ફક્ત 1–2 બાબતોમાં ધીરજ રાખો.' },
      mixed: { label: 'મિશ્ર સંતુલન', description: 'મજબૂતાઈ અને ઘર્ષણ લગભગ સમાન પ્રમાણમાં છે.' },
      low: { label: 'સભાન પ્રયાસ જરૂરી', description: 'સ્વભાવમાં મોટો તફાવત છે — સ્પષ્ટ સંવાદ સૌથી જરૂરી છે.' },
    },
    verdicts: {
      love_dating: 'પ્રેમમાં {A} અને {B} ત્યારે શ્રેષ્ઠ રહે છે જ્યારે લાગણીમાં સાતત્ય રહે અને નાની ગેરસમજ તરત ઉકેલાય.',
      love_crush: '{A} અને {B} વચ્ચે સ્પષ્ટ આકર્ષણ છે. શરૂઆત હળવી રાખો અને શબ્દો-વર્તનનો મેળ જુઓ.',
      love_complicated: '{A} અને {B} વચ્ચે ખેંચાણ અને સમયની ગૂંચવણ છે. મૌનનું અનુમાન લગાવવાને બદલે સીધું કહો.',
      love_ex: 'એક્સ સંબંધમાં {A} અને {B} જૂની ટેવો ફરી દોહરાવી શકે છે. જુઓ કે ખરેખર ફેરફાર થયો છે કે ફક્ત યાદો ખેંચે છે.',
      marriage_planning: 'લગ્ન પહેલા {A} અને {B} માટે દિનચર્યા, પરિવારની અપેક્ષાઓ અને આર્થિક આયોજન પર સ્પષ્ટ વાત કરવી જરૂરી છે.',
      marriage_married: 'લગ્નજીવનમાં {A} અને {B} સાથે સમય પસાર કરીને અને જવાબદારી વહેંચીને સંબંધ મજબૂત રાખે છે.',
      work_cofounders: 'કો-ફાઉન્ડર તરીકે {A} અને {B} સ્પષ્ટ જવાબદારી અને અહં વગરની ચર્ચાથી ઝડપથી આગળ વધે છે.',
      work_boss_team: 'બોસ અને ટીમ તરીકે {A} અને {B} સ્પષ્ટ પ્રાથમિકતાઓ અને શાંત ફીડબેકથી ઉત્તમ કામ કરે છે.',
      work_colleagues: 'સહકર્મીઓ તરીકે {A} અને {B} સ્પષ્ટ સમયમર્યાદા અને સમયસર માહિતીથી સરળતાથી કામ કરે છે.',
      work_client_vendor: 'ક્લાયન્ટ અને વેન્ડર તરીકે {A} અને {B} લેખિત સ્કોપ અને પારદર્શિતાથી સુગમ કામ કરે છે.',
      friendship_new: 'નવા મિત્રો તરીકે {A} અને {B} હળવી મુલાકાતો અને સમાન ઉત્સાહથી નજીક આવે છે.',
      friendship_close: 'નજીકના મિત્રો તરીકે {A} અને {B} પ્રામાણિકતા અને સીમાઓના આદરથી મજબૂત રહે છે.',
      friendship_drifting: 'અંતર વધતું હોય ત્યારે {A} અને {B} અલગ તબક્કામાં હોઈ શકે. એક સાચો સંદેશ આગળનો રસ્તો સ્પષ્ટ કરશે.',
      family_parent_child: 'માતા-પિતા અને સંતાન વચ્ચે {A} અને {B} સ્વતંત્રતા અને સમજણથી વધુ નજીક આવે છે.',
      family_siblings: 'ભાઈ-બહેન તરીકે {A} અને {B} જૂની તુલના છોડીને એકબીજાના સાથી બને છે.',
      family_relatives: 'સગા-સંબંધીઓમાં {A} અને {B} સીમાઓ અને આદરથી મીઠાશ જાળવે છે.',
    },
  },
};

const MAX_REALISTIC_DIM = 94;
const MIN_REALISTIC_DIM = 20;

function clampDim(n: number): number {
  return Math.min(MAX_REALISTIC_DIM, Math.max(MIN_REALISTIC_DIM, Math.round(n)));
}

// Exact classical Brihat Parashara Hora Shastra (Ch. 3, vv. 55-57) Naisargika Maitri
// (natural planetary friendship) table: +1 = Friend (Mitra), 0 = Neutral (Sama), -1 = Enemy (Shatru),
// +2 = Own Planet (same ruler). Standard Jyotish node correspondences: Rahu ≈ Saturn, Ketu ≈ Mars.
type CorePlanet = 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn';
type PlanetKey = CorePlanet | 'rahu' | 'ketu';

const BPHS_PLANET_NAME: Record<PlanetKey, string> = {
  sun: 'Sun',
  moon: 'Moon',
  mars: 'Mars',
  mercury: 'Mercury',
  jupiter: 'Jupiter',
  venus: 'Venus',
  saturn: 'Saturn',
  rahu: 'Rahu',
  ketu: 'Ketu',
};

const BPHS_MAITRI: Record<CorePlanet, Record<CorePlanet, number>> = {
  sun:     { sun: 2, moon: 1, mars: 1, mercury: 0, jupiter: 1, venus: -1, saturn: -1 },
  moon:    { sun: 1, moon: 2, mars: 0, mercury: 1, jupiter: 0, venus: 0,  saturn: 0  },
  mars:    { sun: 1, moon: 1, mars: 2, mercury: -1, jupiter: 1, venus: 0, saturn: 0  },
  mercury: { sun: 1, moon: -1, mars: 0, mercury: 2, jupiter: 0, venus: 1, saturn: 0  },
  jupiter: { sun: 1, moon: 1, mars: 1, mercury: -1, jupiter: 2, venus: -1, saturn: 0 },
  venus:   { sun: -1, moon: -1, mars: 0, mercury: 1, jupiter: 0, venus: 2, saturn: 1 },
  saturn:  { sun: -1, moon: -1, mars: -1, mercury: 1, jupiter: 0, venus: 1, saturn: 2 },
};

function toCorePlanet(p: PlanetKey): CorePlanet {
  if (p === 'rahu') return 'saturn';
  if (p === 'ketu') return 'mars';
  return p;
}

function getBphsRelation(from: PlanetKey, target: CorePlanet): number {
  return BPHS_MAITRI[toCorePlanet(from)][target];
}

function getBphsLabel(score: number): string {
  if (score >= 2) return 'Own';
  if (score >= 1) return 'Friend';
  if (score <= -1) return 'Enemy';
  return 'Neutral';
}

const MULANK_TO_PLANET: Record<number, PlanetKey> = {
  1: 'sun',
  2: 'moon',
  3: 'jupiter',
  4: 'rahu',
  5: 'mercury',
  6: 'venus',
  7: 'ketu',
  8: 'saturn',
  9: 'mars',
};

function signRulerToPlanet(rulingPlanet: string): PlanetKey {
  const lower = rulingPlanet.toLowerCase();
  if (lower.includes('sun')) return 'sun';
  if (lower.includes('moon')) return 'moon';
  if (lower.includes('mars') || lower.includes('pluto')) return 'mars';
  if (lower.includes('mercury')) return 'mercury';
  if (lower.includes('jupiter') || lower.includes('neptune')) return 'jupiter';
  if (lower.includes('venus')) return 'venus';
  if (lower.includes('uranus')) return 'rahu';
  return 'saturn';
}

// Classical Western/Vedic element resonance per life domain:
// Water → Emotional, Fire → Chemistry, Air → Communication, Earth → Shared Values.
function elementDomainScore(elA: string, elB: string, domainEl: string): number {
  const matchA = elA === domainEl ? 1 : 0;
  const matchB = elB === domainEl ? 1 : 0;
  return matchA + matchB; // 0, 1, or 2
}

// Modality harmony bonus per domain:
// Fixed anchors values/loyalty, Cardinal drives chemistry/initiative, Mutable aids communication.
function modalityDomainScore(qA: string, qB: string, favored: string): number {
  const matchA = qA === favored ? 0.5 : 0;
  const matchB = qB === favored ? 0.5 : 0;
  return matchA + matchB; // 0, 0.5, or 1
}

function pairMaitriSum(pA: PlanetKey, pB: PlanetKey, target: CorePlanet): number {
  return getBphsRelation(pA, target) + getBphsRelation(pB, target);
}

function scoreFromAnalysis(
  baseScore: number,
  rawMaitri: number, // typical range [-2..+4]
  maxMaitri: number,
  relBias: number
): number {
  // Blend the pair's overall compatibility (60%) with the classical planetary analysis for THIS
  // dimension (40%). Pure deterministic math — zero random jitter, zero artificial nudging.
  const normalized = Math.max(0, Math.min(1, (rawMaitri + 2) / (maxMaitri + 2)));
  const analysisScore = 24 + normalized * 70; // maps [-2..max] -> [24..94]
  return clampDim(baseScore * 0.56 + analysisScore * 0.44 + relBias);
}

export function getRelationshipStrings(language: AppLanguage): ContextStrings {
  return I18N[language] ?? I18N.en;
}

export function getScoreTier(score: number, language: AppLanguage): ScoreTier {
  const s = I18N[language] ?? I18N.en;
  const tone: ScoreTier['tone'] =
    score >= 80 ? 'high' : score >= 60 ? 'good' : score >= 40 ? 'mixed' : 'low';
  return { tone, ...s.tiers[tone] };
}

export function getFourDimensions(
  baseScore: number,
  _pairSeed: string,
  relType: RelationshipType,
  language: AppLanguage,
  pairMeta?: DimensionPairMeta
): DimensionScore[] {
  const s = I18N[language] ?? I18N.en;

  const typeBias: Record<RelationshipType, readonly [number, number, number, number]> = {
    love: [1, 3, -1, -2],
    marriage: [2, -2, 0, 3],
    work: [-4, -5, 4, 3],
    friendship: [1, -3, 4, 1],
    family: [4, -5, 0, 3],
  };
  const [bE, bA, bC, bV] = typeBias[relType];

  let scores: [number, number, number, number];
  let basisList: [string, string, string, string];

  if (pairMeta?.mode === 'kundli' && pairMeta.kootas.length > 0) {
    // Directly from classical Ashtakoota 36-Guna Kootas, capped realistically inside 20-94%.
    const groupInfo = (keys: readonly string[]) => {
      let got = 0;
      let max = 0;
      const parts: string[] = [];
      for (const k of pairMeta.kootas) {
        if (keys.includes(k.key)) {
          got += k.score;
          max += k.max;
          parts.push(`${k.name} ${k.score}/${k.max}`);
        }
      }
      return { ratio: max > 0 ? got / max : 0.5, basis: parts.join(' + ') };
    };
    const em = groupInfo(['bhakoot', 'nadi']);
    const ch = groupInfo(['yoni', 'maitri']);
    const co = groupInfo(['vashya', 'tara']);
    const va = groupInfo(['varna', 'gana']);
    const toPct = (ratio: number) => clampDim(ratio * 94);
    scores = [toPct(em.ratio), toPct(ch.ratio), toPct(co.ratio), toPct(va.ratio)];
    basisList = [em.basis, ch.basis, co.basis, va.basis];
  } else if (pairMeta?.mode === 'mulank') {
    const pA = MULANK_TO_PLANET[pairMeta.mulankA] ?? 'sun';
    const pB = MULANK_TO_PLANET[pairMeta.mulankB] ?? 'moon';
    const nameA = BPHS_PLANET_NAME[pA];
    const nameB = BPHS_PLANET_NAME[pB];

    const emRaw = pairMaitriSum(pA, pB, 'moon');
    const chRaw =
      (pairMaitriSum(pA, pB, 'venus') + pairMaitriSum(pA, pB, 'mars')) / 2;
    const coRaw = pairMaitriSum(pA, pB, 'mercury');
    const vaRaw = pairMaitriSum(pA, pB, 'jupiter');

    scores = [
      scoreFromAnalysis(baseScore, emRaw, 4, bE),
      scoreFromAnalysis(baseScore, chRaw, 3, bA),
      scoreFromAnalysis(baseScore, coRaw, 4, bC),
      scoreFromAnalysis(baseScore, vaRaw, 4, bV),
    ];

    const fmtPair = (target: CorePlanet) =>
      `${nameA} (${getBphsLabel(getBphsRelation(pA, target))}) · ${nameB} (${getBphsLabel(getBphsRelation(pB, target))})`;
    const chRelA = Math.round((getBphsRelation(pA, 'venus') + getBphsRelation(pA, 'mars')) / 2);
    const chRelB = Math.round((getBphsRelation(pB, 'venus') + getBphsRelation(pB, 'mars')) / 2);
    basisList = [
      `BPHS → Moon: ${fmtPair('moon')}`,
      `BPHS → Venus/Mars: ${nameA} (${getBphsLabel(chRelA)}) · ${nameB} (${getBphsLabel(chRelB)})`,
      `BPHS → Mercury: ${fmtPair('mercury')}`,
      `BPHS → Jupiter: ${fmtPair('jupiter')}`,
    ];
  } else if (pairMeta?.mode === 'zodiac') {
    const sA = getZodiacSignById(pairMeta.signA);
    const sB = getZodiacSignById(pairMeta.signB);
    const pA = signRulerToPlanet(sA.rulingPlanet);
    const pB = signRulerToPlanet(sB.rulingPlanet);
    const nameA = BPHS_PLANET_NAME[pA];
    const nameB = BPHS_PLANET_NAME[pB];

    const emRaw =
      pairMaitriSum(pA, pB, 'moon') +
      elementDomainScore(sA.element, sB.element, 'Water') * 0.6 +
      modalityDomainScore(sA.quality, sB.quality, 'Fixed') * 0.3;
    const chRaw =
      (pairMaitriSum(pA, pB, 'venus') + pairMaitriSum(pA, pB, 'mars')) / 2 +
      elementDomainScore(sA.element, sB.element, 'Fire') * 0.6 +
      modalityDomainScore(sA.quality, sB.quality, 'Cardinal') * 0.3;
    const coRaw =
      pairMaitriSum(pA, pB, 'mercury') +
      elementDomainScore(sA.element, sB.element, 'Air') * 0.6 +
      modalityDomainScore(sA.quality, sB.quality, 'Mutable') * 0.3;
    const vaRaw =
      pairMaitriSum(pA, pB, 'jupiter') +
      elementDomainScore(sA.element, sB.element, 'Earth') * 0.6 +
      modalityDomainScore(sA.quality, sB.quality, 'Fixed') * 0.3;

    scores = [
      scoreFromAnalysis(baseScore, emRaw, 5, bE),
      scoreFromAnalysis(baseScore, chRaw, 4.5, bA),
      scoreFromAnalysis(baseScore, coRaw, 5, bC),
      scoreFromAnalysis(baseScore, vaRaw, 5, bV),
    ];

    const fmtPair = (target: CorePlanet) =>
      `${nameA} (${getBphsLabel(getBphsRelation(pA, target))}) · ${nameB} (${getBphsLabel(getBphsRelation(pB, target))})`;
    basisList = [
      `${sA.element}/${sB.element} · Moon: ${fmtPair('moon')}`,
      `${sA.element}/${sB.element} · Venus/Mars: ${nameA} & ${nameB}`,
      `${sA.element}/${sB.element} · Mercury: ${fmtPair('mercury')}`,
      `${sA.element}/${sB.element} · Jupiter: ${fmtPair('jupiter')}`,
    ];
  } else {
    // Purely relationship-context baseline when no pair metadata is supplied.
    scores = [
      clampDim(baseScore + bE),
      clampDim(baseScore + bA),
      clampDim(baseScore + bC),
      clampDim(baseScore + bV),
    ];
    basisList = [
      `${s.types[relType]} weighting`,
      `${s.types[relType]} weighting`,
      `${s.types[relType]} weighting`,
      `${s.types[relType]} weighting`,
    ];
  }

  return [
    {
      key: 'emotional',
      label: s.dims.emotional.label,
      planetHint: s.dims.emotional.hint,
      score: scores[0],
      basis: basisList[0],
    },
    {
      key: 'attraction',
      label: s.dims.attraction.label,
      planetHint: s.dims.attraction.hint,
      score: scores[1],
      basis: basisList[1],
    },
    {
      key: 'communication',
      label: s.dims.communication.label,
      planetHint: s.dims.communication.hint,
      score: scores[2],
      basis: basisList[2],
    },
    {
      key: 'values',
      label: s.dims.values.label,
      planetHint: s.dims.values.hint,
      score: scores[3],
      basis: basisList[3],
    },
  ];
}

export function getContextVerdict(params: {
  relType: RelationshipType;
  status: AnyRelationshipStatus;
  labelA: string;
  labelB: string;
  language: AppLanguage;
}): string {
  const s = I18N[params.language] ?? I18N.en;
  const key = `${params.relType}_${params.status}`;
  const template =
    s.verdicts[key] ??
    s.verdicts[`${params.relType}_${DEFAULT_STATUS_BY_TYPE[params.relType]}`] ??
    s.verdicts.love_dating;
  return template.replace('{A}', params.labelA).replace('{B}', params.labelB);
}
