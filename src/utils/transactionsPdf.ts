import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import PDFDocument from 'pdfkit';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface PdfTransactionInput {
  date: string; // YYYY-MM-DD
  type: 'Gelir' | 'Gider';
  category: string;
  description: string;
  amount: number;
}

export interface TransactionsPdfPayload {
  transactions: PdfTransactionInput[];
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  filterSummary?: string;
}

export interface ExtractedPdfTransaction {
  date: string; // YYYY-MM-DD
  type: 'Gelir' | 'Gider';
  category: string;
  description: string;
  amount: number;
}

function resolveFontPath(fileName: string): string | null {
  const candidates = [
    path.resolve(__dirname, '../assets/fonts', fileName),
    path.resolve(process.cwd(), 'src/assets/fonts', fileName),
    path.resolve(process.cwd(), 'dist/src/assets/fonts', fileName),
    path.resolve('/usr/share/fonts/truetype/dejavu', fileName),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function formatTRY(value: number): string {
  const formatted = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
  return `${formatted} ₺`;
}

function formatDateDMY(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function generateTransactionsPdfBuffer(
  payload: TransactionsPdfPayload
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      bufferPages: true,
      info: {
        Title: 'Kişisel Finans ve Karar Destek Sistemi (KDS) - İşlem Kayıtları',
        Author: 'KDS Veri Tablosu',
        Subject: 'Gelir ve Gider İşlemleri Dökümü',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const sansReg = resolveFontPath('DejaVuSans.ttf');
    const sansBold = resolveFontPath('DejaVuSans-Bold.ttf');
    const monoReg = resolveFontPath('DejaVuSansMono.ttf');
    const monoBold = resolveFontPath('DejaVuSansMono-Bold.ttf');

    if (sansReg && sansBold) {
      doc.registerFont('Sans', sansReg);
      doc.registerFont('Sans-Bold', sansBold);
    }
    if (monoReg && monoBold) {
      doc.registerFont('Mono', monoReg);
      doc.registerFont('Mono-Bold', monoBold);
    }

    const F = {
      sans: sansReg ? 'Sans' : 'Helvetica',
      sansBold: sansBold ? 'Sans-Bold' : 'Helvetica-Bold',
      mono: monoReg ? 'Mono' : sansReg ? 'Sans' : 'Courier',
      monoBold: monoBold ? 'Mono-Bold' : sansBold ? 'Sans-Bold' : 'Courier-Bold',
    };

    const PAGE_W = 595.28;
    const PAGE_H = 841.89;
    const MARGIN_X = 34;
    const CONTENT_W = PAGE_W - MARGIN_X * 2; // ~527.28

    const COL = {
      dateX: MARGIN_X + 6,
      dateW: 66,
      typeX: MARGIN_X + 74,
      typeW: 42,
      catX: MARGIN_X + 120,
      catW: 108,
      descX: MARGIN_X + 232,
      descW: 194,
      amtX: MARGIN_X + 430,
      amtW: 90,
    };

    const now = new Date();
    const exportDate = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${now.getFullYear()}`;

    const drawHeaderBanner = () => {
      doc.rect(0, 0, PAGE_W, 74).fill('#1E3A8A');
      doc
        .font(F.sansBold)
        .fontSize(13)
        .fillColor('#FFFFFF')
        .text('Kişisel Finans ve Karar Destek Sistemi (KDS)', MARGIN_X, 18, {
          width: 390,
        });
      doc
        .font(F.sans)
        .fontSize(9)
        .fillColor('#DBEAFE')
        .text('İşlem Veri Tablosu ve Kayıt Raporu', MARGIN_X, 38, {
          width: 390,
        });

      doc
        .font(F.monoBold)
        .fontSize(8.5)
        .fillColor('#FFFFFF')
        .text(`Tarih: ${exportDate}`, PAGE_W - MARGIN_X - 130, 20, {
          width: 130,
          align: 'right',
        });
      doc
        .font(F.sans)
        .fontSize(8.5)
        .fillColor('#BFDBFE')
        .text(
          `Toplam ${payload.transactions.length} İşlem`,
          PAGE_W - MARGIN_X - 130,
          36,
          {
            width: 130,
            align: 'right',
          }
        );

      // Summary KPI Cards
      const cardY = 88;
      const cardW = (CONTENT_W - 16) / 3;
      const kpis = [
        {
          label: 'Toplam Gelir',
          value: formatTRY(payload.totalIncome),
          color: '#10B981',
          bg: '#ECFDF5',
          border: '#A7F3D0',
        },
        {
          label: 'Toplam Gider',
          value: formatTRY(payload.totalExpense),
          color: '#0F172A',
          bg: '#F8FAFC',
          border: '#CBD5E1',
        },
        {
          label: 'Net Bakiye',
          value: formatTRY(payload.netBalance),
          color: payload.netBalance >= 0 ? '#1E3A8A' : '#EF4444',
          bg: '#EFF6FF',
          border: '#BFDBFE',
        },
      ];

      kpis.forEach((k, idx) => {
        const cx = MARGIN_X + idx * (cardW + 8);
        doc
          .roundedRect(cx, cardY, cardW, 48, 5)
          .fillAndStroke(k.bg, k.border);
        doc
          .font(F.sans)
          .fontSize(8)
          .fillColor('#475569')
          .text(k.label, cx + 10, cardY + 9, { width: cardW - 20 });
        doc
          .font(F.monoBold)
          .fontSize(11)
          .fillColor(k.color)
          .text(k.value, cx + 10, cardY + 24, { width: cardW - 20 });
      });

      if (payload.filterSummary) {
        doc
          .font(F.sans)
          .fontSize(8)
          .fillColor('#64748B')
          .text(payload.filterSummary, MARGIN_X, 144, { width: CONTENT_W });
      }
    };

    const drawTableHeader = (y: number) => {
      doc.rect(MARGIN_X, y, CONTENT_W, 22).fill('#F1F5F9');
      doc
        .moveTo(MARGIN_X, y + 22)
        .lineTo(MARGIN_X + CONTENT_W, y + 22)
        .lineWidth(0.8)
        .strokeColor('#CBD5E1')
        .stroke();

      doc.font(F.sansBold).fontSize(8).fillColor('#334155');
      doc.text('Tarih', COL.dateX, y + 7, { width: COL.dateW });
      doc.text('Tür', COL.typeX, y + 7, { width: COL.typeW });
      doc.text('Kategori', COL.catX, y + 7, { width: COL.catW });
      doc.text('Açıklama', COL.descX, y + 7, { width: COL.descW });
      doc.text('Tutar (₺)', COL.amtX, y + 7, {
        width: COL.amtW,
        align: 'right',
      });
      return y + 24;
    };

    drawHeaderBanner();
    let y = drawTableHeader(payload.filterSummary ? 160 : 150);

    const ROW_H = 20;
    const MAX_Y = PAGE_H - 42;

    payload.transactions.forEach((tx, index) => {
      if (y + ROW_H > MAX_Y) {
        doc.addPage();
        doc.rect(0, 0, PAGE_W, 6).fill('#1E3A8A');
        y = drawTableHeader(24);
      }

      if (index % 2 === 1) {
        doc.rect(MARGIN_X, y, CONTENT_W, ROW_H).fill('#F8FAFC');
      }

      const isIncome = tx.type === 'Gelir';
      const safeDesc =
        tx.description.length > 42
          ? `${tx.description.slice(0, 39)}...`
          : tx.description;

      doc
        .font(F.mono)
        .fontSize(7.8)
        .fillColor('#475569')
        .text(formatDateDMY(tx.date), COL.dateX, y + 6, {
          width: COL.dateW,
          lineBreak: false,
        });

      doc
        .font(F.sansBold)
        .fontSize(7.8)
        .fillColor(isIncome ? '#10B981' : '#334155')
        .text(tx.type, COL.typeX, y + 6, {
          width: COL.typeW,
          lineBreak: false,
        });

      doc
        .font(F.sans)
        .fontSize(7.8)
        .fillColor('#0F172A')
        .text(tx.category, COL.catX, y + 6, {
          width: COL.catW,
          lineBreak: false,
        });

      doc
        .font(F.sans)
        .fontSize(7.8)
        .fillColor('#475569')
        .text(safeDesc, COL.descX, y + 6, {
          width: COL.descW,
          lineBreak: false,
        });

      doc
        .font(F.monoBold)
        .fontSize(7.8)
        .fillColor(isIncome ? '#10B981' : '#0F172A')
        .text(
          `${isIncome ? '+' : '-'}${formatTRY(tx.amount)}`,
          COL.amtX,
          y + 6,
          {
            width: COL.amtW,
            align: 'right',
            lineBreak: false,
          }
        );

      doc
        .moveTo(MARGIN_X, y + ROW_H)
        .lineTo(MARGIN_X + CONTENT_W, y + ROW_H)
        .lineWidth(0.4)
        .strokeColor('#E2E8F0')
        .stroke();

      y += ROW_H;
    });

    // Page footers across all buffered pages
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      doc
        .moveTo(MARGIN_X, PAGE_H - 32)
        .lineTo(PAGE_W - MARGIN_X, PAGE_H - 32)
        .lineWidth(0.5)
        .strokeColor('#E2E8F0')
        .stroke();
      doc
        .font(F.sans)
        .fontSize(7.5)
        .fillColor('#64748B')
        .text(
          'Kişisel Finans ve Karar Destek Sistemi (KDS) · Dışa Aktarılan İşlem Raporu',
          MARGIN_X,
          PAGE_H - 22,
          { width: 380 }
        );
      doc
        .font(F.mono)
        .fontSize(7.5)
        .fillColor('#64748B')
        .text(
          `Sayfa ${i + 1} / ${range.count}`,
          PAGE_W - MARGIN_X - 90,
          PAGE_H - 22,
          { width: 90, align: 'right' }
        );
    }

    doc.end();
  });
}

import {
  VALID_EXPENSE_CATEGORIES,
  VALID_INCOME_CATEGORIES,
  inferCategoryFromText,
  isExcludedStatementText,
  normalizeTurkishFold,
} from './statementFilter.ts';

export interface PdfExtractionResult {
  transactions: ExtractedPdfTransaction[];
  skippedCount: number;
  excludedCount: number;
  isKdsReport: boolean;
  totalTextChars: number;
  rawText: string;
}

const TURKISH_MONTHS: Record<string, number> = {
  oca: 1,
  ocak: 1,
  sub: 2,
  subat: 2,
  mar: 3,
  mart: 3,
  nis: 4,
  nisan: 4,
  may: 5,
  mayis: 5,
  haz: 6,
  haziran: 6,
  tem: 7,
  temmuz: 7,
  agu: 8,
  agustos: 8,
  eyl: 9,
  eylul: 9,
  eki: 10,
  ekim: 10,
  kas: 11,
  kasim: 11,
  ara: 12,
  aralik: 12,
};

function buildValidIso(year: number, month: number, day: number): string | null {
  if (year < 2000 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const chk = new Date(year, month - 1, day);
  if (
    chk.getFullYear() === year &&
    chk.getMonth() === month - 1 &&
    chk.getDate() === day
  ) {
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  return null;
}

function parseStatementDateToken(
  raw: string,
  inferredYear: number,
  allowDayMonthOnly = false
): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // YYYY-MM-DD
  const iso = trimmed.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    const valid = buildValidIso(Number(iso[1]), Number(iso[2]), Number(iso[3]));
    if (valid) return valid;
  }

  // DD.MM.YYYY or DD/MM/YYYY or DD-MM-YYYY
  const dmy4 = trimmed.match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  if (dmy4) {
    const valid = buildValidIso(
      Number(dmy4[3]),
      Number(dmy4[2]),
      Number(dmy4[1])
    );
    if (valid) return valid;
  }

  // DD.MM.YY or DD/MM/YY or DD-MM-YY
  const dmy2 = trimmed.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2})$/);
  if (dmy2) {
    const valid = buildValidIso(
      2000 + Number(dmy2[3]),
      Number(dmy2[2]),
      Number(dmy2[1])
    );
    if (valid) return valid;
  }

  // DD MMM YYYY or DD MMMM YYYY (Turkish month name)
  const folded = normalizeTurkishFold(trimmed);
  const trMonthMatch = folded.match(/^(\d{1,2})\s+([a-z]+)\s+(\d{2,4})$/);
  if (trMonthMatch) {
    const monthNum = TURKISH_MONTHS[trMonthMatch[2]];
    if (monthNum) {
      const rawYear = Number(trMonthMatch[3]);
      const fullYear = rawYear < 100 ? 2000 + rawYear : rawYear;
      const valid = buildValidIso(fullYear, monthNum, Number(trMonthMatch[1]));
      if (valid) return valid;
    }
  }

  // DD/MM or DD.MM or DD MMM (only when near line start & year inferred from statement)
  if (allowDayMonthOnly) {
    const dm = trimmed.match(/^(\d{1,2})[/.](\d{1,2})$/);
    if (dm) {
      const valid = buildValidIso(
        inferredYear,
        Number(dm[2]),
        Number(dm[1])
      );
      if (valid) return valid;
    }
    const trDayMonth = folded.match(/^(\d{1,2})\s+([a-z]+)$/);
    if (trDayMonth) {
      const monthNum = TURKISH_MONTHS[trDayMonth[2]];
      if (monthNum) {
        const valid = buildValidIso(inferredYear, monthNum, Number(trDayMonth[1]));
        if (valid) return valid;
      }
    }
  }

  return null;
}

interface ParsedAmount {
  sign: number;
  amount: number;
  explicitSign: boolean;
  hasCurrencyOrDecimal: boolean;
}

function parseStatementAmountToken(raw: string): ParsedAmount | null {
  let work = raw.trim();
  if (!work) return null;

  // Reject slash-separated dates/installment fractions (03/06, 12/11/2026)
  // and 3-part dotted dates (12.11.2026), while allowing dot-decimal amounts < 100 (e.g. 56.66, 49.44)
  if (
    /^\d{1,2}\/\d{1,2}(\/\d{2,4})?$/.test(work) ||
    /^\d{1,2}\.\d{1,2}\.\d{2,4}$/.test(work)
  ) {
    return null;
  }

  const hasCurrency = /[₺]|TL|TRY/i.test(work);
  work = work
    .replace(/[−–—]/g, '-')
    .replace(/[₺\s]/g, '')
    .replace(/TRY|TL/gi, '')
    .trim();
  if (!work) return null;

  let sign = 1;
  let explicitSign = false;

  // Parentheses negative: (1.250,00)
  if (work.startsWith('(') && work.endsWith(')')) {
    sign = -1;
    explicitSign = true;
    work = work.slice(1, -1).trim();
  }

  // Leading sign
  if (work.startsWith('-')) {
    sign = -1;
    explicitSign = true;
    work = work.slice(1).trim();
  } else if (work.startsWith('+')) {
    sign = 1;
    explicitSign = true;
    work = work.slice(1).trim();
  }

  // Trailing sign or Borç/Alacak marker (e.g. 1.250,00- or 1.250,00B or 1.250,00A)
  if (work.endsWith('-')) {
    sign = -1;
    explicitSign = true;
    work = work.slice(0, -1).trim();
  } else if (work.endsWith('+')) {
    sign = 1;
    explicitSign = true;
    work = work.slice(0, -1).trim();
  } else if (/B$/i.test(work)) {
    sign = -1;
    explicitSign = true;
    work = work.slice(0, -1).trim();
  } else if (/A$/i.test(work)) {
    sign = 1;
    explicitSign = true;
    work = work.slice(0, -1).trim();
  }

  if (!work || !/^\d[\d.,]*\d$|^\d$/.test(work)) return null;

  const hasDecimalFormat = /,\d{1,2}$|\.\d{2}$/.test(work);
  let numStr = work;

  if (numStr.includes(',') && numStr.includes('.')) {
    if (numStr.lastIndexOf(',') > numStr.lastIndexOf('.')) {
      numStr = numStr.replace(/\./g, '').replace(',', '.');
    } else {
      numStr = numStr.replace(/,/g, '');
    }
  } else if (numStr.includes(',')) {
    // e.g. 1250,50 vs 1,250 (US thousands)
    const parts = numStr.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      numStr = `${parts[0]}.${parts[1]}`;
    } else {
      numStr = numStr.replace(/,/g, '');
    }
  } else if (numStr.includes('.')) {
    // e.g. 1.250 (TR integer with thousands dot) vs 1250.50
    const parts = numStr.split('.');
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      numStr = numStr.replace(/\./g, '');
    }
  }

  const val = Number(numStr);
  if (!Number.isFinite(val) || val <= 0 || val > 50_000_000) return null;

  return {
    sign,
    amount: Math.round(val * 100) / 100,
    explicitSign,
    hasCurrencyOrDecimal: hasCurrency || hasDecimalFormat,
  };
}

interface TextCell {
  str: string;
  x: number;
  y: number;
  width: number;
}

function mergeFragmentedCells(line: TextCell[]): TextCell[] {
  if (line.length <= 1) return line;
  const sorted = [...line].sort((a, b) => a.x - b.x);
  const merged: TextCell[] = [];

  for (const cell of sorted) {
    const prev = merged[merged.length - 1];
    if (!prev) {
      merged.push({ ...cell });
      continue;
    }
    const prevEnd = prev.x + (prev.width > 0 ? prev.width : prev.str.length * 4.2);
    const gap = cell.x - prevEnd;
    if (gap <= 2.2) {
      const joiner = gap <= 0.9 ? '' : ' ';
      prev.str = `${prev.str}${joiner}${cell.str}`.trim();
      prev.width = Math.max(prev.width, cell.x + cell.width - prev.x);
    } else {
      merged.push({ ...cell });
    }
  }

  return merged;
}

function splitDualColumnLine(
  line: TextCell[],
  pageWidth: number,
  inferredYear: number,
  hasRightDescCol = false
): TextCell[][] {
  if (hasRightDescCol || line.length < 4) return [line];
  const midX = pageWidth * 0.47;
  let firstDateIdx = -1;
  let secondDateIdx = -1;

  for (let i = 0; i < line.length; i++) {
    const hasDate = Boolean(parseStatementDateToken(line[i].str, inferredYear, true));
    if (!hasDate) continue;
    if (firstDateIdx === -1 && line[i].x < midX) {
      firstDateIdx = i;
    } else if (firstDateIdx !== -1 && line[i].x >= midX) {
      secondDateIdx = i;
      break;
    }
  }

  if (firstDateIdx !== -1 && secondDateIdx !== -1) {
    // Only split if the right segment also looks like a standalone transaction (contains a decimal/currency amount)
    const rightHasAmount = line
      .slice(secondDateIdx + 1)
      .some((c) => c.str.split(/\s+/).some((tok) => Boolean(parseStatementAmountToken(tok))));
    if (rightHasAmount) {
      return [line.slice(0, secondDateIdx), line.slice(secondDateIdx)];
    }
  }
  return [line];
}

export async function extractTransactionsFromPdfBuffer(
  pdfBuffer: Buffer
): Promise<PdfExtractionResult> {
  const loadingTask = getDocument({
    data: new Uint8Array(pdfBuffer),
    useWorkerFetch: false,
    verbosity: 0,
  });

  const pdfDoc = await loadingTask.promise;
  const transactions: ExtractedPdfTransaction[] = [];
  let skippedCount = 0;
  let excludedCount = 0;
  let isKdsReport = false;
  let totalTextChars = 0;
  const rawLineStrings: string[] = [];

  try {
    const pageData: Array<{ width: number; lines: TextCell[][] }> = [];
    const yearFrequency = new Map<number, number>();

    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();

      const cells: TextCell[] = [];
      for (const item of textContent.items) {
        if ('str' in item && item.str.trim()) {
          const transform = item.transform as number[];
          const trimmed = item.str.trim();
          totalTextChars += trimmed.length;
          cells.push({
            str: trimmed,
            x: transform[4] ?? 0,
            y: transform[5] ?? 0,
            width: typeof item.width === 'number' ? item.width : 0,
          });

          const yrMatches = trimmed.matchAll(/\b(20[1-3]\d)\b/g);
          for (const m of yrMatches) {
            const yr = Number(m[1]);
            yearFrequency.set(yr, (yearFrequency.get(yr) ?? 0) + 1);
          }
        }
      }

      cells.sort((a, b) => b.y - a.y || a.x - b.x);
      const groupedLines: TextCell[][] = [];
      for (const cell of cells) {
        const lastLine = groupedLines[groupedLines.length - 1];
        if (lastLine && Math.abs(lastLine[0].y - cell.y) <= 3.8) {
          lastLine.push(cell);
        } else {
          groupedLines.push([cell]);
        }
      }

      const mergedLines = groupedLines.map(mergeFragmentedCells);
      for (const ml of mergedLines) {
        const lineStr = ml.map((c) => c.str).join(' ').trim();
        if (lineStr) rawLineStrings.push(lineStr);
      }
      const pageJoined = mergedLines
        .map((l) => l.map((c) => c.str).join(' '))
        .join(' ');
      const foldedPage = normalizeTurkishFold(pageJoined);
      if (
        foldedPage.includes('kisisel finans ve karar destek') ||
        foldedPage.includes('islem veri tablosu ve kayit')
      ) {
        isKdsReport = true;
      }

      pageData.push({ width: viewport.width || 595, lines: mergedLines });
    }

    let inferredYear = new Date().getFullYear();
    let maxFreq = 0;
    for (const [yr, freq] of yearFrequency.entries()) {
      if (freq > maxFreq) {
        maxFreq = freq;
        inferredYear = yr;
      }
    }

    let statementClosingDate: string | null = null;
    for (const page of pageData) {
      for (const ml of page.lines) {
        const lineText = ml.map((c) => c.str).join(' ');
        const folded = normalizeTurkishFold(lineText);
        if (
          /hesap kesim|ekstre tarihi|hesap ozeti tarihi|son islem tarihi/.test(
            folded
          )
        ) {
          const m =
            lineText.match(/(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4})/) ??
            folded.match(/(\d{1,2}\s+[a-z]+\s+\d{2,4})/);
          if (m) {
            const parsed = parseStatementDateToken(m[1], inferredYear, false);
            if (parsed) {
              statementClosingDate = parsed;
              break;
            }
          }
        }
      }
      if (statementClosingDate) break;
    }

    let lastSeenTxDate: string | null = null;
    let balanceColX: number | null = null;
    let bonusColX: number | null = null;
    let amountColX: number | null = null;
    let debitColX: number | null = null;
    let creditColX: number | null = null;
    let installmentColX: number | null = null;
    let descColX: number | null = null;
    let descColStartX: number | null = null;

    for (const page of pageData) {
      let lastTxOnPage: ExtractedPdfTransaction | null = null;
      let continuationLines = 0;

      for (const rawLine of page.lines) {
        const isRightDescLayout =
          descColStartX !== null &&
          descColX !== null &&
          descColX >
            Math.max(
              amountColX ?? 0,
              debitColX ?? 0,
              creditColX ?? 0,
              balanceColX ?? 0
            );

        const subLines = splitDualColumnLine(
          rawLine,
          page.width,
          inferredYear,
          isRightDescLayout
        );

        for (const line of subLines) {
          // Tokenize cells by whitespace while preserving approximate xCenter & bounds
          const tokenEntries: Array<{
            str: string;
            xCenter: number;
            xStart: number;
            xEnd: number;
          }> = [];
          for (const cell of line) {
            const parts = cell.str.split(/\s+/).filter(Boolean);
            if (parts.length <= 1) {
              const w = cell.width > 0 ? cell.width : cell.str.length * 4.2;
              tokenEntries.push({
                str: cell.str,
                xCenter: cell.x + w * 0.5,
                xStart: cell.x,
                xEnd: cell.x + w,
              });
            } else {
              const totalLen = Math.max(1, cell.str.length);
              const cellW = cell.width > 0 ? cell.width : totalLen * 4.2;
              let offset = 0;
              for (const part of parts) {
                const idx = cell.str.indexOf(part, offset);
                const startRatio = Math.max(0, idx) / totalLen;
                const endRatio =
                  (Math.max(0, idx) + part.length) / totalLen;
                const midRatio = (startRatio + endRatio) * 0.5;
                offset = Math.max(0, idx) + part.length;
                tokenEntries.push({
                  str: part,
                  xCenter: cell.x + cellW * midRatio,
                  xStart: cell.x + cellW * startRatio,
                  xEnd: cell.x + cellW * endRatio,
                });
              }
            }
          }

          const tokens = tokenEntries.map((t) => t.str);
          const joined = tokens.join(' ').trim();
          const foldedJoined = normalizeTurkishFold(joined);

          // Detect table header column X positions if present
          if (
            line.length >= 2 &&
            foldedJoined.includes('tarih') &&
            (foldedJoined.includes('tutar') ||
              foldedJoined.includes('bakiye') ||
              foldedJoined.includes('borc') ||
              foldedJoined.includes('alacak') ||
              foldedJoined.includes('aciklama'))
          ) {
            for (const cell of line) {
              if (cell.str.trim().split(/\s+/).length > 4) continue;
              const fc = normalizeTurkishFold(cell.str);
              const cx = cell.x + cell.width * 0.5;
              if (fc.includes('aciklama') || fc.includes('detay')) {
                descColX = cx;
                descColStartX = cell.x;
              } else if (fc.includes('bakiye') && !fc.includes('onceki')) {
                balanceColX = cx;
              } else if (
                fc.includes('bonus') ||
                fc.includes('puan') ||
                fc.includes('chip')
              ) {
                bonusColX = cx;
              } else if (fc.includes('taksit')) {
                installmentColX = cx;
              } else if (fc.includes('borc') && !fc.includes('donem')) {
                debitColX = cx;
              } else if (fc.includes('alacak')) {
                creditColX = cx;
              } else if (
                fc.includes('tutar') ||
                fc.includes('meblag') ||
                fc.includes('harcama')
              ) {
                amountColX = cx;
              }
            }
            lastTxOnPage = null;
            continue;
          }

          // Skip static KDS / statement header-footer chrome silently
          if (
            /^(Tarih|Sayfa\s+\d+|Kişisel Finans|İşlem Veri|Toplam\s+(Gelir|Gider|\d+)|Net Bakiye|Filtrelenen)/i.test(
              joined
            )
          ) {
            lastTxOnPage = null;
            continue;
          }

          // Explicitly exclude "ÖNCEKİ DÖNEM HESAP ÖZETİ BAKİYENİZ",
          // "ÖDEMENİZ İÇİN TEŞEKKÜRLER", "VİRMAN" rows, and statement summary/balance rows
          if (isExcludedStatementText(joined)) {
            if (
              /\d/.test(joined) &&
              (foldedJoined.includes('onceki') ||
                foldedJoined.includes('tesekkur') ||
                foldedJoined.includes('odeme') ||
                foldedJoined.includes('bakiye') ||
                foldedJoined.includes('borc') ||
                foldedJoined.includes('virman'))
            ) {
              excludedCount += 1;
            }
            lastTxOnPage = null;
            continue;
          }

          // Look for a valid date token near the start of the line
          let isoDate: string | null = null;
          let dateTokenIdx = -1;
          for (let i = 0; i < Math.min(tokens.length, 4); i++) {
            const directDate = parseStatementDateToken(
              tokens[i],
              inferredYear,
              i <= 1
            );
            if (directDate) {
              isoDate = directDate;
              dateTokenIdx = i;
              break;
            }
            if (i + 2 < tokens.length) {
              const textDate = parseStatementDateToken(
                `${tokens[i]} ${tokens[i + 1]} ${tokens[i + 2]}`,
                inferredYear,
                false
              );
              if (textDate) {
                isoDate = textDate;
                dateTokenIdx = i + 2;
                break;
              }
            }
            if (i + 1 < tokens.length && i <= 1) {
              const shortTextDate = parseStatementDateToken(
                `${tokens[i]} ${tokens[i + 1]}`,
                inferredYear,
                true
              );
              if (shortTextDate) {
                isoDate = shortTextDate;
                dateTokenIdx = i + 1;
                break;
              }
            }
          }

          const rightDescLayoutActive =
            descColStartX !== null &&
            descColX !== null &&
            descColX >
              Math.max(
                amountColX ?? 0,
                debitColX ?? 0,
                creditColX ?? 0,
                balanceColX ?? 0
              );
          const prevNumericColX = Math.max(
            amountColX ?? 0,
            debitColX ?? 0,
            creditColX ?? 0,
            balanceColX ?? 0,
            bonusColX ?? 0,
            installmentColX ?? 0
          );
          const descBoundaryX =
            rightDescLayoutActive && descColStartX !== null
              ? prevNumericColX > 0
                ? Math.max(prevNumericColX + 36, Math.min(descColStartX - 14, (prevNumericColX + descColX!) * 0.5))
                : descColStartX - 14
              : null;

          // Handle multi-line wrapped descriptions in rightmost Açıklama column
          if (
            !isoDate &&
            rightDescLayoutActive &&
            descBoundaryX !== null &&
            lastTxOnPage &&
            continuationLines < 2 &&
            tokenEntries.length > 0 &&
            tokenEntries.every(
              (t) =>
                t.xStart >=
                Math.min(descColStartX! - 14, (prevNumericColX || descColStartX!) + 18)
            ) &&
            /[a-zA-ZçğıöşüÇĞİÖŞÜ]{2,}/.test(joined) &&
            !isExcludedStatementText(joined)
          ) {
            lastTxOnPage.description = `${lastTxOnPage.description} ${joined}`
              .replace(/\s+/g, ' ')
              .trim();
            lastTxOnPage.category = inferCategoryFromText(
              lastTxOnPage.description,
              lastTxOnPage.type
            );
            continuationLines += 1;
            continue;
          }

          const isDatelessChargeLine =
            !isoDate &&
            /\b(gecikme faiz[i]?|akdi faiz[i]?|alisveris faiz[i]?|nakit (avans|cekim) faiz[i]?|b\.?s\.?m\.?v|k\.?k\.?d\.?f|kart (aidati|ucreti)|(yillik )?uyelik ucreti|hesap isletim( ucreti)?|faiz tutari)\b/.test(
              foldedJoined
            ) &&
            !/\b(oran|orani|bilgilendirme|ornek|tablo|toplam|toplami|azami|efektif|tcmb)\b/.test(
              foldedJoined
            );

          let descStartIdx = dateTokenIdx + 1;
          if (!isoDate) {
            if (!isDatelessChargeLine) continue;
            const now = new Date();
            isoDate =
              lastSeenTxDate ??
              statementClosingDate ??
              buildValidIso(inferredYear, now.getMonth() + 1, now.getDate());
            if (!isoDate) continue;
            descStartIdx = 0;
          } else {
            // If the immediately following token is a Valör Tarihi (second date), skip it from description
            if (
              descStartIdx < tokens.length - 1 &&
              parseStatementDateToken(tokens[descStartIdx], inferredYear, true)
            ) {
              descStartIdx += 1;
            }
          }

          // When Açıklama is the rightmost column, exclude tokens inside the Açıklama column from amount scanning
          let numericScanMaxIdx = tokens.length - 1;
          if (descBoundaryX !== null && descColX !== null) {
            const firstRightDescIdx = tokenEntries.findIndex(
              (entry, idx) =>
                idx >= descStartIdx &&
                entry.xCenter >= descBoundaryX &&
                (prevNumericColX === 0 ||
                  Math.abs(entry.xCenter - descColX!) <
                    Math.abs(entry.xCenter - prevNumericColX))
            );
            if (firstRightDescIdx !== -1) {
              numericScanMaxIdx = firstRightDescIdx - 1;
            }
          }

          // Gather all candidate amount tokens, handling attached and space-separated +/-, TL, B/A
          interface AmountCandidate {
            parsed: ParsedAmount;
            startTokenIdx: number;
            endTokenIdx: number;
            xCenter: number;
            rawToken: string;
          }
          const amountCandidates: AmountCandidate[] = [];

          for (let i = numericScanMaxIdx; i >= descStartIdx; i--) {
            const candidate = tokens[i];
            const prev = i > descStartIdx ? tokens[i - 1] : '';
            const next = i + 1 <= numericScanMaxIdx ? tokens[i + 1] : '';
            if (prev === '%' || next === '%' || prev.toLowerCase() === 'x') {
              continue;
            }

            let startIdx = i;
            const endIdx = i;
            let combined = candidate;

            const isTrailingSignOnly = /^[-−–+BA]$/i.test(candidate);
            const isCurrencyUnit = /^(₺|TL|TRY)$/i.test(candidate);

            if (isTrailingSignOnly && i > descStartIdx) {
              const gapRight =
                tokenEntries[i].xStart - tokenEntries[i - 1].xEnd;
              if (gapRight > 10) {
                continue;
              }
              if (/^(₺|TL|TRY)$/i.test(prev) && i - 2 >= descStartIdx) {
                if (tokens[i - 2] === '%') continue;
                startIdx = i - 2;
                combined = `${tokens[i - 2]} ${prev} ${candidate}`;
              } else {
                if (prev === '%') continue;
                startIdx = i - 1;
                combined = `${prev} ${candidate}`;
              }
            } else if (isCurrencyUnit && i > descStartIdx) {
              if (prev === '%') continue;
              if (
                i - 2 >= descStartIdx &&
                tokens[i - 2] === '%'
              ) {
                continue;
              }
              startIdx = i - 1;
              combined = `${prev} ${candidate}`;
            }

            // Check for an immediately preceding separate sign token like "- 1.250,00" or "+ 500,00"
            if (
              startIdx > descStartIdx &&
              /^[-−–+]$/.test(tokens[startIdx - 1])
            ) {
              const signGap =
                tokenEntries[startIdx].xStart - tokenEntries[startIdx - 1].xEnd;
              if (signGap <= 14) {
                startIdx -= 1;
                combined = `${tokens[startIdx]} ${combined}`;
              }
            }

            const res = parseStatementAmountToken(combined);
            if (res) {
              if (!isKdsReport && !res.hasCurrencyOrDecimal && !res.explicitSign) {
                continue;
              }
              const entry = tokenEntries[startIdx];
              const endEntry = tokenEntries[endIdx];
              const xCenter =
                entry && endEntry
                  ? (entry.xStart + endEntry.xEnd) * 0.5
                  : entry
                    ? entry.xCenter
                    : 0;
              amountCandidates.push({
                parsed: res,
                startTokenIdx: startIdx,
                endTokenIdx: endIdx,
                xCenter,
                rawToken: combined,
              });
              i = startIdx;
            }
          }

          if (amountCandidates.length === 0) {
            if (!isDatelessChargeLine) {
              skippedCount += 1;
            }
            continue;
          }

          // Select the right amount candidate (avoiding Bakiye, Bonus, or Taksit columns if present)
          let chosen = amountCandidates[0];
          const preferredAmtX = amountColX ?? debitColX ?? creditColX;

          if (amountCandidates.length > 1) {
            const filtered = amountCandidates.filter((cand) => {
              const nearBalance =
                balanceColX !== null &&
                (preferredAmtX !== null
                  ? Math.abs(cand.xCenter - balanceColX) <
                    Math.abs(cand.xCenter - preferredAmtX)
                  : Math.abs(cand.xCenter - balanceColX) < 42);
              const nearBonus =
                bonusColX !== null && Math.abs(cand.xCenter - bonusColX) < 35;
              const nearInstallment =
                installmentColX !== null &&
                Math.abs(cand.xCenter - installmentColX) < 38;
              return !nearBalance && !nearBonus && !nearInstallment;
            });

            const pool = filtered.length > 0 ? filtered : amountCandidates;

            if (debitColX !== null && creditColX !== null) {
              pool.sort((a, b) => {
                const da = Math.min(
                  Math.abs(a.xCenter - debitColX!),
                  Math.abs(a.xCenter - creditColX!)
                );
                const db = Math.min(
                  Math.abs(b.xCenter - debitColX!),
                  Math.abs(b.xCenter - creditColX!)
                );
                return da - db;
              });
              chosen = pool[0];
            } else if (preferredAmtX !== null) {
              pool.sort(
                (a, b) =>
                  Math.abs(a.xCenter - preferredAmtX) -
                  Math.abs(b.xCenter - preferredAmtX)
              );
              chosen = pool[0];
            } else {
              // No column headers detected: prefer explicitly signed amount (- / +) over unsigned trailing balance
              const signedPool = pool.filter((c) => c.parsed.explicitSign);
              if (signedPool.length > 0) {
                chosen = signedPool[signedPool.length - 1];
              } else if (balanceColX !== null) {
                chosen = amountCandidates[1] ?? amountCandidates[0];
              } else {
                chosen = pool[0];
              }
            }
          }

          // Determine if description lives in the rightmost (last) column
          const maxNumericEndIdx = Math.max(
            ...amountCandidates.map((c) => c.endTokenIdx)
          );
          const trailingEntries = tokenEntries
            .slice(maxNumericEndIdx + 1)
            .filter(
              (t) =>
                !/^(₺|TL|TRY|B|A|\d+x\d+([.,]\d+)?)$/i.test(t.str)
            );
          const trailingText = trailingEntries
            .map((t) => t.str)
            .join(' ')
            .trim();
          const trailingHasWords =
            /[a-zA-ZçğıöşüÇĞİÖŞÜ]{2,}/.test(trailingText);

          const rawMiddleTokens = tokens.slice(descStartIdx, chosen.startTokenIdx);
          const middleTokens = rawMiddleTokens.filter((tok, idx) => {
            const entry = tokenEntries[descStartIdx + idx];
            if (
              bonusColX !== null &&
              entry &&
              Math.abs(entry.xCenter - bonusColX) < 35 &&
              /^\d{1,4}([.,]\d{1,2})?(\s*(TL|TRY|₺))?$/i.test(tok)
            ) {
              return false;
            }
            return true;
          });
          while (
            middleTokens.length > 1 &&
            /^0[.,]00(\s*(TL|TRY|₺))?$/i.test(
              middleTokens[middleTokens.length - 1]
            )
          ) {
            middleTokens.pop();
          }
          const middleText = middleTokens.join(' ').trim();

          const useTrailingDesc =
            (rightDescLayoutActive && trailingEntries.length > 0) ||
            (trailingHasWords &&
              (!/[a-zA-ZçğıöşüÇĞİÖŞÜ]{2,}/.test(middleText) ||
                (middleTokens.length <= 2 && trailingEntries.length >= 1)));

          const effectiveDescTokens = useTrailingDesc
            ? trailingEntries.map((t) => t.str)
            : middleTokens;
          const effectiveDescText = effectiveDescTokens.join(' ').trim();

          // Re-check exclusion on description text too
          if (
            isExcludedStatementText(middleText) ||
            isExcludedStatementText(effectiveDescText)
          ) {
            excludedCount += 1;
            lastTxOnPage = null;
            continue;
          }

          let txType: 'Gelir' | 'Gider' = 'Gider';
          const typeSourceTokens = useTrailingDesc
            ? [...middleTokens, ...effectiveDescTokens]
            : effectiveDescTokens;
          const typeIdx = effectiveDescTokens.findIndex((t) =>
            /^(gelir|gider)$/i.test(t)
          );
          const middleTypeIdx = typeSourceTokens.findIndex((t) =>
            /^(gelir|gider)$/i.test(t)
          );

          if (middleTypeIdx !== -1) {
            txType =
              typeSourceTokens[middleTypeIdx].toLocaleLowerCase('tr-TR') ===
              'gelir'
                ? 'Gelir'
                : 'Gider';
          } else if (debitColX !== null && creditColX !== null) {
            txType =
              Math.abs(chosen.xCenter - creditColX) <
              Math.abs(chosen.xCenter - debitColX)
                ? 'Gelir'
                : 'Gider';
          } else if (isKdsReport) {
            if (chosen.rawToken.trim().startsWith('+')) txType = 'Gelir';
            else txType = 'Gider';
          } else if (chosen.parsed.explicitSign) {
            txType = chosen.parsed.sign > 0 ? 'Gelir' : 'Gider';
          } else {
            const foldedDesc = normalizeTurkishFold(
              `${middleText} ${effectiveDescText}`
            );
            if (
              /\b(gelen fast|gelen havale|gelen eft|maas|burs|para iadesi|iptal iade|alacak)\b/.test(
                foldedDesc
              )
            ) {
              txType = 'Gelir';
            } else {
              txType = 'Gider';
            }
          }

          const remainingTokens =
            typeIdx !== -1
              ? effectiveDescTokens.filter((_, idx) => idx !== typeIdx)
              : effectiveDescTokens;
          let remainingStr = remainingTokens
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();

          let matchedCategory: string | null = null;
          const allowedList =
            txType === 'Gelir'
              ? VALID_INCOME_CATEGORIES
              : VALID_EXPENSE_CATEGORIES;

          for (const cat of allowedList) {
            const idx = remainingStr
              .toLocaleLowerCase('tr-TR')
              .indexOf(cat.toLocaleLowerCase('tr-TR'));
            if (idx !== -1) {
              matchedCategory = cat;
              remainingStr = (
                remainingStr.slice(0, idx) +
                ' ' +
                remainingStr.slice(idx + cat.length)
              )
                .replace(/\s+/g, ' ')
                .trim();
              break;
            }
          }

          const finalCategory =
            matchedCategory ?? inferCategoryFromText(remainingStr, txType);

          if (isExcludedStatementText(remainingStr)) {
            excludedCount += 1;
            lastTxOnPage = null;
            continue;
          }

          const cleanDesc =
            remainingStr.replace(/[:\-–]+$/, '').trim() ||
            middleText.replace(/[:\-–]+$/, '').trim() ||
            `${finalCategory} (${txType})`;

          lastSeenTxDate = isoDate;
          const txObj: ExtractedPdfTransaction = {
            date: isoDate,
            type: txType,
            category: finalCategory,
            description: cleanDesc,
            amount: chosen.parsed.amount,
          };
          transactions.push(txObj);
          lastTxOnPage = txObj;
          continuationLines = 0;
        }
      }
    }
  } finally {
    await loadingTask.destroy();
  }

  return {
    transactions,
    skippedCount,
    excludedCount,
    isKdsReport,
    totalTextChars,
    rawText: rawLineStrings.join('\n').slice(0, 60000),
  };
}

