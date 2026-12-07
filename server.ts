import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { generatePresentationPdfBuffer } from './src/utils/presentationPdf.ts';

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

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 25000,
      retryOptions: {
        attempts: 1,
      },
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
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
  app.use(express.json({ limit: '100kb' }));

  app.post('/api/budget-coach', async (req: Request, res: Response) => {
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
      { model: 'gemini-3.1-flash-lite' },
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
