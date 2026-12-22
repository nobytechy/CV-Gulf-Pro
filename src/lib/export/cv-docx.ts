import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  Paragraph,
  ShadingType,
  TextRun,
  type IBorderOptions,
} from "docx";
import type { CV, TemplateId } from "../builder-model";
import { labels, lines, personalDetails } from "../cv-document";
import { documentValue } from "../options";
import type { ExportPalette } from "../templates";
import { themeFor } from "../templates";

const fontOf = (template: TemplateId) => ({
  ascii: template === "classic" ? "Georgia" : "Calibri",
  hAnsi: template === "classic" ? "Georgia" : "Calibri",
  cs: "Arial",
  eastAsia: "Arial",
});

export async function generateCvDocx(cv: CV, palette?: ExportPalette, photo?: Uint8Array) {
  void palette;
  const ar = cv.cvLanguage === "ar";
  const theme = themeFor(cv.template);
  const accent = theme.rule.replace("#", "");
  const ink = theme.ink.replace("#", "");
  const paper = theme.headerText.replace("#", "");
  const headerFill = theme.header.replace("#", "");
  const soft = theme.soft.replace("#", "");
  const font = fontOf(cv.template);
  const l = labels[cv.cvLanguage];
  const align = ar ? AlignmentType.RIGHT : AlignmentType.LEFT;
  const classicAlign = ar ? AlignmentType.RIGHT : AlignmentType.CENTER;

  const runs = (text: string, bold = false, color = ink, size = 22) =>
    text
      .split(/([\p{Script=Arabic}\s\u200c\u200d]+|[^\p{Script=Arabic}\s\u200c\u200d]+)/u)
      .filter(Boolean)
      .map(
        (part) =>
          new TextRun({
            text: part,
            font,
            size,
            sizeComplexScript: size + 2,
            color,
            bold,
            boldComplexScript: bold,
            rightToLeft: ar && /\p{Script=Arabic}/u.test(part),
            language: ar
              ? { value: "ar-AE", bidirectional: "ar-AE" }
              : { value: "en-GB" },
          }),
      );

  const paragraph = (text: string, bold = false, after = 80) =>
    new Paragraph({
      bidirectional: ar,
      alignment: align,
      spacing: { after },
      widowControl: true,
      children: runs(text, bold),
    });

  const contactParagraph = (value: string) =>
    new Paragraph({
      bidirectional: false,
      alignment: ar ? AlignmentType.RIGHT : AlignmentType.LEFT,
      spacing: { after: 60 },
      widowControl: true,
      children: [
        new TextRun({
          text: value,
          font,
          size: 20,
          sizeComplexScript: 22,
          color: ink,
          rightToLeft: false,
          language: { value: "en-GB", bidirectional: "ar-AE" },
        }),
      ],
    });

  const detailLine = (left: string, right: string) =>
    `${left} · ${ar && right && !/\p{Script=Arabic}/u.test(right) ? `\u2066${right}\u2069` : right}`;

  const headingBorder = (): { top?: IBorderOptions; bottom?: IBorderOptions } => {
    if (cv.template === "classic") {
      return {
        top: { style: BorderStyle.DOUBLE, size: 4, color: accent, space: 1 },
        bottom: { style: BorderStyle.SINGLE, size: 12, color: accent, space: 3 },
      };
    }
    if (cv.template === "modern") {
      return { bottom: { style: BorderStyle.SINGLE, size: 18, color: accent, space: 2 } };
    }
    if (false) {
      return { bottom: { style: BorderStyle.SINGLE, size: 6, color: "B5B5B5", space: 1 } };
    }
    return { bottom: { style: BorderStyle.SINGLE, size: 12, color: accent, space: 4 } };
  };

  const heading = (text: string) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      bidirectional: ar,
      alignment: cv.template === "classic" ? classicAlign : align,
      keepNext: true,
      spacing: { before: false ? 200 : 280, after: 100 },
      border: headingBorder(),
      children: runs(text, true, false ? ink : accent, cv.template === "modern" ? 26 : 24),
    });

  const bullet = (line: string) =>
    ar
      ? new Paragraph({
          bidirectional: true,
          alignment: AlignmentType.RIGHT,
          indent: { right: 360, hanging: 180 },
          spacing: { after: 70 },
          widowControl: true,
          children: [
            new TextRun({
              text: "• ",
              font,
              size: 22,
              sizeComplexScript: 24,
              color: ink,
              rightToLeft: true,
              language: { value: "ar-AE", bidirectional: "ar-AE" },
            }),
            ...runs(line),
          ],
        })
      : new Paragraph({
          bidirectional: false,
          alignment: AlignmentType.LEFT,
          numbering: { reference: "cv-bullets-ltr", level: 0 },
          spacing: { after: 70 },
          widowControl: true,
          children: runs(line),
        });

  const nameColor = cv.template === "creative" || cv.template === "modern" ? paper : ink;
  const children: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      bidirectional: ar,
      alignment: cv.template === "classic" ? classicAlign : align,
      spacing: { before: 40, after: false ? 40 : 80 },
      ...(cv.template === "creative" || cv.template === "modern"
        ? { shading: { type: ShadingType.CLEAR, color: "auto", fill: headerFill } }
        : {}),
      ...(cv.template === "classic"
        ? { border: { bottom: { style: BorderStyle.DOUBLE, size: 14, color: accent, space: 6 } } }
        : {}),
      children: [
        new TextRun({
          text: cv.fullName,
          font,
          size: cv.template === "modern" ? 52 : false ? 32 : 44,
          sizeComplexScript: cv.template === "modern" ? 52 : 44,
          color: nameColor,
          bold: true,
          boldComplexScript: true,
          rightToLeft: ar,
          language: ar ? { value: "ar-AE", bidirectional: "ar-AE" } : { value: "en-GB" },
        }),
      ],
    }),
  ];

  if (cv.headline) {
    children.push(
      new Paragraph({
        bidirectional: ar,
        alignment: cv.template === "classic" ? classicAlign : align,
        spacing: { after: 80 },
        ...(cv.template === "creative" || cv.template === "modern"
          ? { shading: { type: ShadingType.CLEAR, color: "auto", fill: headerFill } }
          : {}),
        children: runs(cv.headline, true, false ? ink : cv.template === "classic" ? ink : theme.accent.replace("#", ""), 24),
      }),
    );
  }

  if (true && cv.showPhoto && photo) {
    children.push(
      new Paragraph({
        bidirectional: ar,
        alignment: align,
        spacing: { after: 80 },
        children: [
          new ImageRun({
            type: "png",
            data: photo,
            transformation: { width: cv.template === "modern" ? 72 : 78, height: cv.template === "modern" ? 72 : 92 },
            altText: { name: cv.fullName || "Photo", title: cv.fullName || "Photo", description: "Profile photo" },
          }),
        ],
      }),
    );
  }

  if (cv.location) children.push(paragraph(cv.location));
  for (const value of [cv.email, cv.phone, cv.linkedin, cv.portfolio]) {
    if (value) children.push(contactParagraph(value));
  }

  const personal = [heading(l.personal), ...personalDetails(cv).map(([key, value]) => paragraph(`${key}: ${value}`))];
  const summary = [heading(l.summary), paragraph(cv.summary, false, 120)];
  const experience: Paragraph[] = [heading(l.experience)];
  for (const item of cv.experience) {
    experience.push(
      new Paragraph({
        bidirectional: ar,
        alignment: align,
        keepNext: true,
        spacing: { before: 80, after: 20 },
        ...(cv.template === "modern"
          ? {
              border: {
                ...(ar
                  ? { right: { style: BorderStyle.SINGLE, size: 16, color: accent, space: 8 } }
                  : { left: { style: BorderStyle.SINGLE, size: 16, color: accent, space: 8 } }),
              },
            }
          : {}),
        children: runs(item.title, true, ink, 23),
      }),
      paragraph(detailLine(item.company, item.period), false, 40),
    );
    for (const line of lines(item.bullets)) experience.push(bullet(line));
  }
  const education: Paragraph[] = [heading(l.education)];
  for (const item of cv.education) {
    education.push(paragraph(item.degree, true, 20), paragraph(detailLine(item.school, item.year)));
  }
  const skills: Paragraph[] = [heading(l.skills)];
  if (cv.template === "modern") {
    const parts = cv.skills
      .split(/[,،\n]/)
      .map((part) => part.trim())
      .filter(Boolean);
    for (const part of parts.length ? parts : [cv.skills].filter(Boolean)) {
      skills.push(
        new Paragraph({
          bidirectional: ar,
          alignment: align,
          spacing: { after: 60 },
          shading: { type: ShadingType.CLEAR, color: "auto", fill: soft },
          children: runs(part),
        }),
      );
    }
  } else {
    skills.push(paragraph(cv.skills));
  }
  const languages = [
    heading(l.languages),
    ...cv.languages.map((item) =>
      paragraph(`${documentValue(item.name, cv.cvLanguage)} — ${documentValue(item.level, cv.cvLanguage)}`),
    ),
  ];

  const blocks =
    cv.template === "creative"
      ? [personal, summary, experience, education, skills, languages]
      : cv.template === "modern"
        ? [summary, skills, experience, education, languages, personal]
        : [summary, experience, education, skills, languages, personal];
  for (const block of blocks) children.push(...block);

  const document = new Document({
    creator: "CV Gulf",
    title: `${cv.fullName} — CV`,
    description: `${cv.template} curriculum vitae`,
    styles: {
      default: {
        document: { run: { font, size: 22, sizeComplexScript: 24, color: ink } },
        heading1: { run: { color: accent }, paragraph: { keepNext: true } },
      },
    },
    numbering: {
      config: [
        {
          reference: "cv-bullets-ltr",
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "•",
              alignment: AlignmentType.LEFT,
              style: {
                paragraph: { indent: { left: 360, hanging: 180 } },
                run: { font: "Arial" },
              },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: {
              top: false ? 720 : 640,
              bottom: 720,
              left: cv.template === "creative" ? 780 : 700,
              right: cv.template === "creative" ? 780 : 700,
            },
          },
        },
        children,
      },
    ],
  });
  return Packer.toBlob(document);
}
