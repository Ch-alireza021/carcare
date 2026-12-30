import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import bidiFactory from "bidi-js";
import PDFDocument from "pdfkit";
import type { ReportSheet } from "./report-data";

const bidi = bidiFactory();

function visualRuns(text: string, rtl: boolean) {
  const embedding = bidi.getEmbeddingLevels(text, rtl ? "rtl" : "ltr");
  const mirrored = bidi.getMirroredCharactersMap(text, embedding);
  const runs: { text: string; level: number }[] = [];
  let index = 0;
  for (const character of text) {
    const level = embedding.levels[index] ?? 0;
    const rendered = mirrored.get(index) ?? character;
    const previous = runs.at(-1);
    if (previous?.level === level) previous.text += rendered;
    else runs.push({ text: rendered, level });
    index += character.length;
  }

  const odd = runs.map(({ level }) => level).filter((level) => level % 2 !== 0);
  if (!odd.length) return runs;
  const lowest = Math.min(...odd);
  let level = Math.max(...runs.map((run) => run.level));
  for (; level >= lowest; level--) {
    let start = 0;
    while (start < runs.length) {
      if (runs[start].level < level) {
        start++;
        continue;
      }
      let end = start + 1;
      while (end < runs.length && runs[end].level >= level) end++;
      runs.splice(start, end - start, ...runs.slice(start, end).reverse());
      start = end;
    }
  }
  return runs;
}

function wrapLine(text: string, fits: (line: string) => boolean) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const joined = line ? `${line} ${word}` : word;
    if (fits(joined)) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const character of word) {
      if (line && !fits(line + character)) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function exportPdf(sheet: ReportSheet) {
  const font = await readFile(join(process.cwd(), "features", "reports", "assets", "Vazirmatn-Regular.ttf"));
  const doc = new PDFDocument({ size: "A4", margin: 42, lang: sheet.locale, info: { Title: sheet.title, Creator: "CarCare" } });
  const result = new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.once("error", reject);
    doc.once("end", () => resolve(Buffer.concat(chunks)));
  });

  doc.font(font);
  const rtl = sheet.locale === "fa";
  const left = doc.page.margins.left;
  const right = doc.page.width - doc.page.margins.right;
  const width = right - left;
  const decimal = new Intl.NumberFormat(sheet.locale);
  let y = doc.page.margins.top;

  function paragraph(text: string, size: number, color: string) {
    doc.fontSize(size).fillColor(color);
    const lineHeight = size * 1.65;
    for (const segment of text.split(/\r?\n/)) {
      for (const line of wrapLine(segment, (value) => doc.widthOfString(value) <= width)) {
        if (y + lineHeight > doc.page.height - doc.page.margins.bottom) {
          doc.addPage();
          y = doc.page.margins.top;
        }
        const runs = visualRuns(line, rtl).map((run) => ({ ...run, width: doc.widthOfString(run.text) }));
        const total = runs.reduce((sum, run) => sum + run.width, 0);
        let x = rtl ? right - total : left;
        for (const run of runs) {
          doc.text(run.text, x, y, { lineBreak: false });
          x += run.width;
        }
        y += lineHeight;
      }
    }
  }

  paragraph("CarCare", 11, "#8c3d13");
  paragraph(sheet.title, 21, "#18202a");
  y += 14;
  if (sheet.truncated) paragraph(sheet.limitMessage, 10, "#8c3d13");
  if (!sheet.rows.length) paragraph(sheet.emptyMessage, 11, "#334155");
  for (const [index, row] of sheet.rows.entries()) {
    paragraph(decimal.format(index + 1), 10, "#8c3d13");
    for (const [column, value] of row.entries()) {
      if (value !== "") paragraph(`${sheet.columns[column]}: ${typeof value === "number" ? decimal.format(value) : value}`, 10, "#18202a");
    }
    y += 8;
  }
  doc.end();
  return result;
}
