import { uaeSectors, type SectorGroup } from "./options.js";

export const experienceLevels = [
  { id: "fresher", label: "Fresher / Entry (0–1 yr)" },
  { id: "junior", label: "Junior / Experienced (1–3 yrs)" },
  { id: "mid", label: "Mid-Level (3–6 yrs)" },
  { id: "senior", label: "Senior / Supervisor (6–10 yrs)" },
  { id: "lead", label: "Manager / Director / Executive (10+ yrs)" },
] as const;

export type ExperienceId = (typeof experienceLevels)[number]["id"];

export const emirates = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah", "Fujairah", "Umm Al Quwain"] as const;
export const salaryPlaces = ["Dubai", "Abu Dhabi", "Sharjah", "Northern Emirates", ...emirates.slice(3)] as const;

const emirateFactor: Record<string, number> = {
  Dubai: 1,
  "Abu Dhabi": 1.06,
  Sharjah: 0.86,
  "Northern Emirates": 0.82,
  Ajman: 0.84,
  "Ras Al Khaimah": 0.83,
  Fujairah: 0.8,
  "Umm Al Quwain": 0.78,
};

type Pair = [number, number];
type RoleBand = { title: string } & Record<ExperienceId, Pair>;

function role(title: string, fresher: Pair, junior: Pair, mid: Pair, senior: Pair, lead: Pair): RoleBand {
  return { title, fresher, junior, mid, senior, lead };
}

const bands: Record<string, RoleBand[]> = {
  education: [
    role("English Teacher", [6500, 10000], [8000, 12000], [10000, 14000], [12000, 16000], [15000, 22000]),
    role("Online English Tutor", [3500, 6000], [4500, 8000], [6000, 11000], [9000, 14000], [12000, 18000]),
    role("School Teacher", [7000, 11000], [9000, 13000], [11000, 15000], [14000, 18000], [16000, 24000]),
    role("Nursery Assistant", [2500, 4000], [3000, 4500], [3500, 5500], [4500, 6500], [5500, 8000]),
    role("Lecturer", [12000, 18000], [15000, 22000], [18000, 28000], [24000, 36000], [32000, 48000]),
  ],
  domestic: [
    role("Housemaid", [1500, 2500], [1800, 2800], [2200, 3200], [2500, 3800], [3000, 4500]),
    role("Nanny / Babysitter", [1800, 2800], [2200, 3500], [2800, 4200], [3500, 5000], [4500, 6500]),
    role("Elderly Caregiver", [1800, 3000], [2500, 3800], [3000, 4500], [4000, 5500], [5000, 7000]),
    role("Household Cook", [1800, 2800], [2200, 3500], [2800, 4000], [3500, 5000], [4500, 6500]),
    role("Private Driver", [2500, 4000], [3000, 4500], [3500, 5500], [4500, 6500], [5500, 8000]),
  ],
  automotive: [
    role("Car Washer", [1500, 2400], [1800, 2800], [2200, 3200], [2800, 4000], [3500, 5000]),
    role("Auto Detailer", [2000, 3200], [2500, 4000], [3200, 4800], [4000, 6000], [5000, 7500]),
    role("Vehicle Mechanic", [2500, 4000], [3500, 5500], [4500, 7000], [6000, 9000], [8000, 12000]),
    role("Tyre Technician", [1800, 2800], [2200, 3500], [2800, 4200], [3500, 5000], [4500, 6500]),
    role("Service Advisor", [4000, 6500], [5500, 8500], [7000, 11000], [9000, 14000], [12000, 18000]),
  ],
  retail: [
    role("Cashier", [2200, 3500], [2800, 4000], [3200, 4800], [4000, 5500], [5000, 7000]),
    role("Sales Associate", [2500, 4000], [3000, 4800], [4000, 6000], [5000, 7500], [6500, 9500]),
    role("Part-Time Promoter", [1800, 3000], [2200, 3500], [2800, 4200], [3500, 5000], [4000, 6000]),
    role("Weekend Retail", [2000, 3200], [2500, 3800], [3000, 4500], [3800, 5200], [4500, 6500]),
    role("Store Supervisor", [4000, 6000], [5000, 7500], [6500, 9500], [8000, 12000], [10000, 15000]),
  ],
  facilities: [
    role("Cleaner", [1500, 2300], [1800, 2800], [2200, 3200], [2800, 4000], [3500, 5000]),
    role("Office Boy / Tea Boy", [1500, 2300], [1800, 2800], [2200, 3200], [2600, 3800], [3200, 4500]),
    role("SIRA Security Guard", [2200, 3200], [2500, 3800], [3000, 4200], [3500, 5000], [4500, 6500]),
    role("Housekeeping", [1600, 2600], [2000, 3200], [2500, 3800], [3200, 4500], [4000, 5500]),
    role("Facility Technician", [3000, 4500], [4000, 6000], [5000, 8000], [7000, 10000], [9000, 13000]),
  ],
  drivers: [
    role("Bike Delivery Rider", [2000, 3800], [2500, 4500], [3000, 5000], [3500, 5500], [4000, 6500]),
    role("Light Driver", [2500, 4000], [3000, 4500], [3500, 5500], [4500, 6500], [5500, 8000]),
    role("Heavy Driver", [3000, 4500], [3500, 5500], [4500, 7000], [5500, 8500], [7000, 10000]),
    role("Chauffeur", [3500, 5500], [4500, 7000], [5500, 9000], [7000, 11000], [9000, 14000]),
    role("Forklift Operator", [2500, 4000], [3000, 4800], [4000, 6000], [5000, 7500], [6500, 9000]),
  ],
  hospitality: [
    role("Kitchen Helper", [1800, 2800], [2200, 3200], [2500, 3800], [3000, 4500], [3500, 5000]),
    role("Waiter / Waitress", [1800, 3200], [2500, 4000], [3000, 4800], [4000, 6000], [5000, 7500]),
    role("Barista", [2500, 4200], [3000, 5000], [4000, 6000], [5000, 7500], [6500, 9500]),
    role("Weekend Hospitality", [1800, 3000], [2200, 3800], [2800, 4500], [3500, 5200], [4200, 6000]),
    role("Hotel Receptionist", [3500, 5500], [4500, 7000], [5500, 8500], [7000, 11000], [9000, 14000]),
  ],
  trades: [
    role("Site Helper", [1500, 2500], [1800, 3000], [2200, 3500], [2800, 4000], [3500, 5000]),
    role("Electrician", [2500, 4000], [3500, 5500], [4500, 7000], [6000, 9000], [8000, 12000]),
    role("Plumber", [2500, 4000], [3500, 5500], [4500, 7000], [6000, 9000], [8000, 12000]),
    role("HVAC Technician", [3000, 4500], [4000, 6500], [5500, 8500], [7000, 11000], [9000, 14000]),
    role("Civil Engineer", [8000, 14000], [12000, 18000], [15000, 24000], [22000, 36000], [30000, 48000]),
  ],
  freshers: [
    role("Fresh Graduate", [3500, 5500], [4500, 7500], [6000, 9000], [8000, 12000], [10000, 15000]),
    role("Graduate Trainee", [3500, 6000], [5000, 7500], [6500, 9500], [8000, 12000], [10000, 15000]),
    role("Junior Admin", [3500, 5500], [4500, 7000], [5500, 8500], [7000, 10000], [9000, 13000]),
    role("Entry-Level Sales", [3000, 5000], [4000, 7000], [5500, 9000], [7000, 12000], [10000, 16000]),
    role("Intern", [2000, 3500], [2500, 4500], [3500, 5500], [4500, 7000], [6000, 9000]),
  ],
  beauty: [
    role("Hair Stylist", [2500, 4500], [3500, 6000], [4500, 8000], [6000, 10000], [8000, 14000]),
    role("Barber", [2200, 4000], [3000, 5000], [4000, 6500], [5000, 8000], [6500, 10000]),
    role("Nail Technician", [2500, 4000], [3000, 5000], [4000, 6500], [5000, 8000], [6500, 9500]),
    role("Spa Therapist", [2500, 4000], [3000, 5000], [4000, 6500], [5500, 8500], [7000, 11000]),
    role("Fitness Trainer", [3000, 5000], [4000, 7000], [5500, 9000], [7000, 12000], [10000, 16000]),
  ],
  "customer-service": [
    role("Virtual Assistant", [3000, 5000], [4000, 6500], [5000, 8000], [6500, 10000], [8000, 13000]),
    role("Remote Customer Support", [3500, 5500], [4000, 6500], [5000, 8000], [6500, 9500], [8000, 12000]),
    role("Call Centre Agent", [3000, 4500], [3500, 5500], [4500, 7000], [5500, 8500], [7000, 11000]),
    role("Receptionist", [3000, 4500], [3500, 5500], [4500, 7000], [5500, 8500], [7000, 11000]),
    role("Executive Assistant", [6000, 9000], [8000, 12000], [10000, 16000], [14000, 22000], [18000, 28000]),
  ],
  technology: [
    role("Software Engineer", [8000, 14000], [12000, 20000], [18000, 30000], [28000, 45000], [40000, 65000]),
    role("Freelance Developer", [7000, 12000], [10000, 18000], [15000, 28000], [22000, 40000], [32000, 55000]),
    role("Data Scientist", [10000, 16000], [16000, 26000], [24000, 38000], [35000, 55000], [48000, 75000]),
    role("Product Manager", [10000, 16000], [16000, 26000], [24000, 40000], [36000, 55000], [50000, 80000]),
    role("Cybersecurity Lead", [12000, 18000], [18000, 28000], [26000, 40000], [38000, 58000], [52000, 80000]),
  ],
  finance: [
    role("Financial Analyst", [8000, 12000], [12000, 18000], [16000, 26000], [25000, 40000], [36000, 55000]),
    role("Relationship Manager", [9000, 14000], [14000, 22000], [20000, 32000], [30000, 48000], [42000, 70000]),
    role("Finance Manager", [14000, 20000], [18000, 28000], [26000, 40000], [38000, 58000], [52000, 85000]),
    role("Investment Director", [18000, 28000], [28000, 45000], [40000, 65000], [55000, 90000], [80000, 140000]),
  ],
  energy: [
    role("Petroleum Engineer", [12000, 18000], [16000, 26000], [24000, 38000], [35000, 55000], [48000, 75000]),
    role("Process Engineer", [10000, 16000], [14000, 22000], [20000, 32000], [30000, 48000], [42000, 65000]),
    role("HSE Manager", [12000, 18000], [16000, 26000], [24000, 38000], [35000, 55000], [48000, 75000]),
    role("Energy Project Director", [20000, 32000], [30000, 48000], [42000, 65000], [58000, 90000], [80000, 130000]),
  ],
  healthcare: [
    role("Registered Nurse", [5000, 8000], [7000, 11000], [9000, 14000], [12000, 18000], [16000, 24000]),
    role("Pharmacist", [7000, 11000], [10000, 15000], [13000, 20000], [18000, 28000], [24000, 38000]),
    role("Specialist Physician", [20000, 35000], [30000, 50000], [45000, 70000], [60000, 95000], [85000, 140000]),
    role("Hospital Director", [22000, 35000], [32000, 50000], [45000, 70000], [60000, 95000], [85000, 140000]),
  ],
  aviation: [
    role("Cabin Crew", [5000, 9000], [7000, 12000], [10000, 16000], [14000, 22000], [18000, 28000]),
    role("Aircraft Engineer", [10000, 16000], [14000, 22000], [20000, 32000], [30000, 48000], [42000, 65000]),
    role("Airline Operations Manager", [12000, 18000], [16000, 26000], [24000, 40000], [36000, 55000], [50000, 80000]),
    role("Aviation Director", [20000, 32000], [28000, 45000], [40000, 65000], [55000, 85000], [75000, 120000]),
  ],
  "real-estate": [
    role("Leasing Agent", [4000, 7000], [6000, 10000], [8000, 14000], [12000, 20000], [16000, 28000]),
    role("Property Consultant", [5000, 9000], [8000, 14000], [12000, 20000], [18000, 30000], [25000, 45000]),
    role("Valuer", [8000, 12000], [12000, 18000], [16000, 26000], [22000, 36000], [30000, 48000]),
    role("Real Estate Director", [18000, 28000], [25000, 40000], [35000, 55000], [48000, 75000], [70000, 120000]),
  ],
  legal: [
    role("Legal Associate", [10000, 16000], [14000, 24000], [22000, 36000], [32000, 52000], [45000, 75000]),
    role("Compliance Officer", [9000, 14000], [14000, 22000], [20000, 32000], [30000, 48000], [42000, 65000]),
    role("Counsel", [16000, 26000], [24000, 40000], [36000, 58000], [50000, 80000], [70000, 120000]),
    role("General Counsel", [25000, 40000], [40000, 65000], [55000, 90000], [75000, 120000], [100000, 180000]),
  ],
  consulting: [
    role("Consultant", [10000, 16000], [16000, 26000], [24000, 40000], [35000, 55000], [48000, 75000]),
    role("Senior Consultant", [14000, 22000], [22000, 36000], [32000, 50000], [45000, 70000], [60000, 95000]),
    role("Engagement Manager", [20000, 32000], [30000, 48000], [42000, 68000], [60000, 90000], [80000, 130000]),
    role("Partner", [35000, 55000], [50000, 80000], [70000, 110000], [95000, 150000], [130000, 220000]),
  ],
  marketing: [
    role("Marketing Executive", [6000, 10000], [8000, 14000], [12000, 20000], [18000, 28000], [24000, 38000]),
    role("Freelance Designer", [4000, 8000], [6000, 12000], [9000, 16000], [14000, 24000], [20000, 35000]),
    role("Performance Marketing Manager", [9000, 14000], [14000, 22000], [20000, 32000], [28000, 45000], [40000, 65000]),
    role("Marketing Director", [16000, 26000], [24000, 40000], [35000, 55000], [48000, 75000], [70000, 120000]),
  ],
  logistics: [
    role("Logistics Coordinator", [4500, 7000], [6000, 10000], [9000, 14000], [12000, 20000], [18000, 28000]),
    role("Warehouse Picker", [2000, 3200], [2500, 4000], [3000, 4500], [3500, 5000], [4000, 6000]),
    role("Procurement Officer", [6000, 10000], [9000, 14000], [12000, 20000], [18000, 28000], [25000, 40000]),
    role("Supply Chain Manager", [12000, 18000], [16000, 26000], [24000, 38000], [34000, 52000], [48000, 75000]),
  ],
  government: [
    role("Administrative Officer", [7000, 11000], [10000, 16000], [14000, 22000], [18000, 28000], [25000, 40000]),
    role("Policy Analyst", [10000, 16000], [14000, 22000], [20000, 32000], [28000, 45000], [40000, 65000]),
    role("Section Head", [14000, 22000], [20000, 32000], [28000, 42000], [36000, 55000], [50000, 80000]),
    role("Director General", [25000, 40000], [35000, 55000], [48000, 75000], [65000, 100000], [90000, 140000]),
  ],
  talent: [
    role("HR Coordinator", [5000, 8000], [7000, 11000], [10000, 16000], [14000, 22000], [18000, 28000]),
    role("Talent Acquisition Partner", [7000, 11000], [10000, 16000], [14000, 24000], [20000, 32000], [28000, 45000]),
    role("HR Business Partner", [10000, 16000], [14000, 24000], [20000, 34000], [30000, 48000], [42000, 70000]),
    role("Chief People Officer", [20000, 32000], [30000, 48000], [42000, 65000], [58000, 90000], [80000, 130000]),
  ],
  manufacturing: [
    role("Production Supervisor", [5000, 8000], [7000, 11000], [10000, 16000], [14000, 22000], [18000, 28000]),
    role("Quality Engineer", [7000, 11000], [10000, 16000], [14000, 22000], [20000, 32000], [28000, 45000]),
    role("Plant Manager", [12000, 18000], [16000, 26000], [24000, 40000], [36000, 58000], [50000, 80000]),
    role("Industrial Director", [18000, 28000], [26000, 42000], [38000, 60000], [52000, 85000], [75000, 120000]),
  ],
  agriculture: [
    role("Landscaper", [1800, 3000], [2200, 3500], [2800, 4200], [3500, 5000], [4500, 6500]),
    role("Irrigation Technician", [2500, 4000], [3000, 4800], [4000, 6000], [5000, 7500], [6500, 9500]),
    role("Farm Supervisor", [3500, 5500], [4500, 7000], [6000, 9000], [8000, 12000], [10000, 15000]),
    role("Marine Technician", [3000, 5000], [4000, 6500], [5500, 8500], [7000, 11000], [9000, 14000]),
  ],
};

export const salarySectors = uaeSectors.map((sector) => ({
  id: sector.id,
  name: sector.en,
  group: sector.group as SectorGroup,
  roles: bands[sector.id] ?? [],
}));

export const packageNotes = [
  "UAE employment income is not subject to personal income tax. These are monthly planning ranges, not a guaranteed offer.",
  "Entry-level and frontline UAE roles — housemaid, car washer, cleaner, office assistant, rider, cashier, guard, kitchen helper — commonly include company accommodation, transport, meals, and the visa on top of the basic monthly salary.",
  "Part-time and remote figures are monthly earnings for the hours usually offered, not a full-time package. A second UAE employer still needs a MOHRE part-time or temporary permit.",
  "Full-time packages often add housing or a furnished room, transport, an annual flight, and medical insurance. End-of-service gratuity is extra: 21 days of basic pay per year for the first five years, then 30 days.",
];

export const salaryFilters = [
  { id: "all", label: "All 25 Sectors" },
  { id: "affordable", label: "Entry-Level UAE Roles" },
  { id: "freshers", label: "Freshers & Entry-Level" },
  { id: "education", label: "Education & Teaching" },
  { id: "service", label: "Service & Skilled Trades" },
  { id: "corporate", label: "Corporate & Executive" },
] as const;

export type SalaryFilterId = (typeof salaryFilters)[number]["id"];

export function sectorsForFilter(filter: SalaryFilterId) {
  if (filter === "education") return salarySectors.filter((sector) => sector.id === "education");
  if (filter === "freshers") return salarySectors.filter((sector) => sector.group === "freshers" || sector.roles.some((item) => item.fresher[0] <= 7500 && item.fresher[1] <= 12000));
  if (filter === "service") return salarySectors.filter((sector) => sector.group === "service");
  if (filter === "corporate") return salarySectors.filter((sector) => sector.group === "corporate");
  if (filter === "affordable") return salarySectors.filter((sector) => sector.roles.some((item) => item.fresher[0] <= 4000));
  return salarySectors;
}

export type SalaryQuote = {
  year: 2026;
  sector: string;
  sectorId: string;
  emirate: string;
  experience: ExperienceId;
  experienceLabel: string;
  focus: { title: string; low: number; high: number };
  roles: { title: string; low: number; high: number }[];
  note: string;
};

function roundAed(value: number) {
  return Math.round(value / 100) * 100;
}

const sectorAliases: Record<string, string> = {
  tech: "technology",
  it: "technology",
  software: "technology",
  ai: "technology",
  data: "technology",
  engineering: "trades",
  civil: "construction",
  construction: "construction",
  health: "healthcare",
  healthcare: "healthcare",
  medical: "healthcare",
  nurse: "healthcare",
  nursing: "healthcare",
  doctor: "healthcare",
  bank: "finance",
  banking: "finance",
  finance: "finance",
  accounting: "finance",
  accountant: "finance",
  audit: "finance",
  teach: "education",
  teacher: "education",
  school: "education",
  education: "education",
  hotel: "hospitality",
  hospitality: "hospitality",
  restaurant: "hospitality",
  chef: "hospitality",
  fb: "hospitality",
  retail: "retail",
  sales: "retail",
  cashier: "retail",
  driver: "logistics",
  delivery: "logistics",
  logistics: "logistics",
  supply: "logistics",
  transport: "logistics",
  security: "security",
  guard: "security",
  clean: "facilities",
  cleaner: "facilities",
  facilities: "facilities",
  maintenance: "facilities",
  domestic: "domestic",
  maid: "domestic",
  nanny: "domestic",
  caregiver: "domestic",
  auto: "automotive",
  automotive: "automotive",
  mechanic: "automotive",
  car: "automotive",
  oil: "energy",
  gas: "energy",
  energy: "energy",
  realestate: "real-estate",
  "real estate": "real-estate",
  property: "real-estate",
  marketing: "marketing",
  media: "marketing",
  hr: "hr",
  human: "hr",
  admin: "admin",
  legal: "legal",
  law: "legal",
  aviation: "aviation",
  airline: "aviation",
  telecom: "telecom",
  government: "government",
  agriculture: "agriculture",
  farm: "agriculture",
  beauty: "beauty",
  salon: "beauty",
  fitness: "fitness",
};

function findSectorAndRole(sectorInput?: string, roleInput?: string) {
  const normSector = (sectorInput ?? "").trim().toLowerCase();
  const normRole = (roleInput ?? "").trim().toLowerCase();

  // 1. Exact sector ID or name match
  let sector = salarySectors.find(
    (item) => item.id.toLowerCase() === normSector || item.name.toLowerCase() === normSector,
  );

  // 2. Alias or partial sector match
  if (!sector && normSector) {
    const aliasId = sectorAliases[normSector] ?? Object.entries(sectorAliases).find(([k]) => normSector.includes(k))?.[1];
    if (aliasId) sector = salarySectors.find((item) => item.id === aliasId);
    if (!sector) {
      sector = salarySectors.find(
        (item) =>
          item.id.toLowerCase().includes(normSector) ||
          item.name.toLowerCase().includes(normSector) ||
          normSector.includes(item.id.toLowerCase()),
      );
    }
  }

  // 3. If role is given, try exact or fuzzy role match within found sector, or across ALL sectors!
  if (normRole) {
    const searchPool = sector ? [sector, ...salarySectors.filter((s) => s.id !== sector!.id)] : salarySectors;
    // Exact role match first
    for (const s of searchPool) {
      const exact = s.roles.find((r) => r.title.toLowerCase() === normRole);
      if (exact) return { sector: s, role: exact };
    }
    // Partial / word overlap role match
    const roleWords = normRole.split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
    let best: { sector: (typeof salarySectors)[number]; role: (typeof salarySectors)[number]["roles"][number]; score: number } | null = null;
    for (const s of searchPool) {
      for (const r of s.roles) {
        const titleLower = r.title.toLowerCase();
        let score = 0;
        if (titleLower.includes(normRole) || normRole.includes(titleLower)) score += 10;
        for (const w of roleWords) {
          if (titleLower.includes(w)) score += 3;
        }
        if (sector && s.id === sector.id && score > 0) score += 2;
        if (score > 0 && (!best || score > best.score)) {
          best = { sector: s, role: r, score };
        }
      }
    }
    if (best) return { sector: best.sector, role: best.role };
  }

  const fallbackSector = sector ?? salarySectors[0]!;
  return { sector: fallbackSector, role: fallbackSector.roles[0]! };
}

export function quoteBenchmarks(input: { sector?: string; role?: string; emirate?: string; experience?: string }): SalaryQuote {
  const { sector, role: matched } = findSectorAndRole(input.sector, input.role);
  const requested = input.experience === "entry" ? "fresher" : input.experience;
  const experience = experienceLevels.find((item) => item.id === requested)?.id ?? "mid";
  const experienceLabel = experienceLevels.find((item) => item.id === experience)?.label ?? "Mid-Level (3–6 yrs)";
  const known = (salaryPlaces as readonly string[]).includes(input.emirate ?? "") || (emirates as readonly string[]).includes(input.emirate ?? "");
  const emirate = known ? input.emirate! : "Dubai";
  const factor = emirateFactor[emirate] ?? 1;
  const span = (band: Pair) => ({ low: roundAed(band[0] * factor), high: roundAed(band[1] * factor) });
  const focus = span(matched[experience]);
  return {
    year: 2026,
    sector: sector.name,
    sectorId: sector.id,
    emirate,
    experience,
    experienceLabel,
    focus: { title: matched.title, ...focus },
    roles: sector.roles.map((item) => ({ title: item.title, ...span(item[experience]) })),
    note: packageNotes[0]!,
  };
}

export function inferSalary(text: string) {
  const { sector, role } = findSectorAndRole(undefined, text);
  return experienceLevels.map((level) => quoteBenchmarks({ sector: sector.id, role: role.title, experience: level.id }));
}
