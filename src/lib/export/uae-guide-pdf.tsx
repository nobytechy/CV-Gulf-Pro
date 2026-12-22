import { Document, Font, Image, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import {
  airports,
  attestationSteps,
  bankEssentials,
  climateRows,
  conductRules,
  digitalPlatforms,
  emergencyLines,
  emiratesGuide,
  foreword,
  intercityBuses,
  labourRules,
  legalDisclaimer,
  middayBreak,
  networkingPlaybook,
  newcomerEssentials,
  partTimePermit,
  populationNote,
  rentDisclaimer,
  simRegistration,
  starterNote,
  taxiLines,
  tenancyTips,
  uaeBanks,
  unemployedPlaybook,
  visaMethod,
  visaPathways,
  workCalendar,
} from "../uae-guide";

let fontsReady = false;

function publicFile(folder: "fonts" | "images", name: string) {
  if (typeof window === "undefined") return new URL(`../../../public/${folder}/${name}`, import.meta.url).pathname;
  return `/${folder}/${name}`;
}

function fontFile(name: string) {
  return publicFile("fonts", name);
}

function registerGuideFonts() {
  if (fontsReady) return;
  Font.register({
    family: "NotoSans",
    fonts: [
      { src: fontFile("NotoSans-Regular.ttf"), fontWeight: 400 },
      { src: fontFile("NotoSans-Bold.ttf"), fontWeight: 700 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
  fontsReady = true;
}

const ink = "#0f172a";
const gold = "#c5a47e";
const sand = "#f5f2eb";
const paper = "#fbfaf7";

const styles = StyleSheet.create({
  page: { paddingTop: 44, paddingBottom: 44, paddingLeft: 40, paddingRight: 40, fontFamily: "NotoSans", fontSize: 9, lineHeight: 1.35, color: ink, backgroundColor: paper },
  runHead: { position: "absolute", top: 18, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 0.6, borderBottomColor: gold, paddingBottom: 4 },
  runHeadText: { fontSize: 8, color: ink },
  runFoot: { position: "absolute", bottom: 18, left: 40, right: 40, textAlign: "center", fontSize: 8, color: ink },
  h2: { fontSize: 13, fontWeight: 700, marginTop: 8, marginBottom: 6, textAlign: "center" },
  rule: { height: 0.8, backgroundColor: gold, marginBottom: 8 },
  h3: { fontSize: 10, fontWeight: 700, marginBottom: 2 },
  body: { fontSize: 9, marginBottom: 3 },
  muted: { fontSize: 8, color: "#57534e", marginBottom: 6 },
  card: { marginBottom: 6, padding: 6, backgroundColor: "#ffffff", borderWidth: 0.4, borderColor: "#e8e2d4" },
  row: { flexDirection: "row", alignItems: "flex-start" },
  cell: { fontSize: 8, paddingVertical: 3, paddingHorizontal: 4 },
  headCell: { fontSize: 8, fontWeight: 700, paddingVertical: 3, paddingHorizontal: 4, color: "#fbfaf7" },
});

function Running() {
  return (
    <>
      <View style={styles.runHead} fixed>
        <Text style={styles.runHeadText}>CV Gulf</Text>
        <Text style={styles.runHeadText}>UAE Visa & Relocation Guide 2026</Text>
      </View>
      <Text
        style={styles.runFoot}
        fixed
        render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
      />
    </>
  );
}

function Sheet({ children }: { children: ReactNode }) {
  return (
    <Page size="A4" style={styles.page}>
      <Running />
      {children}
    </Page>
  );
}

function Title({ children }: { children: string }) {
  return (
    <View>
      <Text style={styles.h2}>{children}</Text>
      <View style={styles.rule} />
    </View>
  );
}

function GuideDocument() {
  return (
    <Document title="CV Gulf UAE Visa and Relocation Guide 2026" author="CV Gulf">
      <Page size="A4" style={{ padding: 0, fontFamily: "NotoSans", backgroundColor: "#020617" }}>
        <View style={{ margin: 32, borderWidth: 1, borderColor: gold, flex: 1, alignItems: "center", paddingTop: 28, paddingHorizontal: 36 }}>
          <Image src={publicFile("images", "dubai-hero-skyline.jpg")} style={{ width: 460, height: 210 }} />
          <Text style={{ color: gold, fontSize: 10, letterSpacing: 2, marginTop: 18 }}>CV GULF</Text>
          <Text style={{ color: paper, fontSize: 24, fontWeight: 700, textAlign: "center", marginTop: 10 }}>UAE Visa & Relocation Guide</Text>
          <View style={{ width: 72, height: 1, backgroundColor: gold, marginTop: 12 }} />
          <Text style={{ color: gold, fontSize: 11, marginTop: 8 }}>2026 edition</Text>
          <Text style={{ color: paper, fontSize: 10, textAlign: "center", marginTop: 16, lineHeight: 1.45 }}>{foreword}</Text>
        </View>
        <Text style={{ position: "absolute", bottom: 22, left: 0, right: 0, textAlign: "center", color: gold, fontSize: 8 }} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </Page>
      <Sheet>
        <Title>Contents</Title>
        {[
          "1. Visa pathways and estimated costs",
          "2. Seven emirates and estimated rents",
          "3. Labour law, hours, and part-time permits",
          "4. When you are unemployed",
          "5. How to get hired, and how to avoid a scam",
          "6. Banks and opening an account",
          "7. Airports",
          "8. Workweek, Ramadan, and first weeks",
          "9. People, apps, documents, and conduct",
          "10. Taxis, buses, and emergency numbers",
        ].map((line) => (
          <Text key={line} style={{ fontSize: 11, textAlign: "center", marginBottom: 8 }}>{line}</Text>
        ))}
        <Text style={styles.muted}>Every fee and rent is an estimate. Confirm it with the authority or the listing before you pay or sign.</Text>
      </Sheet>
      <Sheet>
        <Title>Visa pathways and estimated costs</Title>
        {visaPathways.map((item) => (
          <View key={item.name} style={styles.card} wrap={false}>
            <Text style={styles.h3}>{item.name}</Text>
            <Text style={styles.body}>{item.who}</Text>
            <Text style={styles.body}>Estimated. {item.cost}</Text>
            <Text style={styles.muted}>{item.steps}</Text>
          </View>
        ))}
        <Text style={styles.h3}>How a residence file usually moves</Text>
        {visaMethod.map((step, index) => (
          <Text key={step} style={styles.body}>{index + 1}. {step}</Text>
        ))}
      </Sheet>
      <Sheet>
        <Title>Seven emirates and estimated rents</Title>
        <Text style={styles.muted}>{rentDisclaimer} Annual AED.</Text>
        {emiratesGuide.map((emirate) => (
          <View key={emirate.name}>
            <Text style={styles.h3}>{emirate.name}</Text>
            <Text style={styles.body}>{emirate.lifestyle}</Text>
            <Text style={styles.body}>Hubs. {emirate.hubs}</Text>
            <Text style={styles.muted}>Commute. {emirate.commute}</Text>
            <View style={[styles.row, { backgroundColor: "#020617" }]} wrap={false}>
              <Text style={[styles.headCell, { width: 155 }]}>Area</Text>
              <Text style={[styles.headCell, { width: 120 }]}>Studio</Text>
              <Text style={[styles.headCell, { width: 120 }]}>1-bed</Text>
              <Text style={[styles.headCell, { width: 120 }]}>2-bed</Text>
            </View>
            {emirate.rents.map((row, index) => (
              <View key={row.area} style={[styles.row, { backgroundColor: index % 2 ? sand : "#ffffff" }]} wrap={false}>
                <Text style={[styles.cell, { width: 155 }]}>{row.area}</Text>
                <Text style={[styles.cell, { width: 120 }]}>{row.studio}</Text>
                <Text style={[styles.cell, { width: 120 }]}>{row.oneBed}</Text>
                <Text style={[styles.cell, { width: 120 }]}>{row.twoBed}</Text>
              </View>
            ))}
          </View>
        ))}
        <Text style={[styles.h3, { marginTop: 8 }]}>Before you sign</Text>
        {tenancyTips.map((tip) => <Text key={tip} style={styles.body}>{tip}</Text>)}
      </Sheet>
      <Sheet>
        <Title>Labour law, hours, and part-time work</Title>
        <View style={styles.card} wrap={false}>
          <Text style={styles.h3}>{partTimePermit.title}</Text>
          <Text style={styles.body}>{partTimePermit.body}</Text>
        </View>
        {labourRules.map((rule) => (
          <View key={rule.title} style={styles.card} wrap={false}>
            <Text style={styles.h3}>{rule.title}</Text>
            <Text style={styles.body}>{rule.body}</Text>
          </View>
        ))}
      </Sheet>
      <Sheet>
        <Title>When you are unemployed</Title>
        {unemployedPlaybook.map((item) => (
          <View key={item.title} style={styles.card} wrap={false}>
            <Text style={styles.h3}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </View>
        ))}
        <Title>How hiring actually happens</Title>
        {networkingPlaybook.map((item) => (
          <View key={item.title} style={styles.card} wrap={false}>
            <Text style={styles.h3}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </View>
        ))}
      </Sheet>
      <Sheet>
        <Title>Banks and opening an account</Title>
        {uaeBanks.map((bank, index) => (
          <View key={bank.name} style={[styles.row, { backgroundColor: index % 2 ? sand : "#ffffff" }]} wrap={false}>
            <Text style={[styles.cell, { width: 180, fontWeight: 700 }]}>{bank.name}</Text>
            <Text style={[styles.cell, { width: 335 }]}>{bank.note}</Text>
          </View>
        ))}
        <View style={{ height: 8 }} />
        {bankEssentials.map((line) => <Text key={line} style={styles.body}>{line}</Text>)}
        <Title>Airports</Title>
        <View style={[styles.row, { backgroundColor: "#020617" }]} wrap={false}>
          <Text style={[styles.headCell, { width: 50 }]}>Code</Text>
          <Text style={[styles.headCell, { width: 190 }]}>Airport</Text>
          <Text style={[styles.headCell, { width: 275 }]}>Notes</Text>
        </View>
        {airports.map((airport, index) => (
          <View key={airport.code} style={[styles.row, { backgroundColor: index % 2 ? sand : "#ffffff" }]} wrap={false}>
            <Text style={[styles.cell, { width: 50, fontWeight: 700 }]}>{airport.code}</Text>
            <Text style={[styles.cell, { width: 190 }]}>{airport.name}</Text>
            <Text style={[styles.cell, { width: 275 }]}>{airport.note}</Text>
          </View>
        ))}
      </Sheet>
      <Sheet>
        <Title>People, apps, and documents</Title>
        <Text style={styles.body}>{populationNote}</Text>
        <Text style={styles.body}>{starterNote}</Text>
        {digitalPlatforms.map((item) => (
          <View key={item.name} style={styles.card} wrap={false}>
            <Text style={styles.h3}>{item.name}</Text>
            <Text style={styles.body}>{item.note}</Text>
          </View>
        ))}
        <Text style={styles.h3}>SIM registration</Text>
        <Text style={styles.body}>{simRegistration}</Text>
        <Text style={styles.h3}>Attestation</Text>
        {attestationSteps.map((step, index) => <Text key={step} style={styles.body}>{index + 1}. {step}</Text>)}
      </Sheet>
      <Sheet>
        <Title>Conduct and climate</Title>
        {conductRules.map((item) => (
          <View key={item.title} style={styles.card} wrap={false}>
            <Text style={styles.h3}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </View>
        ))}
        <View style={[styles.row, { backgroundColor: "#020617" }]} wrap={false}>
          <Text style={[styles.headCell, { width: 360 }]}>Season</Text>
          <Text style={[styles.headCell, { width: 155 }]}>Typical range</Text>
        </View>
        {climateRows.map((row, index) => (
          <View key={row.season} style={[styles.row, { backgroundColor: index % 2 ? sand : "#ffffff" }]} wrap={false}>
            <Text style={[styles.cell, { width: 360 }]}>{row.season}</Text>
            <Text style={[styles.cell, { width: 155 }]}>{row.range}</Text>
          </View>
        ))}
        <Text style={styles.body}>{middayBreak}</Text>
        <Title>Taxis, apps, and buses</Title>
        {taxiLines.map((line, index) => (
          <View key={line.emirate} style={[styles.row, { backgroundColor: index % 2 ? sand : "#ffffff" }]} wrap={false}>
            <Text style={[styles.cell, { width: 140, fontWeight: 700 }]}>{line.emirate}</Text>
            <Text style={[styles.cell, { width: 375 }]}>{line.detail}</Text>
          </View>
        ))}
        {intercityBuses.map((line) => <Text key={line} style={styles.body}>{line}</Text>)}
      </Sheet>
      <Page size="A4" style={{ padding: 0, fontFamily: "NotoSans" }}>
        <Image src={publicFile("images", "abu-dhabi-corniche.jpg")} style={{ width: 595, height: 420 }} />
        <View style={{ backgroundColor: "#020617", paddingTop: 36, paddingBottom: 36, paddingLeft: 40, paddingRight: 40, alignItems: "center" }}>
          <Text style={{ color: gold, fontSize: 10, letterSpacing: 2 }}>ABU DHABI</Text>
          <Text style={{ color: paper, fontSize: 16, fontWeight: 700, textAlign: "center", marginTop: 10 }}>Corniche at sunset</Text>
          <Text style={{ color: paper, fontSize: 10, textAlign: "center", marginTop: 8 }}>Estimated rents for this waterfront, and for the other six emirates, follow.</Text>
        </View>
        <Text style={{ position: "absolute", bottom: 18, left: 0, right: 0, textAlign: "center", color: gold, fontSize: 8 }} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </Page>
      <Sheet>
        <Title>Workweek, Ramadan, and the first weeks</Title>
        {workCalendar.map((item) => (
          <View key={item.title} style={styles.card} wrap={false}>
            <Text style={styles.h3}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </View>
        ))}
        {newcomerEssentials.map((item) => (
          <View key={item.title} style={styles.card} wrap={false}>
            <Text style={styles.h3}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </View>
        ))}
        <Title>Emergency numbers</Title>
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
          {emergencyLines.map((line) => (
            <View key={line.name} style={{ width: 248, marginBottom: 6, padding: 6, backgroundColor: "#020617" }} wrap={false}>
              <Text style={{ color: gold, fontSize: 8 }}>{line.name}</Text>
              <Text style={{ color: paper, fontSize: 11, fontWeight: 700, marginTop: 2 }}>{line.number}</Text>
            </View>
          ))}
        </View>
      </Sheet>
      <Page size="A4" style={{ padding: 40, fontFamily: "NotoSans", backgroundColor: "#020617" }}>
        <View style={{ borderWidth: 1, borderColor: gold, flex: 1, padding: 28, justifyContent: "center" }}>
          <Text style={{ color: gold, fontSize: 10, textAlign: "center", letterSpacing: 1 }}>LEGAL DISCLAIMER AND OFFICIAL SOURCES</Text>
          <Text style={{ color: paper, fontSize: 10, textAlign: "center", marginTop: 16, lineHeight: 1.45 }}>{legalDisclaimer}</Text>
        </View>
        <Text style={{ position: "absolute", bottom: 18, left: 0, right: 0, textAlign: "center", color: gold, fontSize: 8 }} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </Page>
    </Document>
  );
}

export async function generateGuidePdf() {
  registerGuideFonts();
  return pdf(<GuideDocument />).toBlob();
}
