export type Option = { key: string; en: string; ar: string };
export type OptionGroup = "visa" | "driving" | "notice" | "level" | "language" | "sector";

export const visaOptions: Option[] = [
  { key: "emirati", en: "Emirati / UAE National", ar: "مواطن إماراتي" },
  { key: "golden", en: "Golden Visa", ar: "الإقامة الذهبية" },
  { key: "employment", en: "Employment Visa", ar: "تأشيرة عمل" },
  { key: "residence", en: "Residence Visa", ar: "إقامة إماراتية سارية" },
  { key: "visit", en: "Visit Visa", ar: "تأشيرة زيارة" },
  { key: "relocation", en: "Relocation Required", ar: "بحاجة إلى نقل كفالة / تأشيرة" },
  { key: "green", en: "Green Visa", ar: "الإقامة الخضراء" },
  { key: "sponsor", en: "Employment visa via sponsor", ar: "تأشيرة عمل عن طريق الكفيل" },
];

export const drivingOptions: Option[] = [
  { key: "light", en: "UAE driving licence – light vehicle", ar: "رخصة إماراتية – مركبة خفيفة" },
  { key: "heavy", en: "UAE driving licence – heavy vehicle", ar: "رخصة إماراتية – مركبة ثقيلة" },
  { key: "international", en: "International licence", ar: "رخصة دولية" },
  { key: "none", en: "None", ar: "لا يوجد" },
];

export const noticeOptions: Option[] = [
  { key: "immediate", en: "Immediate", ar: "فورًا" },
  { key: "1w", en: "1 week", ar: "أسبوع" },
  { key: "2w", en: "2 weeks", ar: "أسبوعان" },
  { key: "1m", en: "1 month", ar: "شهر" },
  { key: "2m", en: "2 months", ar: "شهران" },
  { key: "3m", en: "3 months", ar: "ثلاثة أشهر" },
];

export const levelOptions: Option[] = [
  { key: "native", en: "Native", ar: "اللغة الأم" },
  { key: "fluent", en: "Fluent", ar: "بطلاقة" },
  { key: "professional", en: "Professional", ar: "مهني" },
  { key: "conversational", en: "Conversational", ar: "محادثة" },
  { key: "basic", en: "Basic", ar: "أساسي" },
];

export const languageOptions: Option[] = [
  { key: "arabic", en: "Arabic", ar: "العربية" },
  { key: "english", en: "English", ar: "الإنجليزية" },
  { key: "hindi", en: "Hindi", ar: "الهندية" },
  { key: "urdu", en: "Urdu", ar: "الأردية" },
  { key: "french", en: "French", ar: "الفرنسية" },
  { key: "tagalog", en: "Tagalog", ar: "التاغالوغ" },
  { key: "russian", en: "Russian", ar: "الروسية" },
  { key: "mandarin", en: "Mandarin", ar: "الصينية" },
  { key: "german", en: "German", ar: "الألمانية" },
  { key: "spanish", en: "Spanish", ar: "الإسبانية" },
  { key: "farsi", en: "Farsi", ar: "الفارسية" },
  { key: "malayalam", en: "Malayalam", ar: "المالايالامية" },
];

export type SectorGroup = "education" | "service" | "freshers" | "corporate";

export type UaeSector = {
  id: string;
  en: string;
  ar: string;
  group: SectorGroup;
  titles: string[];
};

export const uaeSectors: UaeSector[] = [
  { id: "education", group: "education", en: "Education, Teaching & Childcare", ar: "التعليم والتدريس ورعاية الأطفال", titles: ["English Teacher", "School Teacher", "Nursery Assistant", "Private Tutor", "Lecturer", "Online English Tutor"] },
  { id: "domestic", group: "service", en: "Domestic, Household & Caregiving", ar: "العمالة المنزلية والرعاية", titles: ["Housemaid", "Nanny / Babysitter", "Elderly Caregiver", "Private Driver", "Household Cook"] },
  { id: "automotive", group: "service", en: "Automotive, Car Wash & Maintenance", ar: "السيارات وغسيل السيارات والصيانة", titles: ["Car Washer", "Auto Detailer", "Vehicle Mechanic", "Tyre Technician", "Service Advisor"] },
  { id: "retail", group: "service", en: "Retail, Supermarket & Cashier", ar: "التجزئة والسوبرماركت والكاشير", titles: ["Cashier", "Sales Associate", "Store Supervisor", "Merchandiser", "Luxury Retail Advisor", "Part-Time Promoter", "Weekend Retail"] },
  { id: "facilities", group: "service", en: "Security, Cleaning & Facilities Management", ar: "الأمن والنظافة وإدارة المرافق", titles: ["SIRA Security Guard", "Cleaner", "Office Boy / Tea Boy", "Housekeeping", "Lifeguard", "Facility Technician"] },
  { id: "drivers", group: "service", en: "Drivers, Delivery & Transport", ar: "السائقون والتوصيل والنقل", titles: ["Bike Delivery Rider", "Light Driver", "Heavy Driver", "Chauffeur", "Forklift Operator", "Warehouse Picker"] },
  { id: "hospitality", group: "service", en: "Hospitality, F&B & Tourism", ar: "الضيافة والأغذية والسياحة", titles: ["Waiter / Waitress", "Barista", "Kitchen Helper", "Commis Chef", "Hotel Receptionist", "Housekeeping Attendant", "Weekend Hospitality", "Part-Time Event Staff"] },
  { id: "trades", group: "service", en: "Skilled Trades, MEP & Construction", ar: "الحرف والميكانيكا والكهرباء والإنشاءات", titles: ["Electrician", "Plumber", "HVAC Technician", "Mason", "Carpenter", "Painter", "Welder", "Site Helper", "Civil Engineer"] },
  { id: "freshers", group: "freshers", en: "Freshers, Graduates & Internships", ar: "الخريجون الجدد والتدريب", titles: ["Fresh Graduate", "Graduate Trainee", "Junior Admin", "Entry-Level Sales", "Intern"] },
  { id: "beauty", group: "service", en: "Beauty, Salon & Fitness", ar: "التجميل والصالون واللياقة", titles: ["Hair Stylist", "Barber", "Nail Technician", "Spa Therapist", "Fitness Trainer"] },
  { id: "customer-service", group: "service", en: "Customer Service, Call Centre & Admin", ar: "خدمة العملاء ومركز الاتصال والإدارة", titles: ["Receptionist", "Call Centre Agent", "Data Entry Clerk", "Document Controller", "PRO", "Executive Assistant", "Virtual Assistant", "Remote Customer Support"] },
  { id: "technology", group: "corporate", en: "Technology & AI", ar: "التقنية والذكاء الاصطناعي", titles: ["Software Engineer", "Data Scientist", "Product Manager", "Cybersecurity Lead", "Freelance Developer"] },
  { id: "finance", group: "corporate", en: "Finance, Banking & Investments (DIFC / ADGM)", ar: "المالية والمصارف والاستثمار", titles: ["Financial Analyst", "Relationship Manager", "Finance Manager", "Investment Director"] },
  { id: "energy", group: "corporate", en: "Oil, Gas & Energy", ar: "النفط والغاز والطاقة", titles: ["Petroleum Engineer", "Process Engineer", "HSE Manager", "Energy Project Director"] },
  { id: "healthcare", group: "corporate", en: "Healthcare, Nursing & Pharmacy", ar: "الرعاية الصحية والتمريض والصيدلة", titles: ["Registered Nurse", "Pharmacist", "Specialist Physician", "Hospital Director"] },
  { id: "aviation", group: "corporate", en: "Aviation, Airports & Aerospace", ar: "الطيران والمطارات والفضاء", titles: ["Cabin Crew", "Aircraft Engineer", "Airline Operations Manager", "Aviation Director"] },
  { id: "real-estate", group: "corporate", en: "Real Estate, Property & Brokerage", ar: "العقارات والوساطة", titles: ["Property Consultant", "Leasing Agent", "Valuer", "Real Estate Director"] },
  { id: "legal", group: "corporate", en: "Legal, Risk & Compliance", ar: "القانون والمخاطر والامتثال", titles: ["Legal Associate", "Compliance Officer", "Counsel", "General Counsel"] },
  { id: "consulting", group: "corporate", en: "Management Consulting & Strategy", ar: "الاستشارات الإدارية والاستراتيجية", titles: ["Consultant", "Senior Consultant", "Engagement Manager", "Partner"] },
  { id: "marketing", group: "corporate", en: "Marketing, Media & E-Commerce", ar: "التسويق والإعلام والتجارة الإلكترونية", titles: ["Marketing Executive", "Performance Marketing Manager", "Brand Manager", "Marketing Director", "Freelance Designer"] },
  { id: "logistics", group: "corporate", en: "Supply Chain, Maritime & Logistics", ar: "سلاسل الإمداد والبحرية والخدمات اللوجستية", titles: ["Logistics Coordinator", "Procurement Officer", "Supply Chain Manager", "Port Operations Director"] },
  { id: "government", group: "corporate", en: "Government & Public Sector", ar: "الحكومة والقطاع العام", titles: ["Administrative Officer", "Policy Analyst", "Section Head", "Director General"] },
  { id: "talent", group: "corporate", en: "Human Resources & Recruitment", ar: "الموارد البشرية والتوظيف", titles: ["HR Coordinator", "Talent Acquisition Partner", "HR Business Partner", "Chief People Officer"] },
  { id: "manufacturing", group: "corporate", en: "Manufacturing, Factory & Industrials", ar: "التصنيع والمصانع والصناعات", titles: ["Production Supervisor", "Quality Engineer", "Plant Manager", "Industrial Director"] },
  { id: "agriculture", group: "service", en: "Agriculture, Landscaping & Marine", ar: "الزراعة والتنسيق والقطاع البحري", titles: ["Farm Supervisor", "Landscaper", "Irrigation Technician", "Marine Technician"] },
];

const titleHints: { test: RegExp; id: string }[] = [
  { test: /online english tutor|english teacher|school teacher|nursery|private tutor|\btutor\b|lecturer|\bteacher\b/i, id: "education" },
  { test: /virtual assistant|remote customer/i, id: "customer-service" },
  { test: /freelance developer/i, id: "technology" },
  { test: /freelance designer/i, id: "marketing" },
  { test: /part-time promoter|weekend retail/i, id: "retail" },
  { test: /weekend hospitality|part-time event/i, id: "hospitality" },
  { test: /housemaid|house maid|\bmaid\b|nanny|babysitter|elderly|caregiver|household cook/i, id: "domestic" },
  { test: /car wash|detailer|mechanic|tyre|tire tech|service advisor/i, id: "automotive" },
  { test: /cashier|sales associate|merchandiser|store supervisor|supermarket/i, id: "retail" },
  { test: /security guard|\bsira\b|\bcleaner\b|office boy|tea boy|lifeguard|facility technician/i, id: "facilities" },
  { test: /delivery rider|bike rider|\bdriver\b|chauffeur|forklift|warehouse picker/i, id: "drivers" },
  { test: /waiter|waitress|barista|kitchen helper|commis|hotel receptionist/i, id: "hospitality" },
  { test: /electrician|plumber|hvac|mason|carpenter|painter|welder|site helper|civil engineer/i, id: "trades" },
  { test: /fresh graduate|fresher|graduate trainee|\bintern\b|entry-level sales|junior admin/i, id: "freshers" },
  { test: /hair stylist|barber|nail technician|spa therapist|fitness trainer/i, id: "beauty" },
  { test: /call centre|call center|data entry|document controller|\bpro\b|executive assistant|receptionist/i, id: "customer-service" },
  { test: /software|data scientist|product manager|cyber/i, id: "technology" },
  { test: /finance manager|financial analyst|investment director|banker/i, id: "finance" },
  { test: /petroleum|oil|gas|hse manager/i, id: "energy" },
  { test: /nurse|pharmacist|physician|hospital/i, id: "healthcare" },
];

export function suggestSector(text: string) {
  const trimmed = text.trim();
  if (trimmed.length < 3) return null;
  const hint = titleHints.find((item) => item.test.test(trimmed));
  if (hint) return uaeSectors.find((sector) => sector.id === hint.id) ?? null;
  const hay = trimmed.toLowerCase();
  return uaeSectors.find((sector) => sector.titles.some((title) => hay.includes(title.toLowerCase())) || hay.includes(sector.en.toLowerCase())) ?? null;
}

export const sectorOptions: Option[] = uaeSectors.map((sector) => ({ key: sector.id, en: sector.en, ar: sector.ar }));

export const optionGroups: Record<OptionGroup, Option[]> = {
  visa: visaOptions,
  driving: drivingOptions,
  notice: noticeOptions,
  level: levelOptions,
  language: languageOptions,
  sector: sectorOptions,
};

const aliases: Record<string, string> = {
  "uae national": "emirati",
  emirati: "emirati",
  citizen: "emirati",
  "مواطن إماراتي": "emirati",
  "valid uae residence visa": "residence",
  "residence visa": "residence",
  "إقامة إماراتية سارية": "residence",
  "golden visa": "golden",
  "الإقامة الذهبية": "golden",
  "green visa": "green",
  "الإقامة الخضراء": "green",
  "visit visa": "visit",
  "تأشيرة زيارة": "visit",
  "employment visa": "employment",
  "تأشيرة عمل": "employment",
  "employment visa via sponsor": "sponsor",
  "تأشيرة عمل عن طريق الكفيل": "sponsor",
  "not in uae / need visa": "relocation",
  "relocation required": "relocation",
  "خارج الإمارات / بحاجة إلى تأشيرة": "relocation",
  "بحاجة إلى نقل كفالة / تأشيرة": "relocation",
  "uae driving licence – light vehicle": "light",
  "uae driving license – light vehicle": "light",
  "uae light vehicle": "light",
  "رخصة إماراتية – مركبة خفيفة": "light",
  "uae heavy vehicle": "heavy",
  "uae driving licence – heavy vehicle": "heavy",
  "رخصة إماراتية – مركبة ثقيلة": "heavy",
  "international licence": "international",
  "international license": "international",
  "رخصة دولية": "international",
  none: "none",
  "لا يوجد": "none",
  immediate: "immediate",
  "فورًا": "immediate",
  فورا: "immediate",
  "1 week": "1w",
  أسبوع: "1w",
  "2 weeks": "2w",
  أسبوعان: "2w",
  "1 month": "1m",
  شهر: "1m",
  "2 months": "2m",
  شهران: "2m",
  "3 months": "3m",
  "ثلاثة أشهر": "3m",
  native: "native",
  "اللغة الأم": "native",
  fluent: "fluent",
  بطلاقة: "fluent",
  professional: "professional",
  مهني: "professional",
  conversational: "conversational",
  محادثة: "conversational",
  basic: "basic",
  أساسي: "basic",
  arabic: "arabic",
  العربية: "arabic",
  english: "english",
  الإنجليزية: "english",
  "united arab emirates": "uae-country",
  "الإمارات العربية المتحدة": "uae-country",
};

const countryLabels: Record<string, { en: string; ar: string }> = {
  "uae-country": { en: "United Arab Emirates", ar: "الإمارات العربية المتحدة" },
};

const allOptions = [
  ...visaOptions,
  ...drivingOptions,
  ...noticeOptions,
  ...levelOptions,
  ...languageOptions,
  ...sectorOptions,
];

export function resolveOption(value: string): Option | { key: string; en: string; ar: string } | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const direct = allOptions.find((option) => option.key === trimmed);
  if (direct) return direct;
  const alias = aliases[trimmed.toLowerCase()] ?? aliases[trimmed];
  if (!alias) return null;
  if (alias === "uae-country") return { key: alias, ...countryLabels[alias]! };
  return allOptions.find((option) => option.key === alias) ?? null;
}

export function canonicalValue(value: string): string {
  return resolveOption(value)?.key ?? value;
}

export function documentValue(value: string, language: "en" | "ar"): string {
  const match = resolveOption(value);
  if (!match) return value;
  return language === "ar" ? match.ar : match.en;
}

export function optionLabel(group: OptionGroup, key: string, language: "en" | "ar"): string {
  const match = optionGroups[group].find((option) => option.key === key);
  if (!match) return documentValue(key, language);
  return language === "ar" ? match.ar : match.en;
}
