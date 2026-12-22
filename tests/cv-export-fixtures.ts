import { BuilderCvSchema } from "../src/lib/builder-model";
import type { ExportPalette } from "../src/lib/templates";

export const palette: ExportPalette = {
  ink: "#0f172a",
  accent: "#a68a68",
  paper: "#ffffff",
  muted: "#64748b",
  soft: "#f5f2eb",
};

const shared = {
  email: "z.mansoori@email.ae",
  phone: "+971 50 123 4567",
  linkedin: "https://www.linkedin.com/in/zayed",
  nationality: "United Arab Emirates",
  visaStatus: "UAE National",
  drivingLicense: "UAE driving licence – light vehicle",
  noticePeriod: "1 month",
  dateOfBirth: "1988-04-12",
  emiratesId: "784-1988-1234567-1",
  languages: [
    { id: "l1", name: "Arabic", level: "Native" },
    { id: "l2", name: "English", level: "Fluent" },
  ],
};

export const englishCv = BuilderCvSchema.parse({
  ...shared,
  fullName: "Zayed Al-Mansoori",
  headline: "Senior Operations Consultant",
  location: "Dubai, United Arab Emirates",
  availability: "Available to join after one month",
  summary:
    "Operations leader with 12+ years of experience in UAE public and private sectors. Experienced in asset management and strategic growth across the GCC region.",
  experience: [
    {
      id: "e1",
      title: "Senior Operations Lead",
      company: "ADNOC Group, Abu Dhabi",
      period: "2019 — Present",
      bullets:
        "Led logistics workflow improvements\nOversaw digital transformation for the regional headquarters\nManaged a cross-functional team across three emirates",
    },
  ],
  education: [
    { id: "d1", degree: "MBA, Strategic Management", school: "American University in Dubai", year: "2014" },
  ],
  skills: "Operations Management, Vendor Negotiation, Stakeholder Reporting",
});

export const arabicCv = BuilderCvSchema.parse({
  ...shared,
  cvLanguage: "ar",
  fullName: "زايد المنصوري",
  headline: "مدير عمليات أول",
  location: "أبوظبي، الإمارات العربية المتحدة",
  availability: "متاح للانضمام خلال شهر",
  summary:
    "خبرة تزيد عن ١٢ عامًا في قطاع النفط والغاز في أبوظبي. قيادة فرق متعددة التخصصات وتحسين كفاءة العمليات وإدارة المشاريع في دولة الإمارات العربية المتحدة.",
  experience: [
    {
      id: "e1",
      title: "مدير عمليات أول",
      company: "ADNOC Group — أبوظبي",
      period: "٢٠١٩ — حتى الآن",
      bullets:
        "قيادة فريق العمليات وتحسين كفاءة سلسلة الإمداد\nالإشراف على التحول الرقمي وتطوير إجراءات العمل\nإدارة فرق متعددة التخصصات في ثلاث إمارات",
    },
  ],
  education: [
    { id: "d1", degree: "ماجستير إدارة الأعمال", school: "الجامعة الأمريكية في دبي", year: "٢٠١٤" },
  ],
  skills: "إدارة العمليات، التفاوض مع الموردين، إدارة المشاريع، التواصل مع أصحاب المصلحة",
});
