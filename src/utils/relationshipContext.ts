import type { AppLanguage } from '../context/LanguageContext';

export type RelationshipType = 'love' | 'marriage' | 'friendship' | 'work' | 'family';
export type LoveStatus = 'dating' | 'crush' | 'complicated' | 'ex';

export interface DimensionScore {
  key: 'emotional' | 'attraction' | 'communication' | 'values';
  label: string;
  planetHint: string;
  score: number;
}

export interface ScoreTier {
  label: string;
  description: string;
  tone: 'high' | 'good' | 'mixed' | 'low';
}

export const RELATIONSHIP_TYPES: readonly { id: RelationshipType; emoji: string }[] = [
  { id: 'love', emoji: '💕' },
  { id: 'marriage', emoji: '💍' },
  { id: 'friendship', emoji: '🤝' },
  { id: 'work', emoji: '💼' },
  { id: 'family', emoji: '🏡' },
] as const;

export const LOVE_STATUSES: readonly { id: LoveStatus; emoji: string }[] = [
  { id: 'dating', emoji: '💞' },
  { id: 'crush', emoji: '✨' },
  { id: 'complicated', emoji: '🌀' },
  { id: 'ex', emoji: '🌙' },
] as const;

interface ContextStrings {
  whatToCheck: string;
  howConnected: string;
  wordingNote: string;
  dimensionsTitle: string;
  types: Record<RelationshipType, string>;
  statuses: Record<LoveStatus, string>;
  dims: Record<DimensionScore['key'], { label: string; hint: string }>;
  tiers: Record<ScoreTier['tone'], { label: string; description: string }>;
  verdicts: {
    love_dating: string;
    love_crush: string;
    love_complicated: string;
    love_ex: string;
    marriage: string;
    friendship: string;
    work: string;
    family: string;
  };
}

const I18N: Record<AppLanguage, ContextStrings> = {
  en: {
    whatToCheck: 'What would you like to check?',
    howConnected: 'How are you two connected?',
    wordingNote: 'Sets the wording of your result — never changes your score.',
    dimensionsTitle: '4 Core Dimensions',
    types: {
      love: 'Love',
      marriage: 'Marriage',
      friendship: 'Friendship',
      work: 'Work',
      family: 'Family',
    },
    statuses: {
      dating: 'Dating / together',
      crush: 'Crush',
      complicated: 'It’s complicated',
      ex: 'Ex',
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
        'There is clear spark between {A} and {B}. Keep the early vibe light, ask curious questions, and watch how actions match words.',
      love_complicated:
        'Between {A} and {B}, strong pull meets mixed timing. Name what you actually want out loud before reading into silent pauses.',
      love_ex:
        'With an ex dynamic, {A} and {B} still mirror familiar patterns. Notice whether real habits changed—or if nostalgia is doing the talking.',
      marriage:
        'For marriage & long-term partnership, {A} and {B} thrive on shared routines, aligned finances, and steady 7th-house commitment during stressful months.',
      friendship:
        'As friends, {A} and {B} stay strongest when honesty is easy, expectations stay low-pressure, and you celebrate each other’s wins.',
      work:
        'At work, {A} and {B} work best with clear ownership, written deadlines, and giving blunt feedback calmly instead of mid-rush.',
      family:
        'In family life, {A} and {B} stay peaceful by respecting personal space, honoring different routines, and speaking gently around sensitive topics.',
    },
  },
  hi: {
    whatToCheck: 'आप क्या जांचना चाहते हैं?',
    howConnected: 'आप दोनों कैसे जुड़े हैं?',
    wordingNote: 'यह केवल परिणाम की भाषा बदलता है — स्कोर नहीं बदलता।',
    dimensionsTitle: '4 मुख्य आयाम',
    types: {
      love: 'प्रेम',
      marriage: 'विवाह',
      friendship: 'दोस्ती',
      work: 'कार्य',
      family: 'परिवार',
    },
    statuses: {
      dating: 'डेटिंग / साथ हैं',
      crush: 'क्रश',
      complicated: 'उलझा रिश्ता',
      ex: 'एक्स (Ex)',
    },
    dims: {
      emotional: { label: 'भावनात्मक जुड़ाव', hint: 'चंद्र' },
      attraction: { label: 'आकर्षण / केमिस्ट्री', hint: 'शुक्र व मंगल' },
      communication: { label: 'संवाद', hint: 'बुध' },
      values: { label: 'साझा मूल्य', hint: 'गुरु' },
    },
    tiers: {
      high: {
        label: 'मज़बूत स्वाभाविक मेल',
        description: 'अधिकांश पहलुओं में आपकी ऊर्जा एक-दूसरे का साथ देती है।',
      },
      good: {
        label: 'अच्छा मेल',
        description: 'बेहतर जुड़ाव है, बस 1–2 बातों में धैर्य रखें।',
      },
      mixed: {
        label: 'मिला-जुला संतुलन',
        description: 'मज़बूती और टकराव लगभग बराबर स्तर पर हैं।',
      },
      low: {
        label: 'सचेत प्रयास ज़रूरी',
        description: 'स्वभाव में बड़े अंतर हैं — स्पष्ट संवाद सबसे ज़रूरी है।',
      },
    },
    verdicts: {
      love_dating:
        'रिश्ते में {A} और {B} तब सबसे अच्छा चलते हैं जब प्यार में निरंतरता रहे और छोटी ग़लतफ़हमियां तुरंत सुलझा ली जाएं।',
      love_crush:
        '{A} और {B} के बीच अच्छी चिंगारी है। शुरुआत में बातचीत हल्की रखें और देखें कि शब्द और कर्म कितने मिलते हैं।',
      love_complicated:
        '{A} और {B} के बीच गहरा खिंचाव और असमान टाइमिंग है। खामोशी का अंदाज़ा लगाने के बजाय सीधे बताएं कि आप क्या चाहते हैं।',
      love_ex:
        'एक्स के रूप में {A} और {B} पुराने पैटर्न दोहराते हैं। परखें कि सच में आदतें बदली हैं या सिर्फ पुरानी यादें खींच रही हैं।',
      marriage:
        'विवाह और लंबे रिश्ते में {A} और {B} साझा दिनचर्या, स्पष्ट आर्थिक सोच और कठिन समय में स्थिर साथ से मज़बूत होते हैं।',
      friendship:
        'दोस्ती में {A} और {B} तब बेहतरीन रहते हैं जब सच्चाई सहज हो, दबाव कम हो और दोनों एक-दूसरे की तरक्की मनाएं।',
      work:
        'काम में {A} और {B} स्पष्ट ज़िम्मेदारी, लिखित डेडलाइन और शांत फीडबैक से सबसे बढ़िया परिणाम देते हैं।',
      family:
        'परिवार में {A} और {B} निजी स्पेस, अलग आदतों का सम्मान और संवेदनशील विषयों पर नम्र बातचीत से शांत रहते हैं।',
    },
  },
  bn: {
    whatToCheck: 'আপনি কী যাচাই করতে চান?',
    howConnected: 'আপনাদের সম্পর্কটা কেমন?',
    wordingNote: 'এটি শুধু ফলাফলের ভাষা বদলায় — স্কোর বদলায় না।',
    dimensionsTitle: '৪টি মূল দিক',
    types: {
      love: 'প্রেম',
      marriage: 'বিবাহ',
      friendship: 'বন্ধুত্ব',
      work: 'কাজ',
      family: 'পরিবার',
    },
    statuses: {
      dating: 'ডেটিং / একসাথে',
      crush: 'ক্রাশ',
      complicated: 'জটিল সম্পর্ক',
      ex: 'প্রাক্তন (Ex)',
    },
    dims: {
      emotional: { label: 'আবেগিক সংযোগ', hint: 'চন্দ্র' },
      attraction: { label: 'আকর্ষণ / কেমিস্ট্রি', hint: 'শুক্র ও মঙ্গল' },
      communication: { label: 'যোগাযোগ', hint: 'বুধ' },
      values: { label: 'মূল্যবোধের মিল', hint: 'বৃহস্পতি' },
    },
    tiers: {
      high: {
        label: 'দারুণ স্বাভাবিক মিল',
        description: 'বেশিরভাগ ক্ষেত্রেই আপনারা পরস্পরকে সহজভাবে সমর্থন করেন।',
      },
      good: {
        label: 'ভালো মিল',
        description: 'মজবুত বন্ধন, শুধু ১–২টি বিষয়ে একটু ধৈর্য দরকার।',
      },
      mixed: {
        label: 'মিশ্র ভারসাম্য',
        description: 'শক্তি ও মতপার্থক্য প্রায় সমান পরিমাণে রয়েছে।',
      },
      low: {
        label: 'সচেতন প্রচেষ্টা দরকার',
        description: 'দৃষ্টিভঙ্গিতে পার্থক্য বেশি — স্পষ্ট কথাবার্তাই সবচেয়ে জরুরি।',
      },
    },
    verdicts: {
      love_dating:
        'সম্পর্কে {A} ও {B} সবচেয়ে ভালো থাকে যখন ভালোবাসা ধারাবাহিক হয় এবং ছোট ভুল বোঝাবুঝি দ্রুত মিটিয়ে নেওয়া হয়।',
      love_crush:
        '{A} ও {B}-এর মধ্যে স্পষ্ট আকর্ষণ আছে। শুরুতে সম্পর্কটা হালকা রাখুন এবং দেখুন কথা ও কাজ কতটা মেলে।',
      love_complicated:
        '{A} ও {B}-এর মধ্যে টান ও সময়ের অসামঞ্জস্য রয়েছে। নীরবতার অর্থ অনুমান না করে নিজের চাওয়া স্পষ্ট বলুন।',
      love_ex:
        'প্রাক্তন সম্পর্কের ক্ষেত্রে {A} ও {B} পুরোনো অভ্যাসেই ফিরে যেতে পারে। দেখুন সত্যিই কিছু বদলেছে কি না, নাকি শুধু স্মৃতি টানছে।',
      marriage:
        'বিবাহ ও দীর্ঘমেয়াদী সম্পর্কে {A} ও {B} যৌথ রুটিন, স্পষ্ট আর্থিক পরিকল্পনা এবং কঠিন সময়ে স্থির অঙ্গীকারে মজবুত হয়।',
      friendship:
        'বন্ধুত্বে {A} ও {B} সবচেয়ে ভালো চলে যখন সততা সহজ থাকে এবং পরস্পরের সাফল্য আনন্দের সাথে উদযাপন করা হয়।',
      work:
        'কাজের ক্ষেত্রে {A} ও {B} স্পষ্ট দায়িত্ব, সময়সীমা এবং শান্ত মতামতের মাধ্যমে সেরা ফল পায়।',
      family:
        'পরিবারে {A} ও {B} ব্যক্তিগত সীমা সম্মান করা ও সংবেদনশীল বিষয়ে নরমভাবে কথা বললে শান্তি বজায় থাকে।',
    },
  },
  mr: {
    whatToCheck: 'तुम्हाला काय तपासायचे आहे?',
    howConnected: 'तुम्ही दोघे कसे जोडलेले आहात?',
    wordingNote: 'हे फक्त निकालाची भाषा बदलते — गुण बदलत नाहीत.',
    dimensionsTitle: '४ मुख्य पैलू',
    types: {
      love: 'प्रेम',
      marriage: 'विवाह',
      friendship: 'मैत्री',
      work: 'काम',
      family: 'कुटुंब',
    },
    statuses: {
      dating: 'डेटिंग / एकत्र',
      crush: 'क्रश',
      complicated: 'गुंतागुंतीचे',
      ex: 'एक्स (Ex)',
    },
    dims: {
      emotional: { label: 'भावनिक बंध', hint: 'चंद्र' },
      attraction: { label: 'आकर्षण / केमिस्ट्री', hint: 'शुक्र व मंगळ' },
      communication: { label: 'संवाद', hint: 'बुध' },
      values: { label: 'सामायिक मूल्ये', hint: 'गुरू' },
    },
    tiers: {
      high: {
        label: 'मजबूत नैसर्गिक जुळणी',
        description: 'बहुतांश गोष्टींमध्ये तुम्ही एकमेकांना सहज साथ देता.',
      },
      good: {
        label: 'चांगली जुळणी',
        description: 'बंध मजबूत आहे, फक्त १–२ गोष्टींत संयम ठेवा.',
      },
      mixed: {
        label: 'मिश्र संतुलन',
        description: 'जमेच्या बाजू आणि मतभेद जवळपास समप्रमाणात आहेत.',
      },
      low: {
        label: 'जाणीवपूर्वक प्रयत्न हवेत',
        description: 'स्वभावात मोठा फरक आहे — स्पष्ट संवाद खूप महत्त्वाचा आहे.',
      },
    },
    verdicts: {
      love_dating:
        'नात्यात {A} आणि {B} तेव्हा छान चालतात जेव्हा प्रेम सातत्यपूर्ण राहते आणि छोटे गैरसमज लगेच मिटवले जातात.',
      love_crush:
        '{A} आणि {B} मध्ये स्पष्ट आकर्षण आहे. सुरुवातीला संवाद हलका ठेवा आणि शब्द व कृती जुळतात का पहा.',
      love_complicated:
        '{A} आणि {B} मध्ये ओढ आणि वेळेचा गोंधळ आहे. शांततेचा अर्थ लावण्यापेक्षा स्पष्ट बोला.',
      love_ex:
        'एक्स नात्यात {A} आणि {B} जुन्या सवयी पुन्हा आणू शकतात. खरंच बदल झाला आहे का, की फक्त आठवणी बोलत आहेत ते तपासा.',
      marriage:
        'विवाह आणि दीर्घकालीन नात्यात {A} आणि {B} सामायिक दिनचर्या, आर्थिक ताळमेळ आणि कठीण काळात स्थिर साथीतून खुलतात.',
      friendship:
        'मैत्रीत {A} आणि {B} तेव्हा टिकतात जेव्हा मोकळेपणा असतो आणि दोघे एकमेकांच्या प्रगतीचा आनंद मानतात.',
      work:
        'कामात {A} आणि {B} स्पष्ट जबाबदारी, मुदत आणि शांत फीडबॅकने उत्तम परिणाम देतात.',
      family:
        'कुटुंबात {A} आणि {B} वैयक्तिक मर्यादा जपून व संवेदनशील विषयांवर हळुवार बोलून शांतता ठेवतात.',
    },
  },
  ta: {
    whatToCheck: 'நீங்கள் எதைச் சரிபார்க்க விரும்புகிறீர்கள்?',
    howConnected: 'நீங்கள் இருவரும் எப்படி இணைந்துள்ளீர்கள்?',
    wordingNote: 'இது முடிவின் வார்த்தைகளை மட்டுமே மாற்றும் — மதிப்பெண்ணை மாற்றாது.',
    dimensionsTitle: '4 முக்கிய பரிமாணங்கள்',
    types: {
      love: 'காதல்',
      marriage: 'திருமணம்',
      friendship: 'நட்பு',
      work: 'வேலை',
      family: 'குடும்பம்',
    },
    statuses: {
      dating: 'காதல் / ஒன்றாக',
      crush: 'க்ரஷ்',
      complicated: 'சிக்கலானது',
      ex: 'முன்னாள் (Ex)',
    },
    dims: {
      emotional: { label: 'உணர்ச்சிப் பிணைப்பு', hint: 'சந்திரன்' },
      attraction: { label: 'ஈர்ப்பு / கெமிஸ்ட்ரி', hint: 'சுக்கிரன் & செவ்வாய்' },
      communication: { label: 'தொடர்பு', hint: 'புதன்' },
      values: { label: 'பகிரப்பட்ட மதிப்புகள்', hint: 'வியாழன்' },
    },
    tiers: {
      high: {
        label: 'வலுவான இயற்கை பொருத்தம்',
        description: 'பெரும்பாலான விஷயங்களில் நீங்கள் ஒருவரையொருவர் ஆதரிக்கிறீர்கள்.',
      },
      good: {
        label: 'நல்ல பொருத்தம்',
        description: 'நல்ல பிணைப்பு; 1–2 பகுதிகளில் பொறுமை உதவும்.',
      },
      mixed: {
        label: 'கலவையான சமநிலை',
        description: 'பலமும் உராய்வும் சம அளவில் உள்ளன.',
      },
      low: {
        label: 'கவனமான முயற்சி தேவை',
        description: 'முக்கிய வேறுபாடுகள் உள்ளன — வெளிப்படையான பேச்சு அவசியம்.',
      },
    },
    verdicts: {
      love_dating:
        'காதலில் {A} மற்றும் {B} இருவரும் அன்பில் நிலைத்தன்மையும் சிறிய தவறான புரிதல்களை உடனே தீர்ப்பதும் இருந்தால் சிறப்பாகச் செயல்படுவார்கள்.',
      love_crush:
        '{A} மற்றும் {B} இடையே தெளிவான ஈர்ப்பு உள்ளது. தொடக்கத்தில் இலகுவாகப் பழகி, வார்த்தையும் செயலும் பொருந்துகிறதா எனக் கவனியுங்கள்.',
      love_complicated:
        '{A} மற்றும் {B} இடையே ஈர்ப்பும் நேர வேறுபாடும் உள்ளன. மௌனத்தை ஊகிப்பதை விட விருப்பத்தை வெளிப்படையாகப் பேசுங்கள்.',
      love_ex:
        'முன்னாள் உறவில் {A} மற்றும் {B} பழைய பழக்கங்களையே பிரதிபலிக்கலாம். உண்மையான மாற்றம் உள்ளதா அல்லது நினைவுகள் மட்டுமே பேசுகின்றனவா எனப் பாருங்கள்.',
      marriage:
        'திருமணம் மற்றும் நீண்டகால உறவில் {A} மற்றும் {B} பகிரப்பட்ட பழக்கவழக்கம், தெளிவான நிதி திட்டமிடல் மற்றும் உறுதியான துணையால் வலுப்பெறுவார்கள்.',
      friendship:
        'நட்பில் {A} மற்றும் {B} நேர்மை, குறைந்த அழுத்தம் மற்றும் ஒருவரின் வெற்றியை மற்றவர் கொண்டாடும் போது சிறப்பாக இருப்பார்கள்.',
      work:
        'வேலையில் {A} மற்றும் {B} தெளிவான பொறுப்பு, காலக்கெடு மற்றும் அமைதியான கருத்துப் பரிமாற்றத்தால் சிறந்த முடிவுகளைப் பெறுவார்கள்.',
      family:
        'குடும்பத்தில் {A} மற்றும் {B} தனிப்பட்ட இடத்தை மதித்தும் மென்மையாகப் பேசியும் அமைதியைப் பேணலாம்.',
    },
  },
  gu: {
    whatToCheck: 'તમે શું તપાસવા માંગો છો?',
    howConnected: 'તમે બંને કેવી રીતે જોડાયેલા છો?',
    wordingNote: 'આ ફક્ત પરિણામની ભાષા બદલે છે — સ્કોર બદલાતો નથી.',
    dimensionsTitle: '4 મુખ્ય પાસાં',
    types: {
      love: 'પ્રેમ',
      marriage: 'લગ્ન',
      friendship: 'મિત્રતા',
      work: 'કામ',
      family: 'પરિવાર',
    },
    statuses: {
      dating: 'ડેટિંગ / સાથે',
      crush: 'ક્રશ',
      complicated: 'ગૂંચવાયેલું',
      ex: 'એક્સ (Ex)',
    },
    dims: {
      emotional: { label: 'ભાવનાત્મક જોડાણ', hint: 'ચંદ્ર' },
      attraction: { label: 'આકર્ષણ / કેમિસ્ટ્રી', hint: 'શુક્ર અને મંગળ' },
      communication: { label: 'સંવાદ', hint: 'બુધ' },
      values: { label: 'સહિયારા મૂલ્યો', hint: 'ગુરુ' },
    },
    tiers: {
      high: {
        label: 'મજબૂત કુદરતી મેળ',
        description: 'મોટાભાગના પાસાંઓમાં તમારી ઊર્જા એકબીજાને ટેકો આપે છે.',
      },
      good: {
        label: 'સારો મેળ',
        description: 'સારું જોડાણ છે, ફક્ત 1–2 બાબતોમાં ધીરજ રાખો.',
      },
      mixed: {
        label: 'મિશ્ર સંતુલન',
        description: 'મજબૂતાઈ અને ઘર્ષણ લગભગ સમાન પ્રમાણમાં છે.',
      },
      low: {
        label: 'સભાન પ્રયાસ જરૂરી',
        description: 'સ્વભાવમાં મોટો તફાવત છે — સ્પષ્ટ સંવાદ સૌથી જરૂરી છે.',
      },
    },
    verdicts: {
      love_dating:
        'પ્રેમમાં {A} અને {B} ત્યારે શ્રેષ્ઠ રહે છે જ્યારે લાગણીમાં સાતત્ય રહે અને નાની ગેરસમજ તરત ઉકેલાય.',
      love_crush:
        '{A} અને {B} વચ્ચે સ્પષ્ટ આકર્ષણ છે. શરૂઆતમાં વાતચીત હળવી રાખો અને શબ્દો-વર્તનનો મેળ જુઓ.',
      love_complicated:
        '{A} અને {B} વચ્ચે ખેંચાણ અને સમયની ગૂંચવણ છે. મૌનનું અનુમાન લગાવવાને બદલે સીધું કહો કે તમે શું ઇચ્છો છો.',
      love_ex:
        'એક્સ સંબંધમાં {A} અને {B} જૂની ટેવો ફરી દોહરાવી શકે છે. જુઓ કે ખરેખર ફેરફાર થયો છે કે ફક્ત યાદો ખેંચી રહી છે.',
      marriage:
        'લગ્ન અને લાંબા સંબંધમાં {A} અને {B} સહિયારી દિનચર્યા, સ્પષ્ટ આર્થિક આયોજન અને મુશ્કેલ સમયમાં સ્થિર સાથથી મજબૂત થાય છે.',
      friendship:
        'મિત્રતામાં {A} અને {B} ત્યારે ખુશ રહે છે જ્યારે પ્રામાણિકતા સહજ હોય અને બંને એકબીજાની સફળતા ઉજવે.',
      work:
        'કામમાં {A} અને {B} સ્પષ્ટ જવાબદારી, ડેડલાઇન અને શાંત ફીડબેકથી ઉત્તમ પરિણામ આપે છે.',
      family:
        'પરિવારમાં {A} અને {B} અંગત જગ્યાનો આદર અને સંવેદનશીલ વિષયો પર નમ્ર વાતચીતથી શાંતિ જાળવે છે.',
    },
  },
};

function clampDim(n: number): number {
  return Math.min(99, Math.max(38, Math.round(n)));
}

function deterministicHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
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
  pairSeed: string,
  relType: RelationshipType,
  language: AppLanguage
): DimensionScore[] {
  const s = I18N[language] ?? I18N.en;
  const h = deterministicHash(`${pairSeed}`);
  const offset = (shift: number) => (((h >> shift) & 15) - 7) * 1.4;

  // Relationship-type accent (gentle, keeps average aligned with baseScore)
  const typeBias: Record<RelationshipType, [number, number, number, number]> = {
    love: [3, 5, -2, -2],
    marriage: [2, -2, 1, 5],
    friendship: [1, -3, 5, 2],
    work: [-3, -4, 6, 4],
    family: [4, -5, 1, 4],
  };
  const [bE, bA, bC, bV] = typeBias[relType];

  return [
    {
      key: 'emotional',
      label: s.dims.emotional.label,
      planetHint: s.dims.emotional.hint,
      score: clampDim(baseScore + offset(0) + bE),
    },
    {
      key: 'attraction',
      label: s.dims.attraction.label,
      planetHint: s.dims.attraction.hint,
      score: clampDim(baseScore + offset(4) + bA),
    },
    {
      key: 'communication',
      label: s.dims.communication.label,
      planetHint: s.dims.communication.hint,
      score: clampDim(baseScore + offset(8) + bC),
    },
    {
      key: 'values',
      label: s.dims.values.label,
      planetHint: s.dims.values.hint,
      score: clampDim(baseScore + offset(12) + bV),
    },
  ];
}

export function getContextVerdict(params: {
  relType: RelationshipType;
  loveStatus: LoveStatus;
  labelA: string;
  labelB: string;
  language: AppLanguage;
}): string {
  const s = I18N[params.language] ?? I18N.en;
  const key =
    params.relType === 'love'
      ? (`love_${params.loveStatus}` as keyof ContextStrings['verdicts'])
      : params.relType;
  return s.verdicts[key]
    .replace('{A}', params.labelA)
    .replace('{B}', params.labelB);
}
