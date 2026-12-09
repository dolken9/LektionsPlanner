import "server-only";
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  type ParagraphChild,
} from "docx";
import { formatBytes } from "@/lib/attachments";
import type { ExportFile, LessonExport } from "@/lib/lesson-export";

// Samma uttryck som A4-utskriften och PDF:en, men redigerbart i Word.
const SLATE500 = "64748B";
const SLATE600 = "475569";
const SLATE300 = "CBD5E1";
const LINK = "0369A1";
const FONT = "Calibri";

function heading(text: string) {
  return new Paragraph({
    spacing: { before: 240, after: 60 },
    children: [new TextRun({ text: text.toUpperCase(), bold: true, size: 16, color: SLATE500, characterSpacing: 30, font: FONT })],
  });
}

/** Text med radbrytningar bevarade. */
function textParagraphs(text: string | null, empty = "—") {
  if (!text) return [new Paragraph({ children: [new TextRun({ text: empty, color: "94A3B8", font: FONT, size: 21 })] })];
  return text.split("\n").map((line) => new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: line, font: FONT, size: 21 })] }));
}

function fileParagraphs(files: ExportFile[]) {
  return files.map((f) => {
    const children: ParagraphChild[] = [];
    children.push(
      f.url
        ? new ExternalHyperlink({ link: f.url, children: [new TextRun({ text: f.name, color: LINK, underline: {}, font: FONT, size: 21 })] })
        : new TextRun({ text: f.name, font: FONT, size: 21 }),
    );
    children.push(new TextRun({ text: `  (${formatBytes(f.size)})`, color: SLATE500, font: FONT, size: 18 }));
    if (f.downloadUrl) {
      children.push(new TextRun({ text: "  ·  ", color: SLATE500, font: FONT, size: 18 }));
      children.push(new ExternalHyperlink({ link: f.downloadUrl, children: [new TextRun({ text: "Ladda ner", color: LINK, underline: {}, font: FONT, size: 18 })] }));
    }
    return new Paragraph({ bullet: { level: 0 }, spacing: { after: 20 }, children });
  });
}

export async function renderLessonDocx(data: LessonExport): Promise<Buffer> {
  const body: (Paragraph | Table)[] = [];

  body.push(new Paragraph({ children: [new TextRun({ text: data.kicker.toUpperCase(), bold: true, size: 15, color: SLATE500, characterSpacing: 40, font: FONT })] }));
  body.push(new Paragraph({ spacing: { before: 40 }, children: [new TextRun({ text: data.title, bold: true, size: 40, font: FONT })] }));
  body.push(
    new Paragraph({
      spacing: { after: 120 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: "0F172A", space: 6 } },
      children: [new TextRun({ text: data.meta.join(" · "), color: SLATE600, size: 20, font: FONT })],
    }),
  );
  if (data.areaLine) body.push(new Paragraph({ spacing: { before: 120 }, children: [new TextRun({ text: data.areaLine, color: SLATE600, size: 20, font: FONT })] }));

  for (const f of data.main) {
    body.push(heading(f.title), ...textParagraphs(f.text), ...fileParagraphs(f.files));
  }
  for (const f of data.fields) {
    body.push(heading(f.title), ...(f.text ? textParagraphs(f.text) : []), ...fileParagraphs(f.files));
  }

  if (data.centralContent.length || data.criteria.length) {
    body.push(heading("Koppling till kursplanen"));
    for (const c of data.centralContent) {
      body.push(new Paragraph({ spacing: { before: 80 }, children: [new TextRun({ text: c.section, bold: true, font: FONT, size: 21 })] }));
      for (const t of c.items) body.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: t, font: FONT, size: 21 })] }));
    }
    if (data.criteria.length) {
      body.push(new Paragraph({ spacing: { before: 160, after: 60 }, children: [new TextRun({ text: "Betygskriterier", bold: true, font: FONT, size: 21 })] }));
      const border = { style: BorderStyle.SINGLE, size: 4, color: SLATE300 };
      body.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border },
          rows: data.criteria.map(
            (row) =>
              new TableRow({
                cantSplit: true,
                children: row.levels.map(
                  (l) =>
                    new TableCell({
                      margins: { top: 80, bottom: 80, left: 100, right: 100 },
                      children: [
                        ...(row.levels.length > 1 ? [new Paragraph({ children: [new TextRun({ text: l.level, bold: true, font: FONT, size: 18 })] })] : []),
                        ...l.text.split("\n").map((line) => new Paragraph({ children: [new TextRun({ text: line, font: FONT, size: 18 })] })),
                      ],
                    }),
                ),
              }),
          ),
        }),
      );
    }
  }

  if (data.areaFiles.length) body.push(heading("Filer från områdesplaneringen"), ...fileParagraphs(data.areaFiles));

  if (data.substituteLines) {
    body.push(heading("Till vikarien"));
    body.push(new Paragraph({ children: [new TextRun({ text: "Hur gick lektionen? Skriv gärna om närvaro, vad klassen hann med och annat läraren behöver veta.", color: SLATE600, font: FONT, size: 20 })] }));
    for (let i = 0; i < 7; i++) {
      body.push(new Paragraph({ spacing: { before: 200 }, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: SLATE300, space: 1 } }, children: [new TextRun({ text: " ", font: FONT, size: 21 })] }));
    }
  }

  const doc = new Document({
    creator: "LektionsPlanner",
    title: data.title,
    styles: { default: { document: { run: { font: FONT } } } },
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.LEFT,
                children: [new TextRun({ text: `Från LektionsPlanner ${data.printedAt}`, size: 14, color: "94A3B8", font: FONT })],
              }),
            ],
          }),
        },
        children: body,
      },
    ],
  });
  return Packer.toBuffer(doc);
}
