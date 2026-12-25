import type { EligibilityStatus, Language, RuleOutcome } from "./types";

export interface UiStrings {
  brandTag: string;
  chooseLangEyebrow: string;
  chooseLangTitle: string;
  chooseLangHighlight: string;
  chooseLangSub: string;
  serviceEyebrow: string;
  serviceTitle: string;
  serviceSub: string;
  verifiedSchemes: string;
  lastChecked: string;
  hospitalDemoTag: string;
  hospitalDemoTitle: string;
  hospitalDemoDesc: string;
  openDemo: string;
  consentEyebrow: string;
  consentTitle: string;
  consentPoint1: string;
  consentPoint2: string;
  consentPoint3: string;
  agreeStart: string;
  replayAudio: string;
  back: string;
  deleteData: string;
  deletedNotice: string;
  yes: string;
  no: string;
  submit: string;
  stepLabel: string;
  holdToTalk: string;
  releaseToSend: string;
  listening: string;
  processing: string;
  trySampleVoice: string;
  didNotUnderstand: string;
  micFallback: string;
  offlineTitle: string;
  offlineBody: string;
  retry: string;
  confirmHeading: string;
  confirmEditLabel: string;
  confirmYes: string;
  confirmCancel: string;
  resultEyebrow: string;
  evidenceTitle: string;
  officialSource: string;
  officialPortal: string;
  verifiedOn: string;
  versionLabel: string;
  seeNextSteps: string;
  startOver: string;
  helpDeskBanner: string;
  nextStepEyebrow: string;
  nextStepTitle: string;
  whereToApply: string;
  docChecklistTitle: string;
  docsReady: string;
  stepsTitle: string;
  backToEvidence: string;
  hospitalEyebrow: string;
  hospitalTitle: string;
  hospitalSub: string;
  hospitalReminder: string;
  hospitalAllDone: string;
  mockMode: string;
  liveMode: string;
  offlineChip: string;
  footerDisclaimer: string;
  statusLabels: Record<EligibilityStatus, string>;
  outcomeLabels: Record<RuleOutcome, string>;
  expectedLabel: string;
  actualLabel: string;
  speakMockNotice: string;
  confirmRequiredHint: string;
  changePrevious: string;
  allSchemesTitle: string;
  viewDetails: string;
  hideDetails: string;
  askAssistantBtn: string;
  assistantTitle: string;
  assistantSub: string;
  assistantPlaceholder: string;
  assistantSend: string;
  assistantHoldMic: string;
  assistantEmpty: string;
  assistantQuickPrompts: string[];
  close: string;
  autoReadOn: string;
  autoReadOff: string;
  printSlip: string;
}

export const UI_COPY: Record<Language, UiStrings> = {
  en: {
    brandTag: "Easy Benefit Helper",
    chooseLangEyebrow: "Step 1 · Language",
    chooseLangTitle: "Pick your language to begin",
    chooseLangHighlight: "clearly",
    chooseLangSub: "One simple question at a time. Speak or tap — your choice.",
    serviceEyebrow: "Step 2 · Choose Service",
    serviceTitle: "Where do you need help today?",
    serviceSub: "Tap a counter below to see which benefits match you and what papers to bring.",
    verifiedSchemes: "benefits",
    lastChecked: "Checked",
    hospitalDemoTag: "Hospital Checklist",
    hospitalDemoTitle: "Hospital Visit Checklist",
    hospitalDemoDesc: "Tick off registration, tests, medicines, and follow-up so nothing gets missed.",
    openDemo: "Open Checklist",
    consentEyebrow: "Step 3 · Permission",
    consentTitle: "Before we start, here is our promise",
    consentPoint1: "When you speak, your short voice clip (up to 30 seconds) is sent to Sarvam AI only to turn your words into text. It is not saved.",
    consentPoint2: "We never ask for or save Aadhaar numbers, voice recordings, or personal chats.",
    consentPoint3: "Every answer follows official published rules. You can clear all your answers anytime.",
    agreeStart: "I agree & start",
    replayAudio: "Read aloud",
    back: "Back",
    deleteData: "Clear my answers",
    deletedNotice: "All your answers have been cleared.",
    yes: "Yes",
    no: "No",
    submit: "Continue",
    stepLabel: "Question",
    holdToTalk: "Hold to speak (up to 30s)",
    releaseToSend: "Release when finished",
    listening: "Listening… release when done",
    processing: "Checking your answer…",
    trySampleVoice: "Try sample voice",
    didNotUnderstand: "I did not catch that clearly. Please speak again or tap an option.",
    micFallback: "Microphone is not available here — please tap an option or type below.",
    offlineTitle: "Could not connect right now",
    offlineBody: "Please check your internet connection and try again in a moment.",
    retry: "Try again",
    confirmHeading: "Please check what we heard",
    confirmEditLabel: "Change if needed",
    confirmYes: "Yes, continue",
    confirmCancel: "Enter again",
    resultEyebrow: "Step 5 · Your Results",
    evidenceTitle: "Why you got this result",
    officialSource: "Official info",
    officialPortal: "Go to official site",
    verifiedOn: "Last checked",
    versionLabel: "Updated",
    seeNextSteps: "See papers & steps",
    startOver: "Check another",
    helpDeskBanner: "We could not double-check this right now. Please confirm at the office help desk or official website.",
    nextStepEyebrow: "Step 6 · Papers & Steps",
    nextStepTitle: "Your ready-to-bring checklist",
    whereToApply: "Where to go",
    docChecklistTitle: "Papers to bring",
    docsReady: "ready",
    stepsTitle: "What to do next",
    backToEvidence: "Back to results",
    hospitalEyebrow: "Hospital Visit Guide",
    hospitalTitle: "Clinic & hospital visit checklist",
    hospitalSub: "Tick each step as you finish so nothing important is missed before leaving.",
    hospitalReminder: "steps still left to do",
    hospitalAllDone: "All hospital visit steps are done!",
    mockMode: "Demo",
    liveMode: "Online",
    offlineChip: "Offline",
    footerDisclaimer: "We never ask for or save Aadhaar numbers · Made-up examples only for demo",
    statusLabels: {
      likely_eligible: "Likely eligible",
      needs_information: "Needs more info",
      does_not_match: "Does not match",
      not_verified: "Check at help desk",
    },
    outcomeLabels: {
      passed: "Matches",
      failed: "No match",
      missing: "Needed",
      not_verified: "Check",
      skipped: "Not needed",
    },
    expectedLabel: "Needed",
    actualLabel: "Yours",
    speakMockNotice: "Spoken message:",
    confirmRequiredHint: "We will ask you to double-check this number before moving on.",
    changePrevious: "Previous answer",
    allSchemesTitle: "benefits checked for you",
    viewDetails: "See why",
    hideDetails: "Hide details",
    askAssistantBtn: "Ask Helper",
    assistantTitle: "ClearDesk Helper",
    assistantSub: "Ask any question about benefits, papers, or where to apply.",
    assistantPlaceholder: "Ask about benefits, papers, or steps…",
    assistantSend: "Ask",
    assistantHoldMic: "Hold to ask by voice",
    assistantEmpty: "Type a question below or tap one of the quick options.",
    assistantQuickPrompts: [
      "What papers do I need?",
      "Which benefits suit me best?",
      "Explain the income limit simply",
      "Do you save my personal details?",
    ],
    close: "Close",
    autoReadOn: "Auto-read: ON",
    autoReadOff: "Auto-read",
    printSlip: "Print checklist slip",
  },
  hi: {
    brandTag: "सरल सहायता केंद्र",
    chooseLangEyebrow: "चरण 1 · भाषा",
    chooseLangTitle: "शुरू करने के लिए भाषा चुनें",
    chooseLangHighlight: "आसानी से",
    chooseLangSub: "एक बार में एक आसान सवाल। बोलकर या दबाकर चुनें।",
    serviceEyebrow: "चरण 2 · सेवा चुनें",
    serviceTitle: "आज आपको किस काम में मदद चाहिए?",
    serviceSub: "नीचे अपनी सेवा चुनें और देखें कि कौन से लाभ मिल सकते हैं और क्या कागज़ लगेंगे।",
    verifiedSchemes: "योजनाएं",
    lastChecked: "जांच तिथि",
    hospitalDemoTag: "अस्पताल चेकलिस्ट",
    hospitalDemoTitle: "अस्पताल विज़िट चेकलिस्ट",
    hospitalDemoDesc: "पर्ची, जांच, दवाई और अगली तारीख पर टिक लगाएं ताकि कुछ छूटे नहीं।",
    openDemo: "चेकलिस्ट खोलें",
    consentEyebrow: "चरण 3 · अनुमति",
    consentTitle: "शुरू करने से पहले हमारा वादा",
    consentPoint1: "बोलने पर आपकी छोटी आवाज़ क्लिप (अधिकतम 30 सेकंड) केवल लिखने के लिए सर्वम एआई को भेजी जाती है। यह सेव नहीं होती।",
    consentPoint2: "हम आधार नंबर, आवाज़ रिकॉर्डिंग या निजी चैट कभी नहीं मांगते या सेव करते।",
    consentPoint3: "हर जवाब सरकारी नियमों पर आधारित है। आप कभी भी अपने उत्तर मिटा सकते हैं।",
    agreeStart: "मैं सहमत हूँ, शुरू करें",
    replayAudio: "सुनें",
    back: "पीछे",
    deleteData: "उत्तर मिटाएं",
    deletedNotice: "आपके सभी उत्तर मिटा दिए गए हैं।",
    yes: "हाँ",
    no: "नहीं",
    submit: "आगे बढ़ें",
    stepLabel: "सवाल",
    holdToTalk: "बोलने के लिए दबाए रखें (30s)",
    releaseToSend: "बोलने के बाद छोड़ें",
    listening: "सुन रहे हैं… पूरा होने पर छोड़ें",
    processing: "आपका जवाब देखा जा रहा है…",
    trySampleVoice: "नमूना आवाज़ आज़माएं",
    didNotUnderstand: "साफ़ सुनाई नहीं दिया। कृपया फिर से बोलें या विकल्प चुनें।",
    micFallback: "यहाँ माइक उपलब्ध नहीं है — कृपया बटन दबाएं या नीचे लिखें।",
    offlineTitle: "अभी जुड़ नहीं पा रहे हैं",
    offlineBody: "कृपया इंटरनेट कनेक्शन जांचें और थोड़ी देर बाद दोबारा कोशिश करें।",
    retry: "फिर कोशिश करें",
    confirmHeading: "कृपया देखें कि हमने क्या सुना",
    confirmEditLabel: "ज़रूरत हो तो बदलें",
    confirmYes: "हाँ, आगे बढ़ें",
    confirmCancel: "दोबारा भरें",
    resultEyebrow: "चरण 5 · आपके परिणाम",
    evidenceTitle: "यह परिणाम क्यों मिला",
    officialSource: "सरकारी जानकारी",
    officialPortal: "आधिकारिक वेबसाइट",
    verifiedOn: "आखिरी जांच",
    versionLabel: "अपडेट",
    seeNextSteps: "कागज़ व कदम देखें",
    startOver: "नई जांच करें",
    helpDeskBanner: "यह जानकारी अभी दोबारा जांची नहीं जा सकी। कृपया सहायता डेस्क या आधिकारिक वेबसाइट पर पुष्टि करें।",
    nextStepEyebrow: "चरण 6 · कागज़ व कदम",
    nextStepTitle: "साथ ले जाने वाले कागज़ों की सूची",
    whereToApply: "कहाँ जाएं",
    docChecklistTitle: "ज़रुरी कागज़",
    docsReady: "तैयार",
    stepsTitle: "आगे क्या करें",
    backToEvidence: "परिणाम पर वापस",
    hospitalEyebrow: "अस्पताल गाइड",
    hospitalTitle: "अस्पताल विज़िट चेकलिस्ट",
    hospitalSub: "जाने से पहले हर जरूरी कदम पर टिक लगाएं ताकि कोई काम छूटे नहीं।",
    hospitalReminder: "कदम अभी बाकी हैं",
    hospitalAllDone: "अस्पताल विज़िट के सभी कदम पूरे हो गए!",
    mockMode: "डेमो",
    liveMode: "ऑनलाइन",
    offlineChip: "ऑफ़लाइन",
    footerDisclaimer: "आधार नंबर नहीं लिया या सेव किया जाता · डेमो में केवल काल्पनिक उदाहरण",
    statusLabels: {
      likely_eligible: "मिल सकता है",
      needs_information: "और जानकारी चाहिए",
      does_not_match: "शर्त मेल नहीं खाई",
      not_verified: "डेस्क पर पूछें",
    },
    outcomeLabels: {
      passed: "सही",
      failed: "मेल नहीं",
      missing: "चाहिए",
      not_verified: "जांचें",
      skipped: "ज़रूरी नहीं",
    },
    expectedLabel: "शर्त",
    actualLabel: "आपका",
    speakMockNotice: "बोला गया संदेश:",
    confirmRequiredHint: "आगे बढ़ने से पहले हम आपसे यह संख्या दोबारा कन्फर्म करवाएंगे।",
    changePrevious: "पिछला उत्तर",
    allSchemesTitle: "योजनाएं जांची गईं",
    viewDetails: "कारण देखें",
    hideDetails: "बंद करें",
    askAssistantBtn: "सहायक से पूछें",
    assistantTitle: "क्लियरडेस्क सहायक",
    assistantSub: "योजनाओं, कागज़ों या आवेदन के बारे में आसान भाषा में पूछें।",
    assistantPlaceholder: "योजना, कागज़ या कदम पूछें…",
    assistantSend: "पूछें",
    assistantHoldMic: "बोलकर पूछने के लिए दबाएं",
    assistantEmpty: "नीचे सवाल लिखें या त्वरित विकल्प चुनें।",
    assistantQuickPrompts: [
      "कौन से कागज़ चाहिए?",
      "मेरे लिए कौन सी योजना सही है?",
      "आय सीमा आसान भाषा में बताएं",
      "क्या मेरी निजी जानकारी सेव होती है?",
    ],
    close: "बंद करें",
    autoReadOn: "अपने-आप पढ़ें: चालू",
    autoReadOff: "अपने-आप पढ़ें",
    printSlip: "पर्ची प्रिंट करें",
  },
  bn: {
    brandTag: "সহজ সহায়তা কেন্দ্র",
    chooseLangEyebrow: "ধাপ ১ · ভাষা",
    chooseLangTitle: "শুরু করতে আপনার ভাষা বেছে নিন",
    chooseLangHighlight: "সহজেই",
    chooseLangSub: "একবারে একটি সহজ প্রশ্ন। কথা বলে বা ট্যাপ করে উত্তর দিন।",
    serviceEyebrow: "ধাপ ২ · পরিষেবা বেছে নিন",
    serviceTitle: "আজ আপনার কোন বিষয়ে সাহায্য দরকার?",
    serviceSub: "নিচের বিভাগ বেছে নিন এবং দেখুন কোন সুবিধা পাবেন ও কী কী কাগজ লাগবে।",
    verifiedSchemes: "টি প্রকল্প",
    lastChecked: "যাচাই তারিখ",
    hospitalDemoTag: "হাসপাতাল তালিকা",
    hospitalDemoTitle: "হাসপাতাল ভিজিট চেকলিস্ট",
    hospitalDemoDesc: "রেজিস্ট্রেশন, পরীক্ষা, ওষুধ ও পরের তারিখ টিক দিন যাতে কিছু বাদ না পড়ে।",
    openDemo: "চেকলিস্ট খুলুন",
    consentEyebrow: "ধাপ ৩ · অনুমতি",
    consentTitle: "শুরু করার আগে আমাদের কথা",
    consentPoint1: "কথা বললে আপনার ছোট ভয়েস ক্লিপ (সর্বোচ্চ ৩০ সেকেন্ড) শুধু লেখায় রূপান্তরের জন্য সারভাম এআই-তে পাঠানো হয়। এটি সংরক্ষণ করা হয় না।",
    consentPoint2: "আমরা কখনো আধার নম্বর, ভয়েস রেকর্ডিং বা ব্যক্তিগত কথা সংরক্ষণ করি না।",
    consentPoint3: "প্রতিটি উত্তর সরকারি নিয়মের ভিত্তিতে দেওয়া হয়। যেকোনো সময় সব উত্তর মুছে ফেলতে পারেন।",
    agreeStart: "আমি সম্মত, শুরু করুন",
    replayAudio: "শুনুন",
    back: "পিছনে",
    deleteData: "উত্তর মুছুন",
    deletedNotice: "আপনার সব উত্তর মুছে ফেলা হয়েছে।",
    yes: "হ্যাঁ",
    no: "না",
    submit: "এগিয়ে যান",
    stepLabel: "প্রশ্ন",
    holdToTalk: "বলতে চেপে ধরে রাখুন (৩০s)",
    releaseToSend: "বলা শেষ হলে ছাড়ুন",
    listening: "শুনছি… বলা শেষ হলে ছাড়ুন",
    processing: "আপনার উত্তর দেখা হচ্ছে…",
    trySampleVoice: "নমুনা ভয়েস দেখুন",
    didNotUnderstand: "স্পষ্ট শুনতে পাইনি। আবার বলুন অথবা নিচের বিকল্প বেছে নিন।",
    micFallback: "এখানে মাইক্রোফোন চালু নেই — বাটন চাপুন বা নিচে লিখুন।",
    offlineTitle: "এখন সংযোগ করা যাচ্ছে না",
    offlineBody: "অনুগ্রহ করে ইন্টারনেট সংযোগ পরীক্ষা করে একটু পরে আবার চেষ্টা করুন।",
    retry: "আবার চেষ্টা করুন",
    confirmHeading: "আমরা যা শুনেছি মিলিয়ে নিন",
    confirmEditLabel: "দরকার হলে বদলান",
    confirmYes: "হ্যাঁ, এগিয়ে যান",
    confirmCancel: "আবার লিখুন",
    resultEyebrow: "ধাপ ৫ · আপনার ফলাফল",
    evidenceTitle: "কেন এই ফলাফল এল",
    officialSource: "সরকারি তথ্য",
    officialPortal: "সরকারি ওয়েবসাইট",
    verifiedOn: "শেষ যাচাই",
    versionLabel: "আপডেট",
    seeNextSteps: "কাগজ ও ধাপ দেখুন",
    startOver: "আবার যাচাই করুন",
    helpDeskBanner: "এই তথ্য এখন পুনরায় যাচাই করা যায়নি। অনুগ্রহ করে হেল্প ডেস্ক বা সরকারি ওয়েবসাইটে নিশ্চিত করুন।",
    nextStepEyebrow: "ধাপ ৬ · কাগজ ও ধাপ",
    nextStepTitle: "সঙ্গে আনার কাগজপত্রের তালিকা",
    whereToApply: "কোথায় যাবেন",
    docChecklistTitle: "প্রয়োজনীয় কাগজ",
    docsReady: "প্রস্তুত",
    stepsTitle: "এর পর কী করবেন",
    backToEvidence: "ফলাফলে ফিরুন",
    hospitalEyebrow: "হাসপাতাল গাইড",
    hospitalTitle: "হাসপাতাল ভিজিট চেকলিস্ট",
    hospitalSub: "বের হওয়ার আগে প্রতিটি জরুরি ধাপ টিক দিন যাতে কিছু বাদ না পড়ে।",
    hospitalReminder: "টি ধাপ এখনও বাকি",
    hospitalAllDone: "হাসপাতাল ভিজিটের সব ধাপ সম্পন্ন!",
    mockMode: "ডেমো",
    liveMode: "অনলাইন",
    offlineChip: "অফলাইন",
    footerDisclaimer: "আধার নম্বর নেওয়া বা সংরক্ষিত হয় না · ডেমোতে কেবল কাল্পনিক উদাহরণ",
    statusLabels: {
      likely_eligible: "পাওয়ার সম্ভাবনা",
      needs_information: "আরও তথ্য চাই",
      does_not_match: "শর্ত মেলেনি",
      not_verified: "ডেস্কে জানুন",
    },
    outcomeLabels: {
      passed: "মিলেছে",
      failed: "মেলেনি",
      missing: "দরকার",
      not_verified: "যাচাই",
      skipped: "লাগবে না",
    },
    expectedLabel: "দরকার",
    actualLabel: "আপনার",
    speakMockNotice: "শোনানো বার্তা:",
    confirmRequiredHint: "এগোনোর আগে এই সংখ্যাটি আরেকবার নিশ্চিত করতে বলব।",
    changePrevious: "আগের উত্তর",
    allSchemesTitle: "টি প্রকল্প যাচাই হয়েছে",
    viewDetails: "কারণ দেখুন",
    hideDetails: "বন্ধ করুন",
    askAssistantBtn: "সহায়ককে জিজ্ঞাসা",
    assistantTitle: "ক্লিয়ারডেস্ক সহায়ক",
    assistantSub: "প্রকল্প, কাগজপত্র বা আবেদনের নিয়ম সহজ ভাষায় জিজ্ঞাসা করুন।",
    assistantPlaceholder: "প্রকল্প, কাগজ বা ধাপ জিজ্ঞাসা করুন…",
    assistantSend: "জিজ্ঞাসা",
    assistantHoldMic: "কথা বলে প্রশ্ন করতে চেপে ধরুন",
    assistantEmpty: "নিচে প্রশ্ন লিখুন অথবা দ্রুত বিকল্প বেছে নিন।",
    assistantQuickPrompts: [
      "কী কী কাগজ লাগবে?",
      "আমার জন্য কোন প্রকল্প ভালো?",
      "আয়ের সীমা সহজভাবে বোঝান",
      "আমার ব্যক্তিগত তথ্য কি সেভ হয়?",
    ],
    close: "বন্ধ করুন",
    autoReadOn: "স্বয়ংক্রিয় পাঠ: চালু",
    autoReadOff: "স্বয়ংক্রিয় পাঠ",
    printSlip: "স্লিপ প্রিন্ট করুন",
  },
};
