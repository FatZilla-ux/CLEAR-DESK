import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Lenis from "lenis";
import { animate, stagger } from "animejs";
import {
  ArrowDown,
  Cpu,
  FileCheck2,
  GraduationCap,
  HeartPulse,
  Landmark,
  ListChecks,
  Mail,
  MessageCircleQuestion,
  Mic,
  Printer,
  Scale,
  ShieldCheck,
  Stethoscope,
  Volume2,
} from "lucide-react";
import {
  askAssistantText,
  askAssistantVoice,
  askPublicAssistantText,
  askPublicAssistantVoice,
  createSession,
  deleteSession,
  fetchDemoProfiles,
  fetchHealth,
  fetchPacks,
  goBackOneStep,
  requestSpeech,
  startDemoSession,
  submitJsonAnswer,
  submitVoiceAnswer,
} from "./api";
import { AssistantDrawer } from "./components/AssistantDrawer";
import { GuidedWorkspace, type WorkspaceMode } from "./components/GuidedWorkspace";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CircleDotIcon,
  LogoMark,
} from "./components/Icons";
import { HeroCalmAura } from "./components/HeroCalmAura";
import { HeroContours } from "./components/HeroContours";
import { VoiceSignalMap } from "./components/VoiceSignalMap";
import { LumoraHeader, type SearchableScheme } from "./components/LumoraHeader";
import { NavOverlay } from "./components/NavOverlay";
import { PageLoader } from "./components/PageLoader";
import { PillButton } from "./components/PillButton";
import { UndoToast } from "./components/UndoToast";
import { VoiceWave } from "./components/VoiceWave";
import { UI_COPY } from "./i18n";
import type {
  DemoProfileSummary,
  HealthResponse,
  Language,
  PackSummary,
  PendingConfirmation,
  QuestionView,
  SchemeEvaluation,
} from "./types";
import { useInViewOnce } from "./utils/motion";

interface CatalogEntry {
  id: string;
  packId: string;
  sector: Record<Language, string>;
  name: Record<Language, string>;
}

const LANG_OPTIONS: { code: Language; native: string; sub: string }[] = [
  { code: "bn", native: "বাংলা", sub: "Bengali" },
  { code: "hi", native: "हिन्दी", sub: "Hindi" },
  { code: "en", native: "English", sub: "Simple EN" },
];

const LOCAL_COPY: Record<
  Language,
  {
    eyebrow: string;
    h1Lines: [string, string, string];
    handNote: string;
    heroSub: string;
    langStartLabel: string;
    startBtn: string;
    exampleBtn: string;
    pipeTitle: string;
    step1: string;
    step1Meta: string;
    step2: string;
    step2Meta: string;
    step3: string;
    step3Meta: string;
    hearBtn: string;
    portalsLabel: string;
    aboutWords: { text: string; muted?: boolean }[];
    aboutNote: string;
    aboutCta: string;
    bento: { title: string; body: string }[];
    journeyEyebrow: string;
    journeyTitle: string;
    journeySteps: { num: string; title: string; desc: string; cta: string }[];
    countersEyebrow: string;
    examplesEyebrow: string;
    examplesTitle: string;
    examplesNote: string;
    inspectBtn: string;
    statsEyebrow: string;
    statsTitle: string;
    statsLabels: [string, string, string, string];
    footerTitle: string;
  }
> = {
  en: {
    eyebrow: "Simple voice guide for everyday rules & paperwork",
    h1Lines: ["Make confusing", "rules simple", "in minutes."],
    handNote: "No login · No Aadhaar · Built for anyone, not just one office",
    heroSub:
      "Speak or tap one clear question at a time to understand what applies, what papers to carry, and where to go — in Bengali, Hindi, or English. Ready today with bank, post office, hospital, and student guides.",
    langStartLabel: "Choose language to start",
    startBtn: "Explore ready guides",
    exampleBtn: "Try an example",
    pipeTitle: "How ClearDesk helps",
    step1: "Listen in your voice",
    step1Meta: "Voice · ≤ 30s clips",
    step2: "Check published rules",
    step2Meta: "Plain answers · official links",
    step3: "Read aloud & print slip",
    step3Meta: "Voice reply · take-home list",
    hearBtn: "Hear voice promise",
    portalsLabel: "Sample official portals checked",
    aboutWords: [
      { text: "We" },
      { text: "make" },
      { text: "confusing" },
      { text: "rules" },
      { text: "and" },
      { text: "visits", muted: true },
      { text: "simple", muted: true },
      { text: "—", muted: true },
      { text: "not", muted: true },
      { text: "limited", muted: true },
      { text: "to", muted: true },
      { text: "one", muted: true },
      { text: "group", muted: true },
      { text: "or", muted: true },
      { text: "office.", muted: true },
      { text: "Just", muted: true },
      { text: "plain", muted: true },
      { text: "steps.", muted: true },
    ],
    aboutNote: "Starts with 4 ready guides today — built to simplify any everyday office or rule.",
    aboutCta: "Ask ClearDesk Helper",
    bento: [
      {
        title: "Ready guides & growing",
        body: "Start today with bank, post office, hospital, and student guides — more offices can plug in easily.",
      },
      {
        title: "Ask back anytime",
        body: "Confused by a rule, form, or word? Open the polite helper from any screen.",
      },
      {
        title: "Take-home slip",
        body: "Print a clear checklist so you never stand in line twice.",
      },
    ],
    journeyEyebrow: "How any visit becomes simple",
    journeyTitle: "From first question to ready papers.",
    journeySteps: [
      {
        num: "01",
        title: "Speak or tap",
        desc: "Ask in Bengali, Hindi, or English — zero typing needed.",
        cta: "Ask Helper",
      },
      {
        num: "02",
        title: "Pick a guide",
        desc: "Try a ready counter today — banks, post, hospitals, or students.",
        cta: "See guides",
      },
      {
        num: "03",
        title: "Match official rules",
        desc: "See only what matches, misses, or needs confirmation.",
        cta: "Try an example",
      },
      {
        num: "04",
        title: "Carry your checklist",
        desc: "Tick off papers and visit steps so you queue once.",
        cta: "Open checklist",
      },
    ],
    countersEyebrow: "Starting guides ready today",
    examplesEyebrow: "Made-up examples",
    examplesTitle: "See how a confusing question turns clear",
    examplesNote: "Made-up profiles — tap any row to see how it works",
    inspectBtn: "See results",
    statsEyebrow: "By the numbers",
    statsTitle: "Clear rules, zero guesswork before you queue.",
    statsLabels: [
      "Verified guides live today",
      "Starter offices included",
      "Languages (বাংলা · हिन्दी · EN)",
      "Aadhaar numbers saved",
    ],
    footerTitle: "Need clarity before your next visit? Check now.",
  },
  hi: {
    eyebrow: "रोज़मर्रा के नियम व कागज़ आसान भाषा में",
    h1Lines: ["उलझन भरे नियम", "आसानी से समझें", "मिनटों में।"],
    handNote: "बिना लॉगिन · बिना आधार · सिर्फ़ एक दफ़्तर तक सीमित नहीं",
    heroSub:
      "किसी भी नियम, फॉर्म या दफ़्तर के काम को एक आसान सवाल में समझें — बंगाली, हिन्दी या अंग्रेज़ी में। शुरुआत आज बैंक, डाकघर, अस्पताल और छात्र गाइड से।",
    langStartLabel: "शुरू करने के लिए भाषा चुनें",
    startBtn: "तैयार गाइड देखें",
    exampleBtn: "एक उदाहरण देखें",
    pipeTitle: "क्लियरडेस्क कैसे मदद करता है",
    step1: "आपकी आवाज़ सुनता है",
    step1Meta: "आवाज़ · ≤ 30 सेकंड",
    step2: "सरकारी नियम जांचता है",
    step2Meta: "आसान जवाब · सही लिंक",
    step3: "बोलकर व पर्ची में देता है",
    step3Meta: "आवाज़ व प्रिंट पर्ची",
    hearBtn: "वॉइस संदेश सुनें",
    portalsLabel: "आधिकारिक वेबसाइटें जो जांची गईं",
    aboutWords: [
      { text: "हम" },
      { text: "मुश्किल" },
      { text: "नियमों" },
      { text: "को" },
      { text: "आसान" },
      { text: "बनाते", muted: true },
      { text: "हैं", muted: true },
      { text: "—", muted: true },
      { text: "सिर्फ़", muted: true },
      { text: "एक", muted: true },
      { text: "विभाग", muted: true },
      { text: "तक", muted: true },
      { text: "सीमित", muted: true },
      { text: "नहीं।", muted: true },
    ],
    aboutNote: "आज 4 तैयार गाइड शामिल हैं — किसी भी काम को आसान बनाने के लिए।",
    aboutCta: "क्लियरडेस्क सहायक से पूछें",
    bento: [
      {
        title: "तैयार गाइड और आगे विस्तार",
        body: "बैंक, डाकघर, अस्पताल और छात्र गाइड से शुरुआत — और दफ़्तर भी आसानी से जुड़ सकते हैं।",
      },
      {
        title: "कभी भी सवाल पूछें",
        body: "कोई शब्द, नियम या कागज़ समझ न आए? किसी भी स्क्रीन से सहायक से पूछें।",
      },
      {
        title: "प्रिंट करने योग्य पर्ची",
        body: "साफ़ सूची प्रिंट करें ताकि लाइन में दोबारा न लगना पड़े।",
      },
    ],
    journeyEyebrow: "कोई भी काम आसान बनाने के 4 कदम",
    journeyTitle: "पहले सवाल से तैयार पर्ची तक।",
    journeySteps: [
      {
        num: "01",
        title: "बोलें या चुनें",
        desc: "बंगाली, हिन्दी या अंग्रेज़ी में बोलें — टाइप करने की ज़रूरत नहीं।",
        cta: "सहायक से पूछें",
      },
      {
        num: "02",
        title: "गाइड चुनें",
        desc: "बैंक, डाकघर, अस्पताल या छात्र गाइड आज तैयार हैं।",
        cta: "गाइड देखें",
      },
      {
        num: "03",
        title: "नियम मिलाएं",
        desc: "साफ़ देखें कि कौन सी शर्त पूरी है और कौन सी बाकी।",
        cta: "उदाहरण देखें",
      },
      {
        num: "04",
        title: "चेकलिस्ट साथ रखें",
        desc: "कागज़ और कदम टिक करें ताकि दोबारा लाइन न लगे।",
        cta: "चेकलिस्ट खोलें",
      },
    ],
    countersEyebrow: "आज उपलब्ध शुरुआती गाइड",
    examplesEyebrow: "काल्पनिक उदाहरण",
    examplesTitle: "देखें एक उलझन भरा सवाल कैसे साफ़ होता है",
    examplesNote: "काल्पनिक उदाहरण — किसी भी पंक्ति पर टैप करें",
    inspectBtn: "परिणाम देखें",
    statsEyebrow: "आँकड़ों में",
    statsTitle: "लाइन में लगने से पहले पक्की जानकारी।",
    statsLabels: [
      "जांची गई गाइड आज तैयार",
      "शुरुआती दफ़्तर शामिल",
      "भाषाएं (বাংলা · हिन्दी · EN)",
      "आधार नंबर सेव किए गए",
    ],
    footerTitle: "अगले काम से पहले सब साफ़ जान लें।",
  },
  bn: {
    eyebrow: "সহজ ভাষায় যেকোনো নিয়ম ও কাগজপত্রের সহায়ক",
    h1Lines: ["জটিল নিয়মগুলো", "সহজে বুঝে নিন", "কয়েক মিনিটে।"],
    handNote: "লগইন নেই · আধার নেই · শুধু একটি বিভাগে সীমাবদ্ধ নয়",
    heroSub:
      "যেকোনো নিয়ম, ফর্ম বা অফিসের কাজ একবারে একটি সহজ প্রশ্নে বুঝে নিন — বাংলা, হিন্দি বা ইংরেজিতে। আজ শুরু ব্যাংক, ডাকঘর, হাসপাতাল ও ছাত্র গাইড দিয়ে।",
    langStartLabel: "শুরু করতে ভাষা বেছে নিন",
    startBtn: "তৈরি গাইড দেখুন",
    exampleBtn: "একটি উদাহরণ দেখুন",
    pipeTitle: "ক্লিয়ারডেস্ক কীভাবে সাহায্য করে",
    step1: "আপনার কণ্ঠস্বর শোনে",
    step1Meta: "ভয়েস · ≤ ৩০ সেকেন্ড",
    step2: "সরকারি নিয়ম যাচাই করে",
    step2Meta: "সহজ উত্তর · আসল লিঙ্ক",
    step3: "পড়ে শোনায় ও স্লিপ দেয়",
    step3Meta: "ভয়েস ও প্রিন্ট স্লিপ",
    hearBtn: "ভয়েস বার্তা শুনুন",
    portalsLabel: "যাচাইকৃত সরকারি ওয়েবসাইট",
    aboutWords: [
      { text: "আমরা" },
      { text: "জটিল" },
      { text: "নিয়মকে" },
      { text: "সহজ" },
      { text: "করি", muted: true },
      { text: "—", muted: true },
      { text: "শুধু", muted: true },
      { text: "একটি", muted: true },
      { text: "দপ্তরে", muted: true },
      { text: "সীমাবদ্ধ", muted: true },
      { text: "নয়।", muted: true },
    ],
    aboutNote: "আজ ৪টি তৈরি গাইড রয়েছে — যেকোনো অফিসের কাজ সহজ করতে তৈরি।",
    aboutCta: "ক্লিয়ারডেস্ক সহায়ককে জিজ্ঞাসা",
    bento: [
      {
        title: "তৈরি গাইড ও আরও বিস্তার",
        body: "ব্যাংক, ডাকঘর, হাসপাতাল ও ছাত্র গাইড দিয়ে শুরু — আরও অফিস সহজে যুক্ত করা যাবে।",
      },
      {
        title: "যেকোনো সময় প্রশ্ন করুন",
        body: "কোনো নিয়ম, ফর্ম বা শব্দ না বুঝলে যেকোনো স্ক্রিন থেকে সহায়ককে জিজ্ঞাসা করুন।",
      },
      {
        title: "প্রিন্ট করা চেকলিস্ট",
        body: "পরিষ্কার তালিকা প্রিন্ট করুন যাতে দ্বিতীয়বার লাইনে দাঁড়াতে না হয়।",
      },
    ],
    journeyEyebrow: "যেকোনো কাজ সহজ করার ৪টি ধাপ",
    journeyTitle: "প্রথম প্রশ্ন থেকে তৈরি কাগজের তালিকা।",
    journeySteps: [
      {
        num: "01",
        title: "বলুন বা ট্যাপ করুন",
        desc: "বাংলা, হিন্দি বা ইংরেজিতে বলুন — টাইপ করার দরকার নেই।",
        cta: "সহায়ককে জিজ্ঞাসা",
      },
      {
        num: "02",
        title: "গাইড বেছে নিন",
        desc: "ব্যাংক, ডাকঘর, হাসপাতাল বা ছাত্র গাইড আজই তৈরি।",
        cta: "গাইড দেখুন",
      },
      {
        num: "03",
        title: "নিয়ম মিলিয়ে নিন",
        desc: "দেখুন কোন শর্ত মিলেছে এবং কোন তথ্য এখনও দরকার।",
        cta: "উদাহরণ দেখুন",
      },
      {
        num: "04",
        title: "তালিকা সঙ্গে রাখুন",
        desc: "কাগজ ও ধাপ টিক দিন যাতে দুবার লাইনে দাঁড়াতে না হয়।",
        cta: "চেকলিস্ট খুলুন",
      },
    ],
    countersEyebrow: "আজ উপলব্ধ শুরুর গাইড",
    examplesEyebrow: "কাল্পনিক উদাহরণ",
    examplesTitle: "দেখুন একটি জটিল প্রশ্ন কীভাবে সহজ হয়",
    examplesNote: "কাল্পনিক উদাহরণ — যেকোনো সারিতে ট্যাপ করুন",
    inspectBtn: "ফলাফল দেখুন",
    statsEyebrow: "সংখ্যায়",
    statsTitle: "লাইনে দাঁড়ানোর আগেই পরিষ্কার ধারণা।",
    statsLabels: [
      "আজ যাচাইকৃত গাইড তৈরি",
      "শুরুর অফিস যুক্ত",
      "ভাষা (বাংলা · हिन्दी · EN)",
      "সংরক্ষিত আধার নম্বর",
    ],
    footerTitle: "পরের কাজের আগেই সব পরিষ্কার জেনে নিন।",
  },
};

const SCHEME_CATALOG: CatalogEntry[] = [
  {
    id: "in_pmjdy",
    packId: "india_bank",
    sector: { en: "Bank", hi: "बैंक", bn: "ব্যাংক" },
    name: {
      en: "PM Jan Dhan Yojana (Zero-Balance Bank Account)",
      hi: "पीएम जन धन योजना (ज़ीरो-बैलेंस बैंक खाता)",
      bn: "পিএম জন ধন যোজনা (জিরো-ব্যালেন্স ব্যাংক অ্যাকাউন্ট)",
    },
  },
  {
    id: "in_pmjjby",
    packId: "india_bank",
    sector: { en: "Bank", hi: "बैंक", bn: "ব্যাংক" },
    name: {
      en: "PMJJBY (₹2 Lakh Life Insurance · ₹436/yr)",
      hi: "PMJJBY (₹2 लाख जीवन बीमा · ₹436/वर्ष)",
      bn: "PMJJBY (₹২ লক্ষ জীবন বিমা · ₹৪৩৬/বছর)",
    },
  },
  {
    id: "in_pmsby",
    packId: "india_bank",
    sector: { en: "Bank", hi: "बैंक", bn: "ব্যাংক" },
    name: {
      en: "PMSBY (₹2 Lakh Accident Cover · ₹20/yr)",
      hi: "PMSBY (₹2 लाख दुर्घटना बीमा · ₹20/वर्ष)",
      bn: "PMSBY (₹২ লক্ষ দুর্ঘটনা বিমা · ₹২০/বছর)",
    },
  },
  {
    id: "in_apy",
    packId: "india_bank",
    sector: { en: "Bank", hi: "बैंक", bn: "ব্যাংক" },
    name: {
      en: "Atal Pension Yojana (₹1,000–₹5,000/mo Pension)",
      hi: "अटल पेंशन योजना (₹1,000–₹5,000/माह पेंशन)",
      bn: "অটল পেনশন যোজনা (₹১,০০০–₹৫,০০০/মাস পেনশন)",
    },
  },
  {
    id: "in_post_ssy",
    packId: "india_post",
    sector: { en: "Post Office", hi: "डाकघर", bn: "পোস্ট অফিস" },
    name: {
      en: "Sukanya Samriddhi Yojana (Girl Child Savings)",
      hi: "सुकन्या समृद्धि योजना (बालिका बचत)",
      bn: "সুকন্যা সমৃদ্ধি যোজনা (কন্যাসন্তান সঞ্চয়)",
    },
  },
  {
    id: "in_post_scss",
    packId: "india_post",
    sector: { en: "Post Office", hi: "डाकघर", bn: "পোস্ট অফিস" },
    name: {
      en: "Senior Citizens Savings Scheme (SCSS)",
      hi: "वरिष्ठ नागरिक बचत योजना (SCSS)",
      bn: "সিনিয়র সিটিজেন সেভিংস স্কিম (SCSS)",
    },
  },
  {
    id: "in_post_mis",
    packId: "india_post",
    sector: { en: "Post Office", hi: "डाकघर", bn: "পোস্ট অফিস" },
    name: {
      en: "Post Office Monthly Income Scheme (MIS)",
      hi: "पोस्ट ऑफिस मासिक आय योजना (MIS)",
      bn: "পোস্ট অফিস মাসিক আয় প্রকল্প (MIS)",
    },
  },
  {
    id: "in_post_ppf",
    packId: "india_post",
    sector: { en: "Post Office", hi: "डाकघर", bn: "পোস্ট অফিস" },
    name: {
      en: "Public Provident Fund (15-Year Savings)",
      hi: "पब्लिक प्रोविडेंट फंड (15 वर्षीय बचत)",
      bn: "পাবলিক প্রভিডেন্ট ফান্ড (১৫ বছরের সঞ্চয়)",
    },
  },
  {
    id: "wb_swasthya_sathi",
    packId: "wb_hospital",
    sector: { en: "Hospital", hi: "अस्पताल", bn: "হাসপাতাল" },
    name: {
      en: "Swasthya Sathi (₹5 Lakh Cashless Health Cover)",
      hi: "स्वास्थ्य साथी (₹5 लाख कैशलेस स्वास्थ्य कवर)",
      bn: "স্বাস্থ্য সাথী (₹৫ লক্ষ ক্যাশলেস স্বাস্থ্য বিমা)",
    },
  },
  {
    id: "in_pmjay_70plus",
    packId: "wb_hospital",
    sector: { en: "Hospital", hi: "अस्पताल", bn: "হাসপাতাল" },
    name: {
      en: "Ayushman Vay Vandana (70+ Seniors · ₹5 Lakh)",
      hi: "आयुष्मान वय वंदना (70+ वरिष्ठ नागरिक · ₹5 लाख)",
      bn: "আয়ুষ্মান বয় বন্দনা (৭০+ প্রবীণ নাগরিক · ₹৫ লক্ষ)",
    },
  },
  {
    id: "in_jsy_wb",
    packId: "wb_hospital",
    sector: { en: "Hospital", hi: "अस्पताल", bn: "হাসপাতাল" },
    name: {
      en: "Janani Suraksha Yojana (Safe Delivery Support)",
      hi: "जननी सुरक्षा योजना (सुरक्षित प्रसव सहायता)",
      bn: "জননী সুরক্ষা যোজনা (নিরাপদ প্রসব সহায়তা)",
    },
  },
  {
    id: "wb_svmcm",
    packId: "wb_students",
    sector: { en: "Students", hi: "छात्र", bn: "ছাত্রছাত্রী" },
    name: {
      en: "Swami Vivekananda Merit-cum-Means (SVMCM)",
      hi: "स्वामी विवेकानंद मेरिट-कम-मीन्स छात्रवृत्ति (SVMCM)",
      bn: "স্বামী বিবেকানন্দ মেরিট-কাম-মিনস বৃত্তি (SVMCM)",
    },
  },
  {
    id: "wb_aikyashree_svmcm",
    packId: "wb_students",
    sector: { en: "Students", hi: "छात्र", bn: "ছাত্রছাত্রী" },
    name: {
      en: "Aikyashree — SVMCM for Minorities (WBMDFC)",
      hi: "ऐक्यश्री — अल्पसंख्यक SVMCM छात्रवृत्ति (WBMDFC)",
      bn: "ঐক্যশ্রী — সংখ্যালঘুদের জন্য SVMCM বৃত্তি (WBMDFC)",
    },
  },
  {
    id: "wb_kanyashree_k2",
    packId: "wb_students",
    sector: { en: "Students", hi: "छात्र", bn: "ছাত্রছাত্রী" },
    name: {
      en: "Kanyashree Prakalpa (K2 — ₹25,000 Grant)",
      hi: "कन्याश्री प्रकल्प (K2 — ₹25,000 अनुदान)",
      bn: "কন্যাশ্রী প্রকল্প (K2 — ₹২৫,০০০ অনুদান)",
    },
  },
  {
    id: "wb_oasis",
    packId: "wb_students",
    sector: { en: "Students", hi: "छात्र", bn: "ছাত্রছাত্রী" },
    name: {
      en: "Oasis Post-Matric Scholarship (SC / ST / OBC)",
      hi: "ओएसिस पोस्ट-मैट्रिक छात्रवृत्ति (SC / ST / OBC)",
      bn: "ওএসিস পোস্ট-ম্যাট্রিক বৃত্তি (SC / ST / OBC)",
    },
  },
  {
    id: "wb_student_credit_card",
    packId: "wb_students",
    sector: { en: "Students", hi: "छात्र", bn: "ছাত্রছাত্রী" },
    name: {
      en: "WB Student Credit Card (up to ₹10 Lakh Loan)",
      hi: "पश्चिम बंगाल स्टूडेंट क्रेडिट कार्ड (₹10 लाख तक ऋण)",
      bn: "পশ্চিমবঙ্গ স্টুডেন্ট ক্রেডিট কার্ড (₹১০ লক্ষ পর্যন্ত ঋণ)",
    },
  },
];

const HERO_SLIDES = [
  {
    packId: "india_bank",
    caption: "Bank counter",
    title: "Accounts, insurance & pension in 2 minutes.",
  },
  {
    packId: "india_post",
    caption: "Post office",
    title: "Girl-child, senior & monthly savings checks.",
  },
  {
    packId: "wb_hospital",
    caption: "Hospitals",
    title: "Health cover rules plus a visit checklist.",
  },
  {
    packId: "wb_students",
    caption: "Students",
    title: "West Bengal scholarships & credit cards.",
  },
];

const SECTOR_ORDER = ["india_bank", "india_post", "wb_hospital", "wb_students"];

const SECTOR_TAGS: Record<string, string[]> = {
  india_bank: ["Jan Dhan", "Life & Accident", "Pension"],
  india_post: ["Sukanya Samriddhi", "SCSS", "MIS & PPF"],
  wb_hospital: ["Swasthya Sathi", "70+ Seniors", "Visit Checklist"],
  wb_students: ["SVMCM", "Aikyashree", "Kanyashree", "Oasis"],
};

const OFFICIAL_PORTALS = [
  "pmjdy.gov.in",
  "jansuraksha.in",
  "indiapost.gov.in",
  "swasthyasathi.gov.in",
  "svmcm.wb.gov.in",
  "oasis.gov.in",
];

function SectorIcon({ packId }: { packId: string }) {
  if (packId === "india_bank") return <Landmark size={26} strokeWidth={2.2} />;
  if (packId === "india_post") return <Mail size={26} strokeWidth={2.2} />;
  if (packId === "wb_hospital") return <HeartPulse size={26} strokeWidth={2.2} />;
  return <GraduationCap size={26} strokeWidth={2.2} />;
}

interface UndoState {
  message: string;
  onUndo: () => void;
}

interface ClearedSnapshot {
  workspaceMode: WorkspaceMode;
  selectedPack: PackSummary | null;
  sessionId: string | null;
  sessionToken: string | null;
  step: number;
  currentQuestion: QuestionView | null;
  pending: PendingConfirmation | null;
  results: SchemeEvaluation[] | null;
  selectedSchemeId: string | null;
  bannerNote: string | null;
}

function StatCounter({
  target,
  playKey,
  delayMs = 0,
  fillRatio = 1,
  suffix = "",
  label,
}: {
  target: number;
  playKey: number;
  delayMs?: number;
  fillRatio?: number;
  suffix?: string;
  label: string;
}) {
  const [value, setValue] = useState(0);
  const numRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (playKey === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      if (barRef.current) barRef.current.style.transform = `scaleX(${fillRatio})`;
      return;
    }

    setValue(0);
    const obj = { val: 0 };
    const countAnim = animate(obj, {
      val: target,
      duration: 1350,
      delay: delayMs,
      ease: "outExpo",
      onUpdate: () => setValue(Math.round(obj.val)),
      onComplete: () => setValue(target),
    });

    const popAnim = numRef.current
      ? animate(numRef.current, {
          translateY: [18, 0],
          scale: [0.9, 1],
          opacity: [0.25, 1],
          duration: 680,
          delay: delayMs,
          ease: "outBack(1.3)",
        })
      : null;

    const barAnim = barRef.current
      ? animate(barRef.current, {
          scaleX: [0, fillRatio],
          duration: 1200,
          delay: delayMs + 80,
          ease: "outCubic",
        })
      : null;

    return () => {
      countAnim.revert();
      popAnim?.revert();
      barAnim?.revert();
    };
  }, [playKey, target, delayMs, fillRatio]);

  return (
    <li className="stat-item">
      <div ref={numRef} className="stat-num">
        <span>{value}</span>
        {suffix}
      </div>
      <div className="stat-track" aria-hidden="true">
        <div ref={barRef} className="stat-fill" />
      </div>
      <div className="stat-label">{label}</div>
    </li>
  );
}

export function App() {
  const [loaderDone, setLoaderDone] = useState(false);
  const [ready, setReady] = useState(false);

  const [language, setLanguage] = useState<Language>("en");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [packs, setPacks] = useState<PackSummary[]>([]);
  const [packsLoading, setPacksLoading] = useState(true);
  const [packsError, setPacksError] = useState<string | null>(null);
  const [demoProfiles, setDemoProfiles] = useState<DemoProfileSummary[]>([]);
  const [demosLoading, setDemosLoading] = useState(true);

  const [slideIdx, setSlideIdx] = useState(0);
  const [rubberDir, setRubberDir] = useState<"left" | "right" | null>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [menuOrigin, setMenuOrigin] = useState<{ x: number; y: number }>({ x: 1200, y: 36 });
  const [assistantOpen, setAssistantOpen] = useState(false);

  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("consent");
  const [selectedPack, setSelectedPack] = useState<PackSummary | null>(null);
  const [wsLoading, setWsLoading] = useState(false);
  const [wsError, setWsError] = useState<string | null>(null);
  const [bannerNote, setBannerNote] = useState<string | null>(null);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState<QuestionView | null>(null);
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const [results, setResults] = useState<SchemeEvaluation[] | null>(null);
  const [selectedSchemeId, setSelectedSchemeId] = useState<string | null>(null);
  const [spokenPreview, setSpokenPreview] = useState<string | null>(null);
  const [voicePlaying, setVoicePlaying] = useState(false);

  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const pendingDeleteRef = useRef<{ id: string; token: string } | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const watermarkRef = useRef<HTMLDivElement | null>(null);
  const pipeCardRef = useRef<HTMLDivElement | null>(null);
  const sectorsGridRef = useRef<HTMLDivElement | null>(null);
  const statsPanelRef = useRef<HTMLDivElement | null>(null);
  const [statsPlayKey, setStatsPlayKey] = useState(0);

  const aboutReveal = useInViewOnce(0);
  const bandReveal = useInViewOnce(0);
  const sectorsReveal = useInViewOnce(0);
  const examplesReveal = useInViewOnce(0);
  const statsReveal = useInViewOnce(0);

  const t = UI_COPY[language];
  const copy = LOCAL_COPY[language];

  const handleLoaderDone = useCallback(() => {
    setLoaderDone(true);
    window.requestAnimationFrame(() => setReady(true));
  }, []);

  // Lenis smooth scroll + ResizeObserver so scroll limit updates after async loads
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
    lenisRef.current = lenis;
    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    }
    rafId = window.requestAnimationFrame(raf);

    let maxScroll = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      1,
    );

    function syncScrollVisuals(scrollVal: number) {
      const progress = Math.max(0, Math.min(1, scrollVal / maxScroll));
      if (railRef.current) {
        railRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
      if (watermarkRef.current && scrollVal < 1100) {
        const shift = Math.min(scrollVal * 0.06, 42);
        watermarkRef.current.style.transform = `translate3d(${shift.toFixed(1)}px, 0, 0)`;
      }
    }

    const updateBounds = () => {
      maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1,
      );
      lenis.resize();
      syncScrollVisuals(window.scrollY);
    };

    const resizeObs =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateBounds)
        : null;
    if (resizeObs && mainRef.current) resizeObs.observe(mainRef.current);

    syncScrollVisuals(window.scrollY);
    const unsubLenis = lenis.on("scroll", (e: { scroll: number }) => {
      syncScrollVisuals(e.scroll);
    });
    window.addEventListener("resize", updateBounds, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      unsubLenis();
      window.removeEventListener("resize", updateBounds);
      resizeObs?.disconnect();
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // anime.js: pipeline step entrance & subtle live mic indicator pulse
  useEffect(() => {
    if (!ready) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = pipeCardRef.current;
    if (!root) return;
    const rowsAnim = animate(root.querySelectorAll(".pipe-row"), {
      translateX: [18, 0],
      opacity: [0, 1],
      duration: 560,
      delay: stagger(95, { start: 220 }),
      ease: "outCubic",
    });
    const dotAnim = animate(root.querySelectorAll(".pipe-live-dot"), {
      scale: [1, 1.45],
      opacity: [1, 0.35],
      duration: 850,
      alternate: true,
      loop: true,
      ease: "inOutSine",
    });
    return () => {
      rowsAnim.revert();
      dotAnim.revert();
    };
  }, [ready]);

  // Replay #numbers animation cleanly every time the dark panel scrolls into view
  useEffect(() => {
    const el = statsPanelRef.current;
    if (!el) return;
    let wasVisible = false;
    const io = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((e) => e.isIntersecting);
        if (isVisible && !wasVisible) {
          setStatsPlayKey((k) => k + 1);
        }
        wasVisible = isVisible;
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // anime.js: stagger counter black cards whenever packs load or language changes
  useEffect(() => {
    if (packsLoading || !packs.length || !sectorsReveal.seen) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = sectorsGridRef.current?.querySelectorAll(".sector-black-card");
    if (!cards?.length) return;
    const anim = animate(cards, {
      scale: [0.965, 1],
      translateY: [22, 0],
      duration: 520,
      delay: stagger(75),
      ease: "outBack(1.15)",
    });
    return () => {
      anim.revert();
    };
  }, [packsLoading, packs, language, sectorsReveal.seen]);

  // Unified scroll lock for loader & overlays
  const isLocked = !loaderDone || menuOpen || workspaceOpen || assistantOpen;
  useEffect(() => {
    if (isLocked) {
      lenisRef.current?.stop();
      document.documentElement.classList.add("scroll-locked");
    } else {
      document.documentElement.classList.remove("scroll-locked");
      lenisRef.current?.start();
    }
    return () => {
      document.documentElement.classList.remove("scroll-locked");
    };
  }, [isLocked]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const checkBackend = useCallback(async () => {
    try {
      const h = await fetchHealth();
      setHealth(h);
    } catch {
      setHealth(null);
    }
  }, []);

  const loadPacks = useCallback(async (lang: Language) => {
    setPacksLoading(true);
    setPacksError(null);
    try {
      const list = await fetchPacks(lang);
      const ordered = [...list].sort(
        (a, b) => SECTOR_ORDER.indexOf(a.pack_id) - SECTOR_ORDER.indexOf(b.pack_id),
      );
      setPacks(ordered);
    } catch {
      setPacksError(UI_COPY[lang].offlineBody);
    } finally {
      setPacksLoading(false);
    }
  }, []);

  useEffect(() => {
    checkBackend();
    loadPacks(language);
    setDemosLoading(true);
    fetchDemoProfiles()
      .then((list) => setDemoProfiles(list))
      .catch(() => setDemoProfiles([]))
      .finally(() => setDemosLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flushPendingDelete = useCallback(() => {
    if (pendingDeleteRef.current) {
      const { id, token } = pendingDeleteRef.current;
      pendingDeleteRef.current = null;
      deleteSession(id, token).catch(() => {});
    }
  }, []);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      flushPendingDelete();
    };
  }, [flushPendingDelete]);

  function showUndo(message: string, onUndo: () => void, onExpire?: () => void) {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoState({ message, onUndo });
    undoTimerRef.current = window.setTimeout(() => {
      setUndoState(null);
      undoTimerRef.current = null;
      onExpire?.();
    }, 5000);
  }

  function triggerUndo() {
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    const fn = undoState?.onUndo;
    setUndoState(null);
    fn?.();
  }

  function scrollToTarget(id: string) {
    if (id === "hospital_guide") {
      openHospitalChecklist();
      return;
    }
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.resize();
      lenisRef.current.scrollTo(el, { offset: -88 });
    } else {
      const top = el.getBoundingClientRect().top + window.scrollY - 88;
      window.scrollTo({ top, behavior: "smooth" });
    }
  }

  function openHospitalChecklist() {
    setWsError(null);
    setSpokenPreview(null);
    setBannerNote(null);
    setWorkspaceMode("hospital_guide");
    setWorkspaceOpen(true);
  }

  function handleSelectPack(pack: PackSummary) {
    setSelectedPack(pack);
    setSessionId(null);
    setSessionToken(null);
    setStep(0);
    setCurrentQuestion(null);
    setPending(null);
    setResults(null);
    setSelectedSchemeId(null);
    setSpokenPreview(null);
    setBannerNote(null);
    setWsError(null);
    setWorkspaceMode("consent");
    setWorkspaceOpen(true);
  }

  function handleOpenPackById(packId: string) {
    const found = packs.find((p) => p.pack_id === packId);
    if (found) handleSelectPack(found);
    else scrollToTarget("sectors");
  }

  async function handleSwitchLanguage(lang: Language, jumpToSectors = false) {
    setLanguage(lang);
    await Promise.all([checkBackend(), loadPacks(lang)]);
    if (jumpToSectors) scrollToTarget("sectors");
  }

  async function handleReplay(messageId: string) {
    setWsError(null);
    setVoicePlaying(true);
    try {
      const res = await requestSpeech(messageId, language);
      if (res.audio_base64 && res.content_type) {
        const audio = new Audio(`data:${res.content_type};base64,${res.audio_base64}`);
        audio.onended = () => setVoicePlaying(false);
        audio.onerror = () => setVoicePlaying(false);
        await audio.play();
        setSpokenPreview(null);
      } else {
        setSpokenPreview(res.text);
        window.setTimeout(() => setVoicePlaying(false), 2400);
      }
      checkBackend();
    } catch (err) {
      setVoicePlaying(false);
      setWsError(err instanceof Error ? err.message : t.offlineBody);
    }
  }

  async function handleAcceptConsent() {
    if (!selectedPack) return;
    setWsLoading(true);
    setWsError(null);
    setSpokenPreview(null);
    try {
      const created = await createSession(selectedPack.pack_id, language, true);
      setSessionId(created.session_id);
      setSessionToken(created.session_token);
      setStep(0);
      setPending(null);
      if (created.first_question) {
        setCurrentQuestion(created.first_question);
        setResults(null);
        setWorkspaceMode("question");
      } else if (created.results) {
        setResults(created.results);
        setWorkspaceMode("result");
      }
    } catch (err) {
      setWsError(err instanceof Error ? err.message : t.offlineBody);
    } finally {
      setWsLoading(false);
    }
  }

  async function handleSubmitValue(value: unknown, source: "tap" | "text" = "tap") {
    if (!sessionId || !sessionToken) return;
    setWsLoading(true);
    setWsError(null);
    setSpokenPreview(null);
    try {
      const res = await submitJsonAnswer(sessionId, sessionToken, {
        value,
        confirmed: false,
        source,
      });
      setStep(res.step);
      if (res.needs_confirmation && res.pending_confirmation) {
        setPending(res.pending_confirmation);
        if (res.next_question) setCurrentQuestion(res.next_question);
      } else if (res.complete && res.results) {
        setPending(null);
        setResults(res.results);
        setWorkspaceMode("result");
      } else if (res.next_question) {
        setPending(null);
        setCurrentQuestion(res.next_question);
      }
    } catch (err) {
      setWsError(err instanceof Error ? err.message : t.didNotUnderstand);
    } finally {
      setWsLoading(false);
    }
  }

  async function handleConfirmPending(overrideValue?: unknown) {
    if (!sessionId || !sessionToken) return;
    setWsLoading(true);
    setWsError(null);
    setSpokenPreview(null);
    try {
      const res = await submitJsonAnswer(sessionId, sessionToken, {
        confirm_pending: true,
        ...(overrideValue !== undefined ? { value: overrideValue } : {}),
      });
      setStep(res.step);
      setPending(null);
      if (res.complete && res.results) {
        setResults(res.results);
        setWorkspaceMode("result");
      } else if (res.next_question) {
        setCurrentQuestion(res.next_question);
      }
    } catch (err) {
      setWsError(err instanceof Error ? err.message : t.didNotUnderstand);
    } finally {
      setWsLoading(false);
    }
  }

  async function handleSubmitVoice(blob: Blob, filename: string) {
    if (!sessionId || !sessionToken) return;
    setWsLoading(true);
    setWsError(null);
    setSpokenPreview(null);
    try {
      const res = await submitVoiceAnswer(sessionId, sessionToken, blob, filename);
      setStep(res.step);
      if (res.pending_confirmation) setPending(res.pending_confirmation);
      checkBackend();
    } catch (err) {
      setWsError(err instanceof Error ? err.message : t.didNotUnderstand);
    } finally {
      setWsLoading(false);
    }
  }

  async function handleGoBackStep() {
    if (!sessionId || !sessionToken) return;
    setWsLoading(true);
    setWsError(null);
    try {
      const res = await goBackOneStep(sessionId, sessionToken);
      setStep(res.step);
      setPending(null);
      if (res.question) setCurrentQuestion(res.question);
    } catch (err) {
      setWsError(err instanceof Error ? err.message : t.offlineBody);
    } finally {
      setWsLoading(false);
    }
  }

  function handleClearWithUndo() {
    flushPendingDelete();
    const snap: ClearedSnapshot = {
      workspaceMode,
      selectedPack,
      sessionId,
      sessionToken,
      step,
      currentQuestion,
      pending,
      results,
      selectedSchemeId,
      bannerNote,
    };
    if (snap.sessionId && snap.sessionToken) {
      pendingDeleteRef.current = { id: snap.sessionId, token: snap.sessionToken };
    }
    setWorkspaceOpen(false);
    setSessionId(null);
    setSessionToken(null);
    setStep(0);
    setCurrentQuestion(null);
    setPending(null);
    setResults(null);
    setSelectedSchemeId(null);
    setSpokenPreview(null);
    setBannerNote(null);

    showUndo(
      t.deletedNotice,
      () => {
        pendingDeleteRef.current = null;
        setSelectedPack(snap.selectedPack);
        setSessionId(snap.sessionId);
        setSessionToken(snap.sessionToken);
        setStep(snap.step);
        setCurrentQuestion(snap.currentQuestion);
        setPending(snap.pending);
        setResults(snap.results);
        setSelectedSchemeId(snap.selectedSchemeId);
        setBannerNote(snap.bannerNote);
        setWorkspaceMode(snap.workspaceMode);
        setWorkspaceOpen(true);
      },
      () => flushPendingDelete(),
    );
  }

  async function handleTryDemo(profile: DemoProfileSummary) {
    setWsError(null);
    setSpokenPreview(null);
    setSelectedSchemeId(null);
    setPending(null);
    setResults(null);
    setSelectedPack(packs.find((p) => p.pack_id === profile.pack_id) ?? null);
    setBannerNote(`Example check: ${profile.name} (made-up details)`);
    setWorkspaceMode("question");
    setWorkspaceOpen(true);
    setWsLoading(true);
    try {
      const res = await startDemoSession(profile.profile_id, language, profile.pack_id);
      setSessionId(res.session_id);
      setSessionToken(res.session_token);
      setResults(res.results);
      setWorkspaceMode("result");
    } catch (err) {
      setWsError(err instanceof Error ? err.message : t.offlineBody);
      setWorkspaceMode("consent");
    } finally {
      setWsLoading(false);
    }
  }

  function stepCarousel(delta: number) {
    const next = slideIdx + delta;
    if (next < 0) {
      setRubberDir("left");
      window.setTimeout(() => setRubberDir(null), 400);
      return;
    }
    if (next >= HERO_SLIDES.length) {
      setRubberDir("right");
      window.setTimeout(() => setRubberDir(null), 400);
      return;
    }
    setSlideIdx(next);
  }

  const searchItems = useMemo<SearchableScheme[]>(
    () =>
      SCHEME_CATALOG.map((item) => ({
        id: item.id,
        packId: item.packId,
        name: item.name[language],
        sector: item.sector[language],
      })),
    [language],
  );

  const activeCard =
    results?.find((r) => r.scheme_id === selectedSchemeId)?.next_step_card ??
    results?.[0]?.next_step_card ??
    null;

  const activeSlide = HERO_SLIDES[slideIdx];

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <div ref={railRef} className="scroll-rail" aria-hidden="true" />

      {!loaderDone && <PageLoader onDone={handleLoaderDone} />}

      <LumoraHeader
        ready={ready}
        language={language}
        menuOpen={menuOpen}
        searchItems={searchItems}
        onSwitchLanguage={(lang) => handleSwitchLanguage(lang, false)}
        onNavigate={scrollToTarget}
        onOpenMenu={(origin) => {
          setMenuOrigin(origin);
          setMenuOpen(true);
        }}
        onOpenHelper={() => setAssistantOpen(true)}
        onSelectSearchResult={handleOpenPackById}
      />

      <main ref={mainRef} id="main" lang={language}>
        {/* HERO — flat #e7e6e3, zero gradients, all previous language & pipeline content integrated */}
        <section id="home" className="hero-section">
          <HeroContours ready={ready} />
          <div
            ref={watermarkRef}
            className={`hero-watermark ${ready ? "ready" : ""}`}
            aria-hidden="true"
          >
            CLEARDESK
          </div>

          <div className={`shell hero-grid ${ready ? "is-shown" : ""}`}>
            <div className="hero-left">
              <div className="reveal-up" style={{ transitionDelay: "160ms" }}>
                <span className="eyebrow">
                  <span className="dot" />
                  <span>{copy.eyebrow}</span>
                </span>
              </div>

              <h1 className="hero-h1">
                {copy.h1Lines.map((line, i) => (
                  <span key={`${language}-${i}`} className="mask-line">
                    <span style={{ transitionDelay: `${220 + i * 100}ms` }}>{line}</span>
                  </span>
                ))}
              </h1>

              <p className="hero-hand-note reveal-up" style={{ transitionDelay: "440ms" }}>
                {copy.handNote}
              </p>

              <p className="hero-sub reveal-up" style={{ transitionDelay: "500ms" }}>
                {copy.heroSub}
              </p>

              {/* Previous big 3-language selector cards integrated cleanly */}
              <div className="reveal-up" style={{ transitionDelay: "560ms" }}>
                <div className="hero-lang-label">{copy.langStartLabel}</div>
                <div className="hero-lang-cards">
                  {LANG_OPTIONS.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      className={`hero-lang-card ${language === item.code ? "active" : ""}`}
                      onClick={() => handleSwitchLanguage(item.code, true)}
                    >
                      <span className="lang-native">{item.native}</span>
                      <span className="lang-meta">
                        <span>{item.sub}</span>
                        <ArrowRightIcon size={13} />
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="hero-ctas reveal-up" style={{ transitionDelay: "640ms" }}>
                <PillButton
                  variant="dark"
                  arrow="right"
                  onClick={() => scrollToTarget("sectors")}
                >
                  {copy.startBtn}
                </PillButton>
                <PillButton variant="outline" onClick={() => scrollToTarget("examples")}>
                  {copy.exampleBtn}
                </PillButton>
              </div>

              <span className="hero-interactive-tip reveal-up" style={{ transitionDelay: "700ms" }}>
                {language === "bn"
                  ? "যেকোনো ফাঁকা জায়গায় ক্লিক বা মাউস ঘোরান"
                  : language === "hi"
                    ? "कहीं भी खाली जगह पर क्लिक करें या माउस घुमाएं"
                    : "Move or click anywhere on the background to ripple"}
              </span>
            </div>

            <HeroCalmAura />

            <div className="hero-right">
              {/* Previous "How every answer works" pipeline card + Hear Voice Promise button */}
              <div ref={pipeCardRef} className="pipe-card reveal-up" style={{ transitionDelay: "340ms" }}>
                <div className="pipe-head">
                  <span style={{ display: "inline-flex", alignItems: "center" }}>
                    <span className="pipe-live-dot" aria-hidden="true" />
                    {copy.pipeTitle}
                  </span>
                  <span className="pipe-year">2026–27</span>
                </div>

                <div className="pipe-steps">
                  <div className="pipe-row">
                    <span className="pipe-icon accent" aria-hidden="true">
                      <Mic size={18} strokeWidth={2.3} />
                    </span>
                    <span className="pipe-text">
                      <strong>{copy.step1}</strong>
                      <small>{copy.step1Meta}</small>
                    </span>
                  </div>

                  <div className="pipe-row">
                    <span className="pipe-icon" aria-hidden="true">
                      <Cpu size={18} strokeWidth={2.3} />
                    </span>
                    <span className="pipe-text">
                      <strong>{copy.step2}</strong>
                      <small>{copy.step2Meta}</small>
                    </span>
                  </div>

                  <div className="pipe-row">
                    <span className="pipe-icon" aria-hidden="true">
                      <Volume2 size={18} strokeWidth={2.3} />
                    </span>
                    <span className="pipe-text">
                      <strong>{copy.step3}</strong>
                      <small>{copy.step3Meta}</small>
                    </span>
                  </div>
                </div>

                <PillButton
                  variant="light"
                  fullWidth
                  onClick={() => handleReplay("sys_consent")}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.65rem" }}>
                    <VoiceWave active={voicePlaying} tone="accent" bars={5} />
                    <span>{copy.hearBtn}</span>
                  </span>
                </PillButton>

                {spokenPreview && <div className="pipe-preview-note">{spokenPreview}</div>}
              </div>

              {/* Compact Lumora HeroCard carousel with rubber-band edge bounce */}
              <div
                className={`hero-card reveal-up ${rubberDir ? `rubber-${rubberDir}` : ""}`}
                style={{ transitionDelay: "440ms" }}
              >
                <button
                  type="button"
                  className="hero-card-clickable"
                  onClick={() => handleOpenPackById(activeSlide.packId)}
                >
                  <div className="hero-card-tile" aria-hidden="true">
                    <LogoMark size={26} />
                  </div>
                  <div className="hero-card-body">
                    <div key={activeSlide.packId} className="hero-card-slide">
                      <div className="hero-card-caption">{activeSlide.caption}</div>
                      <div className="hero-card-title">{activeSlide.title}</div>
                    </div>
                  </div>
                </button>
                <div className="hero-card-foot" style={{ paddingInline: "0.35rem" }}>
                  <div className="card-dots" aria-hidden="true">
                    {HERO_SLIDES.map((s, i) => (
                      <span key={s.packId} className={`card-dot ${i === slideIdx ? "active" : ""}`} />
                    ))}
                  </div>
                  <div className="card-nav-btns">
                    <button
                      type="button"
                      className="round-mini"
                      aria-label="Previous counter"
                      onClick={() => stepCarousel(-1)}
                    >
                      <ArrowRightIcon size={13} className="rot180" />
                    </button>
                    <button
                      type="button"
                      className="round-mini"
                      aria-label="Next counter"
                      onClick={() => stepCarousel(1)}
                    >
                      <ArrowRightIcon size={13} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="partners-block reveal-up" style={{ transitionDelay: "520ms" }}>
                <div className="partners-label">{copy.portalsLabel}</div>
                <div className="partners-grid">
                  {OFFICIAL_PORTALS.map((portal) => (
                    <span key={portal} className="partner-item">
                      <CircleDotIcon size={13} />
                      <span>{portal}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="shell hero-status-bar">
            <span>বাংলা · हिन्दी · English</span>
            <span className="hero-status-mid">No Aadhaar stored</span>
            <button
              type="button"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
              onClick={() => scrollToTarget("sectors")}
            >
              <span>Scroll to explore</span>
              <ArrowDown size={13} />
            </button>
          </div>
        </section>

        {/* ABOUT + Previous 3-Card Bento Strip */}
        <section id="about" className="about-section">
          <div ref={aboutReveal.ref} className={`shell ${aboutReveal.seen ? "is-shown" : ""}`}>
            <div className="about-grid">
              <div className="about-globe-col" style={{ gap: "1rem" }}>
                <span className="eyebrow" style={{ position: "relative" }}>
                  <span className="dot" /> {copy.pipeTitle}
                </span>
                <VoiceSignalMap
                  language={language}
                  active={aboutReveal.seen}
                />
              </div>

              <div>
                <h2 className={`about-statement word-reveal ${aboutReveal.seen ? "is-shown" : ""}`}>
                  {copy.aboutWords.map((w, i) => (
                    <span
                      key={`${language}-${w.text}-${i}`}
                      className={w.muted ? "muted" : undefined}
                      style={{ transitionDelay: `${i * 30}ms` }}
                    >
                      {w.text}
                    </span>
                  ))}
                </h2>

                <div className="about-foot reveal-up" style={{ transitionDelay: "200ms" }}>
                  <span className="muted-text" style={{ fontSize: "0.875rem" }}>
                    {t.assistantSub}
                  </span>
                  <PillButton
                    variant="outline"
                    arrow="right"
                    onClick={() => setAssistantOpen(true)}
                  >
                    {copy.aboutCta}
                  </PillButton>
                </div>
              </div>
            </div>

            {/* Previous 3-card Bento strip from LanguageScreen integrated flatly */}
            <div className="bento-strip">
              <div className="bento-item reveal-up" style={{ transitionDelay: "60ms" }}>
                <span className="bento-icon-box" aria-hidden="true">
                  <ShieldCheck size={20} strokeWidth={2.3} />
                </span>
                <h3>{copy.bento[0].title}</h3>
                <p>{copy.bento[0].body}</p>
              </div>
              <div className="bento-item reveal-up" style={{ transitionDelay: "140ms" }}>
                <span className="bento-icon-box" aria-hidden="true">
                  <FileCheck2 size={20} strokeWidth={2.3} />
                </span>
                <h3>{copy.bento[1].title}</h3>
                <p>{copy.bento[1].body}</p>
              </div>
              <div className="bento-item reveal-up" style={{ transitionDelay: "220ms" }}>
                <span className="bento-icon-box" aria-hidden="true">
                  <Printer size={20} strokeWidth={2.3} />
                </span>
                <h3>{copy.bento[2].title}</h3>
                <p>{copy.bento[2].body}</p>
              </div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE 4-STEP VISIT FLOW (replaces generic We / Check / Clearly pills) */}
        <section className="journey-band" aria-label={copy.journeyEyebrow}>
          <div ref={bandReveal.ref} className={`shell ${bandReveal.seen ? "is-shown" : ""}`}>
            <div className="journey-head reveal-up">
              <div>
                <span className="eyebrow" style={{ marginBottom: "0.55rem" }}>
                  <span className="dot" /> {copy.journeyEyebrow}
                </span>
                <h2 className="journey-title">{copy.journeyTitle}</h2>
              </div>
            </div>

            <div className="journey-grid">
              {[
                {
                  theme: "light",
                  icon: <Mic size={19} strokeWidth={2.3} />,
                  action: () => setAssistantOpen(true),
                },
                {
                  theme: "accent",
                  icon: <ListChecks size={19} strokeWidth={2.3} />,
                  action: () => scrollToTarget("sectors"),
                },
                {
                  theme: "dark",
                  icon: <Scale size={19} strokeWidth={2.3} />,
                  action: () => scrollToTarget("examples"),
                },
                {
                  theme: "outlined",
                  icon: <Printer size={19} strokeWidth={2.3} />,
                  action: openHospitalChecklist,
                },
              ].map((cfg, idx) => {
                const stepItem = copy.journeySteps[idx];
                return (
                  <button
                    key={stepItem.num}
                    type="button"
                    className={`journey-card ${cfg.theme} reveal-up`}
                    style={{ transitionDelay: `${idx * 75}ms` }}
                    onClick={cfg.action}
                  >
                    <div className="journey-top">
                      <span className="journey-num">{stepItem.num}</span>
                      <span className="journey-icon" aria-hidden="true">
                        {cfg.icon}
                      </span>
                    </div>
                    <div className="journey-body">
                      <strong>{stepItem.title}</strong>
                      <p>{stepItem.desc}</p>
                      <span className="journey-cta">
                        <span>{stepItem.cta}</span>
                        <ArrowRightIcon size={13} />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTORS — 4 #0a0a0a cards + integrated Hospital Visit Checklist card */}
        <section id="sectors" className="section-block">
          <div ref={sectorsReveal.ref} className={`shell ${sectorsReveal.seen ? "is-shown" : ""}`}>
            <div className="section-head-center">
              <span className="eyebrow pill">
                <span className="dot" /> {copy.countersEyebrow}
              </span>
              <h2 className="section-h2">
                <span className="mask-line">
                  <span>{t.serviceTitle}</span>
                </span>
              </h2>
              <p className="muted-text" style={{ maxWidth: "48ch", fontSize: "0.96rem" }}>
                {t.serviceSub}
              </p>
            </div>

            {packsLoading ? (
              <div className="sectors-grid" aria-busy="true" aria-label="Loading counters">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="sector-skeleton" />
                ))}
              </div>
            ) : packsError ? (
              <div className="sector-empty-box">
                <strong>{t.offlineTitle}</strong>
                <p className="muted-text">{packsError}</p>
                <PillButton variant="dark" onClick={() => loadPacks(language)}>
                  Retry loading counters
                </PillButton>
              </div>
            ) : (
              <>
                <div ref={sectorsGridRef} className="sectors-grid">
                  {packs.map((pack, idx) => (
                    <button
                      key={pack.pack_id}
                      type="button"
                      className="sector-black-card reveal-up"
                      style={{ transitionDelay: `${idx * 75}ms` }}
                      onClick={() => handleSelectPack(pack)}
                    >
                      <div className="sector-top-row">
                        <span>
                          0{idx + 1} — {pack.scheme_count} {t.verifiedSchemes} · {pack.state}
                        </span>
                        <span className="sector-arrow-badge" aria-hidden="true">
                          <ArrowUpRightIcon size={18} />
                        </span>
                      </div>

                      <div className="sector-center-mark" aria-hidden="true">
                        <span className="sector-icon-badge">
                          <SectorIcon packId={pack.pack_id} />
                        </span>
                        <span className="sector-center-label">{pack.target_group}</span>
                      </div>

                      <div className="sector-bottom">
                        <h3>{pack.title}</h3>
                        <p>{pack.description}</p>
                        <div className="sector-chips">
                          {(SECTOR_TAGS[pack.pack_id] ?? []).map((tag) => (
                            <span key={tag} className="tag-chip-dark">
                              {tag}
                            </span>
                          ))}
                          <span className="tag-chip-dark">
                            {t.lastChecked}: {pack.last_checked}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Integrated Hospital Visit Checklist card (from ServiceScreen, NOT in header) */}
                <button
                  type="button"
                  className="hospital-guide-banner reveal-up"
                  style={{ transitionDelay: "280ms" }}
                  onClick={openHospitalChecklist}
                >
                  <div className="hospital-guide-left">
                    <span className="hospital-guide-icon" aria-hidden="true">
                      <Stethoscope size={24} strokeWidth={2.3} />
                    </span>
                    <div>
                      <span className="hospital-guide-tag">{t.hospitalDemoTag}</span>
                      <h3>{t.hospitalDemoTitle}</h3>
                      <p>{t.hospitalDemoDesc}</p>
                    </div>
                  </div>
                  <span className="example-badge" aria-hidden="true">
                    <ArrowRightIcon size={18} />
                  </span>
                </button>
              </>
            )}
          </div>
        </section>

        {/* EXAMPLES — Previous Benefit Pass demo profiles as Lumora hover-fill rows */}
        <section id="examples" className="section-block">
          <div ref={examplesReveal.ref} className={`shell ${examplesReveal.seen ? "is-shown" : ""}`}>
            <span className="eyebrow" style={{ marginBottom: "0.75rem" }}>
              <span className="dot" /> {copy.examplesEyebrow}
            </span>
            <h2 className="section-h2" style={{ marginBottom: "0.6rem", maxWidth: "20ch" }}>
              <span className="mask-line">
                <span>{copy.examplesTitle}</span>
              </span>
            </h2>
            <p className="muted-text" style={{ marginBottom: "2rem", fontSize: "0.94rem" }}>
              {copy.examplesNote}
            </p>

            {demosLoading ? (
              <div aria-busy="true">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="example-skeleton" />
                ))}
              </div>
            ) : (
              <ul className="examples-list">
                {demoProfiles.map((profile, idx) => (
                  <li
                    key={profile.profile_id}
                    className="reveal-up"
                    style={{ transitionDelay: `${idx * 70}ms` }}
                  >
                    <button
                      type="button"
                      className="example-row"
                      onClick={() => handleTryDemo(profile)}
                    >
                      <span className="example-idx">0{idx + 1}</span>
                      <span className="example-title">
                        <span style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.4rem", marginBottom: "0.25rem" }}>
                          <span className="pass-pill">PASS 0{idx + 1}</span>
                          <span className="pass-stat-pill">{profile.highlight_stat}</span>
                        </span>
                        {profile.name}
                        <span
                          className="muted-text"
                          style={{
                            display: "block",
                            fontSize: "0.84rem",
                            fontWeight: 400,
                            marginTop: "0.2rem",
                          }}
                        >
                          {profile.tag[language]} · {copy.inspectBtn}
                        </span>
                      </span>
                      <span className="example-desc">{profile.subtitle[language]}</span>
                      <span className="example-badge" aria-hidden="true">
                        <ArrowUpRightIcon size={18} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* STATS — #0a0a0a panel with replaying scroll count-up & progress bars */}
        <section id="numbers" className="section-block" style={{ paddingBottom: "2rem" }}>
          <div ref={statsReveal.ref} className={`shell ${statsReveal.seen ? "is-shown" : ""}`}>
            <div ref={statsPanelRef} className="stats-panel reveal-up">
              <span className="eyebrow light">
                <span className="dot" /> {copy.statsEyebrow}
              </span>
              <h2 className="stats-h2">{copy.statsTitle}</h2>
              <ul className="stats-grid">
                <StatCounter target={16} playKey={statsPlayKey} delayMs={0} fillRatio={1} label={copy.statsLabels[0]} />
                <StatCounter target={4} playKey={statsPlayKey} delayMs={110} fillRatio={0.78} label={copy.statsLabels[1]} />
                <StatCounter target={3} playKey={statsPlayKey} delayMs={220} fillRatio={0.62} label={copy.statsLabels[2]} />
                <StatCounter target={0} playKey={statsPlayKey} delayMs={330} fillRatio={0.08} label={copy.statsLabels[3]} />
              </ul>
            </div>
          </div>
        </section>
      </main>

      {/* BLACK FOOTER */}
      <footer className="site-footer">
        <div className="shell footer-inner">
          <div className="footer-cta-row">
            <h2 className="footer-h2">{copy.footerTitle}</h2>
            <PillButton
              variant="light"
              arrow="up-right"
              onClick={() => scrollToTarget("sectors")}
            >
              {copy.startBtn}
            </PillButton>
          </div>

          <div className="footer-cols">
            <div>
              <div className="footer-brand">
                <LogoMark size={20} />
                <span>ClearDesk</span>
              </div>
              <p className="footer-tagline">
                A calm voice helper that makes confusing rules, forms, and visits simple — in your language.
              </p>
            </div>

            <div>
              <div className="footer-col-title">Navigate</div>
              <ul>
                <li>
                  <button type="button" className="footer-link" onClick={() => scrollToTarget("home")}>
                    Home
                  </button>
                </li>
                <li>
                  <button type="button" className="footer-link" onClick={() => scrollToTarget("sectors")}>
                    Counters
                  </button>
                </li>
                <li>
                  <button type="button" className="footer-link" onClick={() => scrollToTarget("about")}>
                    How it works
                  </button>
                </li>
                <li>
                  <button type="button" className="footer-link" onClick={() => scrollToTarget("examples")}>
                    Examples
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <div className="footer-col-title">Counters</div>
              <ul>
                <li>
                  <button type="button" className="footer-link" onClick={() => handleOpenPackById("india_bank")}>
                    Bank accounts & insurance
                  </button>
                </li>
                <li>
                  <button type="button" className="footer-link" onClick={() => handleOpenPackById("india_post")}>
                    Post office savings
                  </button>
                </li>
                <li>
                  <button type="button" className="footer-link" onClick={() => handleOpenPackById("wb_hospital")}>
                    Hospital health cover
                  </button>
                </li>
                <li>
                  <button type="button" className="footer-link" onClick={() => handleOpenPackById("wb_students")}>
                    Student scholarships
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <div className="footer-col-title">Guides</div>
              <ul>
                <li>
                  <button type="button" className="footer-link" onClick={openHospitalChecklist}>
                    Hospital Visit Checklist
                  </button>
                </li>
                <li>
                  <button type="button" className="footer-link" onClick={() => setAssistantOpen(true)}>
                    Ask ClearDesk Helper
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-legal">
            <span>{t.footerDisclaimer}</span>
            <div className="footer-legal-links">
              <span>Built for Sarvam Year-End Hackathon 2026</span>
              <span>© 2026 ClearDesk</span>
            </div>
          </div>
        </div>

        <div className="footer-watermark" aria-hidden="true">
          CLEARDESK
        </div>
      </footer>

      <NavOverlay
        open={menuOpen}
        origin={menuOrigin}
        onClose={() => setMenuOpen(false)}
        onNavigate={scrollToTarget}
        onOpenHelper={() => setAssistantOpen(true)}
      />

      {!workspaceOpen && !assistantOpen && !menuOpen && loaderDone && (
        <button
          type="button"
          className="helper-fab no-print"
          onClick={() => setAssistantOpen(true)}
        >
          <MessageCircleQuestion size={19} strokeWidth={2.4} />
          <span>{t.askAssistantBtn}</span>
        </button>
      )}

      <GuidedWorkspace
        open={workspaceOpen}
        mode={workspaceMode}
        t={t}
        language={language}
        loading={wsLoading}
        pack={selectedPack}
        step={step}
        question={currentQuestion}
        pending={pending}
        results={results}
        selectedCard={activeCard}
        spokenPreview={spokenPreview}
        error={wsError}
        isDemoMode={health?.sarvam_mode !== "live"}
        bannerNote={bannerNote}
        onClose={() => setWorkspaceOpen(false)}
        onAcceptConsent={handleAcceptConsent}
        onReplay={handleReplay}
        onSubmitValue={handleSubmitValue}
        onConfirmPending={handleConfirmPending}
        onCancelPending={() => {
          setPending(null);
          setWsError(null);
        }}
        onSubmitVoice={handleSubmitVoice}
        onGoBackStep={handleGoBackStep}
        onClearWithUndo={handleClearWithUndo}
        onOpenChecklist={(schemeId) => {
          setSelectedSchemeId(schemeId);
          setSpokenPreview(null);
          setWorkspaceMode("checklist");
        }}
        onBackToResults={() => {
          setSpokenPreview(null);
          setWorkspaceMode("result");
        }}
        onOpenHospitalGuide={() => {
          setSpokenPreview(null);
          setWorkspaceMode("hospital_guide");
        }}
        onNotifyUndo={(msg, fn) => showUndo(msg, fn)}
      />

      <AssistantDrawer
        t={t}
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        onAskText={async (q) => {
          const res =
            sessionId && sessionToken
              ? await askAssistantText(sessionId, sessionToken, q)
              : await askPublicAssistantText(q, language, selectedPack?.pack_id ?? "wb_students");
          checkBackend();
          return res;
        }}
        onAskVoice={async (blob, filename) => {
          const res =
            sessionId && sessionToken
              ? await askAssistantVoice(sessionId, sessionToken, blob, filename)
              : await askPublicAssistantVoice(blob, language, filename);
          checkBackend();
          return res;
        }}
      />

      {undoState && <UndoToast message={undoState.message} onUndo={triggerUndo} />}
    </>
  );
}
