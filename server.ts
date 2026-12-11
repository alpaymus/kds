import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { generatePresentationPdfBuffer } from './src/utils/presentationPdf.ts';
import { generatePresentationPptBuffer } from './src/utils/presentationPpt.ts';
import { generateThesisDocxBuffer } from './src/utils/thesisDocx.ts';
import {
  extractTransactionsFromPdfBuffer,
  generateTransactionsPdfBuffer,
} from './src/utils/transactionsPdf.ts';
import type {
  ExtractedPdfTransaction,
  TransactionsPdfPayload,
} from './src/utils/transactionsPdf.ts';
import {
  isExcludedStatementText,
  normalizeCategoryForType,
} from './src/utils/statementFilter.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

interface ParetoSummaryInput {
  category: string;
  amount: number;
  sharePct: number;
  cumulativePct: number;
}

interface AnomalySummaryInput {
  category: string;
  currentMonthSpend: number;
  historicalMean: number;
  ucl: number;
  deviationFromMeanPct: number;
}

interface BudgetCoachContext {
  monthLabel: string;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  savingsRatePct: number;
  paretoTopCategories: ParetoSummaryInput[];
  anomalies: AnomalySummaryInput[];
  forecastNextMonth: {
    nextMonthLabel: string;
    predictedExpense: number;
    projectedChangePct: number;
  };
}

function getGeminiClient(timeoutMs = 25000): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: timeoutMs,
      retryOptions: {
        attempts: 1,
      },
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeIsoDateString(raw: string): string | null {
  const trimmed = raw.trim();
  const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]);
    const d = Number(iso[3]);
    const chk = new Date(y, m - 1, d);
    if (
      chk.getFullYear() === y &&
      chk.getMonth() === m - 1 &&
      chk.getDate() === d
    ) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }
  const dmy = trimmed.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (dmy) {
    const d = Number(dmy[1]);
    const m = Number(dmy[2]);
    const rawYear = Number(dmy[3]);
    const y = dmy[3].length === 2 ? 2000 + rawYear : rawYear;
    const chk = new Date(y, m - 1, d);
    if (
      chk.getFullYear() === y &&
      chk.getMonth() === m - 1 &&
      chk.getDate() === d
    ) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }
  return null;
}

const PDF_STATEMENT_SYSTEM_INSTRUCTION = `Sen Türk bankacılık ve kredi kartı ekstreleri (Garanti BBVA, İş Bankası, Yapı Kredi, Akbank, Ziraat, QNB, Enpara, VakıfBank, Halkbank, DenizBank, TEB, ING, Papara vb.) konusunda uzman bir finansal veri ayrıştırıcısısın.
Görevin yüklenen PDF ekstre veya işlem dökümünden yalnızca GERÇEK gelir ve gider işlemlerini yapılandırılmış JSON olarak çıkarmaktır.

KESİN HARİÇ TUTMA KURALLARI (BUNLARI ASLA transactions LİSTESİNE EKLEME):
1. "ÖNCEKİ DÖNEM HESAP ÖZETİ BAKİYENİZ" (veya önceki dönem devreden bakiye / önceki dönem borcu satırları)
2. "ÖDEMENİZ İÇİN TEŞEKKÜRLER" (veya kredi kartı dönem borcu ödeme / teşekkür satırları)
3. "VİRMAN" işlemleri (ör. "VİRMAN", "GELEN VİRMAN", "GİDEN VİRMAN", "HESAPTAN HESABA VİRMAN", "VİRMAN İŞLEMİ" vb. kendi hesaplar arası aktarım satırları)
4. Hesap özeti kutuları ve özet satırları: Dönem Borcu, Asgari Ödeme Tutarı, Toplam Harcama, Kullanılabilir Limit, Kart Limiti, Hesap Kesim Tarihi, Son Ödeme Tarihi, Kazanılan/Kullanılabilir Bonus/Puan özetleri ve sayfa alt/üst bilgileri.

SINIFLANDIRMA VE SÜTUN KURALLARI:
- Eğer ekstrede "Açıklama" en sağdaki (son) sütunda yer alıyorsa (ör. Tarih | Tutar | Bakiye | Açıklama), description alanına KESİNLİKLE en son sütunda yazılan metni getir; Bakiye sütununu Tutar ile karıştırma.
- Tutarlardaki eksi (-) ve artı (+) işaretlerine kesinlikle dikkat et: eksi (-) veya Borç tutarları -> type: "Gider"; artı (+) veya Alacak tutarları -> type: "Gelir" (kredi kartı harcamaları işaretsizse "Gider", maaş/burs/gelen FAST-Havale-EFT/iade ise "Gelir").
- Tahakkuk eden "GECİKME FAİZİ", "AKDİ FAİZ", "BSMV", "KKDF", kart/hesap ücret ve vergi kalemleri -> type: "Gider" (satırda ayrı tarih yoksa hesap kesim tarihini veya son işlem tarihini kullan). Sadece faiz oranı (%) bilgi satırlarını alma.
- amount her zaman pozitif TL tutarı (sayı) olmalıdır. Taksitli işlemlerde bu döneme yansıyan tutarı al.
- category YALNIZCA şu değerlerden biri olabilir:
  Gider: "Kira ve Faturalar", "Market ve Gıda", "Dışarıda Yeme", "Ulaşım ve Yakıt", "Eğlence ve Sosyal", "Giyim ve Kişisel", "Eğitim ve Kitap"
  Gelir: "Maaş/Burs", "Ek Gelir"`;

async function extractStatementWithGemini(
  ai: GoogleGenAI,
  input: { rawText?: string; pdfBuffer?: Buffer }
): Promise<{
  transactions: ExtractedPdfTransaction[];
  skippedCount: number;
  excludedCount: number;
}> {
  const parts = input.rawText
    ? [
        {
          text: `Aşağıdaki banka/kredi kartı ekstresi metnindeki tüm gerçek gelir/gider işlemlerini çıkar. "ÖNCEKİ DÖNEM HESAP ÖZETİ BAKİYENİZ" ve "ÖDEMENİZ İÇİN TEŞEKKÜRLER" satırlarını kesinlikle içe alma; bunları excludedSummaryCount içinde say.\n\n---\n${input.rawText}`,
        },
      ]
    : [
        {
          inlineData: {
            mimeType: 'application/pdf',
            data: (input.pdfBuffer ?? Buffer.alloc(0)).toString('base64'),
          },
        },
        {
          text: 'Bu PDF dosyasındaki tüm gerçek gelir/gider işlemlerini çıkar. "ÖNCEKİ DÖNEM HESAP ÖZETİ BAKİYENİZ" ve "ÖDEMENİZ İÇİN TEŞEKKÜRLER" satırlarını kesinlikle içe alma; bunları excludedSummaryCount içinde say.',
        },
      ];

  const candidates: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
    { model: 'gemini-3.5-flash-lite' },
  ];

  let responseText = '';
  let lastErr: unknown = null;

  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    try {
      const response = await ai.models.generateContent({
        model: candidate.model,
        contents: { parts },
        config: {
          systemInstruction: PDF_STATEMENT_SYSTEM_INSTRUCTION,
          ...(candidate.thinkingLevel
            ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
            : {}),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              transactions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    date: {
                      type: Type.STRING,
                      description: 'YYYY-MM-DD formatında işlem tarihi',
                    },
                    type: {
                      type: Type.STRING,
                      description: '"Gider" veya "Gelir"',
                    },
                    category: {
                      type: Type.STRING,
                      description: 'İzin verilen kategorilerden tam olarak biri',
                    },
                    description: {
                      type: Type.STRING,
                      description: 'Temiz iş yeri veya işlem açıklaması',
                    },
                    amount: {
                      type: Type.NUMBER,
                      description: 'Pozitif TL tutarı',
                    },
                  },
                  required: ['date', 'type', 'category', 'description', 'amount'],
                },
              },
              excludedSummaryCount: {
                type: Type.INTEGER,
                description:
                  'Hariç tutulan ÖNCEKİ DÖNEM HESAP ÖZETİ BAKİYENİZ, ÖDEMENİZ İÇİN TEŞEKKÜRLER ve özet satır sayısı',
              },
            },
            required: ['transactions'],
          },
        },
      });
      responseText = response.text?.trim() || '{}';
      lastErr = null;
      break;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const code =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const retryNext =
        i < candidates.length - 1 &&
        (code === 503 ||
          code === 504 ||
          code === 404 ||
          msg.includes('DEADLINE_EXCEEDED') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('504') ||
          msg.includes('503'));
      if (retryNext) {
        continue;
      }
      throw err;
    }
  }

  if (lastErr) throw lastErr;

  const parsed = JSON.parse(responseText) as {
    transactions?: Array<Record<string, unknown>>;
    excludedSummaryCount?: number;
  };

  const items = Array.isArray(parsed.transactions) ? parsed.transactions : [];
  const transactions: ExtractedPdfTransaction[] = [];
  let skippedCount = 0;
  let excludedCount = Number.isFinite(Number(parsed.excludedSummaryCount))
    ? Math.max(0, Math.round(Number(parsed.excludedSummaryCount)))
    : 0;

  for (const item of items) {
    if (!item || typeof item !== 'object') {
      skippedCount += 1;
      continue;
    }

    const description = String(item.description ?? '').trim();
    if (isExcludedStatementText(description)) {
      excludedCount += 1;
      continue;
    }

    const isoDate = normalizeIsoDateString(String(item.date ?? ''));
    const rawAmt = Number(item.amount);
    if (!isoDate || !Number.isFinite(rawAmt) || rawAmt <= 0) {
      skippedCount += 1;
      continue;
    }

    const rawType = String(item.type ?? '').toLocaleLowerCase('tr-TR').trim();
    const txType: 'Gelir' | 'Gider' =
      rawType === 'gelir' || rawType === 'income' ? 'Gelir' : 'Gider';

    const category = normalizeCategoryForType(
      String(item.category ?? ''),
      txType,
      description
    );

    transactions.push({
      date: isoDate,
      type: txType,
      category,
      description: description || `${category} (${txType})`,
      amount: Math.round(Math.abs(rawAmt) * 100) / 100,
    });
  }

  return { transactions, skippedCount, excludedCount };
}

function buildReceiptImageSystemInstruction(fallbackDateIso: string): string {
  return `Sen Türk perakende fişleri, e-Arşiv faturalar, POS slipleri ve fotoğraflanmış banka/kredi kartı ekstreleri konusunda uzman bir OCR ve finansal veri ayrıştırıcısısın.
Görevin yüklenen fotoğraftan yalnızca GERÇEK gelir/gider işlemlerini yapılandırılmış JSON olarak çıkarmaktır.

DURUM 1 — TEKİL ALIŞVERİŞ / HARCAMA FİŞİ VEYA POS SLİBİ:
- Fişte birden fazla ürün kalemi olsa bile, fiş tek bir alışveriş işlemini temsil ediyorsa TEK bir özet işlem döndür (ürünleri tek tek bölme; ancak farklı fişler yan yana çekilmişse her fişi ayrı işlem olarak çıkar).
- İş yeri / mağaza adını temiz biçimde description alanına yaz (ör. "MİGROS TİCARET A.Ş.", "A101", "SHELL AKARYAKIT", "STARBUCKS").
- Tutar olarak mutlaka ödenen nihai toplamı al: "GENEL TOPLAM", "TOPLAM", "ÖDENECEK TUTAR", "KART", "TOPLAM TUTAR" veya "NAKİT" satırındaki tutarı kullan. KDV, TOPKDV, ARA TOPLAM, İNDİRİM, PARA ÜSTÜ, FİŞ NO, VKN, MERSİS veya SAAT değerlerini TUTAR OLARAK ALMA.
- Kuruş hassasiyetini koru (ör. 149,95 -> 149.95, 1.245,80 -> 1245.8).
- Tarih fişte varsa YYYY-MM-DD formatında döndür (GG.AA.YY veya GG/AA/YY ise 20YY yılına çevir). Fiş kırpılmış veya tarih okunamıyorsa "${fallbackDateIso}" tarihini kullan.
- Normal alışveriş fişi/POS slibi varsayılan olarak type: "Gider" olmalıdır (iade/gelir/para yatırma dekontu ise type: "Gelir").

DURUM 2 — FOTOĞRAFLANMIŞ VEYA EKRAN GÖRÜNTÜSÜ BANKA / KART EKSTRESİ:
- Her gerçek işlem satırını ayrı bir işlem olarak çıkar; tarih ve +/- işaretlerine dikkat et (- veya Borç -> "Gider", + veya Alacak -> "Gelir").
- "Açıklama" en sağdaki sütundaysa description alanına en son sütundaki metni yaz.
- Şu satırları KESİNLİKLE HARİÇ TUT (transactions listesine ekleme, excludedSummaryCount içinde say):
  1. "ÖNCEKİ DÖNEM HESAP ÖZETİ BAKİYENİZ" / devreden bakiye
  2. "ÖDEMENİZ İÇİN TEŞEKKÜRLER" / kart borcu ödeme teşekkür satırları
  3. "VİRMAN", "GELEN VİRMAN", "GİDEN VİRMAN" vb. kendi hesaplar arası aktarım satırları
  4. Dönem borcu, asgari ödeme, limit ve faiz oranı (%) özet kutuları.

KATEGORİ KURALLARI (category YALNIZCA şu değerlerden biri olabilir):
- Gider: "Kira ve Faturalar", "Market ve Gıda", "Dışarıda Yeme", "Ulaşım ve Yakıt", "Eğlence ve Sosyal", "Giyim ve Kişisel", "Eğitim ve Kitap"
- Gelir: "Maaş/Burs", "Ek Gelir"`;
}

async function extractReceiptWithGemini(
  ai: GoogleGenAI,
  imageBuffer: Buffer,
  mimeType: string,
  fallbackDateIso: string
): Promise<{
  transactions: ExtractedPdfTransaction[];
  skippedCount: number;
  excludedCount: number;
}> {
  const parts = [
    {
      inlineData: {
        mimeType,
        data: imageBuffer.toString('base64'),
      },
    },
    {
      text: `Bu görseldeki alışveriş fişini, dekontu veya banka ekstresi satırlarını analiz edip yapılandırılmış JSON olarak çıkar. Fişte tarih görünmüyorsa ${fallbackDateIso} tarihini kullan.`,
    },
  ];

  const candidates: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
    { model: 'gemini-3.5-flash-lite' },
  ];

  let responseText = '';
  let lastErr: unknown = null;

  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    try {
      const response = await ai.models.generateContent({
        model: candidate.model,
        contents: { parts },
        config: {
          systemInstruction: buildReceiptImageSystemInstruction(fallbackDateIso),
          ...(candidate.thinkingLevel
            ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
            : {}),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              transactions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    date: {
                      type: Type.STRING,
                      description: 'YYYY-MM-DD formatında işlem veya fiş tarihi',
                    },
                    type: {
                      type: Type.STRING,
                      description: '"Gider" veya "Gelir"',
                    },
                    category: {
                      type: Type.STRING,
                      description: 'İzin verilen kategorilerden tam olarak biri',
                    },
                    description: {
                      type: Type.STRING,
                      description: 'Mağaza / iş yeri adı veya işlem açıklaması',
                    },
                    amount: {
                      type: Type.NUMBER,
                      description: 'Pozitif TL tutarı (GENEL TOPLAM)',
                    },
                  },
                  required: ['date', 'type', 'category', 'description', 'amount'],
                },
              },
              excludedSummaryCount: {
                type: Type.INTEGER,
                description:
                  'Hariç tutulan özet, ödeme veya virman satır sayısı (tekil fişte 0)',
              },
            },
            required: ['transactions'],
          },
        },
      });
      responseText = response.text?.trim() || '{}';
      lastErr = null;
      break;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const code =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const retryNext =
        i < candidates.length - 1 &&
        (code === 503 ||
          code === 504 ||
          code === 404 ||
          msg.includes('DEADLINE_EXCEEDED') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('504') ||
          msg.includes('503'));
      if (retryNext) {
        continue;
      }
      throw err;
    }
  }

  if (lastErr) throw lastErr;

  const parsed = JSON.parse(responseText) as {
    transactions?: Array<Record<string, unknown>>;
    excludedSummaryCount?: number;
  };

  const items = Array.isArray(parsed.transactions) ? parsed.transactions : [];
  const transactions: ExtractedPdfTransaction[] = [];
  let skippedCount = 0;
  let excludedCount = Number.isFinite(Number(parsed.excludedSummaryCount))
    ? Math.max(0, Math.round(Number(parsed.excludedSummaryCount)))
    : 0;

  for (const item of items) {
    if (!item || typeof item !== 'object') {
      skippedCount += 1;
      continue;
    }

    const description = String(item.description ?? '').trim();
    if (isExcludedStatementText(description)) {
      excludedCount += 1;
      continue;
    }

    const isoDate =
      normalizeIsoDateString(String(item.date ?? '')) ?? fallbackDateIso;
    const rawAmt = Number(item.amount);
    if (!isoDate || !Number.isFinite(rawAmt) || rawAmt <= 0) {
      skippedCount += 1;
      continue;
    }

    const rawType = String(item.type ?? '').toLocaleLowerCase('tr-TR').trim();
    const txType: 'Gelir' | 'Gider' =
      rawType === 'gelir' || rawType === 'income' ? 'Gelir' : 'Gider';

    const category = normalizeCategoryForType(
      String(item.category ?? ''),
      txType,
      description
    );

    transactions.push({
      date: isoDate,
      type: txType,
      category,
      description: description || `${category} (${txType})`,
      amount: Math.round(Math.abs(rawAmt) * 100) / 100,
    });
  }

  return { transactions, skippedCount, excludedCount };
}

function isValidBudgetContext(body: unknown): body is BudgetCoachContext {
  if (!body || typeof body !== 'object') return false;
  const ctx = body as Record<string, unknown>;
  return (
    typeof ctx.monthLabel === 'string' &&
    typeof ctx.totalIncome === 'number' &&
    Number.isFinite(ctx.totalIncome) &&
    typeof ctx.totalExpense === 'number' &&
    Number.isFinite(ctx.totalExpense) &&
    typeof ctx.netBalance === 'number' &&
    Number.isFinite(ctx.netBalance) &&
    typeof ctx.savingsRatePct === 'number' &&
    Number.isFinite(ctx.savingsRatePct) &&
    Array.isArray(ctx.paretoTopCategories) &&
    Array.isArray(ctx.anomalies) &&
    typeof ctx.forecastNextMonth === 'object' &&
    ctx.forecastNextMonth !== null
  );
}

const SYSTEM_INSTRUCTION = `Sen uzman bir Türk Endüstri Mühendisi ve Kişisel Finans Danışmanısın.
Kullanıcının mevcut ay kişisel finans metriklerini (Pareto 80/20 analizi, İstatistiksel Proses Kontrolü (SPC) anomalileri ve 3 aylık hareketli ortalama tahminlemesi) inceleyerek Türkçe, yapıcı, motive edici ve doğrudan uygulanabilir bir bütçe koçluğu raporu hazırla.

Yanıtını KESİNLİKLE aşağıdaki 3 ana başlık altında, temiz Markdown formatında (kalın sayılar, madde işaretleri ve numaralı adımlar kullanarak) oluştur:

### 📊 Mevcut Durum Değerlendirmesi
Tasarruf oranını, net nakit akışını ve Pareto (80/20) analizine göre toplam gideri sürükleyen öncelikli odak kategorilerini kısaca ve rakamlara atıfta bulunarak değerlendir.

### ⚠️ Anomali ve Risk Uyarısı
Üst Kontrol Sınırını (μ + 1.5σ) aşan kategoriler varsa bunlara özel spesifik sapma yorumu ve risk değerlendirmesi yap. Eğer aktif anomali yoksa sürecin istatistiksel kontrol altında olduğunu belirterek tebrik et ve gelecek ay tahmin trendine dikkat çek.

### 🎯 Aksiyon Planı (3 Somut Adım)
Yaşam kalitesinden ödün vermeden gelecek ayın bütçesini optimize etmek için 1, 2, 3 şeklinde numaralandırılmış pratik, ölçülebilir ve somut 3 adım öner.

Tonun profesyonel, destekleyici ve analitik olsun. Gereksiz giriş-çıkış cümleleri kurma, doğrudan 3 başlıkla yanıt ver.`;

async function startServer() {
  const app = express();

  app.post(
    '/api/budget-coach',
    express.json({ limit: '100kb' }),
    async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API anahtarı bulunamadı veya yapılandırılmadı. Lütfen Settings > Secrets panelinden GEMINI_API_KEY değerini kontrol ediniz.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    if (!isValidBudgetContext(req.body)) {
      res.status(400).json({
        error: 'Geçersiz finansal analiz verisi gönderildi.',
        code: 'INVALID_PAYLOAD',
      });
      return;
    }

    const contextPayload = req.body;
    const prompt = `Aşağıdaki JSON formatındaki güncel kişisel finans ve KDS analiz özetini incele ve 3 bölümlü Türkçe bütçe koçluğu tavsiyeni oluştur:

\`\`\`json
${JSON.stringify(contextPayload, null, 2)}
\`\`\``;

    const candidates: Array<{
      model: string;
      thinkingLevel?: ThinkingLevel;
    }> = [
      { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
      { model: 'gemini-3.5-flash-lite' },
    ];

    let lastError: unknown = null;

    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i];
      try {
        const response = await ai.models.generateContent({
          model: candidate.model,
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            ...(candidate.thinkingLevel
              ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
              : {}),
          },
        });

        const adviceText = response.text?.trim();
        if (!adviceText) {
          res.status(502).json({
            error: 'Gemini modelinden boş yanıt döndü. Lütfen tekrar deneyiniz.',
            code: 'EMPTY_RESPONSE',
          });
          return;
        }

        res.json({
          advice: adviceText,
          model: candidate.model,
          generatedAt: new Date().toISOString(),
        });
        return;
      } catch (err: unknown) {
        lastError = err;
        const msg = err instanceof Error ? err.message : '';
        const st =
          typeof (err as { status?: number })?.status === 'number'
            ? (err as { status: number }).status
            : 500;
        const isTransientOrModelIssue =
          st === 503 ||
          st === 404 ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('503') ||
          msg.includes('NOT_FOUND');

        if (isTransientOrModelIssue && i < candidates.length - 1) {
          console.warn(
            `Model ${candidate.model} unavailable (${st}), trying fallback model...`
          );
          continue;
        }
        break;
      }
    }

    const message =
      lastError instanceof Error ? lastError.message : 'Bilinmeyen sunucu hatası';
    const status =
      typeof (lastError as { status?: number })?.status === 'number'
        ? (lastError as { status: number }).status
        : 500;

    if (
      status === 429 ||
      message.includes('RESOURCE_EXHAUSTED') ||
      message.includes('429')
    ) {
      res.status(429).json({
        error:
          'API istek limiti (kota) aşıldı. Lütfen kısa bir süre bekleyip tekrar deneyiniz veya Settings > Secrets panelinden API anahtarı kotanızı kontrol ediniz.',
        code: 'RATE_LIMITED',
      });
      return;
    }

    if (
      status === 503 ||
      message.includes('UNAVAILABLE') ||
      message.includes('503')
    ) {
      res.status(503).json({
        error:
          'Gemini servisi şu anda yoğun talep nedeniyle geçici olarak yanıt veremiyor. Lütfen birkaç saniye sonra tekrar deneyiniz.',
        code: 'SERVICE_UNAVAILABLE',
      });
      return;
    }

    if (
      status === 401 ||
      status === 403 ||
      message.includes('API_KEY_INVALID') ||
      message.includes('PERMISSION_DENIED')
    ) {
      res.status(403).json({
        error:
          'Gemini API anahtarı geçersiz veya yetkisiz. Lütfen Settings > Secrets panelinden geçerli bir API anahtarı seçiniz.',
        code: 'AUTH_ERROR',
      });
      return;
    }

    if (status === 404 || message.includes('NOT_FOUND')) {
      res.status(404).json({
        error: 'Belirtilen Gemini modeline erişilemedi.',
        code: 'MODEL_NOT_FOUND',
      });
      return;
    }

    console.error('Gemini API error:', lastError);
    res.status(500).json({
      error:
        'Yapay zeka analizi sırasında beklenmeyen bir hata oluştu. Lütfen tekrar deneyiniz.',
      code: 'UPSTREAM_ERROR',
    });
  });

  app.get('/api/presentation-pdf', async (_req: Request, res: Response) => {
    try {
      const pdfBuffer = await generatePresentationPdfBuffer();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="KDS_Endustri_Muhendisligi_Sunumu.pdf"'
      );
      res.setHeader('Content-Length', pdfBuffer.length);
      res.send(pdfBuffer);
    } catch (err) {
      console.error('PDF generation error:', err);
      res.status(500).json({
        error: 'Sunum PDF dosyası oluşturulurken hata oluştu.',
      });
    }
  });

  const handlePresentationPpt = async (_req: Request, res: Response) => {
    try {
      const pptBuffer = await generatePresentationPptBuffer();
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      );
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="KDS_Endustri_Muhendisligi_Sunumu.pptx"'
      );
      res.setHeader('Content-Length', pptBuffer.length);
      res.send(pptBuffer);
    } catch (err) {
      console.error('PPTX generation error:', err);
      res.status(500).json({
        error: 'Sunum PowerPoint dosyası oluşturulurken hata oluştu.',
      });
    }
  };

  app.get('/api/presentation-pptx', handlePresentationPpt);
  app.get('/api/presentation-ppt', handlePresentationPpt);

  const handleThesisDocx = async (_req: Request, res: Response) => {
    try {
      const docxBuffer = await generateThesisDocxBuffer();
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="TEML-401-01_Uygulama_Projesi_Mustafa_ALPAY_Guncel.docx"'
      );
      res.setHeader('Content-Length', docxBuffer.length);
      res.send(docxBuffer);
    } catch (err) {
      console.error('Thesis DOCX generation error:', err);
      res.status(500).json({
        error: 'Güncel proje Word dosyası oluşturulurken hata oluştu.',
      });
    }
  };

  app.get('/api/thesis-docx', handleThesisDocx);
  app.get('/api/project-report-docx', handleThesisDocx);

  app.post(
    '/api/transactions-pdf',
    express.json({ limit: '5mb' }),
    async (req: Request, res: Response) => {
      try {
        const body = req.body as Partial<TransactionsPdfPayload> | undefined;
        if (!body || !Array.isArray(body.transactions)) {
          res.status(400).json({
            error: 'Geçersiz işlem listesi gönderildi.',
          });
          return;
        }

        const pdfBuffer = await generateTransactionsPdfBuffer({
          transactions: body.transactions,
          totalIncome: Number(body.totalIncome) || 0,
          totalExpense: Number(body.totalExpense) || 0,
          netBalance: Number(body.netBalance) || 0,
          filterSummary:
            typeof body.filterSummary === 'string'
              ? body.filterSummary
              : undefined,
        });

        const stamp = new Date().toISOString().slice(0, 10);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="KDS_Islemler_${stamp}.pdf"`
        );
        res.setHeader('Content-Length', pdfBuffer.length);
        res.send(pdfBuffer);
      } catch (err) {
        console.error('Transactions PDF export error:', err);
        res.status(500).json({
          error: 'İşlemler PDF dosyası oluşturulurken hata oluştu.',
        });
      }
    }
  );

  app.post(
    '/api/import-transactions-pdf',
    express.raw({
      type: ['application/pdf', 'application/octet-stream'],
      limit: '15mb',
    }),
    async (req: Request, res: Response) => {
      try {
        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({
            error: 'PDF dosyası boş veya okunamadı.',
          });
          return;
        }

        const deterministic = await extractTransactionsFromPdfBuffer(req.body);

        // Fast path: return immediately when deterministic parser already
        // extracted transactions cleanly (KDS reports & standard bank e-statements)
        if (deterministic.transactions.length > 0) {
          res.json({
            transactions: deterministic.transactions,
            skippedCount: deterministic.skippedCount,
            excludedCount: deterministic.excludedCount,
          });
          return;
        }

        // Only invoke Gemini when deterministic parsing found 0 transactions
        // (e.g., unusual statement layout or scanned image-based PDF).
        const ai = getGeminiClient(90000);
        if (ai) {
          try {
            const useTextInput =
              deterministic.totalTextChars >= 80 && deterministic.rawText.length > 0;
            const aiResult = await extractStatementWithGemini(
              ai,
              useTextInput
                ? { rawText: deterministic.rawText }
                : { pdfBuffer: req.body }
            );
            res.json({
              transactions: aiResult.transactions,
              skippedCount: aiResult.skippedCount,
              excludedCount: Math.max(
                aiResult.excludedCount,
                deterministic.excludedCount
              ),
            });
            return;
          } catch (aiErr) {
            const msg = aiErr instanceof Error ? aiErr.message : String(aiErr);
            const isTimeout =
              msg.includes('DEADLINE_EXCEEDED') || msg.includes('504');
            res.status(isTimeout ? 504 : 422).json({
              error: isTimeout
                ? 'PDF çözümleme süresi aşıldı. Lütfen daha küçük veya metin tabanlı bir ekstre PDF dosyası deneyiniz.'
                : 'PDF içeriği yapay zeka ile çözümlenemedi. Lütfen geçerli bir banka ekstresi veya KDS PDF dosyası seçiniz.',
            });
            return;
          }
        }

        if (deterministic.totalTextChars < 30) {
          res.status(422).json({
            error:
              'Bu PDF dosyasında seçilebilir metin katmanı bulunamadı (taranmış görsel olabilir). Lütfen metin tabanlı bir banka/kart ekstresi PDF dosyası seçiniz.',
          });
          return;
        }

        res.json({
          transactions: deterministic.transactions,
          skippedCount: deterministic.skippedCount,
          excludedCount: deterministic.excludedCount,
        });
      } catch (err) {
        console.error('Transactions PDF import error:', err);
        res.status(422).json({
          error:
            'PDF dosyası çözümlenemedi. Lütfen geçerli bir banka ekstresi veya KDS PDF dosyası seçiniz.',
        });
      }
    }
  );

  app.post(
    '/api/import-receipt-image',
    express.raw({
      type: [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'image/heic',
        'image/heif',
        'application/octet-stream',
      ],
      limit: '15mb',
    }),
    async (req: Request, res: Response) => {
      try {
        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({
            error: 'Görsel dosyası boş veya okunamadı.',
          });
          return;
        }

        const ai = getGeminiClient(60000);
        if (!ai) {
          res.status(503).json({
            error:
              'Fiş tarama özelliği için Gemini API anahtarı yapılandırılmamış. Lütfen Settings > Secrets panelinden GEMINI_API_KEY değerini kontrol ediniz.',
            code: 'MISSING_API_KEY',
          });
          return;
        }

        const rawContentType = String(req.headers['content-type'] ?? '')
          .split(';')[0]
          .trim()
          .toLowerCase();
        const mimeType =
          rawContentType === 'image/jpg' ||
          rawContentType === 'application/octet-stream' ||
          !rawContentType.startsWith('image/')
            ? 'image/jpeg'
            : rawContentType;

        const clientDateHeader = String(req.headers['x-client-date'] ?? '').trim();
        const fallbackDateIso =
          normalizeIsoDateString(clientDateHeader) ??
          new Date().toISOString().slice(0, 10);

        const result = await extractReceiptWithGemini(
          ai,
          req.body,
          mimeType,
          fallbackDateIso
        );

        if (result.transactions.length === 0) {
          res.status(422).json({
            error:
              'Görselde okunabilir bir fiş tutarı veya işlem bulunamadı. Lütfen fişin tarih ve toplam tutar kısmının net göründüğü bir fotoğraf seçiniz.',
          });
          return;
        }

        res.json({
          transactions: result.transactions,
          skippedCount: result.skippedCount,
          excludedCount: result.excludedCount,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const status =
          typeof (err as { status?: number })?.status === 'number'
            ? (err as { status: number }).status
            : 500;

        if (status === 429 || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
          res.status(429).json({
            error:
              'API istek limiti (kota) aşıldı. Lütfen kısa bir süre bekleyip tekrar deneyiniz.',
          });
          return;
        }
        if (
          status === 401 ||
          status === 403 ||
          msg.includes('API_KEY_INVALID') ||
          msg.includes('PERMISSION_DENIED')
        ) {
          res.status(403).json({
            error:
              'Gemini API anahtarı geçersiz veya yetkisiz. Lütfen Settings > Secrets panelini kontrol ediniz.',
          });
          return;
        }
        const isTimeout =
          status === 504 || msg.includes('DEADLINE_EXCEEDED') || msg.includes('504');
        console.error('Receipt image import error:', err);
        res.status(isTimeout ? 504 : 422).json({
          error: isTimeout
            ? 'Fiş görseli çözümleme süresi aşıldı. Lütfen daha net veya küçük boyutlu bir fotoğraf deneyiniz.'
            : 'Fiş görseli okunamadı. Lütfen yazıları net görünen bir fiş veya dekont fotoğrafı deneyiniz.',
        });
      }
    }
  );

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build bulunamadı.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KDS sunucusu http://0.0.0.0:${PORT} adresinde çalışıyor.`);
  });
}

startServer();
