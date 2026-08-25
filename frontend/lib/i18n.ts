import type { Locale } from './contracts';

export type Dictionary = {
  language: string;
  independent: string;
  brandSubtitle: string;
  beta: string;
  kicker: string;
  title: string;
  intro: string;
  examplesLabel: string;
  examples: string[];
  placeholder: string;
  send: string;
  newChat: string;
  privacy: string;
  notice: string;
  minor: string;
  translation: string;
  sources: string;
  openSource: string;
  you: string;
  assistant: string;
  formFallback: string;
  error: string;
  retry: string;
  phase: string;
};

export const dictionaries: Record<Locale, Dictionary> = {
  en: {
    language: 'Language', independent: 'Independent prototype', brandSubtitle: 'Independent student information assistant', beta: 'Beta translation',
    kicker: 'Student public-service guidance', title: 'What do you need help with today?', intro: 'Ask about scholarships, entrance notices, education loans, certificates, or official student portals.', examplesLabel: 'Try an example',
    examples: ['Find scholarships I may qualify for', 'Check what details decide eligibility', 'What documents should I prepare?', 'Help me use a student portal'],
    placeholder: 'Ask Disha a question…', send: 'Send', newChat: 'New question', privacy: 'Do not share Aadhaar, OTR, application IDs, passwords, OTPs, phone or bank details.',
    notice: 'Disha is an independent, unofficial AI assistant. Possible matches are guidance—not guaranteed eligibility. Always verify on the cited official service.',
    minor: 'Designed for students, including under-18s. No profile or chat history is saved by Disha.', translation: 'If wording differs, the original cited source controls.', sources: 'Official sources', openSource: 'Open official source', you: 'You', assistant: 'Disha', formFallback: 'The question card could not be displayed safely. Please rephrase your question.', error: 'Disha could not complete that check. Please try again.', retry: 'Try again', phase: 'Working',
  },
  hi: {
    language: 'भाषा', independent: 'स्वतंत्र प्रोटोटाइप', brandSubtitle: 'स्वतंत्र छात्र सूचना सहायक', beta: 'बीटा अनुवाद',
    kicker: 'छात्र सार्वजनिक-सेवा मार्गदर्शन', title: 'आज आपको किस बारे में मदद चाहिए?', intro: 'छात्रवृत्ति, प्रवेश सूचना, शिक्षा ऋण, प्रमाणपत्र या आधिकारिक छात्र पोर्टल के बारे में पूछें।', examplesLabel: 'कोई उदाहरण चुनें',
    examples: ['मेरे लिए संभावित छात्रवृत्तियाँ खोजें', 'पात्रता किन बातों पर निर्भर है?', 'कौन से दस्तावेज़ तैयार करूँ?', 'छात्र पोर्टल उपयोग करने में मदद करें'],
    placeholder: 'दिशा से सवाल पूछें…', send: 'भेजें', newChat: 'नया सवाल', privacy: 'आधार, OTR, आवेदन ID, पासवर्ड, OTP, फ़ोन या बैंक विवरण साझा न करें।',
    notice: 'दिशा एक स्वतंत्र, अनौपचारिक AI सहायक है। संभावित मिलान मार्गदर्शन हैं—पात्रता की गारंटी नहीं। उद्धृत आधिकारिक सेवा पर पुष्टि करें।',
    minor: 'यह सेवा 18 वर्ष से कम उम्र के छात्रों के लिए भी बनाई गई है। दिशा प्रोफ़ाइल या चैट इतिहास सहेजती नहीं है।', translation: 'शब्दों में अंतर होने पर उद्धृत मूल स्रोत मान्य होगा।', sources: 'आधिकारिक स्रोत', openSource: 'आधिकारिक स्रोत खोलें', you: 'आप', assistant: 'दिशा', formFallback: 'प्रश्न कार्ड सुरक्षित रूप से नहीं दिखाया जा सका। कृपया सवाल फिर से लिखें।', error: 'दिशा यह जाँच पूरी नहीं कर सकी। कृपया फिर कोशिश करें।', retry: 'फिर कोशिश करें', phase: 'काम जारी है',
  },
  'hi-Latn': {
    language: 'Bhasha', independent: 'Independent prototype', brandSubtitle: 'Independent student information assistant', beta: 'Beta translation',
    kicker: 'Student public-service guidance', title: 'Aaj aapko kis baat mein madad chahiye?', intro: 'Scholarship, entrance notice, education loan, certificate ya official student portal ke baare mein poochhein.', examplesLabel: 'Ek example chunein',
    examples: ['Mere liye possible scholarships dhoondho', 'Eligibility kin baaton par depend karti hai?', 'Kaun se documents taiyaar karun?', 'Student portal use karne mein help karo'],
    placeholder: 'Disha se sawaal poochhein…', send: 'Bhejein', newChat: 'Naya sawaal', privacy: 'Aadhaar, OTR, application ID, password, OTP, phone ya bank details share na karein.',
    notice: 'Disha ek independent, unofficial AI assistant hai. Possible matches sirf guidance hain—eligibility ki guarantee nahi. Cited official service par verify karein.',
    minor: 'Under-18 students ke liye bhi banaya gaya hai. Disha profile ya chat history save nahi karti.', translation: 'Wording alag ho to cited original source hi authority hai.', sources: 'Official sources', openSource: 'Official source kholein', you: 'Aap', assistant: 'Disha', formFallback: 'Question card safely display nahi ho saka. Sawaal dobara likhein.', error: 'Disha check complete nahi kar saki. Dobara try karein.', retry: 'Dobara try karein', phase: 'Check ho raha hai',
  },
  bn: {
    language: 'ভাষা', independent: 'স্বতন্ত্র প্রোটোটাইপ', brandSubtitle: 'স্বতন্ত্র শিক্ষার্থী তথ্য সহায়ক', beta: 'বিটা অনুবাদ',
    kicker: 'শিক্ষার্থী জনসেবা নির্দেশিকা', title: 'আজ আপনার কী সাহায্য দরকার?', intro: 'স্কলারশিপ, প্রবেশিকা বিজ্ঞপ্তি, শিক্ষা ঋণ, সার্টিফিকেট বা সরকারি শিক্ষার্থী পোর্টাল নিয়ে জিজ্ঞাসা করুন।', examplesLabel: 'একটি উদাহরণ বেছে নিন',
    examples: ['আমার জন্য সম্ভাব্য স্কলারশিপ খুঁজুন', 'যোগ্যতা কোন বিষয়ের উপর নির্ভর করে?', 'কোন নথি প্রস্তুত রাখব?', 'শিক্ষার্থী পোর্টাল ব্যবহারে সাহায্য করুন'],
    placeholder: 'দিশাকে প্রশ্ন করুন…', send: 'পাঠান', newChat: 'নতুন প্রশ্ন', privacy: 'আধার, OTR, আবেদন ID, পাসওয়ার্ড, OTP, ফোন বা ব্যাংকের তথ্য শেয়ার করবেন না।',
    notice: 'দিশা একটি স্বাধীন, অনানুষ্ঠানিক AI সহায়ক। সম্ভাব্য মিল কেবল নির্দেশনা—যোগ্যতার নিশ্চয়তা নয়। উদ্ধৃত সরকারি পরিষেবায় যাচাই করুন।',
    minor: '১৮ বছরের কম বয়সী শিক্ষার্থীদের জন্যও তৈরি। দিশা প্রোফাইল বা চ্যাট ইতিহাস সংরক্ষণ করে না।', translation: 'ভাষায় পার্থক্য হলে উদ্ধৃত মূল উৎসই চূড়ান্ত।', sources: 'সরকারি উৎস', openSource: 'সরকারি উৎস খুলুন', you: 'আপনি', assistant: 'দিশা', formFallback: 'প্রশ্ন কার্ডটি নিরাপদে দেখানো যায়নি। প্রশ্নটি আবার লিখুন।', error: 'দিশা যাচাইটি সম্পূর্ণ করতে পারেনি। আবার চেষ্টা করুন।', retry: 'আবার চেষ্টা করুন', phase: 'যাচাই চলছে',
  },
  ta: {
    language: 'மொழி', independent: 'சுயாதீன முன்மாதிரி', brandSubtitle: 'சுயாதீன மாணவர் தகவல் உதவியாளர்', beta: 'பீட்டா மொழிபெயர்ப்பு',
    kicker: 'மாணவர் பொதுச்சேவை வழிகாட்டல்', title: 'இன்று உங்களுக்கு என்ன உதவி வேண்டும்?', intro: 'உதவித்தொகை, நுழைவுத் தேர்வு அறிவிப்பு, கல்விக் கடன், சான்றிதழ் அல்லது அதிகாரப்பூர்வ மாணவர் இணையதளம் பற்றி கேளுங்கள்.', examplesLabel: 'ஓர் எடுத்துக்காட்டைத் தேர்ந்தெடுக்கவும்',
    examples: ['எனக்குப் பொருந்தக்கூடிய உதவித்தொகைகளைக் கண்டறியவும்', 'தகுதியை எந்த விவரங்கள் தீர்மானிக்கின்றன?', 'எந்த ஆவணங்களைத் தயாரிக்க வேண்டும்?', 'மாணவர் இணையதளத்தைப் பயன்படுத்த உதவுங்கள்'],
    placeholder: 'திஷாவிடம் கேளுங்கள்…', send: 'அனுப்பு', newChat: 'புதிய கேள்வி', privacy: 'ஆதார், OTR, விண்ணப்ப ID, கடவுச்சொல், OTP, தொலைபேசி அல்லது வங்கி விவரங்களைப் பகிர வேண்டாம்.',
    notice: 'திஷா ஒரு சுயாதீன, அதிகாரப்பூர்வமற்ற AI உதவியாளர். சாத்தியமான பொருத்தங்கள் வழிகாட்டுதலே—தகுதி உறுதி அல்ல. மேற்கோள் காட்டிய அதிகாரப்பூர்வ சேவையில் சரிபார்க்கவும்.',
    minor: '18 வயதிற்குக் குறைந்த மாணவர்களுக்காகவும் வடிவமைக்கப்பட்டது. திஷா சுயவிவரம் அல்லது அரட்டை வரலாற்றைச் சேமிக்காது.', translation: 'சொற்களில் வேறுபாடு இருந்தால் மேற்கோள் காட்டிய மூல ஆதாரமே அதிகாரப்பூர்வமானது.', sources: 'அதிகாரப்பூர்வ ஆதாரங்கள்', openSource: 'அதிகாரப்பூர்வ ஆதாரத்தைத் திறக்கவும்', you: 'நீங்கள்', assistant: 'திஷா', formFallback: 'கேள்வி அட்டையைப் பாதுகாப்பாகக் காட்ட முடியவில்லை. கேள்வியை மீண்டும் எழுதவும்.', error: 'திஷாவால் சரிபார்ப்பை முடிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.', retry: 'மீண்டும் முயற்சி', phase: 'சரிபார்க்கிறது',
  },
  te: {
    language: 'భాష', independent: 'స్వతంత్ర నమూనా', brandSubtitle: 'స్వతంత్ర విద్యార్థి సమాచార సహాయకురాలు', beta: 'బీటా అనువాదం',
    kicker: 'విద్యార్థి ప్రజాసేవ మార్గదర్శకం', title: 'ఈ రోజు మీకు ఏ సహాయం కావాలి?', intro: 'స్కాలర్‌షిప్‌లు, ప్రవేశ ప్రకటనలు, విద్యా రుణాలు, సర్టిఫికెట్లు లేదా అధికారిక విద్యార్థి పోర్టళ్ల గురించి అడగండి.', examplesLabel: 'ఒక ఉదాహరణను ఎంచుకోండి',
    examples: ['నాకు సరిపడే స్కాలర్‌షిప్‌లను కనుగొనండి', 'అర్హతను ఏ వివరాలు నిర్ణయిస్తాయి?', 'ఏ పత్రాలు సిద్ధం చేయాలి?', 'విద్యార్థి పోర్టల్ ఉపయోగించడంలో సహాయం చేయండి'],
    placeholder: 'దిశను ప్రశ్న అడగండి…', send: 'పంపు', newChat: 'కొత్త ప్రశ్న', privacy: 'ఆధార్, OTR, దరఖాస్తు ID, పాస్‌వర్డ్, OTP, ఫోన్ లేదా బ్యాంక్ వివరాలను పంచుకోవద్దు.',
    notice: 'దిశ ఒక స్వతంత్ర, అనధికారిక AI సహాయకురాలు. సాధ్యమైన సరిపోలికలు మార్గదర్శకం మాత్రమే—అర్హతకు హామీ కాదు. ఉదహరించిన అధికారిక సేవలో ధృవీకరించండి.',
    minor: '18 ఏళ్లలోపు విద్యార్థుల కోసం కూడా రూపొందించబడింది. దిశ ప్రొఫైల్ లేదా చాట్ చరిత్రను సేవ్ చేయదు.', translation: 'పదజాలంలో తేడా ఉంటే ఉదహరించిన అసలు మూలమే అధికారికం.', sources: 'అధికారిక మూలాలు', openSource: 'అధికారిక మూలాన్ని తెరవండి', you: 'మీరు', assistant: 'దిశ', formFallback: 'ప్రశ్న కార్డును సురక్షితంగా చూపలేకపోయాము. ప్రశ్నను మళ్లీ రాయండి.', error: 'దిశ ఈ తనిఖీని పూర్తి చేయలేకపోయింది. మళ్లీ ప్రయత్నించండి.', retry: 'మళ్లీ ప్రయత్నించండి', phase: 'తనిఖీ చేస్తోంది',
  },
};

export const localeNames: Record<Locale, string> = { en: 'English', hi: 'हिन्दी', 'hi-Latn': 'Hinglish', bn: 'বাংলা', ta: 'தமிழ்', te: 'తెలుగు' };
export const betaLocales = new Set<Locale>(['bn', 'ta', 'te']);
