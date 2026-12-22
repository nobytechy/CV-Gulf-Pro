import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createElement, type ReactElement } from "react";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import { describe, expect, test } from "vitest";
import { BuilderCvSchema, templateIds } from "../src/lib/builder-model";
import { cvFilename, personalDetails } from "../src/lib/cv-document";
import { generateCvDocx } from "../src/lib/export/cv-docx";
import { CvPdfDocument, registerCvFonts } from "../src/lib/export/cv-pdf";
import { arabicCv, englishCv, palette } from "./cv-export-fixtures";

describe("CV export rules", () => {
  test("old drafts default to English with date of birth and identity number hidden", () => {
    const cv = BuilderCvSchema.parse({
      fullName: "Old draft",
      dateOfBirth: "1988-04-12",
      emiratesId: "784-1988-1234567-1",
    });
    expect(cv.cvLanguage).toBe("en");
    expect(cv.showDateOfBirth).toBe(false);
    expect(cv.showEmiratesId).toBe(false);
    expect(cv.showPhoto).toBe(true);
    expect(personalDetails(cv).flat()).not.toContain("1988-04-12");
    expect(personalDetails(cv).flat()).not.toContain("784-1988-1234567-1");
  });

  test("enabled Emirates ID always exports masked and never exposes its digits", () => {
    const values = personalDetails({ ...englishCv, showEmiratesId: true }).flat();
    expect(values).toContain("784-XXXX-XXXXXXX-X");
    expect(values).not.toContain("784-1988-1234567-1");
  });

  test("date of birth is included only when explicitly enabled", () => {
    expect(personalDetails({ ...englishCv, showDateOfBirth: true }).flat()).toContain("1988-04-12");
    expect(personalDetails(englishCv).flat()).not.toContain("1988-04-12");
  });

  test("language is limited to English and Arabic and names identify the file language", () => {
    expect(BuilderCvSchema.safeParse({ cvLanguage: "fr" }).success).toBe(false);
    expect(cvFilename(englishCv, "pdf")).toBe("Zayed-Al-Mansoori-CV-EN.pdf");
    expect(cvFilename(arabicCv, "docx")).toBe("زايد-المنصوري-CV-AR.docx");
    expect(arabicCv.fullName).toBe("زايد المنصوري");
    expect(arabicCv.content.ar.summary).toContain("المتحدة");
  });

  test("legacy free-text visa and licence values survive", () => {
    const cv = BuilderCvSchema.parse({
      visaStatus: "Freelance Permit",
      drivingLicense: "Custom licence details",
      noticePeriod: "Negotiable",
    });
    expect(cv.visaStatus).toBe("Freelance Permit");
    expect(cv.drivingLicense).toBe("Custom licence details");
    expect(cv.noticePeriod).toBe("Negotiable");
  });

  test("spreading a parsed CV does not blank an Arabic override", () => {
    const next = BuilderCvSchema.parse({
      ...englishCv,
      cvLanguage: "ar",
      fullName: "زايد المنصوري",
      headline: "مدير عمليات أول",
      summary: "ملخص عربي",
      location: "أبوظبي",
    });
    expect(next.fullName).toBe("زايد المنصوري");
    expect(next.headline).toBe("مدير عمليات أول");
    expect(next.content.ar.fullName).toBe("زايد المنصوري");
  });

  test("Word documents contain real text, Arabic bidi runs and isolated Latin contact text for every template", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cv-docx-test-"));
    try {
      for (const template of templateIds) {
        for (const sample of [englishCv, arabicCv]) {
          const blob = await generateCvDocx({ ...sample, template }, palette);
          const path = join(dir, `${template}-${sample.cvLanguage}.docx`);
          await writeFile(path, new Uint8Array(await blob.arrayBuffer()));
          const xml = execFileSync("unzip", ["-p", path, "word/document.xml"], { encoding: "utf8" });
          expect(blob.size).toBeGreaterThan(2000);
          expect(xml).toContain(sample.fullName);
          expect(xml).toContain(sample.email);
          expect(xml).not.toContain(sample.emiratesId);
          expect(xml).not.toContain(sample.dateOfBirth);
          if (sample.cvLanguage === "ar") {
            expect(xml).toMatch(/<w:bidi(?:\s|\/|>)/);
            expect(xml).toMatch(/<w:rtl(?:\s|\/|>)/);
            expect(xml).toContain('w:cs="Arial"');
            expect(xml).toContain("مدير عمليات أول");
            for (const contact of [sample.email, sample.phone, sample.linkedin]) {
              const paragraph = xml.split("</w:p>").find((part) => part.includes(contact)) ?? "";
              expect(paragraph).toContain('<w:bidi w:val="false"/>');
              expect(paragraph).toContain('<w:jc w:val="right"/>');
              expect(paragraph).toContain('<w:rtl w:val="false"/>');
            }
            const bullet = xml.split("</w:p>").find((part) => part.includes("• ")) ?? "";
            expect(bullet).toContain("<w:bidi/>");
            expect(bullet).toContain('w:right="360"');
            expect(bullet).not.toContain("<w:numPr>");
          } else expect(xml).not.toContain("<w:bidi/>");
          if (sample.cvLanguage === "en" && template === "classic") {
            expect(xml).toContain('w:val="double"');
            expect(xml).not.toContain("w:shd");
          }
          if (sample.cvLanguage === "en" && template === "modern") expect(xml).toContain("w:shd");
          if (sample.cvLanguage === "en" && template === "creative") expect(xml).toContain("w:shd");
        }
      }
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test("Arabic and English PDFs are non-empty, and Arabic keeps dotted letters and direction", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cv-pdf-test-"));
    registerCvFonts(resolve("public/fonts"));
    try {
      for (const template of templateIds) {
        for (const sample of [englishCv, arabicCv]) {
          const pdf = await renderToBuffer(
            createElement(CvPdfDocument, { cv: { ...sample, template }, palette }) as ReactElement<DocumentProps>,
          );
          expect(pdf.byteLength).toBeGreaterThan(2000);
          const path = join(dir, `${template}-${sample.cvLanguage}.pdf`);
          await writeFile(path, pdf);
          const text = execFileSync("pdftotext", [path, "-"], { encoding: "utf8" }).replace(/\p{Cf}/gu, "");
          expect(text).toContain(sample.cvLanguage === "ar" ? "زايد المنصوري" : "Zayed");
          if (sample.cvLanguage === "en") expect(text).toContain(sample.email);
        }

        const path = join(dir, `${template}-ar.pdf`);
        const bboxPath = join(dir, `${template}-ar.html`);
        const text = execFileSync("pdftotext", [path, "-"], { encoding: "utf8" }).replace(/\p{Cf}/gu, "");
        expect(text).toContain("المتحدة");
        expect(text).toContain("+971 50 123 4567");
        const fonts = execFileSync("pdffonts", [path], { encoding: "utf8" });
        expect(fonts).toContain("IBMPlexSansArabic");
        expect(fonts).not.toContain("NotoNaskh");
        execFileSync("pdftotext", ["-bbox", path, bboxPath]);
        const bbox = await readFile(bboxPath, "utf8");
        const words = Array.from(
          bbox.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]+)<\/word>/g),
          (match) => ({ xMin: Number(match[1]), yMin: Number(match[2]), text: match[5] ?? "" }),
        );
        const find = (value: string) => words.find((word) => word.text === value);
        const firstName = find("دياز");
        const surname = find("يروصنملا");
        const company = find("ADNOC");
        const arabicCity = find("بيظوبأ");
        const countryCode = find("+971");
        const phoneEnd = find("4567");
        const finalStop = find(".ةدحتملا");
        expect(firstName && surname && firstName.xMin > surname.xMin).toBe(true);
        expect(company && arabicCity && company.xMin > arabicCity.xMin).toBe(true);
        expect(countryCode && phoneEnd && countryCode.xMin < phoneEnd.xMin).toBe(true);
        expect(finalStop).toBeDefined();
        if (finalStop) {
          const line = words.filter((word) => Math.abs(word.yMin - finalStop.yMin) < 0.01);
          expect(finalStop.xMin).toBe(Math.min(...line.map((word) => word.xMin)));
        }
      }
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
