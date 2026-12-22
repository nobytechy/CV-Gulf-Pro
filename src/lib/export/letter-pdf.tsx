import { Document, Page, Text, pdf } from "@react-pdf/renderer";
import { registerCvFonts } from "./cv-pdf";

export async function generateLetterPdf(text: string, language: "en" | "ar", name: string) {
  registerCvFonts(`${window.location.origin}/fonts`);
  const ar = language === "ar";
  const blob = await pdf(
    <Document title={`${name} cover letter`} language={ar ? "ar-AE" : "en-AE"}>
      <Page
        size="A4"
        style={{
          padding: 48,
          fontFamily: ar ? ["CvArabic", "CvLatin"] : ["CvLatin", "CvArabic"],
          fontSize: ar ? 12 : 11,
          lineHeight: 1.55,
          color: "#0f172a",
        }}
      >
        <Text style={{ direction: ar ? "rtl" : "ltr", textAlign: ar ? "right" : "left" }}>{text}</Text>
      </Page>
    </Document>,
  ).toBlob();
  return blob;
}
