import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  LeaderType,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  NumberFormat,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TabStopType,
  TextRun,
  WidthType,
  VerticalAlign,
} from 'docx';
import { generateThesisFigures } from './thesisFigures.ts';

const FONT = 'Times New Roman';
const BODY_SIZE = 24; // 12pt in half-points
const SMALL_SIZE = 20; // 10pt
const TABLE_SIZE = 21; // 10.5pt
const CONTENT_WIDTH_TWIPS = 8766; // A4 11906 - left 1700 - right 1440

function pBody(
  text: string,
  options?: {
    bold?: boolean;
    italic?: boolean;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceAfter?: number;
    spaceBefore?: number;
    size?: number;
    line?: number;
    firstLineIndent?: number;
  }
): Paragraph {
  return new Paragraph({
    alignment: options?.align ?? AlignmentType.JUSTIFIED,
    spacing: {
      before: options?.spaceBefore ?? 0,
      after: options?.spaceAfter ?? 160,
      line: options?.line ?? 360,
    },
    indent: options?.firstLineIndent
      ? { firstLine: options.firstLineIndent }
      : undefined,
    children: [
      new TextRun({
        text,
        font: FONT,
        size: options?.size ?? BODY_SIZE,
        bold: options?.bold,
        italics: options?.italic,
      }),
    ],
  });
}

function pRuns(
  runs: Array<{ text: string; bold?: boolean; italics?: boolean; size?: number; font?: string }>,
  options?: {
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceAfter?: number;
    spaceBefore?: number;
    line?: number;
  }
): Paragraph {
  return new Paragraph({
    alignment: options?.align ?? AlignmentType.JUSTIFIED,
    spacing: {
      before: options?.spaceBefore ?? 0,
      after: options?.spaceAfter ?? 160,
      line: options?.line ?? 360,
    },
    children: runs.map(
      (r) =>
        new TextRun({
          text: r.text,
          font: r.font ?? FONT,
          size: r.size ?? BODY_SIZE,
          bold: r.bold,
          italics: r.italics,
        })
    ),
  });
}

function pChapterTitle(label: string, subtitle?: string): Paragraph[] {
  const res: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: subtitle ? 80 : 240, line: 360 },
      children: [
        new TextRun({
          text: label,
          font: FONT,
          size: 28, // 14pt
          bold: true,
        }),
      ],
    }),
  ];
  if (subtitle) {
    res.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 280, line: 360 },
        children: [
          new TextRun({
            text: subtitle,
            font: FONT,
            size: 28,
            bold: true,
          }),
        ],
      })
    );
  }
  return res;
}

function pSectionHeading(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    alignment: AlignmentType.LEFT,
    spacing: { before: 240, after: 120, line: 360 },
    keepNext: true,
    children: [
      new TextRun({
        text,
        font: FONT,
        size: BODY_SIZE,
        bold: true,
      }),
    ],
  });
}

function pSubHeading(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    alignment: AlignmentType.LEFT,
    spacing: { before: 180, after: 100, line: 360 },
    keepNext: true,
    children: [
      new TextRun({
        text,
        font: FONT,
        size: BODY_SIZE,
        bold: true,
      }),
    ],
  });
}

function pTocEntry(label: string, pageRef: string, bold = false, indent = 0): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { before: 20, after: 40, line: 276 },
    indent: indent > 0 ? { left: indent } : undefined,
    tabStops: [
      {
        type: TabStopType.RIGHT,
        position: CONTENT_WIDTH_TWIPS,
        leader: LeaderType.DOT,
      },
    ],
    children: [
      new TextRun({
        text: `${label}\t${pageRef}`,
        font: FONT,
        size: 22, // 11pt
        bold,
      }),
    ],
  });
}

function pFigure(
  pngBuffer: Buffer,
  widthPx: number,
  heightPx: number,
  caption: string
): Paragraph[] {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 160, after: 80 },
      keepNext: true,
      children: [
        new ImageRun({
          data: pngBuffer,
          transformation: { width: widthPx, height: heightPx },
          type: 'png',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 40, after: 220, line: 276 },
      children: [
        new TextRun({
          text: caption,
          font: FONT,
          size: 22,
          bold: true,
        }),
      ],
    }),
  ];
}

function createStyledTable(
  headers: string[],
  rows: string[][],
  colWidthsPct: number[]
): Table {
  const border = {
    style: BorderStyle.SINGLE,
    size: 6,
    color: '64748B',
  };
  const borders = {
    top: border,
    bottom: border,
    left: border,
    right: border,
    insideHorizontal: border,
    insideVertical: border,
  };

  const cellMargins = {
    top: 80,
    bottom: 80,
    left: 110,
    right: 110,
  };

  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: headers.map((h, idx) => {
      const widthTwips = Math.round((CONTENT_WIDTH_TWIPS * colWidthsPct[idx]) / 100);
      return new TableCell({
        width: { size: widthTwips, type: WidthType.DXA },
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'E2E8F0' },
        verticalAlign: VerticalAlign.CENTER,
        margins: cellMargins,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 0, after: 0, line: 260 },
            children: [
              new TextRun({
                text: h,
                font: FONT,
                size: TABLE_SIZE,
                bold: true,
                color: '0F172A',
              }),
            ],
          }),
        ],
      });
    }),
  });

  const bodyRows = rows.map(
    (row, rIdx) =>
      new TableRow({
        cantSplit: true,
        children: row.map((cellText, cIdx) => {
          const widthTwips = Math.round(
            (CONTENT_WIDTH_TWIPS * colWidthsPct[cIdx]) / 100
          );
          return new TableCell({
            width: { size: widthTwips, type: WidthType.DXA },
            shading:
              rIdx % 2 === 1
                ? { type: ShadingType.CLEAR, color: 'auto', fill: 'F8FAFC' }
                : undefined,
            verticalAlign: VerticalAlign.CENTER,
            margins: cellMargins,
            children: [
              new Paragraph({
                alignment: cIdx === 0 ? AlignmentType.LEFT : AlignmentType.CENTER,
                spacing: { before: 0, after: 0, line: 260 },
                children: [
                  new TextRun({
                    text: cellText,
                    font: FONT,
                    size: TABLE_SIZE,
                  }),
                ],
              }),
            ],
          });
        }),
      })
  );

  return new Table({
    width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
    borders,
    rows: [headerRow, ...bodyRows],
  });
}

function pageBreakPara(): Paragraph {
  return new Paragraph({ children: [new PageBreak()] });
}

function createRomanFooter(): Footer {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            children: [PageNumber.CURRENT],
            font: FONT,
            size: SMALL_SIZE,
          }),
        ],
      }),
    ],
  });
}

function createArabicFooter(): Footer {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [
          new TextRun({
            children: [PageNumber.CURRENT],
            font: FONT,
            size: SMALL_SIZE,
          }),
        ],
      }),
    ],
  });
}

export async function generateThesisDocxBuffer(): Promise<Buffer> {
  const figs = generateThesisFigures();

  const pageMargins = {
    top: 1440,
    bottom: 1440,
    left: 1700,
    right: 1440,
  };

  const a4PageSize = {
    width: 11906,
    height: 16838,
  };

  // SECTION 1: Kapak + Etik İlkeler Beyanı (numarasız)
  const section1Children: Array<Paragraph | Table> = [
    pBody('AHMET YESEVİ ÜNİVERSİTESİ', {
      align: AlignmentType.CENTER,
      bold: true,
      size: 28,
      spaceBefore: 240,
      spaceAfter: 120,
    }),
    pBody('MÜHENDİSLİK FAKÜLTESİ', {
      align: AlignmentType.CENTER,
      size: 26,
      spaceAfter: 100,
    }),
    pBody('ENDÜSTRİ MÜHENDİSLİĞİ', {
      align: AlignmentType.CENTER,
      size: 26,
      spaceAfter: 100,
    }),
    pBody('LİSANS DÖNEM UYGULAMA PROJESİ', {
      align: AlignmentType.CENTER,
      size: 26,
      spaceAfter: 1400,
    }),
    pBody(
      'VERİ ANALİTİĞİ, YÖNEYLEM ARAŞTIRMASI VE ÜRETKEN YAPAY ZEKA TABANLI KİŞİSEL FİNANS KARAR DESTEK SİSTEMİ TASARIMI',
      {
        align: AlignmentType.CENTER,
        bold: true,
        size: 30,
        line: 380,
        spaceAfter: 1600,
      }
    ),
    pBody('HAZIRLAYAN', {
      align: AlignmentType.CENTER,
      size: 24,
      spaceAfter: 40,
    }),
    pBody('Mustafa ALPAY', {
      align: AlignmentType.CENTER,
      bold: true,
      size: 24,
      spaceAfter: 700,
    }),
    pBody('DANIŞMAN ÖĞRETİM ÜYESİ', {
      align: AlignmentType.CENTER,
      size: 24,
      spaceAfter: 40,
    }),
    pBody('Prof. Dr. Eren ÖZCEYLAN', {
      align: AlignmentType.CENTER,
      bold: true,
      size: 24,
      spaceAfter: 900,
    }),
    pBody('2026', {
      align: AlignmentType.CENTER,
      bold: true,
      size: 24,
      spaceAfter: 0,
    }),

    pageBreakPara(),

    pBody('ETİK İLKELERE UYGUNLUK BEYANI', {
      align: AlignmentType.CENTER,
      bold: true,
      size: 26,
      spaceBefore: 360,
      spaceAfter: 360,
    }),
    pBody(
      'Dönem proje yazma sürecinde bilimsel ve etik ilkelere uyduğumu, yararlandığım tüm kaynakları kaynak gösterme ilkelerine uygun olarak kaynakçada belirttiğimi ve bu bölümler dışındaki tüm ifadelerin şahsıma ait olduğunu beyan ederim.',
      { spaceAfter: 480 }
    ),
    pBody('Mustafa ALPAY', {
      align: AlignmentType.RIGHT,
      bold: true,
    }),
  ];

  // SECTION 2: ÖZET, ABSTRACT, İÇİNDEKİLER, ŞEKİLLER, TABLOLAR, SİMGELER (i, ii, iii...)
  const section2Children: Array<Paragraph | Table> = [
    // i: ÖZET
    pBody(
      'VERİ ANALİTİĞİ, YÖNEYLEM ARAŞTIRMASI VE ÜRETKEN YAPAY ZEKA TABANLI KİŞİSEL FİNANS KARAR DESTEK SİSTEMİ TASARIMI',
      { align: AlignmentType.CENTER, bold: true, spaceAfter: 140 }
    ),
    pBody('Mustafa ALPAY', { align: AlignmentType.CENTER, spaceAfter: 80 }),
    pBody('AHMET YESEVİ ÜNİVERSİTESİ', {
      align: AlignmentType.CENTER,
      bold: true,
      spaceAfter: 40,
    }),
    pBody('ENDÜSTRİ MÜHENDİSLİĞİ PROGRAMI', {
      align: AlignmentType.CENTER,
      bold: true,
      spaceAfter: 40,
    }),
    pBody('2026', { align: AlignmentType.CENTER, bold: true, spaceAfter: 200 }),
    pBody('ÖZET', { align: AlignmentType.CENTER, bold: true, spaceAfter: 160 }),
    pBody(
      'Günümüzde bireysel finans yönetimi, artan tüketim çeşitliliği ve değişken ekonomik koşullar nedeniyle geleneksel kayıt tutma yöntemleriyle etkin bir şekilde yürütülememektedir. Mevcut harcama takip uygulamalarının büyük çoğunluğu yalnızca geçmiş işlem verilerini listeleyen pasif sistemler olarak çalışmakta, kullanıcıya geleceğe yönelik analitik öngörüler veya matematiksel bütçe optimizasyonu sunmamaktadır. Bu çalışmada, Endüstri Mühendisliği metodolojileri ve üretken yapay zeka yaklaşımları kullanılarak bireysel harcamaları analiz eden, bütçe sapmalarını erken aşamada tespit eden, tasarruf hedeflerine yönelik optimal harcama planları üreten ve doğal dilde finansal danışmanlık sağlayan web tabanlı bir Kişisel Finans Karar Destek Sistemi (KDS) geliştirilmiştir. Sistemin yazılım geliştirme sürecinde Google AI Studio (Build) platformu üzerinde doğal dil tabanlı yapay zeka destekli yazılım geliştirme (Vibe Coding) metodolojisi benimsenmiş; istemci katmanında React, TypeScript ve Web Storage API (localStorage), sunucu katmanında Node.js/Express kullanılmış ve analiz yorumlama ile çok modlu belge/fiş ayrıştırma işlemlerinde resmi @google/genai SDK üzerinden Google Gemini API (gemini-4-hydrogen; yedek gemini-3.5-flash-lite) entegre edilmiştir. Veri girişi yalnızca manuel formla sınırlı tutulmamış; PDF banka/kredi kartı ekstrelerinin akıllı filtrelenmesi, Excel/CSV/JSON içe-dışa aktarımı ve mobil tarayıcı kamerasından canlı veya fotoğraflı fiş tarama (Gemini Vision OCR) modülleri sisteme dahil edilmiştir. Karar destek mekanizması; Pareto Analizi (80/20), İstatistiksel Proses Kontrolü (μ + 1,5σ), 3 dönemlik Basit Hareketli Ortalama (SMA) tahminlemesi, Doğrusal Programlama (LP) bütçe optimizasyonu ve Gemini AI Bütçe Koçu modülünden oluşmaktadır. Sistem, 6 aylık dönemi kapsayan 144 işlemlik sentetik veri seti ve harcama sıçraması stres testi üzerinde doğrulanmıştır.',
      { line: 300, spaceAfter: 160 }
    ),
    pRuns(
      [
        { text: 'Anahtar Kelimeler: ', bold: true },
        {
          text: 'Karar Destek Sistemleri, Kişisel Finans Yönetimi, Pareto Analizi, İstatistiksel Proses Kontrolü, Doğrusal Programlama, Vibe Coding, Üretken Yapay Zeka, Mobil Fiş OCR.',
        },
      ],
      { line: 280, spaceAfter: 100 }
    ),
    pRuns([
      { text: 'Danışman: ', bold: true },
      { text: 'Prof. Dr. Eren ÖZCEYLAN' },
    ]),

    pageBreakPara(),

    // ii: ABSTRACT
    pBody(
      'DESIGN OF A PERSONAL FINANCE DECISION SUPPORT SYSTEM BASED ON DATA ANALYTICS, OPERATIONS RESEARCH AND GENERATIVE ARTIFICIAL INTELLIGENCE',
      { align: AlignmentType.CENTER, bold: true, spaceAfter: 140 }
    ),
    pBody('Mustafa ALPAY', { align: AlignmentType.CENTER, spaceAfter: 80 }),
    pBody('AHMET YESEVI UNIVERSITY', {
      align: AlignmentType.CENTER,
      bold: true,
      spaceAfter: 40,
    }),
    pBody('INDUSTRIAL ENGINEERING PROGRAM', {
      align: AlignmentType.CENTER,
      bold: true,
      spaceAfter: 40,
    }),
    pBody('2026', { align: AlignmentType.CENTER, bold: true, spaceAfter: 200 }),
    pBody('ABSTRACT', { align: AlignmentType.CENTER, bold: true, spaceAfter: 160 }),
    pBody(
      'In today’s dynamic economic environment, personal finance management cannot be effectively conducted through traditional record-keeping methods due to increasing consumption diversity. Most existing expense-tracking applications operate merely as passive systems that list historical transactions without offering forward-looking analytical insights or mathematical budget optimization. In this study, a web-based Personal Finance Decision Support System (DSS) was developed using Industrial Engineering methodologies and generative artificial intelligence to analyze individual expenditures, detect budget deviations at an early stage, generate optimal spending plans aligned with savings targets, and provide natural language financial coaching. The software development process adopted the AI-assisted Vibe Coding approach on Google AI Studio (Build), combining a React/TypeScript frontend with Web Storage API (localStorage) persistence, a Node.js/Express backend, and server-side Google Gemini API integration (gemini-4-hydrogen with gemini-3.5-flash-lite fallback via the @google/genai SDK). Beyond manual entry, the system supports automated bank/credit-card PDF statement parsing, Excel/CSV/JSON transfers, and mobile camera receipt scanning (Gemini Vision OCR). The decision mechanism integrates Pareto Analysis (80/20), Statistical Process Control (μ + 1.5σ), 3-period Simple Moving Average (SMA) forecasting, a Linear Programming (LP) budget optimization model minimizing utility loss, and an AI Budget Coach. Validation on a 6-month 144-transaction synthetic dataset and an anomaly stress test confirmed accurate anomaly detection and mathematically consistent budget allocations.',
      { line: 300, spaceAfter: 160 }
    ),
    pRuns(
      [
        { text: 'Keywords: ', bold: true },
        {
          text: 'Decision Support Systems, Personal Finance Management, Pareto Analysis, Statistical Process Control, Linear Programming, Vibe Coding, Generative AI, Mobile Receipt OCR.',
        },
      ],
      { line: 280, spaceAfter: 100 }
    ),
    pRuns([
      { text: 'Advisor: ', bold: true },
      { text: 'Prof. Dr. Eren ÖZCEYLAN' },
    ]),

    pageBreakPara(),

    // iii: İÇİNDEKİLER
    pBody('İÇİNDEKİLER', {
      align: AlignmentType.CENTER,
      bold: true,
      spaceAfter: 200,
    }),
    pTocEntry('ÖZET', 'i', true),
    pTocEntry('ABSTRACT', 'ii', true),
    pTocEntry('İÇİNDEKİLER', 'iii', true),
    pTocEntry('ŞEKİLLER LİSTESİ', 'iv', true),
    pTocEntry('TABLOLAR LİSTESİ', 'v', true),
    pTocEntry('SİMGELER VE KISALTMALAR', 'vi', true),
    pTocEntry('BÖLÜM I — GİRİŞ', '1', true),
    pTocEntry('1.1. Problem', '1', false, 300),
    pTocEntry('1.2. Araştırmanın Amacı ve Araştırma Soruları', '1', false, 300),
    pTocEntry('1.3. Araştırmanın Önemi', '2', false, 300),
    pTocEntry('1.4. Sayıltılar', '2', false, 300),
    pTocEntry('1.5. Sınırlılıklar', '2', false, 300),
    pTocEntry('1.6. Tanımlar', '3', false, 300),
    pTocEntry('BÖLÜM II — KAVRAMSAL ÇERÇEVE', '4', true),
    pTocEntry('2.1. Harcama Takip ve Bütçeleme Sistemlerinin Tarihsel Evrimi', '4', false, 300),
    pTocEntry('2.2. Karar Destek Sistemleri ve Kişisel Finans Yönetimi', '5', false, 300),
    pTocEntry('2.3. Harcama Analizinde Pareto İlkesi ve İstatistiksel Kontrol', '5', false, 300),
    pTocEntry('2.4. Kişisel Bütçe Optimizasyonunda Yöneylem Araştırması', '5', false, 300),
    pTocEntry('BÖLÜM III — YÖNTEM', '6', true),
    pTocEntry('3.1. Araştırmanın Modeli', '6', false, 300),
    pTocEntry('3.2. Evren ve Örneklem', '7', false, 300),
    pTocEntry('3.3. Veri Toplama Araçları', '8', false, 300),
    pTocEntry('3.4. Verilerin Toplanması (Manuel, PDF Ekstre ve Mobil Kamera OCR)', '9', false, 300),
    pTocEntry('3.5. Verilerin Analizi', '9', false, 300),
    pTocEntry('BÖLÜM IV — BULGULAR VE YORUM', '12', true),
    pTocEntry('4.1. Birinci Araştırma Sorusuna İlişkin Bulgular (Pareto Analizi)', '12', false, 300),
    pTocEntry('4.2. İkinci Araştırma Sorusuna İlişkin Bulgular (İPK ve Tahminleme)', '13', false, 300),
    pTocEntry('4.3. Üçüncü Araştırma Sorusuna İlişkin Bulgular (LP Optimizasyonu)', '14', false, 300),
    pTocEntry('4.4. Yapay Zeka Bütçe Koçu, Çok Modlu Veri Aktarımı ve Kullanılabilirlik', '15', false, 300),
    pTocEntry('BÖLÜM V — SONUÇ, TARTIŞMA VE ÖNERİLER', '16', true),
    pTocEntry('5.1. Sonuç', '16', false, 300),
    pTocEntry('5.2. Tartışma', '16', false, 300),
    pTocEntry('5.3. Öneriler', '17', false, 300),
    pTocEntry('KAYNAKÇA', '18', true),
    pTocEntry('EKLER (EK-1, EK-2, EK-3)', '19', true),

    pageBreakPara(),

    // iv: ŞEKİLLER LİSTESİ
    pBody('ŞEKİLLER LİSTESİ', {
      align: AlignmentType.CENTER,
      bold: true,
      spaceAfter: 240,
    }),
    pTocEntry('Şekil 3.1. Güncel Sistem İş Akış Şeması (Flowchart)', '6'),
    pTocEntry('Şekil 3.2. İstemci JSON Veri Modeli (localStorage) ve ER Diyagramı', '8'),
    pTocEntry('Şekil 4.1. Yönetici Özeti ve Pareto (80/20) Analizi Arayüz Görünümü', '12'),
    pTocEntry('Şekil 4.2. İstatistiksel Proses Kontrolü ve 3 Aylık SMA Tahminleme Görünümü', '13'),
    pTocEntry('Şekil 4.3. Doğrusal Programlama (LP) Optimal Bütçe Planlayıcı Görünümü', '14'),
    pTocEntry('Şekil 4.4. AI Bütçe Koçu ve Mobil Kamera OCR / PDF İçe Aktarım Modülü', '15'),

    pageBreakPara(),

    // v: TABLOLAR LİSTESİ
    pBody('TABLOLAR LİSTESİ', {
      align: AlignmentType.CENTER,
      bold: true,
      spaceAfter: 240,
    }),
    pTocEntry('Tablo 2.1. Mevcut finans uygulamaları ile geliştirilen KDS\'nin karşılaştırması', '5'),
    pTocEntry('Tablo 3.1. Sentetik veri seti simülasyon parametreleri (6 aylık dönem, 144 işlem)', '7'),
    pTocEntry('Tablo 3.2. Doğrusal programlama modeli kategori esneklik ve fayda ağırlıkları', '10'),
    pTocEntry('Tablo 4.1. Farklı tasarruf hedefleri için doğrusal programlama duyarlılık analizi sonuçları', '14'),

    pageBreakPara(),

    // vi: SİMGELER VE KISALTMALAR
    pBody('SİMGELER VE KISALTMALAR', {
      align: AlignmentType.CENTER,
      bold: true,
      spaceAfter: 200,
    }),
    createStyledTable(
      ['Simgeler', 'Açıklamalar'],
      [
        ['Bj', 'Gelecek dönem j. kategoriye ayrılacak optimal bütçe limiti (₺)'],
        ['ej', 'j. harcama kategorisinin maksimum kesinti esneklik katsayısı'],
        ['Ĝt+1', 'Gelecek dönem (t+1) tahmini toplam gider tutarı (₺)'],
        ['Hi', 'Büyükten küçüğe sıralanmış i. kategorinin harcama tutarı (₺)'],
        ['Kj', 'j. harcama kategorisinde önerilen kesinti tutarı (₺)'],
        ['KPk', 'İlk k harcama kategorisinin kümülatif harcama yüzdesi (%)'],
        ['Mj', 'Mevcut dönemde j. kategoride gerçekleşen harcama tutarı (₺)'],
        ['Shedef', 'Kullanıcının hedeflediği aylık tasarruf tutarı (₺)'],
        ['UCLj', 'j. harcama kategorisi için hesaplanan Üst Kontrol Limiti (₺)'],
        ['wj', 'j. harcama kategorisinin kullanıcı açısından fayda/önem ağırlığı'],
        ['μj', 'j. harcama kategorisinin geçmiş dönem örneklem ortalaması (₺)'],
        ['σj', 'j. harcama kategorisinin geçmiş dönem örneklem standart sapması (₺)'],
      ],
      [25, 75]
    ),
    pBody('', { spaceAfter: 120 }),
    createStyledTable(
      ['Kısaltmalar', 'Açıklamalar'],
      [
        ['API', 'Application Programming Interface (Uygulama Programlama Arayüzü)'],
        ['ER', 'Entity-Relationship (Varlık-İlişki Diyagramı)'],
        ['ERP', 'Enterprise Resource Planning (Kurumsal Kaynak Planlama)'],
        ['İPK', 'İstatistiksel Proses Kontrolü'],
        ['JSON', 'JavaScript Object Notation (JavaScript Nesne Gösterimi)'],
        ['KDS', 'Karar Destek Sistemi'],
        ['KPI', 'Key Performance Indicator (Anahtar Performans Göstergesi)'],
        ['LLM', 'Large Language Model (Büyük Dil Modeli)'],
        ['LP', 'Linear Programming (Doğrusal Programlama)'],
        ['OCR', 'Optical Character Recognition (Optik Karakter Tanıma)'],
        ['SMA', 'Simple Moving Average (Basit Hareketli Ortalama)'],
        ['TÜFE', 'Tüketici Fiyat Endeksi'],
        ['UCL', 'Upper Control Limit (Üst Kontrol Limiti)'],
      ],
      [25, 75]
    ),
  ];

  // SECTION 3: ANA METİN (1, 2, 3...)
  const section3Children: Array<Paragraph | Table> = [
    ...pChapterTitle('BÖLÜM I', 'GİRİŞ'),
    pBody(
      'Bireysel finans yönetimi, modern ekonomik yaşamın karmaşıklaşması ve dijital ödeme araçlarının yaygınlaşmasıyla birlikte bireyler için kritik bir karar problemine dönüşmüştür. Bu çalışmada, Endüstri Mühendisliği metodolojileri ve üretken yapay zeka teknolojileri kullanılarak bireysel harcamaları analiz eden, bütçe sapmalarını erken aşamada tespit eden ve tasarruf hedeflerine yönelik optimal harcama planları üreten web tabanlı bir Karar Destek Sistemi (KDS) tasarlanmıştır. Giriş bölümünde araştırmanın problemi, amacı, araştırma soruları, önemi, sayıltıları, sınırlılıkları ve temel tanımları ortaya konulmaktadır.'
    ),

    pSectionHeading('1.1. Problem'),
    pBody(
      'Günümüzde bireyler, artan tüketim çeşitliliği, abonelik tabanlı harcama modelleri ve makroekonomik dalgalanmalar karşısında gelir-gider dengelerini korumakta zorlanmaktadır. Piyasada mevcut olan kişisel harcama takip uygulamalarının büyük çoğunluğu yalnızca geçmiş işlem verilerini kaydedip listeleyen pasif birer dijital defter niteliğindedir. Bu sistemler kullanıcıya; toplam giderlerin hangi kritik kalemlerde yoğunlaştığını, hangi kategorilerde olağandışı harcama sapmaları yaşandığını ve belirlenen tasarruf hedefine ulaşmak için hangi harcama kalemlerinden ne miktarda kesinti yapılması gerektiğini analitik olarak sunamamaktadır. Ayrıca bireylerin banka/kredi kartı ekstrelerini ve fiziksel alışveriş fişlerini sisteme tek tek elle girmesi önemli bir bilişsel ve zamansal yük oluşturmaktadır.'
    ),

    pSectionHeading('1.2. Araştırmanın Amacı ve Araştırma Soruları'),
    pBody(
      'Bu dönem projesinin temel amacı; ham kişisel harcama verilerini Endüstri Mühendisliği teknikleriyle işleyerek anlamlı yönetsel bilgilere dönüştüren, bütçe aşımı gerçekleşmeden önce istatistiksel erken uyarı veren, doğrusal programlama modeliyle yaşam kalitesi kaybını en aza indirerek tasarruf hedefini gerçekleştiren, banka ekstreleri ve mobil kamera fiş tarama (OCR) ile veri girişini otomatikleştiren ve üretken yapay zeka (Gemini API) ile doğal dilde finansal danışmanlık sunan web tabanlı bir Kişisel Finans Karar Destek Sistemi geliştirmektir. Bu amaç doğrultusunda aşağıdaki üç temel araştırma sorusuna yanıt aranmıştır:'
    ),
    pBody(
      'AS1 (Pareto Odaklanması): Bireysel harcama kalemleri arasından toplam giderin yaklaşık %80’ini oluşturan kritik odak kategorileri Pareto Analizi ile nasıl ayrıştırılabilir?',
      { spaceAfter: 80 }
    ),
    pBody(
      'AS2 (İPK ve Tahminleme): Geçmiş dönem harcama dağılımına kıyasla olağandışı harcama sıçramaları İstatistiksel Proses Kontrolü (μ + 1,5σ) ile anlık olarak nasıl tespit edilebilir ve 3 dönemlik Basit Hareketli Ortalama (SMA) ile gelecek ay gideri nasıl öngörülebilir?',
      { spaceAfter: 80 }
    ),
    pBody(
      'AS3 (Bütçe Optimizasyonu): Sabit zorunlu giderler korunarak kullanıcının belirlediği aylık tasarruf hedefine (Shedef), yaşam kalitesi kaybını en aza indiren Doğrusal Programlama (LP) modeliyle nasıl ulaşılabilir?',
      { spaceAfter: 160 }
    ),

    pSectionHeading('1.3. Araştırmanın Önemi'),
    pBody(
      'Tarihsel süreçte devletlerin kamu maliyesinde ve büyük ölçekli işletmelerin Kurumsal Kaynak Planlama (ERP) sistemlerinde kullandığı Pareto analizi, istatistiksel proses kontrolü ve yöneylem araştırması gibi ileri analitik yöntemler, bireysel finans alanında yeterince yaygınlaşmamıştır. Bu çalışma, kurumsal düzeydeki mühendislik ve optimizasyon araçlarını Google AI Studio üzerinde uygulanan doğal dil tabanlı geliştirme (Vibe Coding) yaklaşımıyla React, TypeScript ve Express tabanlı ergonomik bir web arayüzünde birleştirerek bireysel kullanıcının masaüstü ve mobil erişimine sunması bakımından önem taşımaktadır.'
    ),

    pSectionHeading('1.4. Sayıltılar'),
    pBody('Araştırma sürecinde aşağıdaki temel sayıltılar kabul edilmiştir:', {
      spaceAfter: 80,
    }),
    pBody(
      '1. Model doğrulama aşamasında simülasyon kurallarıyla üretilen sentetik finansal işlem verisinin, gerçek bir bireyin 6 aylık harcama ve gelir dağılımını temsil yeterliliğine sahip olduğu varsayılmıştır.',
      { spaceAfter: 80 }
    ),
    pBody(
      '2. Doğrusal programlama modelinde harcama kategorilerinin birbirinden bağımsız olduğu ve bir kategoride yapılan kesintinin diğer kategorilerde ikame etkisi (çapraz esneklik) yaratmadığı kabul edilmiştir.',
      { spaceAfter: 80 }
    ),
    pBody(
      '3. Kullanıcının manuel form, PDF ekstresi veya kamera fiş tarama yoluyla sisteme aktaracağı verilerin tutarlı ve doğrulanabilir olduğu varsayılmıştır.'
    ),

    pSectionHeading('1.5. Sınırlılıklar'),
    pBody('Bu araştırma aşağıdaki sınırlılıklar çerçevesinde yürütülmüştür:', {
      spaceAfter: 80,
    }),
    pBody(
      '1. Geliştirilen sistem, uygulama süresi ve kapsam yönetimi gereği istemci tarafında (client-side) tarayıcı tabanlı Web Storage API (localStorage) üzerinde tek kullanıcılı bir veri depolama mimarisi ile sınırlandırılmış; yapay zeka ve belge/görsel çözümleme işlemleri için hafif bir Express sunucu katmanı kullanılmıştır.',
      { spaceAfter: 80 }
    ),
    pBody(
      '2. Analiz ve tahminleme modellerinde son 6 aylık nominal Türk Lirası (₺) değerleri kullanılmış; Tüketici Fiyat Endeksi (TÜFE) bazlı enflasyon düzeltmesi kapsam dışında bırakılmıştır.',
      { spaceAfter: 80 }
    ),
    pBody(
      '3. Bankaların canlı açık bankacılık (Open Banking API) servisleriyle doğrudan otomatik hesap eşitlemesi yapılmamaktadır; bunun yerine sistem içi "İçe Veri Aktar" sekmesi üzerinden PDF banka/kredi kartı ekstresi ayrıştırma, Excel/CSV/JSON aktarımı ve mobil kamera/galeri tabanlı Gemini Vision OCR fiş okuma modülleri sağlanmıştır.'
    ),

    pSectionHeading('1.6. Tanımlar'),
    pBody(
      'Karar Destek Sistemi (KDS): Karar vericilerin yarı yapılandırılmış veya yapılandırılmamış problemleri çözerken veri, analitik modeller ve kullanıcı dostu arayüzlerden yararlanmalarını sağlayan etkileşimli bilgi sistemidir.',
      { spaceAfter: 100 }
    ),
    pBody(
      'Pareto Analizi (80/20 Kuralı): Bir sistemde ortaya çıkan sonuçların yaklaşık %80’inin, toplam etkenlerin yaklaşık %20’sinden kaynaklandığını ortaya koyan ve önceliklendirme amacıyla kullanılan analiz yöntemidir.',
      { spaceAfter: 100 }
    ),
    pBody(
      'İstatistiksel Proses Kontrolü (İPK): Bir sürecin doğal değişkenliğini (ortalama ve standart sapma) ölçerek, kontrol limitleri dışına çıkan olağandışı sapmaları (anomalileri) erken aşamada tespit etmeye yarayan istatistiksel yöntemdir.',
      { spaceAfter: 100 }
    ),
    pBody(
      'Doğrusal Programlama (LP): Belirli doğrusal kısıtlar altında doğrusal bir amaç fonksiyonunun enbüyüklenmesi veya enküçüklenmesi esasına dayanan yöneylem araştırması tekniğidir.',
      { spaceAfter: 100 }
    ),
    pBody(
      'Vibe Coding (Doğal Dil Tabanlı Yapay Zeka Destekli Yazılım Geliştirme): Geleneksel satır bazlı kod yazımı yerine, geliştiricinin sistem gereksinimlerini, algoritmik kuralları ve arayüz tasarımını yapılandırılmış doğal dil komutları aracılığıyla Büyük Dil Modellerine (LLM) tarif ederek etkileşimli ve iteratif biçimde yazılım üretmesi yaklaşımıdır.',
      { spaceAfter: 100 }
    ),
    pBody(
      'Çok Modlu Optik Karakter Tanıma (Multimodal OCR): Fiziksel alışveriş fişleri, POS slipleri ve taranmış banka ekstreleri üzerindeki yapılandırılmamış görsel metinlerin üretken yapay zeka modelleri aracılığıyla tarih, tutar, kategori ve açıklama alanlarına dönüştürülmesi sürecidir.'
    ),

    pageBreakPara(),

    // BÖLÜM II
    ...pChapterTitle('BÖLÜM II', 'KAVRAMSAL ÇERÇEVE'),
    pSectionHeading('2.1. Harcama Takip ve Bütçeleme Sistemlerinin Tarihsel ve Sosyo-Ekonomik Evrimi'),
    pBody(
      'Kaynakların kayıt altına alınması ve harcamaların kontrol edilmesi ihtiyacı, insanlık tarihindeki ilk toplumsal örgütlenmelerle birlikte ortaya çıkmıştır. Harcama takip sistemlerinin tarihsel gelişimi, ölçek ve karmaşıklık açısından dört temel evrede incelenebilir:'
    ),
    pBody('İlk toplumsal örgütler ve antik devlet muhasebesi', {
      bold: true,
      italic: true,
      spaceAfter: 60,
    }),
    pBody(
      'Tarım devrimiyle birlikte yerleşik hayata geçen ilk toplumlarda, artı ürünün depolanması ve dağıtılması merkezi bir kayıt sistemini zorunlu kılmıştır. M.Ö. 3 000’li yıllarda Mezopotamya’da (Sümerler) kil tabletler üzerine çivi yazısıyla işlenen tahıl giriş-çıkışları ve vergi kayıtları, bilinen ilk harcama ve envanter takip sistemleridir (Schmandt-Besserat, 1992). Antik Mısır, Roma ve Osmanlı İmparatorluğu gibi merkezi devlet yapılarında ise hazine gelir-gider dengesini korumak amacıyla gelişmiş defter tutma gelenekleri (örneğin Osmanlı maliyesinde Ruznamçe ve Mevacib defterleri) oluşturulmuştur (Güvemli, 1995).'
    ),
    pBody('Ticaretin genişlemesi ve kurumsal şirket muhasebesi', {
      bold: true,
      italic: true,
      spaceAfter: 60,
    }),
    pBody(
      '15. yüzyılda Rönesans İtalya’sında Luca Pacioli tarafından Summa de Arithmetica eserinde sistemleştirilen Çift Taraflı Kayıt Yöntemi (Double-Entry Bookkeeping), finansal takipte bir dönüm noktası olmuştur (Pacioli, 1494; Gleeson-White, 2011). Sanayi Devrimi ile birlikte maliyet muhasebesi ve kurumsal bütçeleme kavramları doğmuş (Chandler, 1977); 20. yüzyılda Endüstri Mühendisliği ve Bilimsel Yönetim ilkelerinin (Taylor, 1911) yükselişiyle şirketler varyans analizleri ve yöneylem araştırması teknikleriyle kaynaklarını optimize etmeye başlamıştır.'
    ),
    pBody('Dijitalleşme ve kurumsal kaynak planlaması (ERP)', {
      bold: true,
      italic: true,
      spaceAfter: 60,
    }),
    pBody(
      '20. yüzyılın ikinci yarısında bilgisayar teknolojilerinin yaygınlaşmasıyla fiziksel defterler yerini elektronik tablolara ve bütünleşik Kurumsal Kaynak Planlama (ERP) yazılımlarına bırakmıştır (Davenport, 1998). Bu süreçte büyük ölçekli işletmeler, anlık veri analitiği ve karar destek sistemleri (KDS) sayesinde finansal risklerini proaktif olarak yönetme gücüne erişmiştir.'
    ),
    pBody('Modern kapitalizm, bireyselleşme ve kişisel finans zorunluluğu', {
      bold: true,
      italic: true,
      spaceAfter: 60,
    }),
    pBody(
      'Günümüz modern kapitalist ekonomik düzeninde finansal risk ve yönetim sorumluluğu, devletlerden ve kurumlardan bireyin omuzlarına devredilmiştir (Beck, 1992). Tüketim kültürünün yaygınlaşması (Baudrillard, 1970) ve dijital ödeme araçlarının paranın fiziksel hissiyatını ortadan kaldırarak harcama eğilimini artırması (Prelec ve Simester, 2001), makroekonomik belirsizliklerle birleşince bireysel harcama takibi bir zorunluluğa dönüşmüştür (Lusardi ve Mitchell, 2014).'
    ),

    pSectionHeading('2.2. Karar Destek Sistemleri ve Kişisel Finans Yönetimi'),
    pBody(
      'Karar Destek Sistemleri (KDS), bireylerin ve yöneticilerin yapılandırılmamış veya yarı yapılandırılmış problemleri çözerken veri ve matematiksel modelleri kullanmalarına yardımcı olan bilgisayar tabanlı bilgi sistemleridir (Keen ve Scott Morton, 1978; Todd ve Benbasat, 1987). Bireysel finans yönetimi üzerine yapılan çalışmalarda dijital bütçeleme araçlarının finansal disiplini artırdığı ortaya konmuştur (Songsangyos, 2014). Ancak mevcut bireysel uygulamaların büyük bir kısmı yalnızca geçmiş işlem kayıtlarını listeleyen pasif veri depolama araçları olarak kalmaktadır (Sucu, 2021).'
    ),

    pSectionHeading('2.3. Harcama Analizinde Pareto İlkesi ve İstatistiksel Kontrol'),
    pBody(
      'Endüstri mühendisliği ve kalite yönetiminde yaygın olarak kullanılan Pareto Analizi (80/20 Kuralı), bir sistemdeki sonuçların büyük çoğunluğunun (%80), az sayıdaki kritik etkenden (%20) kaynaklandığını ifade eder (Juran, 1951). Zaman serisi verilerindeki olağandışı sapmaların tespitinde ise Shewhart (1931) tarafından geliştirilen İstatistiksel Proses Kontrolü (İPK) ve kontrol limitleri yaklaşımı, geçmiş dönem ortalaması (μ) ve standart sapması (σ) baz alınarak bütçe aşımı gerçekleşmeden önce erken uyarı mekanizması sunmaktadır.'
    ),

    pSectionHeading('2.4. Kişisel Bütçe Optimizasyonunda Yöneylem Araştırması'),
    pBody(
      'Kişisel finansal planlama problemleri, kısıtlı gelir altında çok sayıda rakip harcama kalemi arasında fayda maksimizasyonu sağlamayı gerektirdiği için bir Yöneylem Araştırması problemidir. Literatürde doğrusal programlama modellerinin, bireylerin belirlediği tasarruf hedeflerine ulaşabilmesi için zorunlu giderleri sabit tutup esnek giderleri fayda ağırlıklarına göre kısıtlamada yüksek başarı sağladığı gösterilmiştir (Wu vd., 2023). Mevcut sistemler ile geliştirilen sistemin karşılaştırması Tablo 2.1’de sunulmuştur.'
    ),
    pBody('Tablo 2.1. Mevcut finans uygulamaları ile geliştirilen KDS\'nin karşılaştırması', {
      bold: true,
      size: 22,
      spaceAfter: 80,
    }),
    createStyledTable(
      ['Özellik / Yöntem', 'Geleneksel Uygulamalar', 'Kurumsal Finans Yazılımları', 'Geliştirilen Sistem (Bu Çalışma)'],
      [
        ['Gelir-Gider Kaydı ve Raporlama', 'Var', 'Var', 'Var'],
        ['Pareto Analizi (80/20 Odaklanma)', 'Yok', 'Var', 'Var'],
        ['İstatistiksel Anomali Tespiti (μ + 1,5σ)', 'Yok', 'Var', 'Var'],
        ['Doğrusal Programlama ile Optimizasyon', 'Yok', 'Yok', 'Var'],
        ['Üretken Yapay Zeka (LLM) Bütçe Koçu', 'Yok', 'Kısmi', 'Var'],
        ['PDF Ekstre & Mobil Kamera OCR Veri Aktarımı', 'Kısmi', 'Var', 'Var'],
        ['Bireysel Kullanım İçin Ergonomik Web/Mobil Arayüz', 'Var', 'Yok', 'Var'],
      ],
      [34, 20, 22, 24]
    ),

    pageBreakPara(),

    // BÖLÜM III
    ...pChapterTitle('BÖLÜM III', 'YÖNTEM'),
    pSectionHeading('3.1. Araştırmanın Modeli'),
    pBody(
      'Bu çalışmada uygulama tabanlı sistem geliştirme ve kantitatif modelleme yaklaşımı benimsenmiştir. Sistemin yazılım geliştirme sürecinde modern yapay zeka destekli yazılım mühendisliği yaklaşımı olan Vibe Coding metodolojisi uygulanmış ve geliştirme ortamı olarak Google AI Studio (Build) platformu kullanılmıştır. İstemci tarafında React, TypeScript, Tailwind CSS ve Recharts kütüphaneleri ile duyarlı (responsive) bir tek sayfa uygulaması (SPA) inşa edilmiş; kalıcı veri depolama için Web Storage API (localStorage) tercih edilmiştir. Sunucu katmanında ise Node.js/Express (server.ts) üzerinde çalışan güvenli API uç noktaları geliştirilmiş; Google Gemini API (gemini-4-hydrogen; yedek gemini-3.5-flash-lite) hem AI Bütçe Koçu hem de karmaşık PDF ekstreler ile mobil kamera fiş görsellerinin (OCR) ayrıştırılması için entegre edilmiştir. Sistemin güncel uçtan uca çalışma mantığı Şekil 3.1’de gösterilmiştir.'
    ),
    ...pFigure(
      figs.fig31Flowchart,
      540,
      324,
      'Şekil 3.1. Güncel Sistem İş Akış Şeması (Flowchart)'
    ),

    pSectionHeading('3.2. Evren ve Örneklem'),
    pBody(
      'Araştırmanın uygulama evrenini bireysel düzeyde aylık düzenli gelir ve değişken tüketim harcamalarına sahip mikro-ekonomik birimler oluşturmaktadır. Geliştirilen algoritmaların gerçekçi koşullar altında test edilebilmesi amacıyla, son 6 aylık dönemi (Temmuz–Aralık 2026) kapsayan ve her ayda 24 adet olmak üzere toplam 144 işlemden oluşan deterministik-rastgele sentetik veri seti (Tablo 3.1) oluşturulmuştur. Buna ek olarak İPK erken uyarı mekanizmasının doğrulanması amacıyla, kullanıcının arayüz üzerinden son aya tekil bir harcama sıçraması (ör. +5.000,00 ₺ Dışarıda Yeme) enjekte ettiği anomali stres testi senaryosu tanımlanmıştır.'
    ),
    pBody(
      'Tablo 3.1. Sentetik veri seti simülasyon parametreleri (6 aylık baz dönem, 144 işlem)',
      { bold: true, size: 22, spaceAfter: 80 }
    ),
    createStyledTable(
      ['İşlem Türü', 'Kategori', 'Sıklık / Dağılım', 'Aylık Tutar Aralığı (₺)', 'Özel Simülasyon Kuralı'],
      [
        ['Gelir', 'Maaş/Burs', 'Ayda 1 kez (Her ayın 1\'i)', '35.000,00 (Sabit)', 'Düzenli aylık nakit girişi'],
        ['Gider', 'Kira ve Faturalar', 'Ayda 4 kez (Kira + 3 Fatura)', '14.420,00 – 14.620,00', '12.000 ₺ sabit kira + elektrik/su/gaz/internet'],
        ['Gider', 'Market ve Gıda', 'Ayda 5 işlem', '4.290,00 – 4.490,00', 'Haftalık market ve pazar harcamaları'],
        ['Gider', 'Dışarıda Yeme', 'Ayda 4 işlem', '1.850,00 – 2.200,00', 'Kafe ve restoran harcamaları (+Stres Testi)'],
        ['Gider', 'Ulaşım / Eğlence / Giyim / Eğitim', 'Ayda 10 işlem (3+3+2+2)', '5.650,00 – 5.950,00', 'Değişken yaşam ve gelişim harcamaları'],
      ],
      [12, 22, 22, 20, 24]
    ),

    pSectionHeading('3.3. Veri Toplama Araçları'),
    pBody(
      'Web uygulamasının istemci tarafında sıfır gecikmeyle çalışabilmesi amacıyla veri depolama katmanında tarayıcı tabanlı Web Storage API (localStorage) üzerinde `kds_personal_finance_transactions_v2` anahtarıyla tutulan JSON veri modeli kullanılmıştır. Veri modeli her işlem kaydı için metin tabanlı benzersiz `id` (tx-...), ISO tarih (`date`), işlem türü (`Gelir` | `Gider`), 9 kategoriden biri (`category`), 2 kuruş hassasiyetli pozitif tutar (`amount`) ve açıklama (`description`) alanlarını içermektedir. Sistemin güncellenmiş varlık-ilişki (ER) ve veri akış şeması Şekil 3.2’de sunulmuştur.'
    ),
    ...pFigure(
      figs.fig32ErDiagram,
      540,
      255,
      'Şekil 3.2. İstemci JSON Veri Modeli (localStorage) ve Varlık-İlişki (ER) Diyagramı'
    ),

    pSectionHeading('3.4. Verilerin Toplanması (Manuel, PDF Ekstre ve Mobil Kamera OCR)'),
    pBody(
      'Geliştirilen son sistemde veriler dört farklı kanaldan toplanmaktadır: (1) İlk açılışta doğrulama için otomatik yüklenen 6 aylık 144 işlemlik başlangıç veri seti; (2) Sol paneldeki "Hızlı İşlem Ekle" formu üzerinden girilen manuel kayıtlar; (3) Sol paneldeki "İçe Veri Aktar" sekmesi ve Veri Tablosu üzerinden yüklenen PDF banka/kredi kartı ekstreleri ile Excel (.xlsx/.xls), CSV ve JSON dosyaları; (4) Telefon veya bilgisayar kamerasından "Kamerayla Fiş Tara" butonuyla çekilen ya da galeriden seçilen alışveriş fişi ve dekont fotoğrafları.'
    ),
    pBody(
      'PDF ve görsel tabanlı içe aktarımda finansal veri kalitesini korumak için özel iş kuralları uygulanmaktadır: Türk bankalarının ekstrelerindeki "ÖNCEKİ DÖNEM HESAP ÖZETİ BAKİYENİZ", "ÖDEMENİZ İÇİN TEŞEKKÜRLER" ve hesaplar arası "VİRMAN" satırları otomatik olarak dışlanır; tutarlardaki eksi (-) ve artı (+) işaretleri sırasıyla Gider ve Gelir olarak sınıflandırılır; kuruş hassasiyeti (ör. 56,66 ₺) ve en son sütunda yer alan açıklamalar korunur; eğitim kurumlarına ait işlemler (ör. Ahmet Yesevi Üniversitesi) otomatik olarak "Eğitim ve Kitap" kategorisine atanır. Mobil cihazlarda arka kamera hem canlı tarayıcı akışı (getUserMedia) hem de doğrudan dokunmatik kamera yakalama (capture="environment") desteğiyle çalışır ve görseller gönderilmeden önce istemci tarafında en fazla 1600 piksele sıkıştırılır.'
    ),

    pSectionHeading('3.5. Verilerin Analizi'),
    pSubHeading('3.5.1. Pareto Analizi Modeli'),
    pBody(
      'Toplam n adet harcama kategorisi büyükten küçüğe (H1 ≥ H2 ≥ ... ≥ Hn) sıralandıktan sonra, k. kategoriye kadar olan kümülatif harcama yüzdesi (KPk) aşağıdaki formül ile hesaplanır:'
    ),
    pBody('KPk = ( Σ(i=1..k) Hi / Σ(i=1..n) Hi ) × 100', {
      bold: true,
      align: AlignmentType.CENTER,
      spaceAfter: 140,
    }),

    pSubHeading('3.5.2. İstatistiksel Proses Kontrolü (Anomali Tespiti) Modeli'),
    pBody(
      'Her bir j harcama kategorisi için geçmiş T dönemlik harcama verileri üzerinden örneklem ortalaması (μj) ve (n - 1) paydalı örneklem standart sapması (σj) hesaplanarak Üst Kontrol Limiti (UCLj) belirlenir:'
    ),
    pBody('UCLj = μj + 1,5σj', {
      bold: true,
      align: AlignmentType.CENTER,
      spaceAfter: 100,
    }),
    pBody(
      'Mevcut dönemdeki harcama tutarı Xj,mevcut > UCLj koşulunu sağladığında sistem anlık anomali uyarısı üretir.'
    ),

    pSubHeading('3.5.3. Basit Hareketli Ortalama (SMA) Tahminleme Modeli'),
    pBody(
      'Gelecek dönem (t+1) toplam gider tahmini (Ĝt+1), son m = 3 dönemin ağırlıksız ortalaması alınarak hesaplanır:'
    ),
    pBody('Ĝt+1 = (Gt + Gt-1 + Gt-2) / 3', {
      bold: true,
      align: AlignmentType.CENTER,
      spaceAfter: 140,
    }),

    pSubHeading('3.5.4. Doğrusal Programlama (LP) Bütçe Optimizasyonu Modeli'),
    pBody(
      'Kullanıcının belirlediği aylık tasarruf hedefine (Shedef) ulaşırken kategori bazlı yaşam kalitesi kaybını en aza indirmek amacıyla aşağıdaki sürekli sınırlı doğrusal programlama modeli kurulmuştur (eşdeğer olarak kalan fayda toplamı maksimize edilir):'
    ),
    pBody('Amaç Fonksiyonu:  Min Z = Σ(j=1..n) wj · Kj', {
      bold: true,
      align: AlignmentType.CENTER,
      spaceAfter: 60,
    }),
    pBody(
      'Kısıtlar:  Σ(j=1..n) (Mj − Kj) ≤ Gelir − Shedef   ve   0 ≤ Kj ≤ ej · Mj   (Bj = Mj − Kj)',
      { bold: true, align: AlignmentType.CENTER, spaceAfter: 140 }
    ),
    pBody(
      'Gerçek sistem kodunda (analytics.ts) tanımlanan kategori bazlı esneklik katsayıları ve fayda ağırlıkları Tablo 3.2’de verilmiştir.'
    ),
    pBody(
      'Tablo 3.2. Doğrusal programlama modeli kategori esneklik ve fayda ağırlıkları (Güncel)',
      { bold: true, size: 22, spaceAfter: 80 }
    ),
    createStyledTable(
      ['Harcama Kategorisi', 'Esneklik Sınıfı', 'Maksimum Kesinti Esnekliği (ej)', 'Fayda / Önem Ağırlığı (wj)'],
      [
        ['Kira ve Faturalar', 'Sabit / Zorunlu', '%0', '100'],
        ['Eğitim ve Kitap', 'Çok Düşük Esneklik', '%10', '85'],
        ['Ulaşım ve Yakıt', 'Düşük Esneklik', '%15', '75'],
        ['Market ve Gıda', 'Orta-Düşük Esneklik', '%20', '65'],
        ['Dışarıda Yeme', 'Yüksek Esneklik', '%60', '35'],
        ['Eğlence ve Sosyal', 'Çok Yüksek Esneklik', '%70', '25'],
        ['Giyim ve Kişisel', 'En Yüksek Esneklik', '%80', '15'],
      ],
      [28, 26, 24, 22]
    ),

    pSubHeading('3.5.5. Üretken Yapay Zeka (Gemini API) Bütçe Koçu ve Çok Modlu OCR Modeli'),
    pBody(
      'API anahtarı güvenliği için Google Gemini API (@google/genai SDK) çağrıları Express sunucu rotaları üzerinden yürütülmektedir. Bütçe Koçu modülünde mevcut dönem gelir-gider özeti, Pareto odak kategorileri, aktif İPK anomalileri ve 3 aylık SMA tahmini JSON bağlamı olarak `gemini-4-hydrogen` modeline (ThinkingLevel.LOW; yedek `gemini-3.5-flash-lite`) gönderilmekte ve üç bölümlü Türkçe aksiyon planı üretilmektedir. Aynı model ailesi `/api/import-receipt-image` ve `/api/import-transactions-pdf` rotalarında yapılandırılmış JSON şeması (responseSchema) ile fiş/ekstre OCR ayrıştırması gerçekleştirmektedir.'
    ),

    pageBreakPara(),

    // BÖLÜM IV
    ...pChapterTitle('BÖLÜM IV', 'BULGULAR VE YORUM'),
    pSectionHeading('4.1. Birinci Araştırma Sorusuna İlişkin Bulgular (Pareto Analizi)'),
    pBody(
      'Güncel 6 aylık (144 işlemlik) veri setinin Aralık 2026 dönemi üzerinde çalıştırılan Pareto analizi sonucunda; toplam gelirin 35.000,00 ₺, toplam giderin 26.800,00 ₺, net bakiyenin 8.200,00 ₺ ve tasarruf oranının %23,4 olduğu görülmüştür. Gider dağılımında ilk 4 kategorinin — Kira ve Faturalar (14.550,00 ₺; %54,3), Market ve Gıda (4.400,00 ₺; %16,4), Dışarıda Yeme (1.900,00 ₺; %7,1) ve Eğlence ve Sosyal (1.800,00 ₺; %6,7) — toplam harcamaların kümülatif %84,5’ini oluşturduğu ve %80 Pareto eşik çizgisini geçtiği tespit edilmiştir (Şekil 4.1). Ayrıca Yönetici Özeti ekranında "Toplam Gelir (₺)" ve "Toplam Gider (₺)" kartları etkileşimli hale getirilerek tıklandığında ilgili dönemin tüm gelir veya gider kalemlerini listeleyen modal pencereler eklenmiştir.'
    ),
    ...pFigure(
      figs.fig41ParetoUi,
      540,
      302,
      'Şekil 4.1. Yönetici Özeti ve Pareto (80/20) Analizi Güncel Arayüz Görünümü'
    ),

    pSectionHeading('4.2. İkinci Araştırma Sorusuna İlişkin Bulgular (Anomali Tespiti ve Tahminleme)'),
    pBody(
      'Temmuz–Kasım 2026 geçmiş verileri baz alınarak hesaplanan İPK kontrol sınırlarında, 144 işlemlik olağan baz senaryoda tüm 7 gider kategorisinin kendi μ + 1,5σ üst kontrol sınırının altında kalarak istatistiksel kontrol içinde seyrettiği doğrulanmıştır (ör. Dışarıda Yeme geçmiş ortalaması 2.000,00 ₺, UCL = 2.218,66 ₺, mevcut ay 1.900,00 ₺). Erken uyarı mekanizmasının stres testinde ise, kullanıcı tarafından Hızlı İşlem Ekle veya Fiş Tara modülüyle "Dışarıda Yeme" kategorisine +5.000,00 ₺ tutarında ek bir restoran harcaması girildiğinde dönem harcaması 6.900,00 ₺’ye yükselmiş, Üst Kontrol Limitini 4.681,34 ₺ (%245,0 sapma) aşarak anlık kırmızı anomali alarmını tetiklemiştir. Ayrıca 3 dönemlik Basit Hareketli Ortalama (SMA) modeliyle Ekim (27.420 ₺), Kasım (26.900 ₺) ve Aralık 2026 (26.800 ₺) giderleri üzerinden Ocak 2027 tahmini 27.040,00 ₺ (+%0,9) olarak hesaplanmıştır (Şekil 4.2).'
    ),
    ...pFigure(
      figs.fig42SpcForecastUi,
      540,
      288,
      'Şekil 4.2. İstatistiksel Proses Kontrolü (Baz Durum ve Stres Testi) ile 3 Aylık SMA Tahminleme'
    ),

    pSectionHeading('4.3. Üçüncü Araştırma Sorusuna İlişkin Bulgular (Bütçe Optimizasyonu ve Duyarlılık Analizi)'),
    pBody(
      'Doğrusal programlama bütçe planlayıcı modülünde; 35.000,00 ₺ gelir ve 26.800,00 ₺ mevcut harcama (doğal tasarruf 8.200,00 ₺) altında farklı tasarruf hedefleri (Shedef) için duyarlılık analizi gerçekleştirilmiştir (Şekil 4.3 ve Tablo 4.1). Modelin ulaşabileceği teorik maksimum tasarruf sınırı 13.102,50 ₺ olarak hesaplanmıştır.'
    ),
    ...pFigure(
      figs.fig43LpOptimizerUi,
      540,
      284,
      'Şekil 4.3. Doğrusal Programlama (LP) Optimal Bütçe Planlayıcı Güncel Çıktı Görünümü (12.000 ₺ Hedefi)'
    ),
    pBody(
      'Tablo 4.1. Farklı tasarruf hedefleri için doğrusal programlama duyarlılık analizi sonuçları',
      { bold: true, size: 22, spaceAfter: 80 }
    ),
    createStyledTable(
      ['Senaryo', 'Hedef Tasarruf (₺)', 'Gerekli Kesinti (₺)', 'Kesinti Yapılan Kategoriler', 'Çözüm Durumu', 'Mühendislik Değerlendirmesi'],
      [
        ['Senaryo 1 (Baz)', '8.200,00 ₺', '0,00 ₺', 'Kesinti Gerekmiyor', 'Optimal', 'Mevcut bütçe hedefi doğrudan karşılıyor.'],
        ['Senaryo 2 (Ilımlı)', '10.000,00 ₺', '1.800,00 ₺', 'Giyim (1.280 ₺), Eğlence (520 ₺)', 'Optimal', 'Yalnızca en düşük ağırlıklı iki esnek kalem kısıldı.'],
        ['Senaryo 3 (Sıkı)', '12.000,00 ₺', '3.800,00 ₺', 'Giyim (1.280 ₺), Eğlence (1.260 ₺), Yeme (1.140 ₺), Market (120 ₺)', 'Optimal', 'Esnek kalemler tükendi; Marketten %2,7 oranında sınırlı kesinti yapıldı.'],
        ['Senaryo 4 (Agresif)', '14.000,00 ₺', '5.800,00 ₺', 'Tüm esnek ve yarı-esnek kalemler alt sınırda (Maks. kesinti 4.902,50 ₺)', 'Çözümsüz', 'Maksimum ulaşılabilir tasarruf sınırı (13.102,50 ₺) aşıldı; kira sabitken hedef imkansızdır.'],
      ],
      [15, 14, 14, 24, 12, 21]
    ),

    pSectionHeading('4.4. Yapay Zeka Bütçe Koçu, Çok Modlu Veri Aktarımı ve Kullanılabilirlik Değerlendirmesi'),
    pBody(
      'Sunucu taraflı Gemini API (gemini-4-hydrogen) entegrasyonu üzerinden yapılan testlerde AI Bütçe Koçu’nun Pareto dağılımını, İPK durumunu ve SMA tahminini doğru yorumlayarak üç somut finansal aksiyon önerisi ürettiği doğrulanmıştır (Şekil 4.4). İçe Veri Aktar sekmesinde gerçekleştirilen testlerde; bankaların karmaşık PDF ekstrelerinden "Önceki Dönem Hesap Özeti Bakiyeniz", "Ödemeniz İçin Teşekkürler" ve "VİRMAN" satırlarının elenerek yalnızca gerçek gelir/gider işlemlerinin kuruş hassasiyetiyle aktarıldığı görülmüştür. Ayrıca mobil tarayıcılar üzerinden "Kamerayla Fiş Tara" modülüyle çekilen fiş ve ekstre fotoğraflarının istemci tarafında sıkıştırılıp sunucuda OCR ile çözümlenerek tek adımda tabloya eklendiği ve Veri Tablosu üzerinden Excel, A4 PDF, CSV ve sunum dosyalarının (PDF/PPTX) hatasız üretildiği teyit edilmiştir.'
    ),
    ...pFigure(
      figs.fig44AiCoachImportUi,
      540,
      261,
      'Şekil 4.4. AI Bütçe Koçu (gemini-4-hydrogen) ve Mobil Kamera OCR / PDF İçe Aktarım Modülü'
    ),

    pageBreakPara(),

    // BÖLÜM V
    ...pChapterTitle('BÖLÜM V', 'SONUÇ, TARTIŞMA VE ÖNERİLER'),
    pSectionHeading('5.1. Sonuç'),
    pBody(
      'Bu çalışmada, Endüstri Mühendisliği metodolojileri ve üretken yapay zeka teknolojileri kullanılarak bireysel harcamaları analiz eden, bütçe sapmalarını erken aşamada tespit eden, tasarruf hedeflerine yönelik optimal harcama planları üreten ve belge/görsel tabanlı veri girişini destekleyen web tabanlı bir Kişisel Finans Karar Destek Sistemi geliştirilmiştir. 6 aylık 144 işlemlik sentetik veri seti ve anomali stres testi üzerinde yapılan doğrulamalarda; sistemin Pareto analizi ile toplam harcamaların %84,5’ini oluşturan kritik harcama kategorilerini izole ettiği, μ + 1,5σ kontrol limiti ile olağandışı harcama sıçramalarını anlık olarak yakaladığı, doğrusal programlama modeliyle yaşam kalitesi ağırlıklarını koruyarak matematiksel açıdan tutarlı bütçe kesinti önerileri sunduğu, PDF/Excel/Kamera OCR ile veri giriş sürtünmesini azalttığı ve Gemini AI Bütçe Koçu modülüyle verileri anlaşılır bir eylem planına dönüştürdüğü doğrulanmıştır.'
    ),

    pSectionHeading('5.2. Tartışma'),
    pBody(
      'Yazılım geliştirme sürecinde Google AI Studio üzerinde uygulanan Vibe Coding yaklaşımı, prototipleme süresini önemli ölçüde kısaltarak geliştiricinin zamanını sözdizimi (syntax) detayları yerine sistem mimarisine, matematiksel modellemeye ve kullanıcı ergonomisine odaklamasını sağlamıştır. Bununla birlikte, üretken yapay zeka tabanlı kod üretiminde algoritmik doğruluğun (özellikle doğrusal programlama kısıtlarının, İPK kontrol limitlerinin ve Türk bankacılık ekstrelerindeki kuruş/virman ayrıştırma kurallarının) gerçek ekstre görselleri ve sentetik test verileriyle doğrulanması (verification ve validation) kritik bir mühendislik gerekliliği olarak ortaya çıkmıştır. Ayrıca mevcut sistemde; istatistiksel kontrol limitlerinde nominal TL değerlerinin kullanılması nedeniyle enflasyon etkisinin ayrıştırılamaması ve doğrusal programlama modelinde harcama kategorilerinin birbirinden bağımsız varsayılması iki temel metodolojik tartışma noktasıdır.'
    ),

    pSectionHeading('5.3. Öneriler'),
    pBody(
      'İlk prototipte gelecek çalışma olarak planlanan Optik Karakter Tanıma (OCR) tabanlı fiş okuma ve PDF ekstre aktarımı bu çalışma kapsamında tamamlanmış olup, sonraki akademik ve uygulamalı çalışmalar için şu geliştirmeler önerilmektedir:',
      { spaceAfter: 100 }
    ),
    pBody(
      '1. İstatistiksel anomali modeline TÜİK Tüketici Fiyat Endeksi (TÜFE) verileri entegre edilerek harcamaların enflasyondan arındırılmış reel değerler üzerinden analiz edilmesi.',
      { spaceAfter: 80 }
    ),
    pBody(
      '2. Doğrusal programlama modeline kategoriler arası çapraz esneklik (ikame etkisi) kısıtlarının eklenmesi.',
      { spaceAfter: 80 }
    ),
    pBody(
      '3. Sistemin çok kullanıcılı bulut veritabanı (PostgreSQL veya Firebase Firestore) mimarisine taşınması ve Türkiye Cumhuriyet Merkez Bankası / BKM Açık Bankacılık (Open Banking) API standartlarıyla canlı hesap entegrasyonu kurulması.'
    ),

    pageBreakPara(),

    // KAYNAKÇA
    ...pChapterTitle('KAYNAKÇA'),
    ...[
      'Baudrillard, J. (1970). La Société de Consommation (Tüketim Toplumu). Éditions Denoël.',
      'Beck, U. (1992). Risk Society: Towards a New Modernity. Sage Publications.',
      'Chandler, A. D. (1977). The Visible Hand: The Managerial Revolution in American Business. Harvard University Press.',
      'Davenport, T. H. (1998). Putting the Enterprise into the Enterprise System. Harvard Business Review, 76(4), 121–131.',
      'Gleeson-White, J. (2011). Double Entry: How the Merchants of Venice Created Modern Finance. W. W. Norton & Company.',
      'Güvemli, O. (1995). Türk Devletleri Muhasebe Tarihi: Osmanlı İmparatorluğu\'na Kadar. Muhasebe Öğretim Üyeleri Bilim ve Dayanışma Vakfı.',
      'Juran, J. M. (1951). Quality Control Handbook. McGraw-Hill.',
      'Keen, P. G. W. ve Scott Morton, M. S. (1978). Decision Support Systems: An Organizational Perspective. Addison-Wesley.',
      'Lusardi, A. ve Mitchell, O. S. (2014). The Economic Importance of Financial Literacy: Theory and Evidence. Journal of Economic Literature, 52(1), 5–44.',
      'Pacioli, L. (1494). Summa de Arithmetica, Geometria, Proportioni et Proportionalità. Paganino Paganini.',
      'Prelec, D. ve Simester, D. (2001). Always Leave Home Without It: A Further Investigation of the Credit-Card Effect on Willingness to Pay. Marketing Letters, 12(1), 5–12.',
      'Schmandt-Besserat, D. (1992). Before Writing, Vol. I: From Counting to Cuneiform. University of Texas Press.',
      'Shewhart, W. A. (1931). Economic Control of Quality of Manufactured Product. D. Van Nostrand Company.',
      'Songsangyos, P. (2014). Decision Support System for Personal Financial Planning. West East Institute International Academic Conference Proceedings.',
      'Sucu, M. (2021). Karar Destek Sistemleri ve İş Zekâsı Uygulamalarının İşletmeler Açısından Önemi: Bir Literatür Araştırması. Pamukkale Üniversitesi Sosyal Bilimler Enstitüsü Dergisi, 42, 145–160.',
      'Taylor, F. W. (1911). The Principles of Scientific Management. Harper & Brothers.',
      'Todd, P. ve Benbasat, I. (1987). Process Tracing Methods in Decision Support Systems Research: Exploring the Black Box. MIS Quarterly, 11(4), 493–512.',
      'Wu, X., Li, Y. ve Zhang, Z. (2023). Combining Heuristic Search and Linear Programming to Generate Personal Finance Plans. Proceedings of the International Conference on Automated Planning and Scheduling (ICAPS), 33(1), 412–420.',
    ].map(
      (ref) =>
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { before: 0, after: 120, line: 276 },
          indent: { left: 540, hanging: 540 },
          children: [new TextRun({ text: ref, font: FONT, size: 22 })],
        })
    ),

    pageBreakPara(),

    // EKLER
    ...pChapterTitle('EKLER'),
    pSectionHeading('EK-1. Güncel Web Uygulaması Ana Sistem Mimarisi Komutu (System Prompt)'),
    pBody(
      'Build a responsive, production-grade full-stack web application in Turkish titled "Kişisel Finans ve Karar Destek Sistemi (KDS)" using React, TypeScript, Tailwind CSS, Recharts, and a Node.js/Express server.',
      { line: 280, spaceAfter: 80, size: 21 }
    ),
    pBody(
      '- Left persistent sidebar with two tabs ("Hızlı İşlem Ekle" | "İçe Veri Aktar") and 5 main analytical tabs: Yönetici Özeti & Pareto Analizi (with clickable Gelir/Gider KPI detail modals), Anomali & Tahminleme (UCL = μ + 1.5σ and 3-Month SMA), Optimal Bütçe Planlayıcı (LP minimizing utility loss), Veri Tablosu (with Excel/PDF/CSV export and bulk import), and AI Bütçe Koçu.',
      { line: 280, spaceAfter: 80, size: 21 }
    ),
    pBody(
      '- Populate localStorage with a 6-month 144-transaction Turkish baseline dataset (Maaş/Burs: 35,000 TL, Kira ve Faturalar: ~14,500 TL, and 6 variable expense categories).',
      { line: 280, spaceAfter: 180, size: 21 }
    ),

    pSectionHeading('EK-2. Google Gemini API (AI Bütçe Koçu) Sunucu Entegrasyonu'),
    pBody(
      'Expose a server-side Express endpoint (POST /api/budget-coach) powered by the official @google/genai SDK using gemini-4-hydrogen (ThinkingLevel.LOW) with gemini-3.5-flash-lite fallback.',
      { line: 280, spaceAfter: 80, size: 21 }
    ),
    pBody(
      '- Inject current month summary (Income, Expenses, Net Balance, Savings Rate %, Pareto top categories, active UCL anomalies, and 3-Month SMA forecast) as JSON context and generate a 3-part Turkish Industrial Engineering action plan (Mevcut Durum Değerlendirmesi, Anomali ve Risk Uyarısı, 3 Somut Adım).',
      { line: 280, spaceAfter: 180, size: 21 }
    ),

    pSectionHeading('EK-3. Çok Modlu Veri Aktarımı (PDF Ekstresi ve Mobil Kamera OCR)'),
    pBody(
      '- PDF Statement Ingestion (POST /api/import-transactions-pdf): Parse multi-page Turkish bank and credit card PDFs deterministically (preserving kuruş decimals, +/- signs, rightmost description column, and dateless fee/tax lines) with Gemini structured JSON fallback; automatically exclude "ÖNCEKİ DÖNEM HESAP ÖZETİ BAKİYENİZ", "ÖDEMENİZ İÇİN TEŞEKKÜRLER", and "VİRMAN" rows.',
      { line: 280, spaceAfter: 80, size: 21 }
    ),
    pBody(
      '- Mobile Camera & Receipt OCR (POST /api/import-receipt-image): Provide a live rear-camera viewfinder (getUserMedia) alongside direct-touch native phone camera (capture="environment") and gallery upload inside the "İçe Veri Aktar" tab; compress photos client-side via Canvas and extract structured merchant, date, category, and total amount via Gemini Vision.',
      { line: 280, spaceAfter: 80, size: 21 }
    ),
  ];

  const doc = new Document({
    creator: 'Mustafa ALPAY',
    title:
      'Veri Analitiği, Yöneylem Araştırması ve Üretken Yapay Zeka Tabanlı Kişisel Finans Karar Destek Sistemi Tasarımı',
    description:
      'Ahmet Yesevi Üniversitesi Endüstri Mühendisliği Lisans Dönem Uygulama Projesi (Güncel Sürüm)',
    sections: [
      {
        properties: {
          page: {
            size: a4PageSize,
            margin: pageMargins,
          },
        },
        children: section1Children,
      },
      {
        properties: {
          page: {
            size: a4PageSize,
            margin: pageMargins,
            pageNumbers: {
              start: 1,
              formatType: NumberFormat.LOWER_ROMAN,
            },
          },
        },
        footers: {
          default: createRomanFooter(),
        },
        children: section2Children,
      },
      {
        properties: {
          page: {
            size: a4PageSize,
            margin: pageMargins,
            pageNumbers: {
              start: 1,
              formatType: NumberFormat.DECIMAL,
            },
          },
        },
        footers: {
          default: createArabicFooter(),
        },
        children: section3Children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return Buffer.from(buffer);
}
