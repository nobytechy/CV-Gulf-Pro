import { Document, Font, Image, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import type { CV } from "../builder-model";
import { labels, lines, personalDetails } from "../cv-document";
import { documentValue } from "../options";
import type { ExportPalette } from "../templates";
import { themeFor } from "../templates";

let fontsReady = false;

export function registerCvFonts(base: string) {
  if (fontsReady) return;
  Font.register({
    family: "CvLatin",
    fonts: [
      { src: `${base}/NotoSans-Regular.ttf`, fontWeight: 400 },
      { src: `${base}/NotoSans-Bold.ttf`, fontWeight: 700 },
    ],
  });
  Font.register({
    family: "CvArabic",
    fonts: [
      { src: `${base}/IBMPlexSansArabic-Regular.ttf`, fontWeight: 400 },
      { src: `${base}/IBMPlexSansArabic-Bold.ttf`, fontWeight: 700 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
  fontsReady = true;
}

function isolatePeriod(period: string) {
  return /\p{Script=Arabic}/u.test(period) ? period : `\u2066${period}\u2069`;
}

export function CvPdfDocument({
  cv,
  palette,
  photo,
}: {
  cv: CV;
  palette?: ExportPalette;
  photo?: string;
}) {
  void palette;
  const ar = cv.cvLanguage === "ar";
  const theme = themeFor(cv.template);
  const l = labels[cv.cvLanguage];
  const darkHeader = cv.template === "creative" || cv.template === "modern";
  const s = StyleSheet.create({
    page: {
      paddingTop: false ? 36 : 28,
      paddingBottom: 40,
      paddingHorizontal: cv.template === "creative" ? 28 : 32,
      fontFamily: ar ? ["CvArabic", "CvLatin"] : ["CvLatin", "CvArabic"],
      fontSize: ar ? 11 : 9.5,
      lineHeight: 1.45,
      color: theme.ink,
      backgroundColor: theme.paper,
      direction: ar ? "rtl" : "ltr",
      textAlign: ar ? "right" : "left",
    },
    text: { direction: ar ? "rtl" : "ltr", textAlign: ar ? "right" : "left" },
    ltrText: { direction: "ltr", textAlign: ar ? "right" : "left" },
    header: {
      flexDirection: ar ? "row-reverse" : "row",
      justifyContent: "space-between",
      gap: 14,
      padding: false ? 0 : cv.template === "classic" ? 4 : 16,
      paddingBottom: cv.template === "classic" ? 10 : 14,
      marginBottom: 14,
      backgroundColor: theme.header,
      color: theme.headerText,
      borderBottomWidth: cv.template === "classic" ? 3 : false ? 1 : 0,
      borderBottomColor: theme.rule,
    },
    name: {
      fontSize: cv.template === "modern" ? 24 : false ? 16 : 20,
      fontWeight: 700,
      lineHeight: 1.3,
      marginBottom: 3,
      textAlign: !ar && cv.template === "classic" ? "center" : ar ? "right" : "left",
    },
    headline: {
      fontSize: 11,
      marginBottom: 6,
      color: darkHeader ? theme.accent : theme.ink,
      textAlign: !ar && cv.template === "classic" ? "center" : ar ? "right" : "left",
    },
    contact: { fontSize: 8.5, marginBottom: 2, color: darkHeader ? theme.headerText : theme.muted },
    photo: {
      width: cv.template === "modern" ? 62 : 58,
      height: cv.template === "modern" ? 62 : 70,
      objectFit: "cover",
      borderRadius: cv.template === "modern" ? 31 : 2,
    },
    columns: { flexDirection: ar ? "row-reverse" : "row", gap: 14 },
    side: { width: "32%", backgroundColor: theme.soft, padding: 10 },
    main: { flexGrow: 1, flexBasis: 0 },
    section: { marginBottom: false ? 11 : 12 },
    heading: {
      fontWeight: 700,
      fontSize: false ? 10 : 11,
      borderBottomWidth: cv.template === "classic" ? 1.5 : 1,
      borderTopWidth: cv.template === "classic" ? 0.8 : 0,
      borderBottomColor: theme.rule,
      borderTopColor: theme.rule,
      paddingBottom: 3,
      paddingTop: cv.template === "classic" ? 3 : 0,
      marginBottom: 6,
      color: false ? theme.ink : theme.accent,
      textAlign: !ar && cv.template === "classic" ? "center" : ar ? "right" : "left",
    },
    title: { fontWeight: 700, marginTop: 3 },
    muted: { color: theme.muted, fontSize: ar ? 10 : 8.5 },
    bullet: { flexDirection: ar ? "row-reverse" : "row", gap: 5, marginBottom: 2 },
    role: {
      marginBottom: 8,
      borderLeftWidth: !ar && cv.template === "modern" ? 3 : 0,
      borderRightWidth: ar && cv.template === "modern" ? 3 : 0,
      borderLeftColor: theme.accent,
      borderRightColor: theme.accent,
      paddingLeft: !ar && cv.template === "modern" ? 8 : 0,
      paddingRight: ar && cv.template === "modern" ? 8 : 0,
    },
    chipRow: { flexDirection: ar ? "row-reverse" : "row", flexWrap: "wrap", gap: 4, marginBottom: 8 },
    chip: { backgroundColor: theme.soft, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 8 },
    footer: {
      position: "absolute",
      bottom: 14,
      left: 32,
      right: 32,
      fontSize: 8,
      color: theme.muted,
      textAlign: "center",
    },
  });

  const Tx = ({
    children,
    style,
    ltr = false,
    minPresenceAhead,
  }: {
    children: ReactNode;
    style?: object | object[];
    ltr?: boolean;
    minPresenceAhead?: number;
  }) => (
    <Text
      style={[ltr ? s.ltrText : s.text, ...(Array.isArray(style) ? style : style ? [style] : [])]}
      {...(minPresenceAhead ? { minPresenceAhead } : {})}
    >
      {children}
    </Text>
  );

  const section = (title: string, children: ReactNode) => (
    <View style={s.section}>
      <Tx style={s.heading} minPresenceAhead={28}>
        {title}
      </Tx>
      {children}
    </View>
  );

  const personal = section(
    l.personal,
    personalDetails(cv).map(([key, value]) => (
      <View key={key} style={{ marginBottom: 4 }}>
        <Tx style={s.muted}>{key}</Tx>
        <Tx>{value}</Tx>
      </View>
    )),
  );
  const languages = section(
    l.languages,
    cv.languages.map((item) => (
      <Tx key={item.id}>
        {documentValue(item.name, cv.cvLanguage)} — {documentValue(item.level, cv.cvLanguage)}
      </Tx>
    )),
  );
  const skillNodes =
    cv.template === "modern" ? (
      <View style={s.chipRow}>
        {(cv.skills.split(/[,،\n]/).map((item) => item.trim()).filter(Boolean).length
          ? cv.skills.split(/[,،\n]/).map((item) => item.trim()).filter(Boolean)
          : []
        ).map((item) => (
          <View key={item} style={s.chip} wrap={false}>
            <Tx>{item}</Tx>
          </View>
        ))}
      </View>
    ) : (
      section(l.skills, <Tx>{cv.skills}</Tx>)
    );
  const summary = section(l.summary, <Tx>{cv.summary}</Tx>);
  const experience = section(
    l.experience,
    cv.experience.map((item) => (
      <View key={item.id} style={s.role} wrap={false}>
        <Tx style={s.title} minPresenceAhead={24}>
          {item.title}
        </Tx>
        <Tx style={s.muted}>
          {item.company}
          {item.company && item.period ? " · " : ""}
          {item.period ? isolatePeriod(item.period) : ""}
        </Tx>
        {lines(item.bullets).map((line, index) => (
          <View key={index} style={s.bullet}>
            <Tx>•</Tx>
            <Tx style={{ flexGrow: 1, flexBasis: 0 }}>{line}</Tx>
          </View>
        ))}
      </View>
    )),
  );
  const education = section(
    l.education,
    cv.education.map((item) => (
      <View key={item.id} style={{ marginBottom: 5 }}>
        <Tx style={s.title}>{item.degree}</Tx>
        <Tx style={s.muted}>
          {item.school}
          {item.year ? ` · ${isolatePeriod(item.year)}` : ""}
        </Tx>
      </View>
    )),
  );

  const header = (
    <View style={s.header} wrap={false}>
      <View style={{ flexGrow: 1, flexBasis: 0 }}>
        <Tx style={[s.name, { color: theme.headerText }]}>{cv.fullName}</Tx>
        {cv.headline ? <Tx style={s.headline}>{cv.headline}</Tx> : null}
        {cv.location ? <Tx style={s.contact}>{cv.location}</Tx> : null}
        {cv.email ? <Tx ltr style={s.contact}>{cv.email}</Tx> : null}
        {cv.phone ? <Tx ltr style={s.contact}>{cv.phone}</Tx> : null}
        {cv.linkedin ? <Tx ltr style={s.contact}>{cv.linkedin}</Tx> : null}
        {cv.portfolio ? <Tx ltr style={s.contact}>{cv.portfolio}</Tx> : null}
      </View>
      {true && cv.showPhoto && photo ? <Image src={photo} style={s.photo} /> : null}
    </View>
  );

  let body: ReactNode;
  if (cv.template === "creative") {
    body = (
      <View style={s.columns}>
        <View style={s.side}>
          {personal}
          {languages}
          {section(l.skills, <Tx>{cv.skills}</Tx>)}
        </View>
        <View style={s.main}>
          {summary}
          {experience}
          {education}
        </View>
      </View>
    );
  } else if (cv.template === "modern") {
    body = (
      <View>
        {cv.skills ? skillNodes : null}
        {summary}
        {experience}
        {education}
        <View style={s.columns}>
          <View style={[s.main]}>{personal}</View>
          <View style={[s.main]}>{languages}</View>
        </View>
      </View>
    );
  } else if (cv.template === "classic") {
    body = (
      <View>
        {personal}
        {summary}
        {experience}
        {education}
        {section(l.skills, <Tx>{cv.skills}</Tx>)}
        {languages}
      </View>
    );
  } else {
    body = (
      <View>
        {summary}
        {experience}
        {education}
        {section(l.skills, <Tx>{cv.skills}</Tx>)}
        {languages}
        {personal}
      </View>
    );
  }

  return (
    <Document title={`${cv.fullName} — CV`} author={cv.fullName} language={ar ? "ar-AE" : "en-AE"}>
      <Page size="A4" style={s.page} wrap>
        {header}
        {body}
        <Text
          style={[s.text, s.footer]}
          fixed
          render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
        />
      </Page>
    </Document>
  );
}

export async function generateCvPdf(cv: CV, palette?: ExportPalette, photo?: string) {
  registerCvFonts(`${window.location.origin}/fonts`);
  return pdf(<CvPdfDocument cv={cv} {...(palette ? { palette } : {})} {...(photo ? { photo } : {})} />).toBlob();
}
