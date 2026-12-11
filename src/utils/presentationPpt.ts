import PptxGenJS from 'pptxgenjs';

const SLIDE_W = 13.333;
const SLIDE_H = 7.5;

const C = {
  navy: '1E3A8A',
  navyDark: '0F172A',
  navyDeep: '172554',
  blueAccent: '3B82F6',
  blueLightBg: 'EFF6FF',
  blueLightBorder: 'BFDBFE',
  bg: 'F8FAFC',
  white: 'FFFFFF',
  border: 'E2E8F0',
  slate800: '1E293B',
  slate700: '334155',
  slate600: '475569',
  slate500: '64748B',
  slate100: 'F1F5F9',
  emerald: '10B981',
  emeraldDark: '059669',
  emeraldBg: 'ECFDF5',
  emeraldBorder: 'A7F3D0',
  red: 'EF4444',
  redDark: 'DC2626',
  redBg: 'FEF2F2',
  redBorder: 'FECACA',
  amber: 'D97706',
  amberBg: 'FFFBEB',
  amberBorder: 'FDE68A',
};

const FONT_TR = 'Arial';
const LANG_TR = 'tr-TR';

function addSlideChrome(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  slideNum: number,
  totalSlides: number,
  sectionLabel: string,
  title: string
) {
  slide.background = { color: C.bg };

  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: SLIDE_W,
    h: 0.08,
    fill: { color: C.navy },
    line: { color: C.navy, width: 0 },
  });

  slide.addText(sectionLabel.toLocaleUpperCase('tr-TR'), {
    x: 0.65,
    y: 0.28,
    w: 11.8,
    h: 0.28,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 10.5,
    bold: true,
    color: C.navy,
    charSpacing: 1.0,
    margin: 0,
  });

  slide.addText(title, {
    x: 0.65,
    y: 0.56,
    w: 11.8,
    h: 0.48,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 22,
    bold: true,
    color: C.navyDark,
    margin: 0,
  });

  slide.addShape(pptx.ShapeType.line, {
    x: 0.65,
    y: 1.12,
    w: SLIDE_W - 1.3,
    h: 0,
    line: { color: C.border, width: 1 },
  });

  slide.addShape(pptx.ShapeType.line, {
    x: 0.65,
    y: SLIDE_H - 0.52,
    w: SLIDE_W - 1.3,
    h: 0,
    line: { color: C.border, width: 0.8 },
  });

  slide.addText(
    'Kişisel Finans ve Karar Destek Sistemi (KDS)  ·  Endüstri Mühendisliği Uygulama Dersi Projesi',
    {
      x: 0.65,
      y: SLIDE_H - 0.42,
      w: 9.5,
      h: 0.28,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 9.5,
      color: C.slate500,
      margin: 0,
    }
  );

  slide.addText(`Slayt ${slideNum} / ${totalSlides}`, {
    x: SLIDE_W - 2.25,
    y: SLIDE_H - 0.42,
    w: 1.6,
    h: 0.28,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 9.5,
    bold: true,
    color: C.slate600,
    align: 'right',
    margin: 0,
  });
}

function addCard(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  x: number,
  y: number,
  w: number,
  h: number,
  opts?: { fill?: string; border?: string; topStrip?: string }
) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h,
    rectRadius: 0.08,
    fill: { color: opts?.fill ?? C.white },
    line: { color: opts?.border ?? C.border, width: 1 },
  });

  if (opts?.topStrip) {
    slide.addShape(pptx.ShapeType.rect, {
      x: x + 0.08,
      y,
      w: w - 0.16,
      h: 0.06,
      fill: { color: opts.topStrip },
      line: { color: opts.topStrip, width: 0 },
    });
  }
}

function addBulletList(
  slide: PptxGenJS.Slide,
  items: Array<{ lead: string; text: string }>,
  x: number,
  y: number,
  w: number,
  h: number,
  fontSize = 11.5,
  paraSpaceAfter = 10
) {
  const paragraphs: PptxGenJS.TextProps[] = [];
  items.forEach((item, idx) => {
    const isLast = idx === items.length - 1;
    paragraphs.push(
      {
        text: `${item.lead}: `,
        options: {
          bold: true,
          color: C.navyDark,
          fontFace: FONT_TR,
          lang: LANG_TR,
          fontSize,
          bullet: { type: 'bullet', indent: 14 },
        },
      },
      {
        text: item.text,
        options: {
          bold: false,
          color: C.slate700,
          fontFace: FONT_TR,
          lang: LANG_TR,
          fontSize,
          breakLine: !isLast,
          paraSpaceAfter: isLast ? 0 : paraSpaceAfter,
        },
      }
    );
  });

  slide.addText(paragraphs, {
    x,
    y,
    w,
    h,
    valign: 'top',
    lineSpacingMultiple: 1.2,
    margin: 0,
    lang: LANG_TR,
  });
}

export async function generatePresentationPptBuffer(): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.theme = { headFontFace: FONT_TR, bodyFontFace: FONT_TR };
  pptx.author = 'Endüstri Mühendisliği Uygulama Dersi';
  pptx.company = 'Kişisel Finans ve Karar Destek Sistemi (KDS)';
  pptx.subject =
    'Pareto Analizi, Shewhart SPC Kontrol Grafiği, SMA-3 Tahminleme, Doğrusal Optimizasyon (LP) ve Gemini AI';
  pptx.title = 'Kişisel Finans ve Karar Destek Sistemi (KDS) - Proje Sunumu';

  const TOTAL_SLIDES = 11;

  // ===========================================================================
  // SLAYT 1: KAPAK
  // ===========================================================================
  const s1 = pptx.addSlide();
  s1.background = { color: C.navy };

  s1.addShape(pptx.ShapeType.rect, {
    x: 9.8,
    y: 0,
    w: 3.533,
    h: SLIDE_H,
    fill: { color: C.navyDeep },
    line: { color: C.navyDeep, width: 0 },
  });

  s1.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: SLIDE_H - 0.16,
    w: SLIDE_W,
    h: 0.16,
    fill: { color: C.emerald },
    line: { color: C.emerald, width: 0 },
  });

  s1.addText('ENDÜSTRİ MÜHENDİSLİĞİ UYGULAMA DERSİ PROJESİ', {
    x: 0.85,
    y: 1.05,
    w: 8.6,
    h: 0.35,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 12,
    bold: true,
    color: '93C5FD',
    charSpacing: 1.2,
    margin: 0,
  });

  s1.addText('Kişisel Finans ve\nKarar Destek Sistemi (KDS)', {
    x: 0.85,
    y: 1.55,
    w: 8.6,
    h: 1.75,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 38,
    bold: true,
    color: C.white,
    lineSpacingMultiple: 1.15,
    margin: 0,
  });

  s1.addText(
    'Pareto Analizi (80/20), Shewhart SPC Kontrol Grafiği, SMA-3 Zaman Serisi Tahminlemesi,\nDoğrusal Programlama (LP) ile Bütçe Optimizasyonu ve Yapay Zeka Bütçe Koçu',
    {
      x: 0.85,
      y: 3.45,
      w: 8.6,
      h: 0.9,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 14.5,
      color: 'DBEAFE',
      lineSpacingMultiple: 1.3,
      margin: 0,
    }
  );

  // Right-side summary metrics column on Cover (native subscript i)
  const coverMetrics: Array<{
    parts: PptxGenJS.TextProps[];
    lbl: string;
  }> = [
    {
      parts: [{ text: '144 İşlem', options: { bold: true, color: C.emerald } }],
      lbl: '6 Aylık Sentetik Veri Seti',
    },
    {
      parts: [{ text: '%23,4', options: { bold: true, color: C.emerald } }],
      lbl: 'Mevcut Ay Tasarruf Oranı',
    },
    {
      parts: [{ text: 'μ + 1,5·σ', options: { bold: true, color: C.emerald } }],
      lbl: 'Shewhart SPC Üst Sınırı',
    },
    {
      parts: [
        { text: 'min Z = Σ w', options: { bold: true, color: C.emerald } },
        { text: 'i', options: { bold: true, color: C.emerald, subscript: true } },
        { text: ' · x', options: { bold: true, color: C.emerald } },
        { text: 'i', options: { bold: true, color: C.emerald, subscript: true } },
      ],
      lbl: 'LP Fayda Kaybı Minimizasyonu',
    },
  ];
  coverMetrics.forEach((m, i) => {
    const my = 1.15 + i * 1.32;
    s1.addShape(pptx.ShapeType.roundRect, {
      x: 10.18,
      y: my,
      w: 2.75,
      h: 1.05,
      rectRadius: 0.08,
      fill: { color: C.navy },
      line: { color: C.blueAccent, width: 1 },
    });
    s1.addText(m.parts, {
      x: 10.35,
      y: my + 0.16,
      w: 2.4,
      h: 0.4,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 15,
      margin: 0,
    });
    s1.addText(m.lbl, {
      x: 10.35,
      y: my + 0.58,
      w: 2.4,
      h: 0.32,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 10.5,
      color: 'DBEAFE',
      margin: 0,
    });
  });

  const coverModules = [
    'Pareto (80/20)',
    'Shewhart SPC',
    'SMA-3 Tahmin',
    'LP Optimizasyon',
    'AI Bütçe Koçu',
  ];
  coverModules.forEach((lbl, idx) => {
    const bx = 0.85 + idx * 1.76;
    s1.addShape(pptx.ShapeType.roundRect, {
      x: bx,
      y: 5.0,
      w: 1.64,
      h: 0.56,
      rectRadius: 0.06,
      fill: { color: C.navyDeep },
      line: { color: C.blueAccent, width: 1 },
    });
    s1.addText(lbl, {
      x: bx + 0.06,
      y: 5.1,
      w: 1.52,
      h: 0.36,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 11,
      bold: true,
      color: C.white,
      align: 'center',
      valign: 'middle',
      margin: 0,
    });
  });

  s1.addText(
    'Web Tabanlı Karar Destek Uygulaması  ·  Türkçe PowerPoint Sunum Dosyası',
    {
      x: 0.85,
      y: 6.45,
      w: 8.5,
      h: 0.35,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 11.5,
      color: 'BFDBFE',
      margin: 0,
    }
  );
  s1.addNotes(
    'Açılış slaytı: Projenin temel amacı, bireysel bütçe yönetimini geleneksel gelir-gider takibinden çıkarıp Endüstri Mühendisliği yöntemleriyle karar destek sistemine dönüştürmektir.'
  );

  // ===========================================================================
  // SLAYT 2: PROBLEM TANIMI VE KDS YAKLAŞIMI
  // ===========================================================================
  const s2 = pptx.addSlide();
  addSlideChrome(
    pptx,
    s2,
    2,
    TOTAL_SLIDES,
    'Giriş ve Motivasyon',
    'Problem Tanımı ve Endüstri Mühendisliği KDS Yaklaşımı'
  );

  addCard(pptx, s2, 0.65, 1.38, 5.85, 4.15, {
    fill: C.white,
    border: C.border,
    topStrip: C.red,
  });
  s2.addText('Mevcut Bireysel Finans Uygulamalarındaki Eksiklikler', {
    x: 0.92,
    y: 1.62,
    w: 5.3,
    h: 0.38,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 14.5,
    bold: true,
    color: C.redDark,
    margin: 0,
  });
  addBulletList(
    s2,
    [
      {
        lead: 'Salt Betimleyici Yapı',
        text: 'Geleneksel uygulamalar yalnızca geçmiş gelir ve gider kayıtlarını listeler; karar desteği üretmez.',
      },
      {
        lead: 'Erken Uyarı Eksikliği',
        text: 'Tarihsel harcama değişkenliğine dayalı istatistiksel sapma ve kontrol dışı süreç sinyali verilmez.',
      },
      {
        lead: 'Sezgisel Bütçe Kesintisi',
        text: 'Tasarruf hedefi belirlendiğinde hangi kalemden ne kadar kısılacağı matematiksel optimizasyonla hesaplanmaz.',
      },
      {
        lead: 'Öngörü Yetersizliği',
        text: 'Gelecek ayın nakit gereksinimi zaman serisi tahminleme yöntemleriyle projekte edilmez.',
      },
    ],
    0.92,
    2.12,
    5.3,
    3.2,
    11.5,
    12
  );

  addCard(pptx, s2, 6.83, 1.38, 5.85, 4.15, {
    fill: C.blueLightBg,
    border: C.blueLightBorder,
    topStrip: C.navy,
  });
  s2.addText('KDS Çözümü: 4 Aşamalı Analitik Mimari', {
    x: 7.1,
    y: 1.62,
    w: 5.3,
    h: 0.38,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 14.5,
    bold: true,
    color: C.navy,
    margin: 0,
  });
  addBulletList(
    s2,
    [
      {
        lead: 'Maliyet Odağı (Pareto 80/20)',
        text: 'Toplam harcamanın %80’ini oluşturan hayati azınlık (A Grubu) kategorilerini otomatik ayrıştırır.',
      },
      {
        lead: 'Süreç Kontrolü (Shewhart SPC)',
        text: 'Geçmiş μ ve σ değerleriyle merkez çizgisi, üst ve alt kontrol sınırlarını çizerek özel nedenli sapmaları yakalar.',
      },
      {
        lead: 'Talep Tahminleme (SMA-3)',
        text: 'Son 3 aylık hareketli ortalama ile gelecek ay toplam giderini tahmin ederek erken planlama sağlar.',
      },
      {
        lead: 'Optimizasyon (LP) ve Yapay Zeka',
        text: 'Fayda kaybını en aza indiren kesinti planı üretir; yapay zeka koçuyla 3 adımlı uygulanabilir tavsiye sunar.',
      },
    ],
    7.1,
    2.12,
    5.3,
    3.2,
    11.5,
    12
  );

  const stages = [
    { num: '1', name: 'Betimleyici Analitik', tool: 'Pareto (80/20)', color: C.navy },
    { num: '2', name: 'Tanısal Analitik', tool: 'Shewhart SPC', color: C.redDark },
    { num: '3', name: 'Öngörücü Analitik', tool: 'SMA-3 Zaman Serisi', color: C.amber },
    { num: '4', name: 'Kuralcı Analitik', tool: 'LP Modeli ve Yapay Zeka', color: C.emeraldDark },
  ];
  stages.forEach((st, idx) => {
    const sx = 0.65 + idx * 3.06;
    addCard(pptx, s2, sx, 5.75, 2.86, 1.0, { fill: C.white, border: C.border });
    s2.addShape(pptx.ShapeType.roundRect, {
      x: sx + 0.16,
      y: 5.95,
      w: 0.44,
      h: 0.56,
      rectRadius: 0.06,
      fill: { color: st.color },
      line: { color: st.color, width: 0 },
    });
    s2.addText(st.num, {
      x: sx + 0.16,
      y: 5.95,
      w: 0.44,
      h: 0.56,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 15,
      bold: true,
      color: C.white,
      align: 'center',
      valign: 'middle',
      margin: 0,
    });
    s2.addText(st.name, {
      x: sx + 0.72,
      y: 5.93,
      w: 2.0,
      h: 0.28,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 11.5,
      bold: true,
      color: C.navyDark,
      margin: 0,
    });
    s2.addText(st.tool, {
      x: sx + 0.72,
      y: 6.23,
      w: 2.0,
      h: 0.28,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 10.5,
      color: C.slate600,
      margin: 0,
    });
  });
  s2.addNotes(
    'Analitik olgunluk merdiveni: Ne oldu (Pareto), neden sapma oluştu (SPC), gelecek ay ne olacak (SMA-3) ve en iyi eylem planı nedir (LP ve Yapay Zeka) sorularının tamamı yanıtlanır.'
  );

  // ===========================================================================
  // SLAYT 3: SİSTEM MİMARİSİ, SENTETİK VERİ SETİ VE ERGONOMİ
  // ===========================================================================
  const s3 = pptx.addSlide();
  addSlideChrome(
    pptx,
    s3,
    3,
    TOTAL_SLIDES,
    'Teknik Altyapı ve Veri Tasarımı',
    'Sistem Mimarisi, Sentetik Veri Seti ve Kullanıcı Ergonomisi'
  );

  const archLayers = [
    {
      title: '1. İstemci Katmanı (Kullanıcı Arayüzü)',
      color: C.navy,
      body: 'React 19, TypeScript, Tailwind CSS ve Recharts ile geliştirilmiş duyarlı Türkçe arayüz. Sol panelden anlık veri girişi tüm 5 analiz sekmesini eşanlı günceller.',
    },
    {
      title: '2. Endüstri Mühendisliği Analitik Motoru',
      color: C.emeraldDark,
      body: 'Tarayıcıda sıfır gecikmeyle çalışan Pareto 80/20, Shewhart SPC (CL, UCL, LCL), SMA-3 Tahminleme ve Sınırlı Sürekli Sırt Çantası LP çözücüsü.',
    },
    {
      title: '3. Sunucu ve Raporlama Katmanı',
      color: C.slate800,
      body: 'Express.js sunucusu üzerinden güvenli Gemini AI bütçe koçluğu (/api/budget-coach) ve tek tıkla Türkçe PDF ile PowerPoint sunum çıktısı üretimi.',
    },
  ];
  archLayers.forEach((layer, idx) => {
    const lx = 0.65 + idx * 4.08;
    addCard(pptx, s3, lx, 1.38, 3.86, 1.85, {
      fill: C.white,
      border: C.border,
      topStrip: layer.color,
    });
    s3.addText(layer.title, {
      x: lx + 0.22,
      y: 1.58,
      w: 3.42,
      h: 0.35,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 13,
      bold: true,
      color: layer.color,
      margin: 0,
    });
    s3.addText(layer.body, {
      x: lx + 0.22,
      y: 1.98,
      w: 3.42,
      h: 1.1,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 11,
      color: C.slate700,
      lineSpacingMultiple: 1.25,
      margin: 0,
    });
  });

  addCard(pptx, s3, 0.65, 3.48, 5.85, 3.28, { fill: C.white, border: C.border });
  s3.addText('Ön Yüklü 6 Aylık Sentetik Veri Seti (Temel Senaryo)', {
    x: 0.9,
    y: 3.68,
    w: 5.35,
    h: 0.34,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 13.5,
    bold: true,
    color: C.navyDark,
    margin: 0,
  });
  addBulletList(
    s3,
    [
      {
        lead: 'Kapsam ve Kalıcılık',
        text: 'Son 6 aya yayılan 144 adet deterministik işlem (aylık 24 kayıt) tarayıcı yerel belleğinde kalıcı olarak saklanır.',
      },
      {
        lead: 'Gelir ve Sabit Giderler',
        text: 'Aylık düzenli 35.000 ₺ Maaş/Burs geliri ile ortalama ~14.500 ₺ Kira ve Faturalar gideri tanımlıdır.',
      },
      {
        lead: '7 Gider Kategorisi',
        text: 'Kira ve Faturalar, Market ve Gıda, Dışarıda Yeme, Ulaşım ve Yakıt, Eğlence ve Sosyal, Giyim ve Kişisel, Eğitim ve Kitap.',
      },
      {
        lead: 'Temiz Başlangıç Dengesi',
        text: 'Açılışta tüm kategoriler istatistiksel kontrol sınırları içindedir; canlı anomali testleri yeni işlem eklenerek gözlemlenir.',
      },
    ],
    0.9,
    4.12,
    5.35,
    2.5,
    11,
    9
  );

  addCard(pptx, s3, 6.83, 3.48, 5.85, 3.28, {
    fill: C.emeraldBg,
    border: C.emeraldBorder,
  });
  s3.addText('Ergonomi, Tarih Standardı ve Veri Güvenliği', {
    x: 7.08,
    y: 3.68,
    w: 5.35,
    h: 0.34,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 13.5,
    bold: true,
    color: C.emeraldDark,
    margin: 0,
  });
  addBulletList(
    s3,
    [
      {
        lead: 'Türkiye Tarih Standardı (GG/AA/YYYY)',
        text: 'Hızlı İşlem Ekleme, Veri Tablosu, satır içi düzenleme ve arama alanlarında entegre takvim destekli GG/AA/YYYY formatı.',
      },
      {
        lead: 'Satır İçi Kayıt Düzenleme',
        text: 'Hatalı girilen kayıtlar silinmeden doğrudan tablo satırı içinden tarih, tür, kategori, açıklama ve tutar bazında güncellenir.',
      },
      {
        lead: 'Akıllı Kategori Filtreleme',
        text: 'Veri Tablosunda "Sadece Gelirler" seçildiğinde kategori filtresi yalnızca "Maaş/Burs" alanını bırakacak şekilde sadeleşir.',
      },
      {
        lead: 'Test Verisine Dönüş',
        text: 'Üst menüdeki "Test Verisine Dön" butonu ile eklenen tüm test kayıtları temizlenip başlangıç verisine tek tıkla dönülür.',
      },
    ],
    7.08,
    4.12,
    5.35,
    2.5,
    11,
    9
  );
  s3.addNotes(
    'Slayt 3: Teknik mimari istemci tarafında anlık tepki, sunucu tarafında güvenli yapay zeka çağrısı ve Türkçe PDF/PowerPoint raporlama sunar.'
  );

  // ===========================================================================
  // SLAYT 4: YÖNETİCİ ÖZETİ & PARETO ANALİZİ (80/20) [NATIVE BAR CHART]
  // ===========================================================================
  const s4 = pptx.addSlide();
  addSlideChrome(
    pptx,
    s4,
    4,
    TOTAL_SLIDES,
    'Modül 1 · Betimleyici Analitik',
    'Yönetici Özeti ve Pareto Analizi (80/20 Kuralı)'
  );

  const kpiCards = [
    { label: 'Toplam Gelir (Mevcut Ay)', val: '35.000 ₺', color: C.navyDark },
    { label: 'Toplam Gider (Mevcut Ay)', val: '26.800 ₺', color: C.navyDark },
    { label: 'Net Bakiye ve Tasarruf', val: '8.200 ₺ (%23,4)', color: C.emeraldDark },
    { label: 'Günlük Ort. Harcama', val: '893 ₺ / gün', color: C.navy },
  ];
  kpiCards.forEach((k, idx) => {
    const kx = 0.65 + idx * 3.06;
    addCard(pptx, s4, kx, 1.32, 2.86, 0.96, { fill: C.white, border: C.border });
    s4.addText(k.label, {
      x: kx + 0.18,
      y: 1.44,
      w: 2.5,
      h: 0.28,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 10.5,
      color: C.slate500,
      margin: 0,
    });
    s4.addText(k.val, {
      x: kx + 0.18,
      y: 1.76,
      w: 2.5,
      h: 0.4,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 17,
      bold: true,
      color: k.color,
      margin: 0,
    });
  });

  addCard(pptx, s4, 0.65, 2.46, 6.25, 4.3, { fill: C.white, border: C.border });
  s4.addText('Mevcut Ay Gider Kategorileri Dağılımı (₺)', {
    x: 0.88,
    y: 2.6,
    w: 5.8,
    h: 0.32,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 13.5,
    bold: true,
    color: C.navyDark,
    margin: 0,
  });

  s4.addChart(
    pptx.ChartType.bar,
    [
      {
        name: 'Aylık Harcama (₺)',
        labels: [
          'Kira/Fatura',
          'Market',
          'Dış. Yeme',
          'Eğlence',
          'Ulaşım',
          'Giyim',
          'Eğitim',
        ],
        values: [14550, 4400, 1900, 1800, 1750, 1600, 800],
      },
    ],
    {
      x: 0.8,
      y: 2.98,
      w: 5.95,
      h: 3.65,
      lang: LANG_TR,
      barDir: 'col',
      barGrouping: 'clustered',
      chartColors: [C.navy],
      showLegend: false,
      showValue: true,
      dataLabelFontFace: FONT_TR,
      dataLabelFontSize: 9,
      dataLabelColor: C.navyDark,
      catAxisLabelFontFace: FONT_TR,
      catAxisLabelFontSize: 9.5,
      catAxisLabelColor: C.slate700,
      valAxisLabelFontFace: FONT_TR,
      valAxisLabelFontSize: 9,
      valAxisLabelColor: C.slate500,
      valAxisMinVal: 0,
      valAxisMaxVal: 16500,
      valGridLine: { color: C.border, style: 'dash', size: 0.5 },
      catGridLine: { style: 'none' },
    }
  );

  addCard(pptx, s4, 7.12, 2.46, 5.56, 4.3, {
    fill: C.blueLightBg,
    border: C.blueLightBorder,
  });
  s4.addText('Pareto (ABC) Kümülatif Pay Tablosu', {
    x: 7.36,
    y: 2.6,
    w: 5.08,
    h: 0.34,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 13.5,
    bold: true,
    color: C.navy,
    margin: 0,
  });

  const paretoTableRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Kategori', options: { bold: true, fill: { color: C.navy }, color: C.white, lang: LANG_TR } },
      { text: 'Tutar', options: { bold: true, fill: { color: C.navy }, color: C.white, align: 'right', lang: LANG_TR } },
      { text: 'Pay', options: { bold: true, fill: { color: C.navy }, color: C.white, align: 'right', lang: LANG_TR } },
      { text: 'Küm. %', options: { bold: true, fill: { color: C.navy }, color: C.white, align: 'right', lang: LANG_TR } },
    ],
    ['1. Kira ve Faturalar', '14.550 ₺', '%54,3', '%54,3'],
    ['2. Market ve Gıda', '4.400 ₺', '%16,4', '%70,7'],
    ['3. Dışarıda Yeme', '1.900 ₺', '%7,1', '%77,8'],
    ['4. Eğlence ve Sosyal', '1.800 ₺', '%6,7', '%84,5'],
    ['5. Ulaşım ve Yakıt', '1.750 ₺', '%6,5', '%91,0'],
    ['6. Giyim ve Kişisel', '1.600 ₺', '%6,0', '%97,0'],
    ['7. Eğitim ve Kitap', '800 ₺', '%3,0', '%100,0'],
  ].map((row, rIdx) => {
    if (rIdx === 0) return row as PptxGenJS.TableRow;
    const isVital = rIdx <= 3;
    const bg = isVital ? C.white : 'F1F5F9';
    return [
      { text: row[0] as string, options: { fill: { color: bg }, bold: isVital, color: C.navyDark, fontFace: FONT_TR, lang: LANG_TR } },
      { text: row[1] as string, options: { fill: { color: bg }, fontFace: FONT_TR, lang: LANG_TR, align: 'right', color: C.slate700 } },
      { text: row[2] as string, options: { fill: { color: bg }, fontFace: FONT_TR, lang: LANG_TR, align: 'right', color: C.slate700 } },
      { text: row[3] as string, options: { fill: { color: bg }, fontFace: FONT_TR, lang: LANG_TR, bold: isVital, align: 'right', color: isVital ? C.navy : C.slate600 } },
    ];
  });

  s4.addTable(paretoTableRows, {
    x: 7.36,
    y: 3.04,
    w: 5.08,
    colW: [2.22, 1.06, 0.85, 0.95],
    rowH: 0.34,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 10,
    border: { type: 'solid', color: C.blueLightBorder, pt: 0.75 },
    valign: 'middle',
  });

  addCard(pptx, s4, 7.36, 5.92, 5.08, 0.66, {
    fill: C.white,
    border: C.emeraldBorder,
  });
  s4.addText(
    'Mühendislik İçgörüsü: İlk 3 kategori toplam giderin %77,8’ini, Eğlence ile ilk 4 kategori ise %84,5’ini oluşturmaktadır.',
    {
      x: 7.52,
      y: 5.98,
      w: 4.76,
      h: 0.54,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 10.5,
      bold: true,
      color: C.navyDark,
      valign: 'middle',
      margin: 0,
    }
  );
  s4.addNotes(
    'Slayt 4: Mevcut ayda 35.000 TL gelire karşılık 26.800 TL gider ve %23,4 (8.200 TL) tasarruf oranı elde edilmektedir.'
  );

  // ===========================================================================
  // SLAYT 5: SHEWHART SPC KONTROL GRAFİĞİ VE ANOMALİ TESPİTİ [NATIVE CHART]
  // ===========================================================================
  const s5 = pptx.addSlide();
  addSlideChrome(
    pptx,
    s5,
    5,
    TOTAL_SLIDES,
    'Modül 2 · Tanısal Analitik',
    'Shewhart SPC Kontrol Grafiği ile Harcama Anomali Tespiti'
  );

  addCard(pptx, s5, 0.65, 1.38, 4.75, 2.55, { fill: C.white, border: C.border });
  s5.addText('Matematiksel Kontrol Limitleri (SPC)', {
    x: 0.88,
    y: 1.54,
    w: 4.3,
    h: 0.32,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 13.5,
    bold: true,
    color: C.navy,
    margin: 0,
  });

  s5.addShape(pptx.ShapeType.roundRect, {
    x: 0.88,
    y: 1.94,
    w: 4.3,
    h: 0.88,
    rectRadius: 0.06,
    fill: { color: C.slate100 },
    line: { color: C.border, width: 1 },
  });
  s5.addText('CL = μ      |      UCL = μ + 1,5·σ\nLCL = mak(0 , μ - 1,5·σ)', {
    x: 0.96,
    y: 2.02,
    w: 4.14,
    h: 0.72,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 12,
    bold: true,
    color: C.navyDark,
    align: 'center',
    valign: 'middle',
    margin: 0,
  });

  s5.addText(
    'Her gider kategorisi için geçmiş 5 ayın ortalaması (μ) ve örneklem standart sapması (σ) hesaplanır. Mevcut ay harcaması UCL sınırını aştığında özel nedenli sapma uyarısı üretilir.',
    {
      x: 0.88,
      y: 2.94,
      w: 4.3,
      h: 0.85,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 10.5,
      color: C.slate700,
      lineSpacingMultiple: 1.25,
      margin: 0,
    }
  );

  addCard(pptx, s5, 0.65, 4.12, 4.75, 2.64, {
    fill: C.emeraldBg,
    border: C.emeraldBorder,
  });
  s5.addText('Neden k = 1,5σ ve Etkileşimli Kontrol Grafiği?', {
    x: 0.88,
    y: 4.28,
    w: 4.3,
    h: 0.34,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 13,
    bold: true,
    color: C.emeraldDark,
    margin: 0,
  });
  addBulletList(
    s5,
    [
      {
        lead: 'Erken Uyarı Duyarlılığı',
        text: 'Kişisel bütçede aylık örneklem sayısı az olduğu için 3σ yerine 1,5σ seçilerek bütçe açığı büyümeden erken uyarı sağlanır.',
      },
      {
        lead: 'Etkileşimli Kategori Seçimi',
        text: 'Kullanıcı tablodaki herhangi bir satıra tıklayarak o kategorinin 6 aylık Shewhart SPC eğrisini anlık inceleyebilir.',
      },
      {
        lead: 'Canlı Süreç Durumu',
        text: 'Başlangıç setinde tüm kategoriler kontrol altındadır; ekstra yüksek harcama eklendiğinde kırmızı UCL ihlal sinyali üretilir.',
      },
    ],
    0.88,
    4.68,
    4.3,
    1.95,
    10.5,
    7
  );

  addCard(pptx, s5, 5.62, 1.38, 7.06, 5.38, { fill: C.white, border: C.border });
  s5.addText('Shewhart SPC Kontrol Grafiği Örneği: Dışarıda Yeme (6 Ay)', {
    x: 5.86,
    y: 1.54,
    w: 6.58,
    h: 0.34,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 13.5,
    bold: true,
    color: C.navyDark,
    margin: 0,
  });
  s5.addText(
    'μ = 2.000,00 ₺   ·   σ = 145,77 ₺   ·   UCL = 2.218,66 ₺   ·   LCL = 1.781,34 ₺   ·   Durum: Kontrol Altında',
    {
      x: 5.86,
      y: 1.88,
      w: 6.58,
      h: 0.26,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 9.5,
      bold: true,
      color: C.emeraldDark,
      margin: 0,
    }
  );

  const spcMonths = ['Ay-5', 'Ay-4', 'Ay-3', 'Ay-2', 'Ay-1', 'Mevcut Ay'];
  s5.addChart(
    pptx.ChartType.line,
    [
      {
        name: 'Gerçekleşen (₺)',
        labels: spcMonths,
        values: [1850, 2100, 1950, 2200, 1900, 1900],
      },
      {
        name: 'UCL (μ + 1,5σ)',
        labels: spcMonths,
        values: [2219, 2219, 2219, 2219, 2219, 2219],
      },
      {
        name: 'Merkez (CL = μ)',
        labels: spcMonths,
        values: [2000, 2000, 2000, 2000, 2000, 2000],
      },
      {
        name: 'LCL (μ - 1,5σ)',
        labels: spcMonths,
        values: [1781, 1781, 1781, 1781, 1781, 1781],
      },
    ],
    {
      x: 5.8,
      y: 2.24,
      w: 6.7,
      h: 3.55,
      lang: LANG_TR,
      chartColors: [C.navy, C.red, C.slate500, C.emerald],
      lineSize: 2.5,
      lineDataSymbol: 'circle',
      lineDataSymbolSize: 6,
      showLegend: true,
      legendPos: 'b',
      legendFontFace: FONT_TR,
      legendFontSize: 9.5,
      valAxisMinVal: 1500,
      valAxisMaxVal: 2400,
      valAxisMajorUnit: 150,
      catAxisLabelFontFace: FONT_TR,
      catAxisLabelFontSize: 10,
      valAxisLabelFontFace: FONT_TR,
      valAxisLabelFontSize: 9,
      valGridLine: { color: C.border, style: 'dash', size: 0.5 },
    }
  );

  addCard(pptx, s5, 5.86, 5.9, 6.58, 0.7, {
    fill: C.redBg,
    border: C.redBorder,
  });
  s5.addText(
    'Anomali Tetikleme Kuralı: Mevcut ayda Dışarıda Yeme harcaması 2.218,66 ₺ (UCL) sınırını aştığında kırmızı "Kontrol Dışı Sinyal" kartı ve kırmızı grafik noktası otomatik yanar.',
    {
      x: 6.02,
      y: 5.96,
      w: 6.26,
      h: 0.58,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 10,
      bold: true,
      color: C.redDark,
      valign: 'middle',
      margin: 0,
    }
  );
  s5.addNotes(
    'Slayt 5: Shewhart SPC kontrol grafiği sayesinde kullanıcı tüm kategorilerin 6 aylık süreç kararlılığını CL, UCL ve LCL bantları içinde izleyebilir.'
  );

  // ===========================================================================
  // SLAYT 6: 3 AYLIK HAREKETLİ ORTALAMA (SMA-3) TAHMİNLEME [NATIVE CHART]
  // ===========================================================================
  const s6 = pptx.addSlide();
  addSlideChrome(
    pptx,
    s6,
    6,
    TOTAL_SLIDES,
    'Modül 2 (Devam) · Öngörücü Analitik',
    '3 Aylık Basit Hareketli Ortalama (SMA-3) ile Gider Tahminleme'
  );

  addCard(pptx, s6, 0.65, 1.32, 12.03, 0.96, { fill: C.white, border: C.border });
  s6.addShape(pptx.ShapeType.roundRect, {
    x: 0.85,
    y: 1.48,
    w: 4.5,
    h: 0.64,
    rectRadius: 0.06,
    fill: { color: C.slate100 },
    line: { color: C.border, width: 1 },
  });
  s6.addText('F(t+1) = [ G(t) + G(t-1) + G(t-2) ] / 3', {
    x: 0.9,
    y: 1.54,
    w: 4.4,
    h: 0.52,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 12.5,
    bold: true,
    color: C.navyDark,
    align: 'center',
    valign: 'middle',
    margin: 0,
  });
  s6.addText(
    'Son 6 aylık toplam gider serisi üzerinden son 3 ayın eşit ağırlıklı hareketli ortalaması alınarak gelecek ay beklenen harcama seviyesi tahmin edilir. Dalgalanmaları yumuşatarak bütçe planlamasına girdi sağlar.',
    {
      x: 5.58,
      y: 1.46,
      w: 6.9,
      h: 0.68,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 11,
      color: C.slate700,
      valign: 'middle',
      lineSpacingMultiple: 1.2,
      margin: 0,
    }
  );

  addCard(pptx, s6, 0.65, 2.46, 6.45, 4.3, { fill: C.white, border: C.border });
  s6.addText('6 Aylık Gider Seyri ve Gelecek Ay SMA-3 Projeksiyonu', {
    x: 0.88,
    y: 2.6,
    w: 6.0,
    h: 0.34,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 13.5,
    bold: true,
    color: C.navyDark,
    margin: 0,
  });

  s6.addChart(
    pptx.ChartType.line,
    [
      {
        name: 'Gerçekleşen Gider (₺)',
        labels: ['Ay-5', 'Ay-4', 'Ay-3', 'Ay-2', 'Ay-1', 'Mevcut', 'Tahmin'],
        values: [26210, 27100, 26820, 27420, 26900, 26800, null],
      },
      {
        name: 'SMA-3 Eğrisi ve Tahmin (₺)',
        labels: ['Ay-5', 'Ay-4', 'Ay-3', 'Ay-2', 'Ay-1', 'Mevcut', 'Tahmin'],
        values: [null, null, 26710, 27113, 27047, 27040, 27040],
      },
    ],
    {
      x: 0.8,
      y: 2.98,
      w: 6.15,
      h: 3.65,
      lang: LANG_TR,
      chartColors: [C.navy, C.emerald],
      lineSize: 2.75,
      lineDataSymbol: 'circle',
      lineDataSymbolSize: 7,
      showLegend: true,
      legendPos: 'b',
      legendFontFace: FONT_TR,
      legendFontSize: 10,
      valAxisMinVal: 25500,
      valAxisMaxVal: 28000,
      valAxisMajorUnit: 500,
      catAxisLabelFontFace: FONT_TR,
      catAxisLabelFontSize: 9.5,
      valAxisLabelFontFace: FONT_TR,
      valAxisLabelFontSize: 9,
      valGridLine: { color: C.border, style: 'dash', size: 0.5 },
    }
  );

  addCard(pptx, s6, 7.32, 2.46, 5.36, 4.3, { fill: C.white, border: C.border });
  s6.addText('Dönemsel SMA-3 Hesaplama Tablosu', {
    x: 7.56,
    y: 2.6,
    w: 4.88,
    h: 0.34,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 13.5,
    bold: true,
    color: C.navyDark,
    margin: 0,
  });

  const smaRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Dönem', options: { bold: true, fill: { color: C.navy }, color: C.white, lang: LANG_TR } },
      { text: 'Gerçekleşen', options: { bold: true, fill: { color: C.navy }, color: C.white, align: 'right', lang: LANG_TR } },
      { text: 'SMA-3', options: { bold: true, fill: { color: C.navy }, color: C.white, align: 'right', lang: LANG_TR } },
      { text: 'Durum', options: { bold: true, fill: { color: C.navy }, color: C.white, lang: LANG_TR } },
    ],
    ['Ay - 5', '26.210 ₺', '—', 'Tarihsel'],
    ['Ay - 4', '27.100 ₺', '—', 'Tarihsel'],
    ['Ay - 3', '26.820 ₺', '26.710 ₺', 'Başlangıç'],
    ['Ay - 2', '27.420 ₺', '27.113 ₺', 'Dengeli'],
    ['Ay - 1', '26.900 ₺', '27.047 ₺', 'Dengeli'],
    ['Mevcut Ay', '26.800 ₺', '27.040 ₺', 'Dengeli'],
    ['Gelecek Ay', '—', '27.040 ₺', 'Tahmin (+%0,9)'],
  ].map((row, rIdx) => {
    if (rIdx === 0) return row as PptxGenJS.TableRow;
    const isForecast = rIdx === 7;
    const bg = isForecast ? C.emeraldBg : rIdx % 2 === 0 ? C.slate100 : C.white;
    return [
      { text: row[0] as string, options: { fill: { color: bg }, bold: isForecast, color: isForecast ? C.emeraldDark : C.navyDark, fontFace: FONT_TR, lang: LANG_TR } },
      { text: row[1] as string, options: { fill: { color: bg }, fontFace: FONT_TR, lang: LANG_TR, align: 'right', color: C.slate700 } },
      { text: row[2] as string, options: { fill: { color: bg }, fontFace: FONT_TR, lang: LANG_TR, bold: isForecast, align: 'right', color: isForecast ? C.emeraldDark : C.navy } },
      { text: row[3] as string, options: { fill: { color: bg }, fontFace: FONT_TR, lang: LANG_TR, bold: isForecast, color: isForecast ? C.emeraldDark : C.slate600 } },
    ];
  });

  s6.addTable(smaRows, {
    x: 7.56,
    y: 3.04,
    w: 4.88,
    colW: [1.22, 1.18, 1.14, 1.34],
    rowH: 0.36,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 10,
    border: { type: 'solid', color: C.border, pt: 0.75 },
    valign: 'middle',
  });

  addCard(pptx, s6, 7.56, 6.02, 4.88, 0.56, {
    fill: C.blueLightBg,
    border: C.blueLightBorder,
  });
  s6.addText(
    'Öngörü Özeti: Gelecek ay beklenen gider 27.040 ₺ (mevcut aya göre +%0,9 artış).',
    {
      x: 7.7,
      y: 6.06,
      w: 4.6,
      h: 0.48,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 10.5,
      bold: true,
      color: C.navy,
      valign: 'middle',
      margin: 0,
    }
  );
  s6.addNotes(
    'Slayt 6: SMA-3 modeli son 3 ay (27.420, 26.900 ve 26.800 TL) üzerinden gelecek ay toplam giderini 27.040 TL olarak öngörür.'
  );

  // ===========================================================================
  // SLAYT 7: OPTİMAL BÜTÇE PLANLAYICI (DOĞRUSAL PROGRAMLAMA - LP)
  // ===========================================================================
  const s7 = pptx.addSlide();
  addSlideChrome(
    pptx,
    s7,
    7,
    TOTAL_SLIDES,
    'Modül 3 · Yöneylem Araştırması (Kuralcı Analitik)',
    'Optimal Bütçe Planlayıcı (Doğrusal Programlama / LP)'
  );

  addCard(pptx, s7, 0.65, 1.38, 4.85, 5.38, { fill: C.white, border: C.border });
  s7.addText('Doğrusal Optimizasyon Modeli', {
    x: 0.88,
    y: 1.56,
    w: 4.4,
    h: 0.34,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 14,
    bold: true,
    color: C.navy,
    margin: 0,
  });

  s7.addShape(pptx.ShapeType.roundRect, {
    x: 0.88,
    y: 2.0,
    w: 4.4,
    h: 1.55,
    rectRadius: 0.06,
    fill: { color: C.slate100 },
    line: { color: C.border, width: 1 },
  });

  // Mathematical formulation using native PowerPoint subscript for 'i'
  const lpFormulaParts: PptxGenJS.TextProps[] = [
    { text: 'Karar Değişkeni:  x', options: { bold: true, color: C.navyDark } },
    { text: 'i', options: { bold: true, color: C.navyDark, subscript: true } },
    { text: ' ≥ 0  (Kategori kesintisi ₺)', options: { bold: true, color: C.navyDark, breakLine: true } },

    { text: 'Amaç Fonksiyonu:  min Z = Σ w', options: { bold: true, color: C.navyDark } },
    { text: 'i', options: { bold: true, color: C.navyDark, subscript: true } },
    { text: ' · x', options: { bold: true, color: C.navyDark } },
    { text: 'i', options: { bold: true, color: C.navyDark, subscript: true } },
    { text: '  (Fayda Kaybı)', options: { bold: true, color: C.navyDark, breakLine: true } },

    { text: 'Bütçe Kısıtı:  Σ (C', options: { bold: true, color: C.navyDark } },
    { text: 'i', options: { bold: true, color: C.navyDark, subscript: true } },
    { text: ' - x', options: { bold: true, color: C.navyDark } },
    { text: 'i', options: { bold: true, color: C.navyDark, subscript: true } },
    { text: ') ≤ Gelir - Hedef Tasarruf', options: { bold: true, color: C.navyDark, breakLine: true } },

    { text: 'Esneklik Sınırı:  0 ≤ x', options: { bold: true, color: C.navyDark } },
    { text: 'i', options: { bold: true, color: C.navyDark, subscript: true } },
    { text: ' ≤ α', options: { bold: true, color: C.navyDark } },
    { text: 'i', options: { bold: true, color: C.navyDark, subscript: true } },
    { text: ' · C', options: { bold: true, color: C.navyDark } },
    { text: 'i', options: { bold: true, color: C.navyDark, subscript: true } },
  ];

  s7.addText(lpFormulaParts, {
    x: 1.0,
    y: 2.08,
    w: 4.16,
    h: 1.4,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 10.5,
    lineSpacingMultiple: 1.38,
    valign: 'middle',
    margin: 0,
  });

  addBulletList(
    s7,
    [
      {
        lead: 'Genel En İyi (Global Optimum) Garantisi',
        text: 'Sınırlı Sürekli Sırt Çantası yapısı gereği fayda ağırlığı en düşük kategoriden başlayarak kesinti yapmak kesin optimum sonucu verir.',
      },
      {
        lead: 'Zorunlu Kalem Koruması',
        text: 'Kira ve Faturalar (w=100, %0) sıfır kesintiyle korunurken; Giyim (w=15, %80) ve Eğlence (w=25, %70) ilk optimize edilen alanlardır.',
      },
      {
        lead: 'Uygulanabilirlik Kontrolü',
        text: 'Mevcut veride maksimum kesinti kapasitesi 4.902,50 ₺ (maksimum tasarruf 13.102,50 ₺)’dir. Üstü hedeflerde "Uygulanamaz" uyarısı verilir.',
      },
    ],
    0.88,
    3.76,
    4.4,
    2.8,
    11,
    10
  );

  addCard(pptx, s7, 5.72, 1.38, 6.96, 5.38, { fill: C.white, border: C.border });
  s7.addText(
    'Örnek LP Çözümü: Hedef Tasarruf = 10.000 ₺ (Gerekli Kesinti: 1.800 ₺)',
    {
      x: 5.96,
      y: 1.56,
      w: 6.48,
      h: 0.34,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 13.5,
      bold: true,
      color: C.navyDark,
      margin: 0,
    }
  );
  s7.addText(
    'Mevcut Tasarruf: 8.200 ₺  →  Ek 1.800 ₺ kesinti ile toplam gider 26.800 ₺’den 25.000 ₺’ye düşürülür.',
    {
      x: 5.96,
      y: 1.9,
      w: 6.48,
      h: 0.26,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 10.5,
      color: C.slate600,
      margin: 0,
    }
  );

  const lpTableRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Kategori', options: { bold: true, fill: { color: C.navy }, color: C.white, lang: LANG_TR } },
      { text: 'Ağırlık', options: { bold: true, fill: { color: C.navy }, color: C.white, align: 'right', lang: LANG_TR } },
      { text: 'Maks. Oran', options: { bold: true, fill: { color: C.navy }, color: C.white, align: 'right', lang: LANG_TR } },
      { text: 'Mevcut', options: { bold: true, fill: { color: C.navy }, color: C.white, align: 'right', lang: LANG_TR } },
      { text: 'Yeni Limit', options: { bold: true, fill: { color: C.navy }, color: C.white, align: 'right', lang: LANG_TR } },
      { text: 'Kesinti', options: { bold: true, fill: { color: C.navy }, color: C.white, align: 'right', lang: LANG_TR } },
    ],
    ['Kira ve Faturalar', '100', '%0', '14.550 ₺', '14.550 ₺', '0 ₺'],
    ['Eğitim ve Kitap', '85', '%10', '800 ₺', '800 ₺', '0 ₺'],
    ['Ulaşım ve Yakıt', '75', '%15', '1.750 ₺', '1.750 ₺', '0 ₺'],
    ['Market ve Gıda', '65', '%20', '4.400 ₺', '4.400 ₺', '0 ₺'],
    ['Dışarıda Yeme', '35', '%60', '1.900 ₺', '1.900 ₺', '0 ₺'],
    ['Eğlence ve Sosyal', '25', '%70', '1.800 ₺', '1.280 ₺', '-520 ₺'],
    ['Giyim ve Kişisel', '15', '%80', '1.600 ₺', '320 ₺', '-1.280 ₺'],
    ['TOPLAM OPTİMAL', '—', '—', '26.800 ₺', '25.000 ₺', '-1.800 ₺'],
  ].map((row, rIdx) => {
    if (rIdx === 0) return row as PptxGenJS.TableRow;
    const isTotal = rIdx === 8;
    const hasCut = (row[5] as string).startsWith('-');
    const bg = isTotal ? C.emeraldBg : hasCut ? C.amberBg : C.white;
    return [
      { text: row[0] as string, options: { fill: { color: bg }, bold: isTotal || hasCut, color: C.navyDark, fontFace: FONT_TR, lang: LANG_TR } },
      { text: row[1] as string, options: { fill: { color: bg }, fontFace: FONT_TR, lang: LANG_TR, align: 'right', color: C.slate500 } },
      { text: row[2] as string, options: { fill: { color: bg }, fontFace: FONT_TR, lang: LANG_TR, align: 'right', color: C.slate500 } },
      { text: row[3] as string, options: { fill: { color: bg }, fontFace: FONT_TR, lang: LANG_TR, bold: isTotal, align: 'right', color: C.slate700 } },
      { text: row[4] as string, options: { fill: { color: bg }, fontFace: FONT_TR, lang: LANG_TR, bold: true, align: 'right', color: C.navy } },
      { text: row[5] as string, options: { fill: { color: bg }, fontFace: FONT_TR, lang: LANG_TR, bold: hasCut, align: 'right', color: isTotal ? C.emeraldDark : hasCut ? C.redDark : C.slate500 } },
    ];
  });

  s7.addTable(lpTableRows, {
    x: 5.96,
    y: 2.3,
    w: 6.48,
    colW: [1.86, 0.72, 0.86, 1.0, 1.04, 1.0],
    rowH: 0.4,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 10,
    border: { type: 'solid', color: C.border, pt: 0.75 },
    valign: 'middle',
  });

  addCard(pptx, s7, 5.96, 6.02, 6.48, 0.56, {
    fill: C.blueLightBg,
    border: C.blueLightBorder,
  });
  s7.addText(
    'Çözüm Özeti: Zorunlu harcamalara dokunulmadan yalnızca Giyim (-1.280 ₺) ve Eğlence (-520 ₺) optimize edilerek 10.000 ₺ tasarrufa ulaşılır.',
    {
      x: 6.12,
      y: 6.06,
      w: 6.16,
      h: 0.48,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 10,
      bold: true,
      color: C.navy,
      valign: 'middle',
      margin: 0,
    }
  );
  s7.addNotes(
    'Slayt 7: Doğrusal programlama modeli 10.000 TL tasarruf hedefi için gereken 1.800 TL ek kesintiyi en düşük fayda ağırlıklı kategorilerden karşılar.'
  );

  // ===========================================================================
  // SLAYT 8: LP KARŞILAŞTIRMA GRAFİĞİ [NATIVE GROUPED BAR]
  // ===========================================================================
  const s8 = pptx.addSlide();
  addSlideChrome(
    pptx,
    s8,
    8,
    TOTAL_SLIDES,
    'Modül 3 (Görselleştirme) · Karar Çıktısı',
    'LP Optimizasyon Çıktısı: Mevcut Harcama ve Önerilen Bütçe Limitleri'
  );

  addCard(pptx, s8, 0.65, 1.38, 8.2, 5.38, { fill: C.white, border: C.border });
  s8.addText('10.000 ₺ Tasarruf Hedefi İçin Kategori Bazlı Limit Karşılaştırması', {
    x: 0.9,
    y: 1.54,
    w: 7.7,
    h: 0.34,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 13.5,
    bold: true,
    color: C.navyDark,
    margin: 0,
  });

  s8.addChart(
    pptx.ChartType.bar,
    [
      {
        name: 'Mevcut Harcama (₺)',
        labels: [
          'Kira/Fatura',
          'Market',
          'Dış. Yeme',
          'Eğlence',
          'Ulaşım',
          'Giyim',
          'Eğitim',
        ],
        values: [14550, 4400, 1900, 1800, 1750, 1600, 800],
      },
      {
        name: 'LP Önerilen Limit (₺)',
        labels: [
          'Kira/Fatura',
          'Market',
          'Dış. Yeme',
          'Eğlence',
          'Ulaşım',
          'Giyim',
          'Eğitim',
        ],
        values: [14550, 4400, 1900, 1280, 1750, 320, 800],
      },
    ],
    {
      x: 0.85,
      y: 1.98,
      w: 7.8,
      h: 4.6,
      lang: LANG_TR,
      barDir: 'col',
      barGrouping: 'clustered',
      chartColors: ['94A3B8', C.emerald],
      showLegend: true,
      legendPos: 't',
      legendFontFace: FONT_TR,
      legendFontSize: 10.5,
      catAxisLabelFontFace: FONT_TR,
      catAxisLabelFontSize: 10,
      valAxisLabelFontFace: FONT_TR,
      valAxisLabelFontSize: 9.5,
      valAxisMinVal: 0,
      valAxisMaxVal: 16500,
      valGridLine: { color: C.border, style: 'dash', size: 0.5 },
    }
  );

  const takeaways = [
    {
      title: '1. Fayda Kaybı Minimizasyonu',
      body: 'Model, 1 ₺ kesintide en az refah kaybına yol açan Giyim (w=15) kaleminin %80 kapasitesini tam kullanır (1.280 ₺), kalan 520 ₺’yi Eğlence’den (w=25) alır.',
      fill: C.emeraldBg,
      border: C.emeraldBorder,
      color: C.emeraldDark,
    },
    {
      title: '2. Temel İhtiyaçların Korunması',
      body: 'Kira, Market, Ulaşım ve Eğitim kalemlerinde %0 kesinti uygulanır. Kullanıcı yaşam standardından ödün vermeden hedefine ulaşır.',
      fill: C.blueLightBg,
      border: C.blueLightBorder,
      color: C.navy,
    },
    {
      title: '3. Duyarlılık ve Sınır Analizi',
      body: 'Hedef 13.102,50 ₺’nin üzerine çıkarıldığında (ör. 16.000 ₺) LP çözücüsü uygulanamazlık uyarısı ve maksimum ulaşılabilir tasarruf sınırını gösterir.',
      fill: C.amberBg,
      border: C.amberBorder,
      color: C.amber,
    },
  ];
  takeaways.forEach((tk, idx) => {
    const ty = 1.38 + idx * 1.84;
    addCard(pptx, s8, 9.08, ty, 3.6, 1.68, {
      fill: tk.fill,
      border: tk.border,
    });
    s8.addText(tk.title, {
      x: 9.28,
      y: ty + 0.16,
      w: 3.2,
      h: 0.3,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 12,
      bold: true,
      color: tk.color,
      margin: 0,
    });
    s8.addText(tk.body, {
      x: 9.28,
      y: ty + 0.5,
      w: 3.2,
      h: 1.04,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 10.5,
      color: C.slate700,
      lineSpacingMultiple: 1.25,
      margin: 0,
    });
  });
  s8.addNotes(
    'Slayt 8: Grafik, zorunlu kalemlerdeki sütunların değişmeden kaldığını, esnek kalemlerde ise kontrollü kesintilerle 10.000 TL tasarrufa ulaşıldığını görsel olarak kanıtlar.'
  );

  // ===========================================================================
  // SLAYT 9: VERİ TABLOSU YÖNETİMİ & GEMİNİ AI BÜTÇE KOÇU
  // ===========================================================================
  const s9 = pptx.addSlide();
  addSlideChrome(
    pptx,
    s9,
    9,
    TOTAL_SLIDES,
    'Modül 4 ve 5 · Kayıt Yönetimi ve Yapay Zeka',
    'Veri Tablosu Yönetimi ve Gemini AI Bütçe Koçu Entegrasyonu'
  );

  addCard(pptx, s9, 0.65, 1.38, 5.85, 5.38, {
    fill: C.white,
    border: C.border,
    topStrip: C.navy,
  });
  s9.addText('İşlem Veri Tablosu ve Kayıt Yönetimi', {
    x: 0.92,
    y: 1.62,
    w: 5.3,
    h: 0.36,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 15,
    bold: true,
    color: C.navy,
    margin: 0,
  });
  addBulletList(
    s9,
    [
      {
        lead: 'Satır İçi Kayıt Düzenleme',
        text: 'Hatalı girilen kayıtları silmeye gerek kalmadan satır içi "Düzenle" modu ile GG/AA/YYYY tarih, tür, kategori, açıklama ve tutar bazında anında düzeltme.',
      },
      {
        lead: 'Akıllı Tür-Kategori Senkronizasyonu',
        text: 'Tür filtresinden "Sadece Gelirler" seçildiğinde kategori filtresi otomatik olarak yalnızca "Maaş/Burs" seçeneğini bırakarak gereksiz seçenekleri gizler.',
      },
      {
        lead: 'Çok Boyutlu Arama ve Dönem Filtresi',
        text: 'Açıklama, kategori, tutar ve GG/AA/YYYY tarih metni üzerinden anlık Türkçe arama ile aylık özet gelir ve gider toplamları.',
      },
      {
        lead: 'Tek Tıkla Test Verisine Dönüş',
        text: '"Verileri Sıfırla" veya üst menüdeki "Test Verisine Dön" butonuyla kullanıcı denemeleri temizlenip 144 işlemlik temiz başlangıca dönülür.',
      },
    ],
    0.92,
    2.14,
    5.3,
    4.4,
    11.5,
    12
  );

  addCard(pptx, s9, 6.83, 1.38, 5.85, 5.38, {
    fill: C.blueLightBg,
    border: C.blueLightBorder,
    topStrip: C.emerald,
  });
  s9.addText('Gemini AI Bütçe Koçu (Bağlam Aktarımı)', {
    x: 7.1,
    y: 1.62,
    w: 5.3,
    h: 0.36,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 15,
    bold: true,
    color: C.navyDark,
    margin: 0,
  });
  s9.addText(
    'Deterministik Analitik + Üretken Yapay Zeka: Ham işlemler yerine doğrulanan Pareto, SPC ve SMA-3 JSON özeti sunucu tarafında /api/budget-coach üzerinden Gemini modeline iletilir.',
    {
      x: 7.1,
      y: 2.04,
      w: 5.3,
      h: 0.68,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 11,
      color: C.slate700,
      lineSpacingMultiple: 1.25,
      margin: 0,
    }
  );

  const aiCards = [
    {
      title: '1. Mevcut Durum Değerlendirmesi',
      desc: 'Tasarruf oranı (%23,4), net nakit akışı (8.200 ₺) ve Pareto 80/20 odak kalemlerinin rakamsal analizi.',
      border: C.blueLightBorder,
    },
    {
      title: '2. Anomali ve Risk Uyarısı',
      desc: 'μ + 1,5σ kontrol sınırını aşan kategorilere özel risk yorumu veya kontrol altı süreç teyidi ile SMA-3 eğilim uyarısı.',
      border: C.redBorder,
    },
    {
      title: '3. Aksiyon Planı (3 Somut Adım)',
      desc: 'Yaşam kalitesinden ödün vermeden gelecek ay bütçesini iyileştiren numaralandırılmış 3 ölçülebilir öneri.',
      border: C.emeraldBorder,
    },
  ];
  aiCards.forEach((ac, idx) => {
    const ay = 2.86 + idx * 1.15;
    addCard(pptx, s9, 7.1, ay, 5.3, 0.98, { fill: C.white, border: ac.border });
    s9.addText(ac.title, {
      x: 7.28,
      y: ay + 0.12,
      w: 4.94,
      h: 0.28,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 12,
      bold: true,
      color: C.navyDark,
      margin: 0,
    });
    s9.addText(ac.desc, {
      x: 7.28,
      y: ay + 0.42,
      w: 4.94,
      h: 0.46,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 10.5,
      color: C.slate700,
      margin: 0,
    });
  });

  s9.addText(
    'Güvenlik ve Dayanıklılık: API anahtarı sunucu ortamında korunur; birincil model yoğunluğunda otomatik yedek Gemini modeline geçilir.',
    {
      x: 7.1,
      y: 6.3,
      w: 5.3,
      h: 0.36,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 9.5,
      bold: true,
      color: C.navy,
      margin: 0,
    }
  );
  s9.addNotes(
    'Slayt 9: Veri Tablosundaki satır içi düzenleme ve akıllı filtreleme, kullanıcı hatasını en aza indirir. AI Bütçe Koçu ise tutarlılık için deterministik motor çıktılarıyla beslenir.'
  );

  // ===========================================================================
  // SLAYT 10: SINIF İÇİ CANLI DEMO SENARYOSU (5 ADIM)
  // ===========================================================================
  const s10 = pptx.addSlide();
  addSlideChrome(
    pptx,
    s10,
    10,
    TOTAL_SLIDES,
    'Uygulama Gösterimi',
    'Sınıf İçi Canlı Uygulama Senaryosu (5 Adımda KDS Akışı)'
  );

  const demoSteps = [
    {
      num: '01',
      title: 'Yönetici Özeti ve Pareto Analizi İncelemesi',
      desc: '35.000 ₺ gelir, 26.800 ₺ gider ve %23,4 tasarruf oranı incelenir; %80 eşik çizgili Pareto grafiği üzerinde hayati azınlık kalemleri gösterilir.',
    },
    {
      num: '02',
      title: 'Shewhart SPC Kontrol Grafiği ve Canlı Anomali Tetikleme',
      desc: 'Kontrol altındaki Dışarıda Yeme sürecine sol panelden GG/AA/YYYY tarihli +2.500 ₺ harcama eklenerek UCL ihlal alarmı ve kırmızı nokta canlı gösterilir.',
    },
    {
      num: '03',
      title: 'LP Optimizasyon ve Uygulanamazlık Sınır Testi',
      desc: 'Önce 10.000 ₺ tasarruf hedefi için optimal kesinti planı, ardından 16.000 ₺ girilerek "Matematiksel Olarak Uygulanamaz" uyarısı test edilir.',
    },
    {
      num: '04',
      title: 'Veri Tablosu Düzenleme, Akıllı Filtreleme ve Test Verisine Dönüş',
      desc: 'Eklenen test kaydı satır içi "Düzenle" ile güncellenir, "Sadece Gelirler" filtresi denenir ve üst menüden "Test Verisine Dön" ile temiz başlangıca dönülür.',
    },
    {
      num: '05',
      title: 'Gemini AI Bütçe Koçu ile Kişiselleştirilmiş Rapor Üretimi',
      desc: '"Yapay Zeka ile Bütçemi Yorumla" butonuyla mevcut analitik özetlere dayalı 3 bölümlü Türkçe aksiyon planı canlı olarak oluşturulur.',
    },
  ];

  demoSteps.forEach((step, idx) => {
    const sy = 1.38 + idx * 1.08;
    addCard(pptx, s10, 0.65, sy, 12.03, 0.92, { fill: C.white, border: C.border });
    s10.addShape(pptx.ShapeType.roundRect, {
      x: 0.85,
      y: sy + 0.16,
      w: 0.6,
      h: 0.6,
      rectRadius: 0.08,
      fill: { color: C.navy },
      line: { color: C.navy, width: 0 },
    });
    s10.addText(step.num, {
      x: 0.85,
      y: sy + 0.16,
      w: 0.6,
      h: 0.6,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 15,
      bold: true,
      color: C.white,
      align: 'center',
      valign: 'middle',
      margin: 0,
    });
    s10.addText(step.title, {
      x: 1.65,
      y: sy + 0.14,
      w: 10.75,
      h: 0.28,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 13,
      bold: true,
      color: C.navyDark,
      margin: 0,
    });
    s10.addText(step.desc, {
      x: 1.65,
      y: sy + 0.45,
      w: 10.75,
      h: 0.36,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 11,
      color: C.slate700,
      margin: 0,
    });
  });
  s10.addNotes(
    'Slayt 10: Canlı sunum sırasında 5 adımda tüm modüllerin etkileşimli çalışması gösterilir; son adımda "Test Verisine Dön" butonuyla veri seti kolayca sıfırlanabilir.'
  );

  // ===========================================================================
  // SLAYT 11: SONUÇLAR, AKADEMİK KATKI VE GELECEK ÇALIŞMALAR
  // ===========================================================================
  const s11 = pptx.addSlide();
  addSlideChrome(
    pptx,
    s11,
    11,
    TOTAL_SLIDES,
    'Değerlendirme ve Kapanış',
    'Sonuçlar, Akademik Katkı ve Gelecek Geliştirme Yol Haritası'
  );

  addCard(pptx, s11, 0.65, 1.38, 5.85, 3.88, {
    fill: C.white,
    border: C.border,
    topStrip: C.navy,
  });
  s11.addText('Endüstri Mühendisliği Kazanımları', {
    x: 0.92,
    y: 1.62,
    w: 5.3,
    h: 0.34,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 14.5,
    bold: true,
    color: C.navy,
    margin: 0,
  });
  addBulletList(
    s11,
    [
      {
        lead: 'Bütünleşik KDS Mimarisi',
        text: 'Betimleyici, tanısal, öngörücü ve kuralcı analitik araçların tek bir web uygulamasında kesintisiz birleştirilmesi.',
      },
      {
        lead: 'Deterministik + Yapay Zeka Hibrit Yapı',
        text: 'Matematiksel doğruluğu TypeScript motoruyla garanti altına alıp yorumlama ve aksiyon üretimini Gemini AI ile güçlendirme.',
      },
      {
        lead: 'Gerçek Zamanlı Tepkisellik',
        text: 'Ekleme, düzenleme veya silme anında tüm grafiklerin, kontrol sınırlarının ve LP çözümlerinin anında güncellenmesi.',
      },
      {
        lead: 'Raporlama ve Sunum Hazırlığı',
        text: 'Tek tıkla Türkçe karakter uyumlu PDF ve düzenlenebilir PowerPoint sunum çıktısı üretebilme.',
      },
    ],
    0.92,
    2.1,
    5.3,
    3.0,
    11.5,
    10
  );

  addCard(pptx, s11, 6.83, 1.38, 5.85, 3.88, {
    fill: C.white,
    border: C.border,
    topStrip: C.emerald,
  });
  s11.addText('Gelecek Çalışmalar ve Geliştirme Önerileri', {
    x: 7.1,
    y: 1.62,
    w: 5.3,
    h: 0.34,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 14.5,
    bold: true,
    color: C.emeraldDark,
    margin: 0,
  });
  addBulletList(
    s11,
    [
      {
        lead: 'Mevsimsel Zaman Serileri',
        text: 'Holt-Winters Üstel Düzeltme ve ARIMA modellerinin eklenerek kış/yaz fatura mevsimselliğinin modellenmesi.',
      },
      {
        lead: 'Çok Amaçlı Optimizasyon (Hedef Programlama)',
        text: 'Tasarruf, acil durum fonu ve yatırım getirisi hedeflerini eşanlı optimize eden çok amaçlı LP modeli.',
      },
      {
        lead: 'Açık Bankacılık ve CSV/Excel İçe Aktarım',
        text: 'Banka hesap ekstrelerinin otomatik sınıflandırılarak sisteme toplu aktarılması.',
      },
      {
        lead: 'Enflasyon ve Senaryo Duyarlılık Analizi',
        text: 'Farklı gelir artışı ve fiyat enflasyonu senaryolarında gölge fiyatların incelenmesi.',
      },
    ],
    7.1,
    2.1,
    5.3,
    3.0,
    11.5,
    10
  );

  addCard(pptx, s11, 0.65, 5.48, 12.03, 1.28, {
    fill: C.navy,
    border: C.navy,
  });
  s11.addText('Dinlediğiniz İçin Teşekkürler', {
    x: 0.65,
    y: 5.66,
    w: 12.03,
    h: 0.45,
    fontFace: FONT_TR,
    lang: LANG_TR,
    fontSize: 22,
    bold: true,
    color: C.white,
    align: 'center',
    margin: 0,
  });
  s11.addText(
    'Sorularınız ve Canlı KDS Uygulaması Değerlendirmesi  ·  Kişisel Finans ve Karar Destek Sistemi',
    {
      x: 0.65,
      y: 6.18,
      w: 12.03,
      h: 0.34,
      fontFace: FONT_TR,
      lang: LANG_TR,
      fontSize: 12,
      color: 'DBEAFE',
      align: 'center',
      margin: 0,
    }
  );
  s11.addNotes(
    'Kapanış slaytı: Projenin endüstri mühendisliği müfredatındaki kalite, tahminleme ve yöneylem araştırması dersleriyle olan bağlantısı vurgulanarak sorular alınır.'
  );

  const output = await pptx.write({ outputType: 'nodebuffer' });
  return Buffer.isBuffer(output)
    ? output
    : Buffer.from(output as ArrayBuffer);
}
