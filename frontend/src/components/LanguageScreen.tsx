import {
  ArrowRight,
  Cpu,
  FileCheck2,
  Mic,
  Printer,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import type { DemoProfileSummary, Language } from "../types";
import type { UiStrings } from "../i18n";

interface LanguageScreenProps {
  t: UiStrings;
  language: Language;
  demoProfiles: DemoProfileSummary[];
  demoLoadingId: string | null;
  spokenPreview: string | null;
  onSelect: (lang: Language) => void;
  onTryDemo: (profileId: string) => void;
  onHearSample: () => void;
}

const LANG_OPTIONS: { code: Language; native: string; sub: string }[] = [
  { code: "bn", native: "বাংলা", sub: "Bengali" },
  { code: "hi", native: "हिन्दी", sub: "Hindi" },
  { code: "en", native: "English", sub: "Simple EN" },
];

const HERO_COPY: Record<
  Language,
  {
    eyebrow: string;
    titleStart: string;
    titleAccent: string;
    titleEnd: string;
    handNote: string;
    sub: string;
    startLabel: string;
    pipelineTitle: string;
    step1: string;
    step1Meta: string;
    step2: string;
    step2Meta: string;
    step3: string;
    step3Meta: string;
    hearBtn: string;
    bentoTitle: string;
    bento: { title: string; body: string }[];
    demoHeading: string;
    demoNote: string;
    inspectBtn: string;
  }
> = {
  en: {
    eyebrow: "Banks · Post Office · Hospitals · Students",
    titleStart: "Find benefits you",
    titleAccent: "qualify for",
    titleEnd: "in minutes.",
    handNote: "No login · No Aadhaar · No typing required",
    sub: "One clear question at a time for bank accounts, post office savings, hospital cover, and scholarships—in Bengali, Hindi, or English.",
    startLabel: "Choose language to start",
    pipelineTitle: "How every answer works",
    step1: "Listen in your voice",
    step1Meta: "Voice · ≤ 30s clips",
    step2: "Decide with real rules",
    step2Meta: "4 sectors · 16 verified schemes",
    step3: "Read aloud & print slip",
    step3Meta: "Voice reply · take-home slip",
    hearBtn: "Hear voice promise",
    bentoTitle: "Built for banks, post offices, hospitals & campuses",
    bento: [
      {
        title: "4 everyday counters",
        body: "Check Jan Dhan & insurance, savings plans, health cover, and 5 student scholarships.",
      },
      {
        title: "Ask back anytime",
        body: "Confused by a question or paper? Open the polite helper from any screen.",
      },
      {
        title: "Take-home slip",
        body: "Print a clear checklist so you never stand in line twice.",
      },
    ],
    demoHeading: "Try a sample example from each counter",
    demoNote: "Made-up profiles — tap any card to see how it works",
    inspectBtn: "See results",
  },
  hi: {
    eyebrow: "बैंक · पोस्ट ऑफिस · अस्पताल · छात्र",
    titleStart: "जानें कौन सी",
    titleAccent: "योजनाएं सही",
    titleEnd: "हैं मिनटों में।",
    handNote: "बिना लॉगिन · बिना आधार · बिना टाइपिंग",
    sub: "बैंक, डाकघर बचत, अस्पताल कवर और छात्रवृत्ति के लिए बंगाली, हिन्दी या अंग्रेज़ी में एक बार में एक सरल सवाल।",
    startLabel: "शुरू करने के लिए भाषा चुनें",
    pipelineTitle: "हर उत्तर कैसे मिलता है",
    step1: "आपकी आवाज़ सुनता है",
    step1Meta: "आवाज़ · ≤ 30 सेकंड",
    step2: "सरकारी नियम जांचता है",
    step2Meta: "4 क्षेत्र · 16 योजनाएं",
    step3: "बोलकर व पर्ची में देता है",
    step3Meta: "आवाज़ व प्रिंट पर्ची",
    hearBtn: "वॉइस संदेश सुनें",
    bentoTitle: "बैंक, डाकघर, अस्पताल और कॉलेज काउंटर के लिए",
    bento: [
      {
        title: "4 ज़रूरी क्षेत्र",
        body: "जन धन व बीमा, बचत योजनाएं, स्वास्थ्य कवर और 5 छात्र छात्रवृत्तियां।",
      },
      {
        title: "कभी भी सवाल पूछें",
        body: "कोई शब्द या कागज़ समझ न आए? किसी भी स्क्रीन से सहायक से पूछें।",
      },
      {
        title: "प्रिंट करने योग्य पर्ची",
        body: "साफ़ सूची प्रिंट करें ताकि लाइन में दोबारा न लगना पड़े।",
      },
    ],
    demoHeading: "हर काउंटर का एक नमूना देखें",
    demoNote: "काल्पनिक उदाहरण — किसी भी कार्ड पर टैप करें",
    inspectBtn: "परिणाम देखें",
  },
  bn: {
    eyebrow: "ব্যাংক · পোস্ট অফিস · হাসপাতাল · ছাত্রছাত্রী",
    titleStart: "মিনিটেই জানুন",
    titleAccent: "কোন প্রকল্পে",
    titleEnd: "আপনার অধিকার।",
    handNote: "লগইন নেই · আধার নেই · টাইপ করার দরকার নেই",
    sub: "ব্যাংক, ডাকঘর সঞ্চয়, স্বাস্থ্য বিমা ও ছাত্র বৃত্তির জন্য বাংলা, হিন্দি বা ইংরেজিতে একবারে একটি সহজ প্রশ্ন।",
    startLabel: "শুরু করতে ভাষা বেছে নিন",
    pipelineTitle: "প্রতিটি উত্তর যেভাবে মেলে",
    step1: "আপনার কণ্ঠস্বর শোনে",
    step1Meta: "ভয়েস · ≤ ৩০ সেকেন্ড",
    step2: "সরকারি নিয়ম যাচাই করে",
    step2Meta: "৪টি বিভাগ · ১৬টি প্রকল্প",
    step3: "পড়ে শোনায় ও স্লিপ দেয়",
    step3Meta: "ভয়েস ও প্রিন্ট স্লিপ",
    hearBtn: "ভয়েস বার্তা শুনুন",
    bentoTitle: "ব্যাংক, ডাকঘর, হাসপাতাল ও কলেজ কাউন্টারের জন্য",
    bento: [
      {
        title: "৪টি দৈনন্দিন বিভাগ",
        body: "জন ধন ও বিমা, সঞ্চয় প্রকল্প, স্বাস্থ্য কভার ও ৫টি ছাত্র বৃত্তি।",
      },
      {
        title: "যেকোনো সময় প্রশ্ন করুন",
        body: "কোনো প্রশ্ন বা কাগজ না বুঝলে যেকোনো স্ক্রিন থেকে সহায়ককে জিজ্ঞাসা করুন।",
      },
      {
        title: "প্রিন্ট করা চেকলিস্ট",
        body: "পরিষ্কার তালিকা প্রিন্ট করুন যাতে দ্বিতীয়বার লাইনে দাঁড়াতে না হয়।",
      },
    ],
    demoHeading: "প্রতিটি কাউন্টারের একটি উদাহরণ দেখুন",
    demoNote: "কাল্পনিক উদাহরণ — যেকোনো কার্ডে ট্যাপ করুন",
    inspectBtn: "ফলাফল দেখুন",
  },
};

const PASS_THEMES = ["mint", "peach", "peri", "lilac"] as const;

export function LanguageScreen({
  t,
  language,
  demoProfiles,
  demoLoadingId,
  spokenPreview,
  onSelect,
  onTryDemo,
  onHearSample,
}: LanguageScreenProps) {
  const hero = HERO_COPY[language];

  return (
    <section className="landing-stack" lang={language}>
      {/* Clean 2-column Glass Bento Hero — zero overlapping SVGs or tilted stickers */}
      <div className="hero-panel">
        <div className="hero-copy-col">
          <span className="eyebrow-sticker mint">{hero.eyebrow}</span>

          <h1 className="hero-headline">
            {hero.titleStart}{" "}
            <span className="hero-accent-mark">{hero.titleAccent}</span>{" "}
            {hero.titleEnd}
          </h1>

          <p className="hero-hand-caption">{hero.handNote}</p>
          <p className="hero-body">{hero.sub}</p>

          <div className="hero-start-label">{hero.startLabel}</div>
          <div className="hero-lang-grid">
            {LANG_OPTIONS.map((item) => (
              <button
                key={item.code}
                type="button"
                className={`hero-lang-card ${item.code}`}
                onClick={() => onSelect(item.code)}
              >
                <span className="lang-card-native">{item.native}</span>
                <span className="lang-card-meta">
                  {item.sub}
                  <ArrowRight size={14} strokeWidth={2.6} />
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Right column: interactive live architecture card (no overlapping badges) */}
        <div className="pipeline-card">
          <div className="pipeline-card-head">
            <span className="pipeline-label">{hero.pipelineTitle}</span>
            <span className="pipeline-year">2026–27</span>
          </div>

          <div className="pipeline-steps">
            <div className="pipe-row">
              <span className="pipe-icon coral">
                <Mic size={19} strokeWidth={2.5} />
              </span>
              <span className="pipe-text">
                <strong>{hero.step1}</strong>
                <small>{hero.step1Meta}</small>
              </span>
            </div>

            <div className="pipe-row">
              <span className="pipe-icon mint">
                <Cpu size={19} strokeWidth={2.5} />
              </span>
              <span className="pipe-text">
                <strong>{hero.step2}</strong>
                <small>{hero.step2Meta}</small>
              </span>
            </div>

            <div className="pipe-row">
              <span className="pipe-icon peri">
                <Volume2 size={19} strokeWidth={2.5} />
              </span>
              <span className="pipe-text">
                <strong>{hero.step3}</strong>
                <small>{hero.step3Meta}</small>
              </span>
            </div>
          </div>

          <button type="button" className="btn-secondary pipe-hear-btn" onClick={onHearSample}>
            <Volume2 size={18} strokeWidth={2.6} />
            {hero.hearBtn}
          </button>

          {spokenPreview && (
            <div className="pipe-preview-note">{spokenPreview}</div>
          )}
        </div>
      </div>

      {/* Original 3-card Bento strip */}
      <div className="bento-section">
        <div className="section-kicker">{hero.bentoTitle}</div>
        <div className="bento-grid">
          <div className="bento-card tint-butter">
            <span className="bento-icon">
              <ShieldCheck size={20} strokeWidth={2.5} />
            </span>
            <h3>{hero.bento[0].title}</h3>
            <p>{hero.bento[0].body}</p>
          </div>
          <div className="bento-card tint-aqua">
            <span className="bento-icon">
              <FileCheck2 size={20} strokeWidth={2.5} />
            </span>
            <h3>{hero.bento[1].title}</h3>
            <p>{hero.bento[1].body}</p>
          </div>
          <div className="bento-card tint-lilac">
            <span className="bento-icon">
              <Printer size={20} strokeWidth={2.5} />
            </span>
            <h3>{hero.bento[2].title}</h3>
            <p>{hero.bento[2].body}</p>
          </div>
        </div>
      </div>

      {/* Straight, perforated Benefit Pass sample cards — clean spacing, zero overlap */}
      {demoProfiles.length > 0 && (
        <div className="passes-section">
          <div className="passes-header">
            <h2 className="passes-title">{hero.demoHeading}</h2>
            <span className="passes-note">{hero.demoNote}</span>
          </div>

          <div className="passes-grid">
            {demoProfiles.map((p, idx) => (
              <button
                key={p.profile_id}
                type="button"
                className="pass-ticket"
                disabled={demoLoadingId !== null}
                onClick={() => onTryDemo(p.profile_id)}
              >
                <div className={`pass-top ${PASS_THEMES[idx % 4]}`}>
                  <span className="pass-no">PASS 0{idx + 1}</span>
                  <span className="pass-stat">{p.highlight_stat}</span>
                </div>
                <div className="pass-body">
                  <div className="pass-name">{p.name}</div>
                  <div className="pass-sub">{p.subtitle[language]}</div>
                  <div className="pass-tag">{p.tag[language]}</div>
                </div>
                <div className="pass-foot">
                  <span>{demoLoadingId === p.profile_id ? t.processing : hero.inspectBtn}</span>
                  <ArrowRight size={15} strokeWidth={2.7} />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
