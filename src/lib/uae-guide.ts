export type RentRow = { area: string; studio: string; oneBed: string; twoBed: string };

export type EmirateGuide = {
  name: string;
  lifestyle: string;
  hubs: string;
  commute: string;
  rents: RentRow[];
};

export const visaPathways = [
  {
    name: "Standard employment visa",
    who: "Sponsored by a mainland (MOHRE) or free-zone employer.",
    cost: "Estimated AED 3,000–7,500 in government and typing fees, usually paid by the employer. Inside-country status change costs more than an entry permit.",
    steps: "Offer letter and contract, entry permit or status change, medical fitness, Emirates ID biometrics, health insurance, residence stamping or digital residence.",
  },
  {
    name: "10-year Golden Visa — professionals",
    who: "Specialists with a monthly salary of at least AED 30,000, or the equivalent package recognised for the category.",
    cost: "Estimated AED 2,800–4,800 for typing, medical, Emirates ID, and visa issuance. Confirm the current ICP schedule before you pay.",
    steps: "Salary evidence and attested degree where required, nomination or self-application, entry or status change, medical, biometrics, insurance, 10-year residence.",
  },
  {
    name: "10-year Golden Visa — investors and real estate",
    who: "Investors, and property owners with real estate worth at least AED 2 million.",
    cost: "Estimated AED 3,500–9,000 including valuation or investment evidence, medical, and Emirates ID. Property must meet the current ownership rules.",
    steps: "Title deed or investment proof, valuation if asked, application, medical, biometrics, insurance, residence issuance.",
  },
  {
    name: "10-year Golden Visa — specialised talent",
    who: "Doctors, scientists, creatives, athletes, and other specialised talents nominated under the current talent lists.",
    cost: "Estimated AED 2,800–5,500. Nomination letters can add professional-body fees.",
    steps: "Nomination or evidence of the specialism, application, medical, biometrics, insurance, residence.",
  },
  {
    name: "5-year Green Visa — skilled employees and freelancers",
    who: "Skilled employees and freelancers who meet the salary, licence, and education rules for a self-sponsored five-year residence.",
    cost: "Estimated AED 2,500–6,000 plus the freelance permit if you are not employed.",
    steps: "Eligibility check, permit or employer evidence, application, medical, biometrics, insurance, five-year residence.",
  },
  {
    name: "Remote work / virtual working visa",
    who: "People employed abroad, or business owners, who will live in Dubai or elsewhere in the UAE while working for an employer outside the country.",
    cost: "Estimated AED 1,000–3,500 for the Dubai or federal virtual-working product, plus mandatory insurance.",
    steps: "Proof of remote employment and income, insurance, application, entry, medical and Emirates ID if the product includes residence.",
  },
  {
    name: "Job seeker visit visa",
    who: "Graduates and professionals exploring work, typically for 60, 90, or 120 days.",
    cost: "Estimated AED 1,200–3,800 depending on duration, insurance, and whether a sponsor or a self-apply channel is used.",
    steps: "Eligibility and insurance, application, entry, then convert to residence only after a real job offer.",
  },
  {
    name: "Freelance permit and residence",
    who: "Independent professionals using GoFreelance, RAKEZ, IFZA, Abu Dhabi, or a similar freelance licence.",
    cost: "Estimated AED 7,500–18,000 a year for the permit, establishment card, and residence, depending on the zone and activity.",
    steps: "Choose the activity and zone, issue the permit, medical, biometrics, insurance, residence stamping.",
  },
  {
    name: "Family and dependent sponsorship",
    who: "Residents sponsoring a spouse, children, or, where allowed, parents. Dubai often looks for a minimum salary and an Ejari tenancy.",
    cost: "Estimated AED 2,000–5,500 per dependent, plus insurance and tenancy registration.",
    steps: "Salary certificate, Ejari or Tawtheeq, attested civil documents, medical for adults, biometrics, insurance, residence.",
  },
];

export const visaMethod = [
  "Entry permit, or a status change if you are already in the country.",
  "Medical fitness test at an approved centre.",
  "Emirates ID biometrics.",
  "Health insurance that matches the emirate (DHA in Dubai, Department of Health in Abu Dhabi).",
  "Residence stamping or the digital residence ID.",
];

export const emiratesGuide: EmirateGuide[] = [
  {
    name: "Dubai",
    lifestyle: "The most international emirate, with marina living, downtown towers, and established family districts.",
    hubs: "DIFC, Business Bay, Dubai Internet City, Dubai Media City, Jebel Ali, and the airports.",
    commute: "Sheikh Zayed Road and the Metro carry most office commutes. Marina to DIFC is often 25–45 minutes outside peak.",
    rents: [
      { area: "Dubai Marina", studio: "55,000–75,000", oneBed: "90,000–130,000", twoBed: "140,000–190,000" },
      { area: "Downtown Dubai", studio: "70,000–95,000", oneBed: "110,000–160,000", twoBed: "170,000–240,000" },
      { area: "DIFC", studio: "75,000–100,000", oneBed: "120,000–180,000", twoBed: "190,000–260,000" },
      { area: "Business Bay", studio: "50,000–70,000", oneBed: "80,000–120,000", twoBed: "120,000–170,000" },
      { area: "Jumeirah Village Circle", studio: "38,000–52,000", oneBed: "55,000–80,000", twoBed: "80,000–115,000" },
      { area: "Dubai Silicon Oasis", studio: "32,000–46,000", oneBed: "48,000–70,000", twoBed: "70,000–100,000" },
      { area: "Deira", studio: "32,000–48,000", oneBed: "45,000–70,000", twoBed: "65,000–95,000" },
    ],
  },
  {
    name: "Abu Dhabi",
    lifestyle: "Capital-city pace, island neighbourhoods, and a strong government and energy employer base.",
    hubs: "ADGM on Al Maryah, Corniche offices, Masdar, Yas, and the energy corridor.",
    commute: "Island bridges define peak traffic. Reem to ADGM is often under 20 minutes outside rush hour.",
    rents: [
      { area: "Al Reem Island", studio: "42,000–60,000", oneBed: "70,000–110,000", twoBed: "100,000–150,000" },
      { area: "Yas Island", studio: "48,000–68,000", oneBed: "80,000–120,000", twoBed: "120,000–170,000" },
      { area: "Saadiyat Island", studio: "70,000–95,000", oneBed: "120,000–180,000", twoBed: "180,000–260,000" },
      { area: "Corniche", studio: "55,000–80,000", oneBed: "90,000–140,000", twoBed: "140,000–200,000" },
      { area: "Khalifa City", studio: "32,000–48,000", oneBed: "55,000–85,000", twoBed: "75,000–110,000" },
    ],
  },
  {
    name: "Sharjah",
    lifestyle: "Family housing and cultural institutions, with many residents commuting into Dubai.",
    hubs: "Al Majaz, Sharjah Research and Technology Park, and the industrial areas toward the border.",
    commute: "Al Ittihad and Emirates Road into Dubai can take 45–90 minutes at peak.",
    rents: [
      { area: "Al Majaz", studio: "22,000–32,000", oneBed: "35,000–55,000", twoBed: "48,000–75,000" },
      { area: "Aljada", studio: "28,000–40,000", oneBed: "40,000–65,000", twoBed: "60,000–90,000" },
      { area: "Muwaileh", studio: "18,000–28,000", oneBed: "28,000–45,000", twoBed: "40,000–62,000" },
    ],
  },
  {
    name: "Ajman",
    lifestyle: "A quieter coastal city with lower rents and a short drive into Sharjah or Dubai.",
    hubs: "Ajman Free Zone and the corniche commercial strip.",
    commute: "Ajman to Dubai Media City is often 50–80 minutes at peak.",
    rents: [{ area: "Ajman Corniche", studio: "16,000–26,000", oneBed: "25,000–40,000", twoBed: "36,000–55,000" }],
  },
  {
    name: "Ras Al Khaimah",
    lifestyle: "Beaches, resorts, and a growing industrial and tourism base.",
    hubs: "Al Hamra, RAKEZ, and the port.",
    commute: "RAK to Dubai is a long intercity drive, commonly 60–100 minutes.",
    rents: [{ area: "Al Hamra Village", studio: "28,000–42,000", oneBed: "40,000–70,000", twoBed: "60,000–95,000" }],
  },
  {
    name: "Fujairah",
    lifestyle: "The east-coast emirate, with port, energy, and a smaller city centre.",
    hubs: "Fujairah Port and the city commercial district.",
    commute: "Fujairah to Dubai crosses the mountains and is usually 90–120 minutes.",
    rents: [{ area: "Fujairah City", studio: "14,000–24,000", oneBed: "22,000–38,000", twoBed: "32,000–52,000" }],
  },
  {
    name: "Umm Al Quwain",
    lifestyle: "The smallest emirate, with low-rise housing and easy access to Ras Al Khaimah and Ajman.",
    hubs: "UAQ Free Zone and the marina.",
    commute: "UAQ to Dubai is commonly 50–80 minutes.",
    rents: [{ area: "Umm Al Quwain city", studio: "12,000–20,000", oneBed: "18,000–32,000", twoBed: "28,000–45,000" }],
  },
];

export const rentDisclaimer = "Estimated average rents — verify current listings before signing. Annual figures in AED for unfurnished apartments unless a building markets otherwise.";

export const tenancyTips = [
  "Dubai leases are registered on Ejari. Abu Dhabi uses Tawtheeq. Budget the registration fee and the agency fee, often about 5% in Dubai.",
  "Ask whether the chiller is included. District cooling can add a material monthly bill in newer towers.",
  "DEWA in Dubai, and the local utility elsewhere, usually asks for a refundable deposit before the meters move into your name.",
];

export const partTimePermit = {
  title: "MOHRE part-time and temporary work permits",
  body: "A resident who already holds a work visa may take a second job only with a MOHRE part-time work permit, or a temporary work permit for a short assignment. The part-time employer applies. You need a valid residence visa, and you should not start the second job before the permit is issued. Estimated government charges are a few hundred dirhams; confirm the current MOHRE schedule. Weekend retail, hospitality, promotions, and many remote contracts still need this permit when the work is for a UAE employer.",
};

export const labourRules = [
  { title: "Probation", body: "Probation cannot exceed six months. Notice during probation follows the contract and the current labour rules." },
  { title: "Standard hours", body: "Federal Decree-Law No. 33 of 2021 sets private-sector work at 8 hours a day and 48 hours a week. A ministerial decision can allow up to 9 hours a day in specified hospitality, retail, and security roles." },
  { title: "Workweek", body: "Government, banks, and most corporate offices work Monday to Friday, with Saturday and Sunday as the weekend. Retail, hospitality, and shift roles often use a six-day roster with one mandatory weekly rest day." },
  { title: "Ramadan hours", body: "Private-sector working hours are reduced by 2 hours a day for every employee, fasting or not, with no cut in pay. Federal entities commonly run about 9:00–14:30, Sunday to Thursday, and a shorter Friday. Dress and conduct stay modest. Daytime dining exists in Dubai and Abu Dhabi; be considerate of colleagues who are fasting. Evenings are for Iftar and Suhoor, and malls and the Metro often run later." },
  { title: "Notice period", body: "After probation, notice is the period in the contract, commonly 30 days and sometimes up to 90. It runs both ways." },
  { title: "End-of-service gratuity", body: "After one year, gratuity accrues on basic wage: 21 days a year for the first five years, then 30 days a year. It is capped by the labour rules in force." },
  { title: "Wage Protection System", body: "Mainland and most free-zone salaries must be paid through the Wage Protection System so the payment is on record." },
  { title: "Health insurance", body: "Employers provide medical insurance. Dubai follows the Dubai Health Authority. Abu Dhabi follows the Department of Health. Do not let a visa step proceed without a policy." },
  { title: "Driving licence", body: "Many countries can convert a licence without a test. Others need lessons and a road test at the emirate’s licensing authority. Carry a residence visa before you apply." },
  { title: "Banking", body: "A salary-transfer account usually needs your Emirates ID, visa, and a salary certificate. Credit cards and loans follow the bank’s salary multiple, not the visa alone." },
  { title: "Etiquette", body: "Dress modestly in government offices and malls. Alcohol is licensed. Public affection, photography of people, and criticism of the leadership are taken seriously. Ramadan working hours and public conduct change." },
];

export const emergencyLines = [
  { name: "Police", number: "999" },
  { name: "Ambulance", number: "998" },
  { name: "Civil Defence / Fire", number: "997" },
  { name: "Coast Guard", number: "996" },
  { name: "Electricity and water faults", number: "991 (DEWA) / 800 2332 (TAQA Distribution)" },
  { name: "Non-emergency police", number: "901" },
  { name: "MOHRE labour helpline", number: "600 590000" },
  { name: "ICP immigration", number: "600 522222" },
  { name: "GDRFA Dubai Amer", number: "800 5111" },
  { name: "DHA health", number: "800 342" },
  { name: "Tourist police", number: "901" },
  { name: "Crisis and mental health support", number: "800 4673 (Estijaba, Department of Health)" },
];

export const unemployedPlaybook = [
  { title: "Grace period after cancellation", body: "When a residence visa is cancelled you usually have a grace period before overstay fines start. Employment visas are often about 30 days. Some categories, including certain Golden Visa and family files, run longer, sometimes up to 180 days. Confirm the exact date on your ICP or GDRFA file the day the visa is cancelled. Do not guess." },
  { title: "Overstay fines", body: "After the grace period, overstay is commonly charged at an estimated 50 AED a day, plus later complications at the airport. Settle or change status before the grace ends." },
  { title: "ILOE unemployment insurance", body: "Involuntary Loss of Employment insurance covers subscribed employees who lose work for a reason other than resignation or dismissal for misconduct. You generally need 12 months of subscription. Claim within 30 days of unemployment. The published payout is 60% of basic salary for up to 3 months, capped by your subscription category (about 10,000 or 20,000 AED a month). Confirm eligibility on the ILOE portal before you rely on it." },
  { title: "Change status instead of overstaying", body: "If a new job is not signed before the grace ends, look at a job-seeker visa (60, 90, or 120 days) or a freelance or Green Visa if you qualify. Each has its own estimated fee, listed in the visa section. Start the file before the last day." },
  { title: "Cut fixed costs while you search", body: "Give notice on a high rent if the contract allows, pause unused subscriptions, and cook rather than eat out. Keep the phone plan and transport card. Tell your bank if salary will stop so a loan instalment is not marked late without a conversation." },
  { title: "A 30-day search sprint", body: "Week 1: one CV in Classic or Modern, a 60-second introduction, and a list of 30 target employers. Week 2: ten direct notes to hiring managers and two walk-in days if your field uses them. Week 3: two expos or community hiring mornings, and follow every conversation within 48 hours. Week 4: convert the best lead, or file the next visa before the grace ends." },
];

export const networkingPlaybook = [
  { title: "Free-zone and corporate hubs", body: "Go where the employers already sit: DIFC and DMCC in Dubai, Dubai Internet City, Dubai Media City, JAFZA, and DAFZA; ADGM and Masdar City in Abu Dhabi; Twofour54 for media. A short list of companies on each campus beats a spray of generic applications." },
  { title: "Hiring-manager notes", body: "On LinkedIn, write four lines: the role, one result, why their team, and a ask for a 15-minute call. Follow by email or WhatsApp only after they reply, or when the posting lists a number. Keep the follow-up to: “Following my note of [day]. I am in [emirate] and can meet this week.” One follow-up is enough." },
  { title: "Expos that are worth the badge", body: "DWTC and ADNEC host the shows that actually hire: GITEX, Arab Health, Gulfood, Cityscape, and Big 5, plus smaller industry mornings. Collect five relevant cards, and write to each person the same evening." },
  { title: "Walk-in days", body: "Hospitality, retail, aviation, security, and F&B still hire from walk-in mornings. Carry your passport, Emirates ID or visa copy, a one-page CV, a photo, and relevant tickets or certificates. Ask for the duty manager, not the security desk, and note the name of the person you met." },
  { title: "Recruitment scam protection", body: "Under UAE labour rules the employer pays recruitment fees and the employment visa. Never transfer money to an agency, a “visa fee,” or a personal account to get hired. Before you resign or fly, check the offer and the establishment on MOHRE. If someone pressures you to pay today, walk away." },
];

export const uaeBanks = [
  { name: "Emirates NBD", note: "Largest Dubai bank. Liv. is its digital arm for everyday accounts." },
  { name: "First Abu Dhabi Bank (FAB)", note: "The largest bank by assets, strong for Abu Dhabi salaries." },
  { name: "Abu Dhabi Commercial Bank (ADCB)", note: "Retail and salary accounts across Abu Dhabi and Dubai." },
  { name: "Dubai Islamic Bank (DIB)", note: "Major Islamic bank. Sharia-compliant current and savings accounts." },
  { name: "Mashreq Bank", note: "Mashreq Neo is the app-led account used by many new residents." },
  { name: "Abu Dhabi Islamic Bank (ADIB)", note: "Islamic retail bank with a wide branch network." },
  { name: "Commercial Bank of Dubai (CBD)", note: "Dubai-based retail and salary-transfer accounts." },
  { name: "RAKBANK", note: "Often more open to a first salary account, including some lower packages." },
  { name: "Sharjah Islamic Bank (SIB)", note: "Islamic bank used widely in Sharjah." },
  { name: "HSBC UAE", note: "International bank. Usually wants a higher salary or an existing HSBC relationship." },
  { name: "Standard Chartered UAE", note: "International bank with priority tiers tied to salary or balance." },
  { name: "Wio Bank", note: "Digital bank licensed in the UAE, opened in the app once you are a resident." },
];

export const bankEssentials = [
  "Bring your Emirates ID, passport, residence visa, and a salary certificate or signed offer letter. Some banks also want a tenancy contract.",
  "Staff on a lower salary are often paid onto a WPS payroll card first. A full current account usually follows once the salary is steady.",
  "Many salary-transfer accounts waive the monthly fee if your salary arrives there. Otherwise an estimated balance of about 3,000–5,000 AED is a common way to avoid the fee. Ask for the figure in writing.",
  "Loans and cards are checked against your Al Etihad Credit Bureau (AECB) file. A thin file is normal in month one. Do not apply to five banks in a week.",
];

export const airports = [
  { code: "DXB", name: "Dubai International Airport", note: "Terminals 1, 2, and 3. The Dubai Metro Red Line reaches Terminals 1 and 3." },
  { code: "DWC", name: "Al Maktoum International Airport", note: "Dubai World Central, south of the city. Allow extra time for the road transfer." },
  { code: "AUH", name: "Zayed International Airport", note: "Abu Dhabi. Terminal A is the main passenger terminal." },
  { code: "SHJ", name: "Sharjah International Airport", note: "Closest airport to Sharjah and northern Dubai. Taxis and buses serve the terminal." },
  { code: "RKT", name: "Ras Al Khaimah International Airport", note: "Regional flights. Confirm the last bus or taxi before you land late." },
  { code: "FJR", name: "Fujairah International Airport", note: "East-coast airport. Road transfers to Dubai cross the mountains." },
  { code: "AAN", name: "Al Ain International Airport", note: "Serves Al Ain. Most long-haul passengers still use AUH or DXB." },
];

export const workCalendar = [
  { title: "Private-sector hours", body: "8 hours a day and 48 hours a week under Federal Decree-Law No. 33 of 2021. Specified hospitality, retail, and security roles may run up to 9 hours a day by ministerial decision." },
  { title: "Ramadan reduction", body: "Working hours drop by 2 hours a day for all private-sector employees, fasting and not fasting, with no reduction in pay. Federal entities commonly open about 9:00–14:30, Sunday to Thursday, and a shorter Friday." },
  { title: "The weekend", body: "Monday to Friday is the standard week for government, banking, and corporate offices, with Saturday and Sunday off. A six-day roster with one mandatory rest day is common in retail, hospitality, and shift work." },
  { title: "Ramadan etiquette", body: "Dress respectfully. Eat discreetly if colleagues are fasting; daytime restaurants do open in Dubai and Abu Dhabi. Evenings are for Iftar and Suhoor. Malls and the Metro often extend their hours." },
];

export const foreword = "Kindness, loyalty, and respect are how people thrive here, beside Emirati hospitality and a city of more than 200 nationalities. This guide is for the school leaver, the graduate, the first job, and the executive who has just landed.";

export const populationNote = "Estimated. The UAE has about 10 to 11 million people. Roughly 88% are expatriates from more than 200 nationalities, and about 11 to 12% are Emirati nationals. Large resident communities include India, Pakistan, Bangladesh, the Philippines, Egypt, the UK and wider Europe, Africa, the Levant, the Americas, and the rest of Asia. That mix is why a first job and a senior seat can both find a place.";

export const digitalPlatforms = [
  { name: "UAE PASS", note: "The national digital ID and e-signature used across government and many private portals. Install it on day one." },
  { name: "TAMM", note: "Abu Dhabi’s unified government services." },
  { name: "DubaiNow", note: "Dubai’s super-app for DEWA, Ejari, RTA, residency, and police services." },
  { name: "ICP Smart Services", note: "Federal visas and the Emirates ID." },
  { name: "GDRFA Dubai / Amer", note: "Dubai visa files and Amer service centres." },
  { name: "MOHRE", note: "Labour contracts, WPS salary checks, and complaints." },
  { name: "Dubai REST", note: "Ejari registration and the RERA rental index." },
  { name: "RTA / S'hail", note: "Nol cards, salik, and Dubai public transport." },
  { name: "DEWA", note: "Dubai electricity and water." },
  { name: "AlHosn / DHA / Malaffi", note: "Health records: AlHosn nationally, DHA in Dubai, Malaffi in Abu Dhabi." },
];

export const simRegistration = "Tourist SIMs from e& (Etisalat), du, and Virgin Mobile UAE are often handed out at airport immigration. A resident plan is registered with your Emirates ID and a UAE PASS biometric check. When the Emirates ID is renewed, the line must be re-verified. WhatsApp and FaceTime voice and video calls are restricted on local networks; Microsoft Teams, Zoom, Botim, and GoChat are the usual work tools.";

export const attestationSteps = [
  "Home-country notary or the Ministry of Education, for a degree or school certificate.",
  "Home-country Ministry of Foreign Affairs.",
  "UAE embassy or consulate in that country.",
  "UAE MOFAIC, digital or in person. Teachers, healthcare staff, engineers, and many Golden Visa files also need MOE or KHDA equivalency, and a certified Arabic translation where the authority asks for one.",
];

export const conductRules = [
  { title: "Driving", body: "Drink-driving is zero tolerance: 0.0% blood alcohol. Seatbelts are required in every seat. A handheld phone while driving is a separate fine." },
  { title: "Jaywalking", body: "Cross only at a marked crossing or a footbridge. Jaywalking is commonly fined from AED 400, and the rule is enforced." },
  { title: "E-scooters", body: "Dubai and other emirates require a permit and a helmet in the zones where scooters are allowed. Ride only where the signs say you may." },
  { title: "Medicines", body: "Narcotics are zero tolerance. Check any prescription against the Ministry of Health and Prevention list before you fly, and carry the prescription." },
  { title: "Photography and speech", body: "Do not photograph people, accidents, or government and security buildings without consent. The cybercrime law treats online abuse and defamation as offences." },
];

export const climateRows = [
  { season: "Winter, November–March", range: "18–26°C" },
  { season: "Spring and autumn, April and October", range: "26–35°C" },
  { season: "Summer, May–September", range: "36–46°C and above" },
];

export const middayBreak = "From 15 June to 15 September, MOHRE bans outdoor work at midday, 12:30 to 15:00. Indoor air-conditioning runs everywhere in those months.";

export const taxiLines = [
  { emirate: "Dubai", detail: "RTA Dubai Taxi 800 88088 / 04 208 0808. Apps: Hala Taxi inside Careem, Uber, Yango, DTC." },
  { emirate: "Abu Dhabi and Al Ain", detail: "Abu Dhabi Taxi / TransAD 600 535353. Apps: Abu Dhabi Taxi, Careem, Uber, Yango." },
  { emirate: "Sharjah", detail: "Sharjah Taxi / SRTA 600 525252. App: Careem." },
  { emirate: "Ajman", detail: "Ajman Transport Authority 600 599997. App: Careem." },
  { emirate: "Ras Al Khaimah", detail: "RAK Transport Authority 800 1700. App: Careem." },
  { emirate: "Fujairah", detail: "Fujairah Taxi 09 224 4411 / 600 525252." },
  { emirate: "Umm Al Quwain", detail: "UAQ Taxi 06 765 5525 / 600 525252." },
];

export const intercityBuses = [
  "RTA E100 and E101: Dubai to Abu Dhabi.",
  "RTA E303, E306, and E307: Dubai to Sharjah.",
  "RTA E400: Dubai to Ajman.",
  "RAKTA runs intercity coaches from Ras Al Khaimah.",
  "Pay with Nol in Dubai, Hafilat in Abu Dhabi, and Sayer in Sharjah.",
];

export const starterNote = "School leavers, university graduates, and anyone in a first job can keep a CV on their account, record a one-minute introduction, and download this guide. Create an account before you start applying.";

export const legalDisclaimer = "Visa pathways, estimated fees, rent averages, salary ranges, banking thresholds, transport and emergency numbers, and regulatory summaries are compiled for general informational purposes only. They draw on publicly available official UAE government sources — ICP (icp.gov.ae), GDRFA Dubai (gdrfad.gov.ae), MOHRE (mohre.gov.ae), MOFAIC (mofa.gov.ae), U.AE (u.ae), TAMM (tamm.abudhabi), RTA (rta.ae), and DubaiNow — together with public market estimates. CV Gulf is an independent career platform and is not affiliated with any UAE government authority. Nothing on this site or in the downloadable guide is legal, immigration, tax, or financial advice. Fees, rents, salaries, and rules change without notice. Verify the current requirement on the official portal before you act. CV Gulf accepts no liability for reliance on these estimates.";

export const newcomerEssentials = [
  { title: "Telecom", body: "The networks are e& (Etisalat), du, and Virgin Mobile UAE. A free tourist SIM is often available at airport immigration. A resident plan needs an Emirates ID. Ordinary WhatsApp and FaceTime voice and video calls are restricted on local networks. Microsoft Teams, Zoom, Botim, and GoChat are the usual workarounds." },
  { title: "Transport and tolls", body: "Dubai Metro, tram, and bus use a Nol card. Abu Dhabi buses use Hafilat. Sharjah uses Sayer. Dubai tolls are Salik and Abu Dhabi tolls are Darb; both bill a tag or a plate. Hala Taxi, Careem, and Uber cover most door-to-door trips." },
  { title: "Currency, tax, and climate", body: "The currency is the dirham, pegged at about 3.6725 AED to 1 USD. There is no personal income tax. VAT is 5%. From May to September the afternoon heat is often 40–48°C, and indoor air-conditioning is everywhere. Public holidays follow the Islamic calendar plus fixed national days; confirm dates each year." },
];
