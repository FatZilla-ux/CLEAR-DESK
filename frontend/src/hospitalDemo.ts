import type { Language } from "./types";

export interface HospitalStep {
  id: string;
  label: Record<Language, string>;
  desk: Record<Language, string>;
}

export const HOSPITAL_DEMO_STEPS: HospitalStep[] = [
  {
    id: "opd_ticket",
    label: {
      en: "Collect OPD registration slip",
      hi: "OPD पंजीकरण पर्ची लें",
      bn: "OPD রেজিস্ট্রেশন স্লিপ নিন",
    },
    desk: {
      en: "Registration counter (bring ID & old prescriptions)",
      hi: "पंजीकरण काउंटर (पहचानपत्र और पुराने पर्चे साथ रखें)",
      bn: "রেজিস্ট্রেশন কাউন্টার (পরিচয়পত্র ও পুরোনো প্রেসক্রিপশন আনুন)",
    },
  },
  {
    id: "doctor_consult",
    label: {
      en: "See doctor & confirm prescribed tests",
      hi: "डॉक्टर से मिलें और जांच सूची की पुष्टि करें",
      bn: "ডাক্তার দেখান ও দেওয়া পরীক্ষাগুলির তালিকা মিলিয়ে নিন",
    },
    desk: {
      en: "Assigned OPD room",
      hi: "निर्धारित OPD कमरा",
      bn: "নির্ধারিত OPD কক্ষ",
    },
  },
  {
    id: "lab_receipt",
    label: {
      en: "Complete blood/scan tests & keep receipt",
      hi: "खून/स्कैन जांच कराएं और रसीद संभाल कर रखें",
      bn: "রক্ত/স্ক্যান পরীক্ষা করান ও রসিদ যত্ন করে রাখুন",
    },
    desk: {
      en: "Diagnostic counter",
      hi: "डायग्नोस्टिक काउंटर",
      bn: "ডায়াগনস্টিক কাউন্টার",
    },
  },
  {
    id: "pharmacy_check",
    label: {
      en: "Collect medicines & confirm dosage timing",
      hi: "दवाइयां लें और खाने का समय समझें",
      bn: "ওষুধ সংগ্রহ করুন ও খাওয়ার নিয়ম জেনে নিন",
    },
    desk: {
      en: "Hospital pharmacy window",
      hi: "अस्पताल फार्मेसी खिड़की",
      bn: "হাসপাতালের ফার্মেসি কাউন্টার",
    },
  },
  {
    id: "follow_up_date",
    label: {
      en: "Note report collection & follow-up date",
      hi: "रिपोर्ट लेने और अगली विज़िट की तारीख लिख लें",
      bn: "রিপোর্ট সংগ্রহ ও পরবর্তী ভিজিটের তারিখ লিখে রাখুন",
    },
    desk: {
      en: "Help desk / OPD exit",
      hi: "सहायता डेस्क / OPD निकास",
      bn: "হেল্প ডেস্ক / OPD প্রস্থান",
    },
  },
];
