import { BuilderCvSchema, CvContentSchema, type CV, type CvContent } from "./builder-model";

function content(partial: Partial<CvContent>): CvContent {
  return CvContentSchema.parse(partial);
}

const zayedEn = content({
  fullName: "Zayed Al-Mansoori",
  headline: "Senior Operations Consultant",
  location: "Abu Dhabi, United Arab Emirates",
  nationality: "United Arab Emirates",
  visaStatus: "emirati",
  drivingLicense: "light",
  noticePeriod: "1m",
  availability: "Available to join after one month",
  summary:
    "Operations leader with 12 years across Abu Dhabi energy assets and regional headquarters. Builds dependable logistics, vendor, and reporting rhythms for leadership teams working in Arabic and English. Most recently led a multi-emirate operations desk at ADNOC Group.",
  skills:
    "Operations management, Vendor negotiation, Stakeholder reporting, Logistics planning, Arabic and English business communication, HSE coordination",
  experience: [
    {
      id: "z1",
      title: "Senior Operations Lead",
      company: "ADNOC Group, Abu Dhabi",
      period: "2019 — Present",
      bullets:
        "Led logistics workflow improvements across three emirates\nOversaw a digital reporting rollout for the regional headquarters\nCoordinated a cross-functional desk covering marine, land, and vendor schedules",
    },
    {
      id: "z2",
      title: "Operations Supervisor",
      company: "ADNOC Group, Abu Dhabi",
      period: "2014 — 2019",
      bullets:
        "Supervised shift planning for a logistics yard serving offshore crews\nTightened vendor scorecards used in monthly leadership reviews\nTrained new supervisors on handover notes in Arabic and English",
    },
  ],
  education: [
    {
      id: "ze1",
      degree: "MBA, Strategic Management",
      school: "American University in Dubai",
      year: "2014",
    },
  ],
  languages: [
    { id: "zl1", name: "arabic", level: "native" },
    { id: "zl2", name: "english", level: "fluent" },
  ],
});

const zayedAr = content({
  fullName: "زايد المنصوري",
  headline: "مدير عمليات أول",
  location: "أبوظبي، الإمارات العربية المتحدة",
  nationality: "United Arab Emirates",
  visaStatus: "emirati",
  drivingLicense: "light",
  noticePeriod: "1m",
  availability: "متاح للانضمام خلال شهر",
  summary:
    "خبرة تزيد عن ١٢ عامًا في قطاع النفط والغاز في أبوظبي. قيادة فرق متعددة التخصصات وتحسين كفاءة العمليات وإدارة المشاريع في دولة الإمارات العربية المتحدة.",
  skills: "إدارة العمليات، التفاوض مع الموردين، إدارة المشاريع، التواصل مع أصحاب المصلحة، التخطيط اللوجستي",
  experience: [
    {
      id: "z1",
      title: "مدير عمليات أول",
      company: "ADNOC Group — أبوظبي",
      period: "٢٠١٩ — حتى الآن",
      bullets:
        "قيادة فريق العمليات وتحسين كفاءة سلسلة الإمداد\nالإشراف على التحول الرقمي وتطوير إجراءات العمل\nإدارة فرق متعددة التخصصات في ثلاث إمارات",
    },
    {
      id: "z2",
      title: "مشرف عمليات",
      company: "ADNOC Group — أبوظبي",
      period: "٢٠١٤ — ٢٠١٩",
      bullets:
        "الإشراف على تخطيط الورديات في ساحة لوجستية تخدم الأطقم البحرية\nتحسين بطاقات تقييم الموردين المستخدمة في المراجعات الشهرية\nتدريب المشرفين الجدد على محاضر التسليم بالعربية والإنجليزية",
    },
  ],
  education: [
    { id: "ze1", degree: "ماجستير إدارة الأعمال", school: "الجامعة الأمريكية في دبي", year: "٢٠١٤" },
  ],
  languages: [
    { id: "zl1", name: "arabic", level: "native" },
    { id: "zl2", name: "english", level: "fluent" },
  ],
});

const laylaEn = content({
  fullName: "Layla Al-Hashimi",
  headline: "Finance Manager",
  location: "Dubai, United Arab Emirates",
  nationality: "Jordan",
  visaStatus: "golden",
  drivingLicense: "light",
  noticePeriod: "1m",
  availability: "One month notice, based in Dubai",
  summary:
    "Finance manager with eight years in DIFC-regulated asset managers and a regional bank. Comfortable with board packs, management reporting, and audit queries in English, and with stakeholder conversations in Arabic. Looking for a finance leadership seat covering UAE and wider GCC entities.",
  skills:
    "IFRS reporting, Management accounts, Budgeting, Audit coordination, Treasury liaison, Excel and Power BI, Arabic and English reporting",
  experience: [
    {
      id: "l1",
      title: "Finance Manager",
      company: "A DIFC asset manager, Dubai",
      period: "2021 — Present",
      bullets:
        "Own the monthly management pack for two UAE fund entities\nCoordinate external audit queries and the annual financial statements\nPartner with the COO on cash forecasting for capital calls and distributions",
    },
    {
      id: "l2",
      title: "Senior Accountant",
      company: "Regional bank, Amman and Dubai",
      period: "2017 — 2021",
      bullets:
        "Prepared entity reporting for a Dubai representative office\nSupported the IFRS 9 working group with reconciliations the reviewers could trace\nCovered month-end close for a five-person finance desk",
    },
  ],
  education: [
    { id: "le1", degree: "BSc Accounting", school: "University of Jordan", year: "2016" },
  ],
  languages: [
    { id: "ll1", name: "arabic", level: "native" },
    { id: "ll2", name: "english", level: "fluent" },
  ],
});

const laylaAr = content({
  fullName: "ليلى الهاشمي",
  headline: "مديرة مالية",
  location: "دبي، الإمارات العربية المتحدة",
  nationality: "الأردن",
  visaStatus: "golden",
  drivingLicense: "light",
  noticePeriod: "1m",
  availability: "فترة إشعار شهر واحد، مقيمة في دبي",
  summary:
    "مديرة مالية بخبرة ثماني سنوات في مديري أصول خاضعين لرقابة مركز دبي المالي العالمي وفي مصرف إقليمي. أُعد تقارير الإدارة وحزم مجلس الإدارة وأتابع استفسارات التدقيق بالإنجليزية، وأتواصل مع أصحاب المصلحة بالعربية. أبحث عن دور قيادي يغطي كيانات في الإمارات ودول الخليج.",
  skills: "تقارير المعايير الدولية، الحسابات الإدارية، الموازنات، التنسيق مع التدقيق، الخزينة، إكسل وباور بي آي",
  experience: [
    {
      id: "l1",
      title: "مديرة مالية",
      company: "مدير أصول في مركز دبي المالي العالمي، دبي",
      period: "٢٠٢١ — حتى الآن",
      bullets:
        "إعداد حزمة الإدارة الشهرية لكيانين صندوقيين في الإمارات\nتنسيق استفسارات التدقيق الخارجي والقوائم المالية السنوية\nالعمل مع مدير العمليات على التوقعات النقدية لطلبات رأس المال والتوزيعات",
    },
    {
      id: "l2",
      title: "محاسبة أولى",
      company: "مصرف إقليمي، عمّان ودبي",
      period: "٢٠١٧ — ٢٠٢١",
      bullets:
        "إعداد تقارير مكتب تمثيل في دبي\nدعم فريق المعيار الدولي للتقارير المالية رقم ٩ بتسويات يمكن تتبعها\nالمشاركة في الإقفال الشهري لفريق مالي من خمسة أشخاص",
    },
  ],
  education: [{ id: "le1", degree: "بكالوريوس محاسبة", school: "الجامعة الأردنية", year: "٢٠١٦" }],
  languages: [
    { id: "ll1", name: "arabic", level: "native" },
    { id: "ll2", name: "english", level: "fluent" },
  ],
});

export const zayedCv: CV = BuilderCvSchema.parse({
  email: "z.mansoori@email.ae",
  phone: "+971 50 123 4567",
  linkedin: "https://www.linkedin.com/in/zayed-almansoori",
  portfolio: "",
  cvLanguage: "en",
  template: "classic",
  sector: "oil-gas",
  targetRole: "Senior Operations Consultant",
  dateOfBirth: "1988-04-12",
  emiratesId: "784-1988-1234567-1",
  showDateOfBirth: false,
  showEmiratesId: false,
  content: { en: zayedEn, ar: zayedAr },
});

export const laylaCv: CV = BuilderCvSchema.parse({
  email: "layla.hashimi@email.ae",
  phone: "+971 55 440 2198",
  linkedin: "https://www.linkedin.com/in/layla-alhashimi",
  cvLanguage: "ar",
  template: "modern",
  sector: "finance",
  targetRole: "Finance Manager",
  showDateOfBirth: false,
  showEmiratesId: false,
  content: { en: laylaEn, ar: laylaAr },
});

export const sampleCvs = [
  { id: "sample-zayed", name: "Zayed Al-Mansoori", cv: zayedCv },
  { id: "sample-layla", name: "ليلى الهاشمي", cv: laylaCv },
] as const;
