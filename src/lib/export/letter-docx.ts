import { AlignmentType, Document, Packer, Paragraph, TextRun } from "docx";

export async function generateLetterDocx(text: string, language: "en" | "ar", name: string) {
  const ar = language === "ar";
  const font = { ascii: "Calibri", hAnsi: "Calibri", cs: "Arial", eastAsia: "Arial" };
  const children = text.split(/\n/).map(
    (line) =>
      new Paragraph({
        bidirectional: ar,
        alignment: ar ? AlignmentType.RIGHT : AlignmentType.LEFT,
        spacing: { after: line.trim() ? 160 : 80 },
        children: [
          new TextRun({
            text: line || " ",
            font,
            size: 22,
            rightToLeft: ar,
          }),
        ],
      }),
  );
  const document = new Document({
    creator: "CV Gulf",
    title: `${name} cover letter`,
    sections: [{ children }],
  });
  return Packer.toBlob(document);
}
