import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import PDFDocument from 'pdfkit';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

const PAGE_W = 960;
const PAGE_H = 540;

const COLORS = {
  navy: '#1E3A8A',
  navyDark: '#0F172A',
  bg: '#F8FAFC',
  white: '#FFFFFF',
  border: '#E2E8F0',
  slate700: '#334155',
  slate600: '#475569',
  slate500: '#64748B',
  emerald: '#10B981',
  emeraldBg: '#ECFDF5',
  emeraldBorder: '#A7F3D0',
  red: '#EF4444',
  redBg: '#FEF2F2',
  redBorder: '#FECACA',
  blueLightBg: '#EFF6FF',
  blueLightBorder: '#BFDBFE',
};

function registerFonts(doc: PDFKit.PDFDocument) {
  const sansRegular = resolveFontPath('DejaVuSans.ttf');
  const sansBold = resolveFontPath('DejaVuSans-Bold.ttf');
  const monoRegular = resolveFontPath('DejaVuSansMono.ttf');
  const monoBold = resolveFontPath('DejaVuSansMono-Bold.ttf');

  const hasSans = Boolean(sansRegular && sansBold);
  const hasMono = Boolean(monoRegular && monoBold);

  if (sansRegular && sansBold) {
    doc.registerFont('Sans', sansRegular);
    doc.registerFont('Sans-Bold', sansBold);
  }
  if (monoRegular && monoBold) {
    doc.registerFont('Mono', monoRegular);
    doc.registerFont('Mono-Bold', monoBold);
  }

  return {
    sans: hasSans ? 'Sans' : 'Helvetica',
    sansBold: hasSans ? 'Sans-Bold' : 'Helvetica-Bold',
    mono: hasMono ? 'Mono' : hasSans ? 'Sans' : 'Courier',
    monoBold: hasMono ? 'Mono-Bold' : hasSans ? 'Sans-Bold' : 'Courier-Bold',
  };
}

type FontMap = ReturnType<typeof registerFonts>;

function drawSlideChrome(
  doc: PDFKit.PDFDocument,
  fonts: FontMap,
  slideNum: number,
  totalSlides: number,
  sectionLabel: string,
  title: string
) {
  // Background
  doc.rect(0, 0, PAGE_W, PAGE_H).fill(COLORS.bg);

  // Top thin navy bar
  doc.rect(0, 0, PAGE_W, 6).fill(COLORS.navy);

  // Section kicker
  doc
    .font(fonts.sansBold)
    .fontSize(10)
    .fillColor(COLORS.navy)
    .text(sectionLabel.toLocaleUpperCase('tr-TR'), 48, 28, { width: PAGE_W - 96 });

  // Main slide title
  doc
    .font(fonts.sansBold)
    .fontSize(22)
    .fillColor(COLORS.navyDark)
    .text(title, 48, 46, { width: PAGE_W - 96 });

  // Header divider line
  doc
    .moveTo(48, 84)
    .lineTo(PAGE_W - 48, 84)
    .lineWidth(1)
    .strokeColor(COLORS.border)
    .stroke();

  // Footer divider & text
  doc
    .moveTo(48, PAGE_H - 36)
    .lineTo(PAGE_W - 48, PAGE_H - 36)
    .lineWidth(0.75)
    .strokeColor(COLORS.border)
    .stroke();

  doc
    .font(fonts.sans)
    .fontSize(9)
    .fillColor(COLORS.slate500)
    .text(
      'Kişisel Finans ve Karar Destek Sistemi (KDS)  ·  Endüstri Mühendisliği Uygulama Dersi Projesi',
      48,
      PAGE_H - 25,
      { width: 650 }
    );

  doc
    .font(fonts.monoBold)
    .fontSize(9)
    .fillColor(COLORS.slate600)
    .text(`Slayt ${slideNum} / ${totalSlides}`, PAGE_W - 148, PAGE_H - 25, {
      width: 100,
      align: 'right',
    });
}

function drawCard(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  options?: { fill?: string; stroke?: string }
) {
  doc
    .roundedRect(x, y, w, h, 8)
    .fillAndStroke(options?.fill ?? COLORS.white, options?.stroke ?? COLORS.border);
}

function drawBullets(
  doc: PDFKit.PDFDocument,
  fonts: FontMap,
  items: { lead?: string; text: string }[],
  x: number,
  startY: number,
  width: number,
  gap = 10,
  fontSize = 11.5
): number {
  let y = startY;
  for (const item of items) {
    doc.circle(x + 4, y + 6, 2.5).fill(COLORS.navy);
    const textX = x + 15;
    const textW = width - 15;

    if (item.lead) {
      doc
        .font(fonts.sansBold)
        .fontSize(fontSize)
        .fillColor(COLORS.navyDark)
        .text(`${item.lead}: `, textX, y, {
          width: textW,
          continued: true,
        })
        .font(fonts.sans)
        .fillColor(COLORS.slate700)
        .text(item.text, { width: textW, lineGap: 3 });
    } else {
      doc
        .font(fonts.sans)
        .fontSize(fontSize)
        .fillColor(COLORS.slate700)
        .text(item.text, textX, y, { width: textW, lineGap: 3 });
    }
    y = doc.y + gap;
  }
  return y;
}

export function generatePresentationPdfBuffer(): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: [PAGE_W, PAGE_H],
      margin: 0,
      info: {
        Title: 'Kişisel Finans ve Karar Destek Sistemi (KDS) - Ders Sunumu',
        Author: 'Endüstri Mühendisliği Uygulama Dersi',
        Subject:
          'Pareto Analizi, İstatistiksel Proses Kontrolü, SMA-3 Tahminleme, Doğrusal Optimizasyon ve Gemini AI',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const fonts = registerFonts(doc);
    const TOTAL = 10;

    // =========================================================================
    // SLAYT 1: KAPAK
    // =========================================================================
    doc.rect(0, 0, PAGE_W, PAGE_H).fill(COLORS.navy);
    doc.rect(0, PAGE_H - 12, PAGE_W, 12).fill(COLORS.emerald);

    doc
      .font(fonts.sansBold)
      .fontSize(11)
      .fillColor('#93C5FD')
      .text('ENDÜSTRİ MÜHENDİSLİĞİ UYGULAMA DERSİ PROJESİ', 64, 92, {
        width: PAGE_W - 128,
      });

    doc
      .font(fonts.sansBold)
      .fontSize(34)
      .fillColor(COLORS.white)
      .text('Kişisel Finans ve\nKarar Destek Sistemi (KDS)', 64, 126, {
        width: 760,
        lineGap: 6,
      });

    doc
      .font(fonts.sans)
      .fontSize(15)
      .fillColor('#DBEAFE')
      .text(
        'Pareto Analizi, İstatistiksel Proses Kontrolü (SPC), Zaman Serisi Tahminlemesi,\nDoğrusal Optimizasyon (LP) ve Üretken Yapay Zeka Entegrasyonu',
        64,
        242,
        { width: 780, lineGap: 4 }
      );

    // 5 Module Summary Strip on Cover
    const coverModules = [
      'Pareto (80/20)',
      'SPC Anomali Tespiti',
      'SMA-3 Tahminleme',
      'LP Bütçe Optimizasyonu',
      'Gemini 2.5 AI Koçu',
    ];
    let cx = 64;
    const cw = 158;
    for (const label of coverModules) {
      doc
        .roundedRect(cx, 355, cw, 44, 6)
        .fillAndStroke('#172554', '#3B82F6');
      doc
        .font(fonts.sansBold)
        .fontSize(10.5)
        .fillColor(COLORS.white)
        .text(label, cx + 10, 370, { width: cw - 20, align: 'center' });
      cx += cw + 12;
    }

    doc
      .font(fonts.sans)
      .fontSize(11)
      .fillColor('#BFDBFE')
      .text('Sunum Dosyası  ·  Web Tabanlı Karar Destek Uygulaması', 64, 465);

    // =========================================================================
    // SLAYT 2: PROBLEM TANIMI VE PROJENİN AMACI
    // =========================================================================
    doc.addPage();
    drawSlideChrome(
      doc,
      fonts,
      2,
      TOTAL,
      'Giriş ve Motivasyon',
      'Problem Tanımı ve Projenin Amacı'
    );

    // Left Card: Mevcut Problem
    drawCard(doc, 48, 108, 415, 375, {
      fill: COLORS.white,
      stroke: COLORS.border,
    });
    doc
      .font(fonts.sansBold)
      .fontSize(14)
      .fillColor(COLORS.red)
      .text('Mevcut Durum & Problem', 70, 130, { width: 370 });

    drawBullets(
      doc,
      fonts,
      [
        {
          lead: 'Salt Betimleyici Yapı',
          text: 'Geleneksel kişisel finans uygulamaları yalnızca geçmiş gelir-gider kayıtlarını listeler.',
        },
        {
          lead: 'Erken Uyarı Eksikliği',
          text: 'Tarihsel harcama varyansına dayalı istatistiksel sapma (anomali) tespiti yapılmaz.',
        },
        {
          lead: 'Sezgisel Bütçe Kesintisi',
          text: 'Kullanıcılar tasarruf hedefi koyduğunda hangi kalemden ne kadar kısacağını matematiksel olarak bilemez.',
        },
        {
          lead: 'Öngörü Yetersizliği',
          text: 'Gelecek ayın nakit gereksinimi zaman serisi modelleriyle projekte edilmez.',
        },
      ],
      70,
      166,
      370,
      14,
      11
    );

    // Right Card: KDS Çözümü
    drawCard(doc, 497, 108, 415, 375, {
      fill: COLORS.blueLightBg,
      stroke: COLORS.blueLightBorder,
    });
    doc
      .font(fonts.sansBold)
      .fontSize(14)
      .fillColor(COLORS.navy)
      .text('Endüstri Mühendisliği KDS Yaklaşımı', 519, 130, { width: 370 });

    drawBullets(
      doc,
      fonts,
      [
        {
          lead: 'Maliyet Odağı (Pareto)',
          text: 'Harcamaların %80’ini oluşturan hayati azınlık kategorilerini otomatik tespit etme.',
        },
        {
          lead: 'Proses Kontrolü (SPC)',
          text: 'Üst Kontrol Sınırı (μ + 1,5σ) aşımında özel nedenli sapma alarmı üretme.',
        },
        {
          lead: 'Talep Tahminleme (SMA-3)',
          text: '3 aylık hareketli ortalama ile gelecek ay toplam giderini öngörme.',
        },
        {
          lead: 'Optimizasyon (LP) & AI',
          text: 'Fayda kaybını minimize eden optimal kesinti planı ve Gemini AI ile aksiyon önerisi.',
        },
      ],
      519,
      166,
      370,
      14,
      11
    );

    // =========================================================================
    // SLAYT 3: SİSTEM MİMARİSİ VE VERİ TASARIMI
    // =========================================================================
    doc.addPage();
    drawSlideChrome(
      doc,
      fonts,
      3,
      TOTAL,
      'Teknik Altyapı & Simülasyon',
      'Sistem Mimarisi ve Sentetik Veri Seti'
    );

    // Top 3 architecture layers
    const archCards = [
      {
        title: '1. İstemci Katmanı (Frontend)',
        desc: 'React 19 + TypeScript + Tailwind CSS + Recharts ile duyarlı, hızlı ve Türkçe yönetici paneli.',
      },
      {
        title: '2. IE Analitik Motoru (Client)',
        desc: 'Pareto 80/20, SPC (μ + 1,5σ), SMA-3 Tahminleme ve LP Optimizasyon algoritmaları anlık çalışır.',
      },
      {
        title: '3. Sunucu & AI Katmanı (Backend)',
        desc: 'Express.js sunucusunda /api/budget-coach üzerinden @google/genai (gemini-2.5-flash) entegrasyonu.',
      },
    ];
    archCards.forEach((c, i) => {
      const x = 48 + i * 294;
      drawCard(doc, x, 108, 276, 132);
      doc
        .font(fonts.sansBold)
        .fontSize(12.5)
        .fillColor(COLORS.navy)
        .text(c.title, x + 18, 126, { width: 240 });
      doc
        .font(fonts.sans)
        .fontSize(10.5)
        .fillColor(COLORS.slate700)
        .text(c.desc, x + 18, 152, { width: 240, lineGap: 3 });
    });

    // Bottom dataset overview card
    drawCard(doc, 48, 260, PAGE_W - 96, 222);
    doc
      .font(fonts.sansBold)
      .fontSize(13.5)
      .fillColor(COLORS.navyDark)
      .text('Ön Yüklü Sentetik Veri Seti ve Ergonomik Veri Girişi', 68, 280);

    drawBullets(
      doc,
      fonts,
      [
        {
          lead: 'Kapsam ve Kalıcılık',
          text: 'Son 6 aya yayılan 121 işlem localStorage üzerinde saklanır; "Verileri Sıfırla (Demo Modu)" ile tek tıkla yenilenir.',
        },
        {
          lead: 'Gelir ve Sabit Giderler',
          text: 'Aylık sabit 35.000 ₺ Maaş/Burs geliri ve ~14.550 ₺ Kira ve Faturalar gideri tanımlıdır.',
        },
        {
          lead: '7 Gider Kategorisi',
          text: 'Kira ve Faturalar, Market ve Gıda, Dışarıda Yeme, Ulaşım ve Yakıt, Eğlence ve Sosyal, Giyim ve Kişisel, Eğitim ve Kitap.',
        },
        {
          lead: 'Demo Anomali Senaryosu',
          text: 'Mevcut ayda "Dışarıda Yeme" kategorisine eklenen +6.500 ₺ harcama ile SPC modülü açılışta canlı alarm üretir.',
        },
      ],
      68,
      310,
      PAGE_W - 136,
      10,
      11
    );

    // =========================================================================
    // SLAYT 4: YÖNETİCİ ÖZETİ & PARETO ANALİZİ
    // =========================================================================
    doc.addPage();
    drawSlideChrome(
      doc,
      fonts,
      4,
      TOTAL,
      'Modül 1 · Betimleyici Analitik',
      'Yönetici Özeti & Pareto Analizi (80/20 Kuralı)'
    );

    // 4 KPI Cards matching initial current month dataset
    const kpis = [
      { label: 'Toplam Gelir (Mevcut Ay)', val: '35.000 ₺', color: COLORS.navyDark },
      { label: 'Toplam Gider (Mevcut Ay)', val: '33.300 ₺', color: COLORS.navyDark },
      { label: 'Net Bakiye & Tasarruf', val: '1.700 ₺ (%4,9)', color: COLORS.emerald },
      { label: 'Günlük Ort. Harcama', val: '1.110 ₺ / gün', color: COLORS.navy },
    ];
    kpis.forEach((k, idx) => {
      const kx = 48 + idx * 220;
      drawCard(doc, kx, 106, 204, 86);
      doc
        .font(fonts.sans)
        .fontSize(10)
        .fillColor(COLORS.slate500)
        .text(k.label, kx + 16, 122, { width: 172 });
      doc
        .font(fonts.monoBold)
        .fontSize(16)
        .fillColor(k.color)
        .text(k.val, kx + 16, 148, { width: 172 });
    });

    // Left: Pareto methodology
    drawCard(doc, 48, 212, 430, 270);
    doc
      .font(fonts.sansBold)
      .fontSize(13.5)
      .fillColor(COLORS.navyDark)
      .text('Pareto (ABC) Analiz Metodolojisi', 68, 232);

    drawBullets(
      doc,
      fonts,
      [
        {
          lead: 'Azalan Sıralama',
          text: 'Seçili dönemdeki (mevcut ay veya tüm zamanlar) gider kategorileri tutara göre büyükten küçüğe sıralanır.',
        },
        {
          lead: 'Çift Eksenli Grafik',
          text: 'Çubuklar TL tutarını (sol eksen), çizgi ise kümülatif yüzde payını (%0–%100 sağ eksen) gösterir.',
        },
        {
          lead: '%80 Eşik Çizgisi',
          text: 'Kırmızı kesikli referans çizgisi altında kalan ilk kalemler "Pareto A Grubu" (hayati azınlık) olarak işaretlenir.',
        },
      ],
      68,
      264,
      390,
      12,
      11
    );

    // Right: Current month Pareto breakdown
    drawCard(doc, 498, 212, 414, 270, {
      fill: COLORS.blueLightBg,
      stroke: COLORS.blueLightBorder,
    });
    doc
      .font(fonts.sansBold)
      .fontSize(13.5)
      .fillColor(COLORS.navy)
      .text('Mevcut Ay Pareto Çıktısı (Örnek Dağılım)', 518, 232);

    const paretoRows = [
      ['1. Kira ve Faturalar', '14.550 ₺', '%43,7', '%43,7'],
      ['2. Dışarıda Yeme (Anomali)', '8.400 ₺', '%25,2', '%68,9'],
      ['3. Market ve Gıda', '4.400 ₺', '%13,2', '%82,1'],
      ['4. Eğlence ve Sosyal', '1.800 ₺', '%5,4', '%87,5'],
      ['5. Ulaşım ve Yakıt', '1.750 ₺', '%5,3', '%92,8'],
      ['6. Giyim & Eğitim (Toplam)', '2.400 ₺', '%7,2', '%100,0'],
    ];

    let py = 266;
    doc
      .font(fonts.sansBold)
      .fontSize(9.5)
      .fillColor(COLORS.slate600)
      .text('Kategori', 518, py)
      .text('Tutar', 698, py, { width: 65, align: 'right' })
      .text('Pay', 770, py, { width: 52, align: 'right' })
      .text('Küm. %', 828, py, { width: 64, align: 'right' });
    py += 18;

    for (const [cat, amt, share, cum] of paretoRows) {
      doc
        .moveTo(518, py - 3)
        .lineTo(892, py - 3)
        .lineWidth(0.5)
        .strokeColor(COLORS.blueLightBorder)
        .stroke();
      doc
        .font(fonts.sans)
        .fontSize(10)
        .fillColor(COLORS.navyDark)
        .text(cat, 518, py + 2, { width: 178 });
      doc
        .font(fonts.mono)
        .fontSize(10)
        .fillColor(COLORS.slate700)
        .text(amt, 698, py + 2, { width: 65, align: 'right' })
        .text(share, 770, py + 2, { width: 52, align: 'right' });
      doc
        .font(fonts.monoBold)
        .fillColor(COLORS.navy)
        .text(cum, 828, py + 2, { width: 64, align: 'right' });
      py += 26;
    }

    doc
      .font(fonts.sansBold)
      .fontSize(10)
      .fillColor(COLORS.navy)
      .text(
        'Mühendislik İçgörüsü: İlk 3 kategori toplam giderin %82,1’ini oluşturur.',
        518,
        444,
        { width: 374 }
      );

    // =========================================================================
    // SLAYT 5: İSTATİSTİKSEL PROSES KONTROLÜ (SPC)
    // =========================================================================
    doc.addPage();
    drawSlideChrome(
      doc,
      fonts,
      5,
      TOTAL,
      'Modül 2 · Tanısal Analitik',
      'İstatistiksel Proses Kontrolü (SPC) ile Anomali Tespiti'
    );

    // Formula card
    drawCard(doc, 48, 108, 415, 172);
    doc
      .font(fonts.sansBold)
      .fontSize(13)
      .fillColor(COLORS.navy)
      .text('Matematiksel Kontrol Modeli', 68, 126);

    doc
      .roundedRect(68, 152, 375, 42, 6)
      .fillAndStroke('#F1F5F9', COLORS.border);
    doc
      .font(fonts.monoBold)
      .fontSize(14)
      .fillColor(COLORS.navyDark)
      .text('UCL = μ + 1,5 · σ', 68, 165, { width: 375, align: 'center' });

    doc
      .font(fonts.sans)
      .fontSize(10.5)
      .fillColor(COLORS.slate700)
      .text(
        'Her kategori geçmiş ayların ortalaması (μ) ve örneklem standart sapması (σ) ile modellenir. Mevcut ay > UCL ise kontrol dışı sinyal üretilir.',
        68,
        208,
        { width: 375, lineGap: 3 }
      );

    // Why 1.5 sigma card
    drawCard(doc, 48, 298, 415, 184);
    doc
      .font(fonts.sansBold)
      .fontSize(13)
      .fillColor(COLORS.navyDark)
      .text('Neden k = 1,5σ Hassasiyeti Seçildi?', 68, 316);

    drawBullets(
      doc,
      fonts,
      [
        {
          lead: 'Erken Uyarı Duyarlılığı',
          text: 'Bireysel bütçede örneklem sayısı az olduğundan 3σ yerine 1,5σ kullanarak bütçe açığı büyümeden erken uyarı sağlanır.',
        },
        {
          lead: 'Özel Neden Ayrımı',
          text: 'Normal aylık dalgalanmalar (ortak neden) ile olağan dışı harcama sıçramaları (özel neden) birbirinden ayrılır.',
        },
      ],
      68,
      346,
      375,
      10,
      10.5
    );

    // Right: Live Anomaly Alert Card Example
    drawCard(doc, 487, 108, 425, 374, {
      fill: COLORS.redBg,
      stroke: COLORS.redBorder,
    });
    doc
      .font(fonts.sansBold)
      .fontSize(11)
      .fillColor(COLORS.red)
      .text('KONTROL LİMİTİ AŞILDI (UCL İHLALİ)', 512, 130);
    doc
      .font(fonts.sansBold)
      .fontSize(20)
      .fillColor(COLORS.navyDark)
      .text('Kategori: Dışarıda Yeme', 512, 152);

    const spcMetrics = [
      ['Geçmiş 5 Aylık Ortalama (μ)', '2.000,00 ₺'],
      ['Örneklem Standart Sapma (σ)', '145,77 ₺'],
      ['Üst Kontrol Sınırı (UCL = μ + 1,5σ)', '2.218,66 ₺'],
      ['Mevcut Ay Gerçekleşen Harcama', '8.400,00 ₺'],
      ['Ortalamadan Sapma Oranı', '+%320,0'],
      ['UCL Aşım Tutarı', '+6.181,34 ₺'],
    ];

    let sy = 200;
    for (const [lbl, val] of spcMetrics) {
      drawCard(doc, 512, sy, 375, 34, {
        fill: COLORS.white,
        stroke: COLORS.redBorder,
      });
      doc
        .font(fonts.sans)
        .fontSize(10.5)
        .fillColor(COLORS.slate700)
        .text(lbl, 526, sy + 10);
      doc
        .font(fonts.monoBold)
        .fontSize(11)
        .fillColor(lbl.includes('Mevcut') || lbl.includes('Sapma') ? COLORS.red : COLORS.navyDark)
        .text(val, 720, sy + 10, { width: 154, align: 'right' });
      sy += 42;
    }

    // =========================================================================
    // SLAYT 6: 3 AYLIK HAREKETLİ ORTALAMA (SMA-3) TAHMİNLEME
    // =========================================================================
    doc.addPage();
    drawSlideChrome(
      doc,
      fonts,
      6,
      TOTAL,
      'Modül 2 (Devam) · Öngörücü Analitik',
      '3 Aylık Basit Hareketli Ortalama (SMA-3) ile Tahminleme'
    );

    drawCard(doc, 48, 108, PAGE_W - 96, 128);
    doc
      .font(fonts.sansBold)
      .fontSize(13.5)
      .fillColor(COLORS.navy)
      .text('Zaman Serisi Tahminleme Modeli (SMA-3)', 68, 126);

    doc
      .roundedRect(68, 152, 360, 56, 6)
      .fillAndStroke('#F1F5F9', COLORS.border);
    doc
      .font(fonts.monoBold)
      .fontSize(13)
      .fillColor(COLORS.navyDark)
      .text('F(t+1) = [ G(t) + G(t-1) + G(t-2) ] / 3', 68, 172, {
        width: 360,
        align: 'center',
      });

    doc
      .font(fonts.sans)
      .fontSize(11)
      .fillColor(COLORS.slate700)
      .text(
        'Son 6 aylık toplam gider serisi üzerinden son 3 aylık eşit ağırlıklı hareketli ortalama hesaplanarak gelecek ayın beklenen toplam harcaması tahmin edilir.',
        452,
        156,
        { width: 430, lineGap: 4 }
      );

    // 6-Month Historical + Forecast Visualization Table
    drawCard(doc, 48, 254, PAGE_W - 96, 228);
    doc
      .font(fonts.sansBold)
      .fontSize(13.5)
      .fillColor(COLORS.navyDark)
      .text('6 Aylık Harcama Seyri ve Gelecek Ay Projeksiyonu', 68, 274);

    const forecastRows = [
      ['Ay - 5', '26.640 ₺', '—', 'Tarihsel Dönem'],
      ['Ay - 4', '27.250 ₺', '—', 'Tarihsel Dönem'],
      ['Ay - 3', '26.900 ₺', '26.930 ₺', 'SMA-3 Başlangıcı'],
      ['Ay - 2', '27.670 ₺', '27.273 ₺', 'Dengeli Seyir'],
      ['Ay - 1', '27.250 ₺', '27.273 ₺', 'Dengeli Seyir'],
      ['Mevcut Ay', '33.300 ₺', '29.407 ₺', 'Anomali Sıçraması (+6.500 ₺)'],
      ['Gelecek Ay (Tahmin)', '—', '29.407 ₺', 'SMA-3 Gelecek Ay Projeksiyonu'],
    ];

    let fy = 304;
    doc
      .font(fonts.sansBold)
      .fontSize(10)
      .fillColor(COLORS.slate600)
      .text('Dönem', 68, fy)
      .text('Gerçekleşen Gider', 270, fy, { width: 140, align: 'right' })
      .text('SMA-3 Eğrisi / Tahmin', 450, fy, { width: 160, align: 'right' })
      .text('Analitik Not', 640, fy, { width: 240 });
    fy += 18;

    for (const [m, act, sma, note] of forecastRows) {
      const isForecast = m.includes('Tahmin');
      if (isForecast) {
        doc
          .roundedRect(64, fy - 2, PAGE_W - 128, 22, 4)
          .fill(COLORS.emeraldBg);
      } else {
        doc
          .moveTo(68, fy - 2)
          .lineTo(PAGE_W - 68, fy - 2)
          .lineWidth(0.5)
          .strokeColor(COLORS.border)
          .stroke();
      }
      doc
        .font(isForecast ? fonts.sansBold : fonts.sans)
        .fontSize(10)
        .fillColor(isForecast ? COLORS.emerald : COLORS.navyDark)
        .text(m, 68, fy + 3);
      doc
        .font(fonts.mono)
        .fontSize(10)
        .fillColor(COLORS.slate700)
        .text(act, 270, fy + 3, { width: 140, align: 'right' });
      doc
        .font(isForecast ? fonts.monoBold : fonts.mono)
        .fillColor(isForecast ? COLORS.emerald : COLORS.navy)
        .text(sma, 450, fy + 3, { width: 160, align: 'right' });
      doc
        .font(fonts.sans)
        .fontSize(10)
        .fillColor(COLORS.slate600)
        .text(note, 640, fy + 3, { width: 250 });
      fy += 23;
    }

    // =========================================================================
    // SLAYT 7: OPTİMAL BÜTÇE PLANLAYICI (DOĞRUSAL OPTİMİZASYON - LP)
    // =========================================================================
    doc.addPage();
    drawSlideChrome(
      doc,
      fonts,
      7,
      TOTAL,
      'Modül 3 · Yöneylem Araştırması (Kuralcı Analitik)',
      'Optimal Bütçe Planlayıcı (Doğrusal Programlama / LP)'
    );

    // Left: Formulation
    drawCard(doc, 48, 108, 390, 374);
    doc
      .font(fonts.sansBold)
      .fontSize(13)
      .fillColor(COLORS.navy)
      .text('LP Matematiksel Modeli', 68, 126);

    doc
      .roundedRect(68, 152, 350, 96, 6)
      .fillAndStroke('#F1F5F9', COLORS.border);
    doc
      .font(fonts.monoBold)
      .fontSize(10.5)
      .fillColor(COLORS.navyDark)
      .text('Karar Değişkeni: xᵢ ≥ 0 (Kesinti ₺)', 80, 164)
      .text('Amaç: min Z = Σ wᵢ · xᵢ  (Fayda Kaybı)', 80, 184)
      .text('Kısıt 1: Σ (Cᵢ − xᵢ) ≤ Gelir − Tasarruf', 80, 204)
      .text('Kısıt 2: 0 ≤ xᵢ ≤ αᵢ · Cᵢ  (Esneklik)', 80, 224);

    drawBullets(
      doc,
      fonts,
      [
        {
          lead: 'Global Optimum Özelliği',
          text: 'Sınırlı sürekli sırt çantası (Bounded Continuous Knapsack) yapısı gereği en düşük fayda ağırlığından başlayarak tahsis kesin optimumdur.',
        },
        {
          lead: 'Uygulanabilirlik Kontrolü',
          text: 'Hedeflenen tasarruf toplam esneklik sınırını aşarsa "Matematiksel Olarak Uygulanamaz" uyarısı verilir.',
        },
      ],
      68,
      268,
      350,
      12,
      10.5
    );

    // Right: Solution Table for 5.000 TL Target Savings
    drawCard(doc, 456, 108, 456, 374);
    doc
      .font(fonts.sansBold)
      .fontSize(13)
      .fillColor(COLORS.navyDark)
      .text('Örnek Çözüm: Hedef Tasarruf = 5.000 ₺ (Gerekli Kesinti: 3.300 ₺)', 476, 126, {
        width: 416,
      });

    const lpRows = [
      ['Kira ve Faturalar', '%0', '14.550 ₺', '14.550 ₺', '0 ₺'],
      ['Market ve Gıda', '%20', '4.400 ₺', '4.400 ₺', '0 ₺'],
      ['Ulaşım ve Yakıt', '%15', '1.750 ₺', '1.750 ₺', '0 ₺'],
      ['Eğitim ve Kitap', '%10', '800 ₺', '800 ₺', '0 ₺'],
      ['Dışarıda Yeme', '%60', '8.400 ₺', '7.640 ₺', '-760 ₺'],
      ['Eğlence ve Sosyal', '%70', '1.800 ₺', '540 ₺', '-1.260 ₺'],
      ['Giyim ve Kişisel', '%80', '1.600 ₺', '320 ₺', '-1.280 ₺'],
    ];

    let ly = 166;
    doc
      .font(fonts.sansBold)
      .fontSize(9.5)
      .fillColor(COLORS.slate600)
      .text('Kategori', 476, ly)
      .text('Maks αᵢ', 610, ly, { width: 46, align: 'right' })
      .text('Mevcut', 662, ly, { width: 72, align: 'right' })
      .text('Yeni Limit', 740, ly, { width: 76, align: 'right' })
      .text('Kesinti', 822, ly, { width: 70, align: 'right' });
    ly += 18;

    for (const [cat, alpha, cur, lim, cut] of lpRows) {
      const hasCut = cut !== '0 ₺';
      doc
        .moveTo(476, ly - 3)
        .lineTo(892, ly - 3)
        .lineWidth(0.5)
        .strokeColor(COLORS.border)
        .stroke();
      doc
        .font(fonts.sans)
        .fontSize(10)
        .fillColor(COLORS.navyDark)
        .text(cat, 476, ly + 4);
      doc
        .font(fonts.mono)
        .fontSize(9.5)
        .fillColor(COLORS.slate500)
        .text(alpha, 610, ly + 4, { width: 46, align: 'right' });
      doc
        .fillColor(COLORS.slate700)
        .text(cur, 662, ly + 4, { width: 72, align: 'right' });
      doc
        .font(fonts.monoBold)
        .fillColor(COLORS.navy)
        .text(lim, 740, ly + 4, { width: 76, align: 'right' });
      doc
        .fillColor(hasCut ? COLORS.red : COLORS.slate500)
        .text(cut, 822, ly + 4, { width: 70, align: 'right' });
      ly += 32;
    }

    // Total Row
    doc
      .roundedRect(472, ly + 4, 424, 30, 6)
      .fillAndStroke(COLORS.emeraldBg, COLORS.emeraldBorder);
    doc
      .font(fonts.sansBold)
      .fontSize(10.5)
      .fillColor(COLORS.navyDark)
      .text('TOPLAM OPTİMAL ÇÖZÜM', 482, ly + 13);
    doc
      .font(fonts.monoBold)
      .fontSize(10.5)
      .fillColor(COLORS.navyDark)
      .text('33.300 ₺', 662, ly + 13, { width: 72, align: 'right' })
      .text('30.000 ₺', 740, ly + 13, { width: 76, align: 'right' });
    doc
      .fillColor(COLORS.emerald)
      .text('-3.300 ₺', 822, ly + 13, { width: 70, align: 'right' });

    doc
      .font(fonts.sans)
      .fontSize(9.5)
      .fillColor(COLORS.slate600)
      .text(
        'Not: Maksimum uygulanabilir tasarruf 10.502,50 ₺ olarak sınırlandırılmıştır.',
        476,
        448
      );

    // =========================================================================
    // SLAYT 8: GEMİNİ AI BÜTÇE KOÇU
    // =========================================================================
    doc.addPage();
    drawSlideChrome(
      doc,
      fonts,
      8,
      TOTAL,
      'Modül 4 · Üretken Yapay Zeka Entegrasyonu',
      'Gemini AI Bütçe Koçu (@google/genai · gemini-2.5-flash)'
    );

    // Left: Context Injection Pipeline
    drawCard(doc, 48, 108, 415, 374);
    doc
      .font(fonts.sansBold)
      .fontSize(13.5)
      .fillColor(COLORS.navy)
      .text('Bağlam Enjeksiyonu (Context Injection)', 68, 126);

    drawBullets(
      doc,
      fonts,
      [
        {
          lead: 'Deterministik + Üretken Mimari',
          text: 'Tüm matematiksel hesaplamalar TypeScript motorunda yapılır; Gemini’ye ham işlemler yerine doğrulanmış JSON özet iletilir.',
        },
        {
          lead: 'İletilen JSON Metrikleri',
          text: 'Toplam Gelir, Gider, Net Bakiye, Tasarruf Oranı (%), Pareto A Grubu kategorileri, aktif SPC anomalileri ve SMA-3 tahmini.',
        },
        {
          lead: 'Güvenli Sunucu Mimarisi',
          text: 'API anahtarı istemcide tutulmaz; Express.js /api/budget-coach uç noktası üzerinden güvenli çağrı yapılır.',
        },
      ],
      68,
      160,
      375,
      14,
      11
    );

    // Right: 3-Part Structured Output
    drawCard(doc, 487, 108, 425, 374, {
      fill: COLORS.blueLightBg,
      stroke: COLORS.blueLightBorder,
    });
    doc
      .font(fonts.sansBold)
      .fontSize(13.5)
      .fillColor(COLORS.navy)
      .text('Yapılandırılmış 3 Bölümlü AI Çıktısı', 509, 126);

    const aiSections = [
      {
        title: '1. Mevcut Durum Değerlendirmesi',
        body: 'Mevcut tasarruf oranı ve Pareto 80/20 analizine göre harcamayı sürükleyen odak kategorilerin rakamsal yorumu.',
        border: COLORS.blueLightBorder,
      },
      {
        title: '2. Anomali ve Risk Uyarısı',
        body: 'μ + 1,5σ kontrol sınırını aşan kategorilere (ör. Dışarıda Yeme +%320) yönelik spesifik risk değerlendirmesi.',
        border: COLORS.redBorder,
      },
      {
        title: '3. Aksiyon Planı (3 Somut Adım)',
        body: 'Yaşam kalitesini bozmadan gelecek ay bütçesini optimize etmek için numaralandırılmış 3 pratik aksiyon adımı.',
        border: COLORS.emeraldBorder,
      },
    ];

    let ay = 166;
    for (const sec of aiSections) {
      drawCard(doc, 509, ay, 381, 92, { fill: COLORS.white, stroke: sec.border });
      doc
        .font(fonts.sansBold)
        .fontSize(12)
        .fillColor(COLORS.navyDark)
        .text(sec.title, 525, ay + 14, { width: 348 });
      doc
        .font(fonts.sans)
        .fontSize(10.5)
        .fillColor(COLORS.slate700)
        .text(sec.body, 525, ay + 38, { width: 348, lineGap: 3 });
      ay += 104;
    }

    // =========================================================================
    // SLAYT 9: CANLI DEMO AKIŞI
    // =========================================================================
    doc.addPage();
    drawSlideChrome(
      doc,
      fonts,
      9,
      TOTAL,
      'Uygulama Gösterimi',
      'Sınıf İçi Canlı Demo Senaryosu (5 Adım)'
    );

    const demoSteps = [
      {
        step: '01',
        title: 'Yönetici Özeti & Pareto Analizi',
        desc: '35.000 ₺ gelir, 33.300 ₺ gider, %4,9 tasarruf oranı ve %80 referans çizgili Pareto grafiği incelenir.',
      },
      {
        step: '02',
        title: 'SPC Anomali & SMA-3 Tahminleme',
        desc: 'Dışarıda Yeme kategorisindeki UCL aşım kartı (+%320 sapma) ve 6 aylık SMA-3 tahmin eğrisi gösterilir.',
      },
      {
        step: '03',
        title: 'LP Optimizasyon & Uygulanamazlık Testi',
        desc: 'Önce 5.000 ₺ hedef için optimal kesinti planı, ardından 15.000 ₺ hedef girilerek "Uygulanamaz" uyarısı test edilir.',
      },
      {
        step: '04',
        title: 'Canlı Veri Girişi ve Tablo Yönetimi',
        desc: 'Sol panelden yeni işlem eklenip tüm grafiklerin anlık değişimi, ardından Veri Tablosu ile silme/sıfırlama gösterilir.',
      },
      {
        step: '05',
        title: 'Gemini AI Bütçe Koçu Raporu',
        desc: '"Yapay Zeka ile Bütçemi Yorumla" butonuyla mevcut verilere dayalı 3 adımlı Türkçe tavsiye raporu canlı üretilir.',
      },
    ];

    let dy = 108;
    for (const ds of demoSteps) {
      drawCard(doc, 48, dy, PAGE_W - 96, 66);
      doc
        .roundedRect(64, dy + 14, 38, 38, 6)
        .fill(COLORS.navy);
      doc
        .font(fonts.monoBold)
        .fontSize(13)
        .fillColor(COLORS.white)
        .text(ds.step, 64, dy + 25, { width: 38, align: 'center' });

      doc
        .font(fonts.sansBold)
        .fontSize(12.5)
        .fillColor(COLORS.navyDark)
        .text(ds.title, 118, dy + 12, { width: 760 });
      doc
        .font(fonts.sans)
        .fontSize(10.5)
        .fillColor(COLORS.slate700)
        .text(ds.desc, 118, dy + 33, { width: 770 });
      dy += 76;
    }

    // =========================================================================
    // SLAYT 10: SONUÇ VE GELECEK ÇALIŞMALAR
    // =========================================================================
    doc.addPage();
    drawSlideChrome(
      doc,
      fonts,
      10,
      TOTAL,
      'Değerlendirme ve Kapanış',
      'Sonuçlar, Akademik Katkı ve Gelecek Çalışmalar'
    );

    drawCard(doc, 48, 108, 420, 265);
    doc
      .font(fonts.sansBold)
      .fontSize(13.5)
      .fillColor(COLORS.navy)
      .text('Analitik Olgunluk Kazanımları', 68, 128);

    drawBullets(
      doc,
      fonts,
      [
        {
          lead: 'Betimleyici Analitik',
          text: 'Pareto (80/20) ile harcamayı sürükleyen temel kalemlerin netleştirilmesi.',
        },
        {
          lead: 'Tanısal Analitik',
          text: 'İstatistiksel Proses Kontrolü (SPC) ile sapmaların erken yakalanması.',
        },
        {
          lead: 'Öngörücü Analitik',
          text: '3 Aylık Hareketli Ortalama (SMA-3) ile gelecek ay projeksiyonu.',
        },
        {
          lead: 'Kuralcı (Prescriptive) Analitik',
          text: 'Doğrusal Programlama (LP) + Gemini AI ile uygulanabilir bütçe aksiyonları.',
        },
      ],
      68,
      160,
      380,
      11,
      11
    );

    drawCard(doc, 492, 108, 420, 265);
    doc
      .font(fonts.sansBold)
      .fontSize(13.5)
      .fillColor(COLORS.emerald)
      .text('Gelecek Geliştirme Önerileri', 512, 128);

    drawBullets(
      doc,
      fonts,
      [
        {
          lead: 'Mevsimsel Tahminleme',
          text: 'Holt-Winters Üstel Düzeltme ve ARIMA modellerinin eklenmesi.',
        },
        {
          lead: 'Çok Amaçlı Optimizasyon',
          text: 'Tasarruf + yatırım getirisi + borç azaltma hedefli Goal Programming modeli.',
        },
        {
          lead: 'Açık Bankacılık & CSV',
          text: 'Banka hesap ekstrelerinin (CSV/Excel) otomatik içe aktarımı.',
        },
        {
          lead: 'Çoklu Senaryo Kıyaslama',
          text: 'Farklı enflasyon ve gelir artış senaryoları için duyarlılık analizi.',
        },
      ],
      512,
      160,
      380,
      11,
      11
    );

    // Bottom Closing Banner
    drawCard(doc, 48, 394, PAGE_W - 96, 86, {
      fill: COLORS.navy,
      stroke: COLORS.navy,
    });
    doc
      .font(fonts.sansBold)
      .fontSize(18)
      .fillColor(COLORS.white)
      .text('Dinlediğiniz İçin Teşekkürler', 48, 412, {
        width: PAGE_W - 96,
        align: 'center',
      });
    doc
      .font(fonts.sans)
      .fontSize(11.5)
      .fillColor('#DBEAFE')
      .text(
        'Sorularınız ve Canlı Sistem Değerlendirmesi',
        48,
        442,
        { width: PAGE_W - 96, align: 'center' }
      );

    doc.end();
  });
}
