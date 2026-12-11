import * as XLSX from 'xlsx';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../data/seedData';
import { Category, Transaction, TransactionType } from '../types/finance';
import { getTodayISO, parseDMYToISO, parseTurkishAmount } from './analytics';
import {
  isExcludedStatementText,
  normalizeCategoryForType,
} from './statementFilter';

export interface FileImportResult {
  imported: Omit<Transaction, 'id'>[];
  skippedCount: number;
  excludedCount: number;
  sourceLabel: 'PDF' | 'Excel' | 'JSON' | 'CSV' | 'Kamera/Görsel';
  summaryText: string;
}

export function isImageFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  return (
    file.type.startsWith('image/') ||
    /\.(jpe?g|png|webp|heic|heif)$/i.test(lower)
  );
}

async function decodeImageDimensions(
  file: File
): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Görsel tarayıcıda açılamadı.'));
    };
    img.src = objectUrl;
  });
}

async function compressReceiptImage(
  file: File
): Promise<{ buffer: ArrayBuffer; mimeType: string }> {
  try {
    const decoded = await decodeImageDimensions(file);
    try {
      const maxDim = 1600;
      const longest = Math.max(decoded.width, decoded.height);
      const scale = longest > maxDim ? maxDim / longest : 1;
      const targetW = Math.max(1, Math.round(decoded.width * scale));
      const targetH = Math.max(1, Math.round(decoded.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas 2D bağlamı oluşturulamadı.');
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      decoded.draw(ctx, targetW, targetH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.85)
      );
      if (blob && blob.size > 0) {
        return {
          buffer: await blob.arrayBuffer(),
          mimeType: 'image/jpeg',
        };
      }
    } finally {
      decoded.cleanup();
    }
  } catch {
    // Fallback to raw image bytes (e.g., HEIC/HEIF on desktop browsers)
  }

  const fallbackBuffer = await file.arrayBuffer();
  const fallbackMime =
    file.type && file.type.startsWith('image/') ? file.type : 'image/jpeg';
  return { buffer: fallbackBuffer, mimeType: fallbackMime };
}

export function parseFlexibleDateToISO(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const y = isoMatch[1];
    const m = isoMatch[2].padStart(2, '0');
    const d = isoMatch[3].padStart(2, '0');
    return parseDMYToISO(`${d}/${m}/${y}`);
  }

  const dmyMatch = trimmed.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, '0');
    const m = dmyMatch[2].padStart(2, '0');
    const y = dmyMatch[3];
    return parseDMYToISO(`${d}/${m}/${y}`);
  }

  return null;
}

function parseFlexibleAmount(raw: string): number | null {
  const parsed = parseTurkishAmount(raw);
  if (parsed === null || parsed === 0) return null;
  return parsed;
}

function parseCellDateToISO(raw: unknown): string | null {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getFullYear();
    const m = String(raw.getMonth() + 1).padStart(2, '0');
    const d = String(raw.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 1000) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return parseFlexibleDateToISO(
        `${String(parsed.d).padStart(2, '0')}/${String(parsed.m).padStart(
          2,
          '0'
        )}/${parsed.y}`
      );
    }
  }
  return parseFlexibleDateToISO(String(raw ?? ''));
}

function parseCellAmount(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw !== 0 ? raw : null;
  }
  return parseFlexibleAmount(String(raw ?? ''));
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function detectDelimiter(headerLine: string): string {
  const semiCount = (headerLine.match(/;/g) || []).length;
  const commaCount = (headerLine.match(/,/g) || []).length;
  const tabCount = (headerLine.match(/\t/g) || []).length;
  if (tabCount > semiCount && tabCount > commaCount) return '\t';
  if (semiCount >= commaCount && semiCount > 0) return ';';
  return ',';
}

function resolveCategoryAndType(
  rawCategory: string,
  rawType: string,
  rawAmount: number
): { type: TransactionType; category: Category } | null {
  const normCat = rawCategory.trim().toLocaleLowerCase('tr-TR');
  const normType = rawType.trim().toLocaleLowerCase('tr-TR');

  const matchedIncome = INCOME_CATEGORIES.find(
    (c) => c.toLocaleLowerCase('tr-TR') === normCat
  );
  const matchedExpense = EXPENSE_CATEGORIES.find(
    (c) => c.toLocaleLowerCase('tr-TR') === normCat
  );

  let inferredType: TransactionType | null = null;
  if (normType === 'gelir' || normType === 'income') inferredType = 'Gelir';
  else if (normType === 'gider' || normType === 'expense')
    inferredType = 'Gider';
  else if (matchedIncome && !matchedExpense) inferredType = 'Gelir';
  else if (matchedExpense && !matchedIncome) inferredType = 'Gider';
  else if (rawAmount < 0) inferredType = 'Gider';

  if (!inferredType) return null;

  if (inferredType === 'Gelir') {
    return {
      type: 'Gelir',
      category: matchedIncome ?? 'Ek Gelir',
    };
  }

  if (!matchedExpense) return null;
  return {
    type: 'Gider',
    category: matchedExpense,
  };
}

function mapTabularRows(rows: unknown[][]): {
  imported: Omit<Transaction, 'id'>[];
  skippedCount: number;
  excludedCount: number;
} {
  const imported: Omit<Transaction, 'id'>[] = [];
  let skippedCount = 0;
  let excludedCount = 0;

  const nonEmptyRows = rows.filter((r) =>
    r.some((cell) => String(cell ?? '').trim() !== '')
  );
  if (nonEmptyRows.length === 0)
    return { imported, skippedCount, excludedCount };

  const firstCols = nonEmptyRows[0].map((c) =>
    String(c ?? '')
      .trim()
      .toLocaleLowerCase('tr-TR')
  );

  const hasHeader = firstCols.some(
    (c) =>
      c.includes('tarih') ||
      c.includes('date') ||
      c.includes('kategori') ||
      c.includes('tutar')
  );

  const colIndex = {
    date: 0,
    type: 1,
    category: 2,
    description: 3,
    amount: 4,
  };

  if (hasHeader) {
    const findIdx = (keys: string[]) =>
      firstCols.findIndex((c) => keys.some((k) => c.includes(k)));
    const dIdx = findIdx(['tarih', 'date']);
    const tIdx = findIdx(['tür', 'tur', 'type']);
    const cIdx = findIdx(['kategori', 'category']);
    const descIdx = findIdx(['açıklama', 'aciklama', 'description']);
    const aIdx = findIdx(['tutar', 'amount', 'miktar']);

    if (dIdx !== -1) colIndex.date = dIdx;
    if (tIdx !== -1) colIndex.type = tIdx;
    if (cIdx !== -1) colIndex.category = cIdx;
    if (descIdx !== -1) colIndex.description = descIdx;
    if (aIdx !== -1) colIndex.amount = aIdx;
  }

  const startRow = hasHeader ? 1 : 0;
  for (let i = startRow; i < nonEmptyRows.length; i++) {
    const row = nonEmptyRows[i];
    const joinedRow = row.map((c) => String(c ?? '').trim()).join(' ');
    if (isExcludedStatementText(joinedRow)) {
      excludedCount += 1;
      continue;
    }

    const isoDate = parseCellDateToISO(row[colIndex.date]);
    const rawAmt = parseCellAmount(row[colIndex.amount]);
    const desc = String(row[colIndex.description] ?? '').trim();
    const rawCat = String(row[colIndex.category] ?? '').trim();
    const rawType = String(row[colIndex.type] ?? '').trim();

    const resolved = resolveCategoryAndType(rawCat, rawType, rawAmt ?? 0);

    if (!isoDate || rawAmt === null) {
      skippedCount += 1;
      continue;
    }

    const txType: TransactionType =
      resolved?.type ??
      (/gelir|income/i.test(rawType) || (rawAmt > 0 && /maaş|burs/i.test(desc))
        ? 'Gelir'
        : 'Gider');
    const finalCategory = (resolved?.category ??
      normalizeCategoryForType(rawCat, txType, desc)) as Category;

    imported.push({
      date: isoDate,
      type: txType,
      category: finalCategory,
      amount: Math.round(Math.abs(rawAmt) * 100) / 100,
      description: desc || `${finalCategory} (${txType})`,
    });
  }

  return { imported, skippedCount, excludedCount };
}

export async function importTransactionsFromFile(
  file: File
): Promise<FileImportResult> {
  const lowerName = file.name.toLowerCase();
  const isImage = isImageFile(file);
  let imported: Omit<Transaction, 'id'>[] = [];
  let skippedCount = 0;
  let excludedCount = 0;

  if (isImage) {
    const { buffer, mimeType } = await compressReceiptImage(file);
    const response = await fetch('/api/import-receipt-image', {
      method: 'POST',
      headers: {
        'Content-Type': mimeType,
        'x-client-date': getTodayISO(),
      },
      body: buffer,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        typeof data?.error === 'string'
          ? data.error
          : 'Fiş görseli çözümlenemedi.'
      );
    }

    const extracted = Array.isArray(data?.transactions)
      ? data.transactions
      : [];
    skippedCount = Number(data?.skippedCount) || 0;
    excludedCount = Number(data?.excludedCount) || 0;

    for (const row of extracted) {
      if (!row || typeof row !== 'object') {
        skippedCount += 1;
        continue;
      }
      const rec = row as Record<string, unknown>;
      const desc = String(rec.description ?? '').trim();
      if (isExcludedStatementText(desc)) {
        excludedCount += 1;
        continue;
      }

      const isoDate = parseFlexibleDateToISO(String(rec.date ?? ''));
      const rawAmt = parseCellAmount(rec.amount);
      const resolved = resolveCategoryAndType(
        String(rec.category ?? ''),
        String(rec.type ?? ''),
        rawAmt ?? 0
      );
      if (!isoDate || rawAmt === null || !resolved) {
        skippedCount += 1;
        continue;
      }
      imported.push({
        date: isoDate,
        type: resolved.type,
        category: resolved.category,
        amount: Math.round(Math.abs(rawAmt) * 100) / 100,
        description: desc || `${resolved.category} (${resolved.type})`,
      });
    }
  } else if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
    const buffer = await file.arrayBuffer();
    const response = await fetch('/api/import-transactions-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/pdf' },
      body: buffer,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        typeof data?.error === 'string'
          ? data.error
          : 'PDF dosyası içe aktarılamadı.'
      );
    }

    const extracted = Array.isArray(data?.transactions)
      ? data.transactions
      : [];
    skippedCount = Number(data?.skippedCount) || 0;
    excludedCount = Number(data?.excludedCount) || 0;

    for (const row of extracted) {
      if (!row || typeof row !== 'object') {
        skippedCount += 1;
        continue;
      }
      const rec = row as Record<string, unknown>;
      const desc = String(rec.description ?? '').trim();
      if (isExcludedStatementText(desc)) {
        excludedCount += 1;
        continue;
      }

      const isoDate = parseFlexibleDateToISO(String(rec.date ?? ''));
      const rawAmt = parseCellAmount(rec.amount);
      const resolved = resolveCategoryAndType(
        String(rec.category ?? ''),
        String(rec.type ?? ''),
        rawAmt ?? 0
      );
      if (!isoDate || rawAmt === null || !resolved) {
        skippedCount += 1;
        continue;
      }
      imported.push({
        date: isoDate,
        type: resolved.type,
        category: resolved.category,
        amount: Math.round(Math.abs(rawAmt) * 100) / 100,
        description: desc || `${resolved.category} (${resolved.type})`,
      });
    }
  } else if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error('Excel dosyasında çalışma sayfası bulunamadı.');
    }
    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      raw: true,
      defval: '',
    });
    const res = mapTabularRows(rows);
    imported = res.imported;
    skippedCount = res.skippedCount;
    excludedCount = res.excludedCount;
  } else {
    const rawText = await file.text();
    const text = rawText.replace(/^\uFEFF/, '').trim();
    if (!text) {
      throw new Error('Seçilen dosya boş görünüyor.');
    }

    if (lowerName.endsWith('.json') || text.startsWith('[')) {
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        throw new Error('JSON dosyası bir işlem dizisi ([...]) içermelidir.');
      }
      for (const row of parsed) {
        if (!row || typeof row !== 'object') {
          skippedCount += 1;
          continue;
        }
        const rec = row as Record<string, unknown>;
        const isoDate = parseCellDateToISO(
          rec.date ?? rec.tarih ?? rec.Tarih
        );
        const rawAmt = parseCellAmount(
          rec.amount ?? rec.tutar ?? rec.Tutar
        );
        const resolved = resolveCategoryAndType(
          String(rec.category ?? rec.kategori ?? rec.Kategori ?? ''),
          String(rec.type ?? rec.tur ?? rec.Tür ?? ''),
          rawAmt ?? 0
        );

        if (!isoDate || rawAmt === null || !resolved) {
          skippedCount += 1;
          continue;
        }
        const desc = String(
          rec.description ?? rec.aciklama ?? rec.Açıklama ?? ''
        ).trim();

        imported.push({
          date: isoDate,
          type: resolved.type,
          category: resolved.category,
          amount: Math.round(Math.abs(rawAmt) * 100) / 100,
          description: desc || `${resolved.category} (${resolved.type})`,
        });
      }
    } else {
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length === 0) {
        throw new Error('CSV dosyasında okunabilir satır bulunamadı.');
      }

      const delimiter = detectDelimiter(lines[0]);
      const parsedRows = lines.map((line) => splitCsvLine(line, delimiter));
      const res = mapTabularRows(parsedRows);
      imported = res.imported;
      skippedCount = res.skippedCount;
      excludedCount = res.excludedCount;
    }
  }

  if (imported.length === 0) {
    throw new Error(
      isImage
        ? 'Görselde okunabilir bir fiş tutarı veya işlem bulunamadı. Lütfen yazıları net görünen bir fiş fotoğrafı deneyin.'
        : 'Geçerli işlem kaydı bulunamadı. PDF veya tablonun tarih, açıklama ve tutar bilgilerini içerdiğinden emin olun.'
    );
  }

  const sourceLabel: FileImportResult['sourceLabel'] = isImage
    ? 'Kamera/Görsel'
    : lowerName.endsWith('.pdf')
    ? 'PDF'
    : lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')
    ? 'Excel'
    : lowerName.endsWith('.json')
    ? 'JSON'
    : 'CSV';

  const notes: string[] = [];
  if (excludedCount > 0) {
    notes.push(`${excludedCount} hariç tutulan satır atlandı`);
  }
  if (skippedCount > 0) {
    notes.push(`${skippedCount} geçersiz satır atlandı`);
  }

  const originText =
    sourceLabel === 'Kamera/Görsel'
      ? 'fiş/görsel taramasından'
      : `${sourceLabel} dosyasından`;

  const summaryText =
    notes.length > 0
      ? `${imported.length} kayıt ${originText} içe aktarıldı (${notes.join(', ')}).`
      : `${imported.length} işlem kaydı ${originText} başarıyla içe aktarıldı.`;

  return {
    imported,
    skippedCount,
    excludedCount,
    sourceLabel,
    summaryText,
  };
}
