import fs from 'fs';
import { Resvg } from '@resvg/resvg-js';

function getFontFiles(): string[] {
  const candidates = [
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf',
  ];
  return candidates.filter((p) => fs.existsSync(p));
}

function renderSvgToPng(svg: string, width = 1400): Buffer {
  const fontFiles = getFontFiles();
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: {
      fontFiles,
      loadSystemFonts: false,
      defaultFontFamily: 'DejaVu Sans',
    },
  });
  const rendered = resvg.render();
  return Buffer.from(rendered.asPng());
}

function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface ThesisFigures {
  fig31Flowchart: Buffer;
  fig32ErDiagram: Buffer;
  fig41ParetoUi: Buffer;
  fig42SpcForecastUi: Buffer;
  fig43LpOptimizerUi: Buffer;
  fig44AiCoachImportUi: Buffer;
}

function buildFig31FlowchartSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="720" viewBox="0 0 1200 720">
  <rect width="1200" height="720" fill="#FFFFFF"/>
  <rect x="16" y="16" width="1168" height="688" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
  <text x="600" y="54" text-anchor="middle" font-size="18" font-weight="bold" fill="#0F172A">KİŞİSEL FİNANS VE KARAR DESTEK SİSTEMİ (KDS) — GÜNCEL İŞ AKIŞ ŞEMASI</text>

  <!-- Start -->
  <rect x="470" y="76" width="260" height="44" rx="22" fill="#E0F2FE" stroke="#0284C7" stroke-width="2"/>
  <text x="600" y="104" text-anchor="middle" font-size="14" font-weight="bold" fill="#0C4A6E">BAŞLANGIÇ (React + Express)</text>
  <line x1="600" y1="120" x2="600" y2="148" stroke="#475569" stroke-width="2"/>
  <polygon points="594,144 606,144 600,154" fill="#475569"/>

  <!-- 3 Input Channels -->
  <rect x="70" y="154" width="320" height="82" rx="10" fill="#EFF6FF" stroke="#1E3A8A" stroke-width="2"/>
  <text x="230" y="180" text-anchor="middle" font-size="13" font-weight="bold" fill="#1E3A8A">1. Manuel Veri Girişi</text>
  <text x="230" y="201" text-anchor="middle" font-size="12" fill="#334155">Hızlı İşlem Ekle Formu</text>
  <text x="230" y="220" text-anchor="middle" font-size="11" fill="#64748B">(Tarih, Tür, Kategori, Tutar, Açıklama)</text>

  <rect x="440" y="154" width="320" height="82" rx="10" fill="#EFF6FF" stroke="#1E3A8A" stroke-width="2"/>
  <text x="600" y="180" text-anchor="middle" font-size="13" font-weight="bold" fill="#1E3A8A">2. Toplu Dosya İçe Aktarımı</text>
  <text x="600" y="201" text-anchor="middle" font-size="12" fill="#334155">PDF Ekstre / Excel / CSV / JSON</text>
  <text x="600" y="220" text-anchor="middle" font-size="11" fill="#64748B">(Virman &amp; Önceki Bakiye Filtresi)</text>

  <rect x="810" y="154" width="320" height="82" rx="10" fill="#ECFDF5" stroke="#059669" stroke-width="2"/>
  <text x="970" y="180" text-anchor="middle" font-size="13" font-weight="bold" fill="#065F46">3. Mobil Kamera / Fiş OCR</text>
  <text x="970" y="201" text-anchor="middle" font-size="12" fill="#334155">Kamerayla Fiş Tara &amp; Galeri</text>
  <text x="970" y="220" text-anchor="middle" font-size="11" fill="#047857">(Gemini Vision Çok Modlu Ayrıştırma)</text>

  <!-- Connector lines to validation -->
  <line x1="230" y1="236" x2="230" y2="262" stroke="#475569" stroke-width="2"/>
  <line x1="600" y1="236" x2="600" y2="262" stroke="#475569" stroke-width="2"/>
  <line x1="970" y1="236" x2="970" y2="262" stroke="#475569" stroke-width="2"/>
  <line x1="230" y1="262" x2="970" y2="262" stroke="#475569" stroke-width="2"/>
  <line x1="600" y1="262" x2="600" y2="286" stroke="#475569" stroke-width="2"/>
  <polygon points="594,282 606,282 600,292" fill="#475569"/>

  <!-- Validation Diamond / Box -->
  <polygon points="600,292 790,336 600,380 410,336" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
  <text x="600" y="332" text-anchor="middle" font-size="13" font-weight="bold" fill="#78350F">Veri Doğrulama &amp; Filtre:</text>
  <text x="600" y="351" text-anchor="middle" font-size="12" fill="#78350F">Tutar &gt; 0 ve Geçerli İşlem mi?</text>

  <!-- No branch -->
  <line x1="410" y1="336" x2="290" y2="336" stroke="#DC2626" stroke-width="2"/>
  <polygon points="296,330 296,342 286,336" fill="#DC2626"/>
  <text x="350" y="328" text-anchor="middle" font-size="11" font-weight="bold" fill="#DC2626">Hayır</text>
  <rect x="65" y="308" width="220" height="56" rx="8" fill="#FEF2F2" stroke="#EF4444" stroke-width="2"/>
  <text x="175" y="333" text-anchor="middle" font-size="12" font-weight="bold" fill="#991B1B">Hata / Hariç Tutma Bildirimi</text>
  <text x="175" y="351" text-anchor="middle" font-size="11" fill="#7F1D1D">Tekrar Giriş veya Özet Satır Atlanır</text>

  <!-- Yes branch -->
  <line x1="600" y1="380" x2="600" y2="410" stroke="#059669" stroke-width="2"/>
  <polygon points="594,406 606,406 600,416" fill="#059669"/>
  <text x="626" y="399" font-size="11" font-weight="bold" fill="#059669">Evet</text>

  <!-- Storage -->
  <rect x="370" y="416" width="460" height="48" rx="10" fill="#E0E7FF" stroke="#4338CA" stroke-width="2"/>
  <text x="600" y="445" text-anchor="middle" font-size="13" font-weight="bold" fill="#312E81">Web Storage API (localStorage) + JSON Veri Deposuna Kaydet</text>

  <line x1="600" y1="464" x2="600" y2="492" stroke="#475569" stroke-width="2"/>
  <line x1="150" y1="492" x2="1050" y2="492" stroke="#475569" stroke-width="2"/>

  <!-- 5 Analysis Modules -->
  <line x1="150" y1="492" x2="150" y2="514" stroke="#475569" stroke-width="2"/>
  <line x1="375" y1="492" x2="375" y2="514" stroke="#475569" stroke-width="2"/>
  <line x1="600" y1="492" x2="600" y2="514" stroke="#475569" stroke-width="2"/>
  <line x1="825" y1="492" x2="825" y2="514" stroke="#475569" stroke-width="2"/>
  <line x1="1050" y1="492" x2="1050" y2="514" stroke="#475569" stroke-width="2"/>

  <rect x="55" y="514" width="190" height="76" rx="8" fill="#FFFFFF" stroke="#1E3A8A" stroke-width="1.8"/>
  <text x="150" y="538" text-anchor="middle" font-size="12" font-weight="bold" fill="#1E3A8A">1. KPI &amp; Detay Modal</text>
  <text x="150" y="556" text-anchor="middle" font-size="11" fill="#475569">Gelir, Gider, Net Bakiye</text>
  <text x="150" y="574" text-anchor="middle" font-size="11" fill="#475569">Tıklanabilir Liste Modalı</text>

  <rect x="280" y="514" width="190" height="76" rx="8" fill="#FFFFFF" stroke="#1E3A8A" stroke-width="1.8"/>
  <text x="375" y="538" text-anchor="middle" font-size="12" font-weight="bold" fill="#1E3A8A">2. Pareto Analizi</text>
  <text x="375" y="556" text-anchor="middle" font-size="11" fill="#475569">80/20 Kuralı &amp; Kritik</text>
  <text x="375" y="574" text-anchor="middle" font-size="11" fill="#475569">Odak Kategorileri (Recharts)</text>

  <rect x="505" y="514" width="190" height="76" rx="8" fill="#FFFFFF" stroke="#1E3A8A" stroke-width="1.8"/>
  <text x="600" y="538" text-anchor="middle" font-size="12" font-weight="bold" fill="#1E3A8A">3. İPK &amp; SMA Tahmin</text>
  <text x="600" y="556" text-anchor="middle" font-size="11" fill="#475569">UCL = μ + 1,5σ Anomali</text>
  <text x="600" y="574" text-anchor="middle" font-size="11" fill="#475569">3 Aylık SMA Öngörüsü</text>

  <rect x="730" y="514" width="190" height="76" rx="8" fill="#FFFFFF" stroke="#1E3A8A" stroke-width="1.8"/>
  <text x="825" y="538" text-anchor="middle" font-size="12" font-weight="bold" fill="#1E3A8A">4. LP Optimizasyonu</text>
  <text x="825" y="556" text-anchor="middle" font-size="11" fill="#475569">Fayda Kaybı Minimizasyonu</text>
  <text x="825" y="574" text-anchor="middle" font-size="11" fill="#475569">Esneklik &amp; Tasarruf Kısıtı</text>

  <rect x="955" y="514" width="190" height="76" rx="8" fill="#FFFFFF" stroke="#059669" stroke-width="1.8"/>
  <text x="1050" y="538" text-anchor="middle" font-size="12" font-weight="bold" fill="#065F46">5. Gemini AI Koçu</text>
  <text x="1050" y="556" text-anchor="middle" font-size="11" fill="#475569">gemini-4-hydrogen (Express)</text>
  <text x="1050" y="574" text-anchor="middle" font-size="11" fill="#475569">3 Aşamalı Aksiyon Planı</text>

  <!-- Merge to Dashboard & Export -->
  <line x1="150" y1="590" x2="150" y2="614" stroke="#475569" stroke-width="2"/>
  <line x1="375" y1="590" x2="375" y2="614" stroke="#475569" stroke-width="2"/>
  <line x1="600" y1="590" x2="600" y2="614" stroke="#475569" stroke-width="2"/>
  <line x1="825" y1="590" x2="825" y2="614" stroke="#475569" stroke-width="2"/>
  <line x1="1050" y1="590" x2="1050" y2="614" stroke="#475569" stroke-width="2"/>
  <line x1="150" y1="614" x2="1050" y2="614" stroke="#475569" stroke-width="2"/>
  <line x1="600" y1="614" x2="600" y2="634" stroke="#475569" stroke-width="2"/>
  <polygon points="594,630 606,630 600,640" fill="#475569"/>

  <rect x="270" y="640" width="660" height="46" rx="10" fill="#1E3A8A"/>
  <text x="600" y="668" text-anchor="middle" font-size="13" font-weight="bold" fill="#FFFFFF">İnteraktif React Kontrol Paneli &amp; Rapor Dışa Aktarımı (Excel, A4 PDF, CSV, Word, PPTX)</text>
</svg>`;
}

function buildFig32ErDiagramSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="520" viewBox="0 0 1100 520">
  <rect width="1100" height="520" fill="#FFFFFF"/>
  <rect x="16" y="16" width="1068" height="488" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
  <text x="550" y="54" text-anchor="middle" font-size="18" font-weight="bold" fill="#0F172A">İSTEMCİ JSON VERİ MODELİ (localStorage) VE VARLIK-İLİŞKİ (ER) DİYAGRAMI</text>

  <!-- Main Entity: Transactions -->
  <rect x="70" y="96" width="440" height="330" rx="10" fill="#FFFFFF" stroke="#1E3A8A" stroke-width="2.5"/>
  <rect x="70" y="96" width="440" height="46" rx="10" fill="#1E3A8A"/>
  <rect x="70" y="128" width="440" height="14" fill="#1E3A8A"/>
  <text x="290" y="125" text-anchor="middle" font-size="15" font-weight="bold" fill="#FFFFFF">ISLEMLER (Transaction[] JSON)</text>

  <line x1="70" y1="186" x2="510" y2="186" stroke="#CBD5E1" stroke-width="1.5"/>
  <line x1="150" y1="142" x2="150" y2="426" stroke="#CBD5E1" stroke-width="1.5"/>

  <text x="110" y="170" text-anchor="middle" font-size="13" font-weight="bold" fill="#1E3A8A">PK</text>
  <text x="170" y="170" font-size="13" font-weight="bold" fill="#0F172A">id : STRING (tx-zaman-rastgele, Not Null)</text>

  <text x="170" y="216" font-size="13" fill="#334155">date : ISO_STRING (YYYY-MM-DD, Not Null)</text>
  <text x="170" y="252" font-size="13" fill="#334155">type : ENUM ('Gelir' | 'Gider')</text>
  <text x="170" y="288" font-size="13" fill="#334155">category : CATEGORY_ENUM (9 Kategori)</text>
  <text x="170" y="324" font-size="13" fill="#334155">amount : NUMBER (Pozitif ₺, 2 Kuruş Hassasiyeti)</text>
  <text x="170" y="360" font-size="13" fill="#334155">description : STRING (İş Yeri / İşlem Açıklaması)</text>
  <text x="170" y="400" font-size="12" fill="#64748B">Depolama Anahtarı: kds_personal_finance_transactions_v2</text>

  <!-- Ingestion Source Box -->
  <rect x="640" y="96" width="380" height="140" rx="10" fill="#ECFDF5" stroke="#059669" stroke-width="2"/>
  <text x="830" y="128" text-anchor="middle" font-size="14" font-weight="bold" fill="#065F46">VERİ GİRİŞ KANALLARI (Client + Express)</text>
  <text x="665" y="158" font-size="12" fill="#334155">• Hızlı İşlem Ekle (Manuel Form)</text>
  <text x="665" y="182" font-size="12" fill="#334155">• PDF Banka/Kart Ekstresi (/api/import-transactions-pdf)</text>
  <text x="665" y="206" font-size="12" fill="#334155">• Mobil Kamera / Galeri OCR (/api/import-receipt-image)</text>
  <text x="665" y="226" font-size="12" fill="#334155">• Excel (.xlsx), CSV ve JSON Toplu İçe Aktarım</text>

  <!-- Future Scaling Entities -->
  <rect x="640" y="286" width="380" height="62" rx="10" fill="#F1F5F9" stroke="#94A3B8" stroke-width="1.8" stroke-dasharray="6,4"/>
  <text x="830" y="313" text-anchor="middle" font-size="13" font-weight="bold" fill="#475569">KULLANICILAR (Users) — Gelecek Ölçekleme</text>
  <text x="830" y="333" text-anchor="middle" font-size="11" fill="#64748B">user_id (PK), email, ad_soyad (Çok Kullanıcılı Bulut)</text>

  <rect x="640" y="370" width="380" height="62" rx="10" fill="#F1F5F9" stroke="#94A3B8" stroke-width="1.8" stroke-dasharray="6,4"/>
  <text x="830" y="397" text-anchor="middle" font-size="13" font-weight="bold" fill="#475569">KATEGORİ KISITLARI (LP Specs)</text>
  <text x="830" y="417" text-anchor="middle" font-size="11" fill="#64748B">category (PK), maxCutRate (ej), utilityWeight (wj)</text>

  <!-- Connectors -->
  <line x1="640" y1="166" x2="510" y2="166" stroke="#059669" stroke-width="2"/>
  <polygon points="518,160 518,172 508,166" fill="#059669"/>
  <text x="575" y="156" text-anchor="middle" font-size="11" font-weight="bold" fill="#059669">Normalize</text>

  <line x1="510" y1="317" x2="640" y2="317" stroke="#94A3B8" stroke-width="1.8" stroke-dasharray="6,4"/>
  <text x="575" y="308" text-anchor="middle" font-size="11" fill="#64748B">1 : N (Plan)</text>

  <line x1="510" y1="400" x2="640" y2="400" stroke="#94A3B8" stroke-width="1.8" stroke-dasharray="6,4"/>
  <text x="575" y="391" text-anchor="middle" font-size="11" fill="#64748B">N : 1</text>

  <text x="550" y="476" text-anchor="middle" font-size="12" fill="#475569">Not: Tüm işlemler istemci tarafında localStorage içinde JSON dizisi olarak tutulur; dışa aktarımda Excel, A4 PDF ve CSV üretilir.</text>
</svg>`;
}

function buildFig41ParetoUiSvg(): string {
  const cats = [
    { name: 'Kira ve Faturalar', amt: 14550, pct: 54.3, cum: 54.3, vital: true },
    { name: 'Market ve Gıda', amt: 4400, pct: 16.4, cum: 70.7, vital: true },
    { name: 'Dışarıda Yeme', amt: 1900, pct: 7.1, cum: 77.8, vital: true },
    { name: 'Eğlence ve Sosyal', amt: 1800, pct: 6.7, cum: 84.5, vital: true },
    { name: 'Ulaşım ve Yakıt', amt: 1750, pct: 6.5, cum: 91.0, vital: false },
    { name: 'Giyim ve Kişisel', amt: 1600, pct: 6.0, cum: 97.0, vital: false },
    { name: 'Eğitim ve Kitap', amt: 800, pct: 3.0, cum: 100.0, vital: false },
  ];

  const chartLeft = 360;
  const chartTop = 278;
  const chartW = 770;
  const chartH = 265;
  const barSlot = chartW / cats.length;
  const maxAmt = 16000;

  let barsSvg = '';
  let linePoints: string[] = [];

  cats.forEach((c, idx) => {
    const bx = chartLeft + idx * barSlot + 20;
    const bw = barSlot - 40;
    const bh = Math.round((c.amt / maxAmt) * chartH);
    const by = chartTop + chartH - bh;
    const cx = bx + bw / 2;
    const cy = chartTop + chartH - Math.round((c.cum / 100) * chartH);
    linePoints.push(`${cx},${cy}`);

    barsSvg += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="4" fill="${
      c.vital ? '#1E3A8A' : '#94A3B8'
    }"/>`;
    barsSvg += `<text x="${cx}" y="${by - 6}" text-anchor="middle" font-size="10" font-weight="bold" fill="#334155">${esc(
      c.amt.toLocaleString('tr-TR')
    )} ₺</text>`;
    barsSvg += `<text x="${cx}" y="${chartTop + chartH + 18}" text-anchor="middle" font-size="10" fill="#475569">${esc(
      c.name.split(' ')[0]
    )}</text>`;
  });

  const y80 = chartTop + chartH - Math.round(0.8 * chartH);
  const lineDots = linePoints
    .map((pt) => {
      const [x, y] = pt.split(',');
      return `<circle cx="${x}" cy="${y}" r="4.5" fill="#10B981" stroke="#FFFFFF" stroke-width="1.5"/>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="670" viewBox="0 0 1200 670">
  <rect width="1200" height="670" fill="#F8FAFC"/>
  <!-- Top App Bar -->
  <rect x="0" y="0" width="1200" height="58" fill="#FFFFFF" stroke="#E2E8F0"/>
  <text x="26" y="35" font-size="15" font-weight="bold" fill="#1E3A8A">Kişisel Finans ve Karar Destek Sistemi (KDS)</text>
  <rect x="405" y="15" width="180" height="28" rx="6" fill="#1E3A8A"/>
  <text x="495" y="33" text-anchor="middle" font-size="11" font-weight="bold" fill="#FFFFFF">Yönetici Özeti &amp; Pareto</text>
  <text x="655" y="33" text-anchor="middle" font-size="11" fill="#475569">Anomali &amp; Tahminleme</text>
  <text x="805" y="33" text-anchor="middle" font-size="11" fill="#475569">Optimal Bütçe (LP)</text>
  <text x="930" y="33" text-anchor="middle" font-size="11" fill="#475569">Veri Tablosu</text>
  <text x="1045" y="33" text-anchor="middle" font-size="11" fill="#475569">AI Bütçe Koçu</text>

  <!-- Left Sidebar -->
  <rect x="22" y="76" width="268" height="572" rx="12" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
  <!-- Sidebar Mode Tabs -->
  <rect x="36" y="92" width="240" height="34" rx="8" fill="#F1F5F9"/>
  <rect x="40" y="96" width="114" height="26" rx="6" fill="#FFFFFF"/>
  <text x="97" y="113" text-anchor="middle" font-size="11" font-weight="bold" fill="#1E3A8A">Hızlı İşlem Ekle</text>
  <text x="214" y="113" text-anchor="middle" font-size="11" font-weight="bold" fill="#475569">İçe Veri Aktar</text>

  <!-- Sidebar Quick Import Highlight -->
  <rect x="36" y="140" width="240" height="36" rx="8" fill="#1E3A8A"/>
  <text x="156" y="162" text-anchor="middle" font-size="12" font-weight="bold" fill="#FFFFFF">PDF Ekstresi Ekle (.pdf)</text>
  <rect x="36" y="184" width="240" height="36" rx="8" fill="#059669"/>
  <text x="156" y="206" text-anchor="middle" font-size="12" font-weight="bold" fill="#FFFFFF">Kamerayla Fiş Tara (OCR)</text>

  <rect x="36" y="232" width="240" height="86" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-dasharray="5,4"/>
  <text x="156" y="268" text-anchor="middle" font-size="11" font-weight="bold" fill="#334155">Dosya veya fotoğraf sürükleyin</text>
  <text x="156" y="288" text-anchor="middle" font-size="10" fill="#64748B">PDF, Fiş Görseli, Excel, CSV, JSON</text>

  <rect x="36" y="330" width="76" height="30" rx="6" fill="#F8FAFC" stroke="#E2E8F0"/>
  <text x="74" y="349" text-anchor="middle" font-size="10" fill="#334155">Excel</text>
  <rect x="118" y="330" width="76" height="30" rx="6" fill="#F8FAFC" stroke="#E2E8F0"/>
  <text x="156" y="349" text-anchor="middle" font-size="10" fill="#334155">CSV/JSON</text>
  <rect x="200" y="330" width="76" height="30" rx="6" fill="#F8FAFC" stroke="#E2E8F0"/>
  <text x="238" y="349" text-anchor="middle" font-size="10" fill="#334155">Galeri</text>

  <line x1="36" y1="382" x2="276" y2="382" stroke="#E2E8F0"/>
  <text x="36" y="406" font-size="12" font-weight="bold" fill="#334155">Mevcut Ay Özeti (Aralık 2026)</text>
  <text x="36" y="432" font-size="11" fill="#64748B">İşlem Sayısı:</text>
  <text x="274" y="432" text-anchor="end" font-size="11" font-weight="bold" fill="#0F172A">24 kayıt (Toplam 144)</text>
  <text x="36" y="456" font-size="11" fill="#64748B">Gelir:</text>
  <text x="274" y="456" text-anchor="end" font-size="11" font-weight="bold" fill="#0F172A">35.000,00 ₺</text>
  <text x="36" y="480" font-size="11" fill="#64748B">Gider:</text>
  <text x="274" y="480" text-anchor="end" font-size="11" font-weight="bold" fill="#0F172A">26.800,00 ₺</text>
  <text x="36" y="508" font-size="12" font-weight="bold" fill="#334155">Net Bakiye:</text>
  <text x="274" y="508" text-anchor="end" font-size="12" font-weight="bold" fill="#10B981">8.200,00 ₺</text>

  <!-- Right Main Content: Header + 4 KPI Cards -->
  <rect x="308" y="76" width="870" height="58" rx="12" fill="#FFFFFF" stroke="#E2E8F0"/>
  <text x="328" y="102" font-size="15" font-weight="bold" fill="#0F172A">Yönetici Özeti ve Pareto (80/20) Analizi</text>
  <text x="328" y="121" font-size="11" fill="#64748B">Analiz Edilen Dönem: Aralık 2026 (Mevcut Ay) · Gelir ve Gider kartlarına tıklayarak işlem detayı görüntülenebilir</text>

  <!-- KPI Cards -->
  <rect x="308" y="146" width="208" height="78" rx="10" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.5"/>
  <text x="324" y="169" font-size="11" font-weight="bold" fill="#64748B">Toplam Gelir (₺)  [Detay Modal]</text>
  <text x="324" y="198" font-size="19" font-weight="bold" fill="#0F172A">35.000,00 ₺</text>
  <text x="324" y="214" font-size="10" fill="#1E3A8A">Tıklandığında gelir listesi açılır</text>

  <rect x="528" y="146" width="208" height="78" rx="10" fill="#FFFFFF" stroke="#FCA5A5" stroke-width="1.5"/>
  <text x="544" y="169" font-size="11" font-weight="bold" fill="#64748B">Toplam Gider (₺)  [Detay Modal]</text>
  <text x="544" y="198" font-size="19" font-weight="bold" fill="#0F172A">26.800,00 ₺</text>
  <text x="544" y="214" font-size="10" fill="#DC2626">Tıklandığında gider listesi açılır</text>

  <rect x="748" y="146" width="208" height="78" rx="10" fill="#FFFFFF" stroke="#E2E8F0"/>
  <text x="764" y="169" font-size="11" font-weight="bold" fill="#64748B">Net Bakiye</text>
  <text x="764" y="198" font-size="19" font-weight="bold" fill="#10B981">8.200,00 ₺</text>
  <text x="764" y="214" font-size="10" fill="#059669">%23,4 Tasarruf Oranı</text>

  <rect x="968" y="146" width="210" height="78" rx="10" fill="#FFFFFF" stroke="#E2E8F0"/>
  <text x="984" y="169" font-size="11" font-weight="bold" fill="#64748B">Günlük Ort. Harcama</text>
  <text x="984" y="198" font-size="19" font-weight="bold" fill="#0F172A">2.436,36 ₺</text>
  <text x="984" y="214" font-size="10" fill="#64748B">İlk 11 günlük dönem ortalaması</text>

  <!-- Pareto Chart Container -->
  <rect x="308" y="236" width="870" height="412" rx="12" fill="#FFFFFF" stroke="#E2E8F0"/>
  <text x="328" y="262" font-size="14" font-weight="bold" fill="#0F172A">Pareto Analizi (80/20 Kuralı) — Harcama Odak Noktaları (Aralık 2026)</text>

  <!-- Gridlines -->
  <line x1="${chartLeft}" y1="${chartTop + chartH}" x2="${chartLeft + chartW}" y2="${chartTop + chartH}" stroke="#CBD5E1"/>
  <line x1="${chartLeft}" y1="${y80}" x2="${chartLeft + chartW}" y2="${y80}" stroke="#EF4444" stroke-width="1.5" stroke-dasharray="6,4"/>
  <text x="${chartLeft + chartW + 8}" y="${y80 + 4}" font-size="11" font-weight="bold" fill="#EF4444">%80 Eşiği</text>

  ${barsSvg}
  <polyline fill="none" stroke="#10B981" stroke-width="2.5" points="${linePoints.join(' ')}"/>
  ${lineDots}

  <!-- Legend / Insight Box -->
  <rect x="328" y="592" width="830" height="42" rx="8" fill="#EFF6FF" stroke="#BFDBFE"/>
  <text x="344" y="617" font-size="11.5" fill="#1E3A8A">Mühendislik Çıkarımı: İlk 4 kritik kategori (Kira ve Faturalar, Market ve Gıda, Dışarıda Yeme, Eğlence ve Sosyal) toplam giderin %84,5'ini oluşturmaktadır.</text>
</svg>`;
}

function buildFig42SpcForecastUiSvg(): string {
  const months = [
    { lbl: 'Tem 26', act: 26210, sma: null },
    { lbl: 'Ağu 26', act: 27100, sma: null },
    { lbl: 'Eyl 26', act: 26820, sma: 26710 },
    { lbl: 'Eki 26', act: 27420, sma: 27113 },
    { lbl: 'Kas 26', act: 26900, sma: 27047 },
    { lbl: 'Ara 26', act: 26800, sma: 27040 },
    { lbl: 'Oca 27 (T)', act: null, sma: 27040 },
  ];
  const x0 = 110;
  const y0 = 370;
  const w = 1000;
  const h = 190;
  const minV = 25000;
  const maxV = 28500;
  const step = w / (months.length - 1);

  const yPos = (v: number) => y0 + h - Math.round(((v - minV) / (maxV - minV)) * h);

  const actPts: string[] = [];
  const smaPts: string[] = [];
  let labels = '';
  let dots = '';

  months.forEach((m, i) => {
    const x = Math.round(x0 + i * step);
    labels += `<text x="${x}" y="${y0 + h + 22}" text-anchor="middle" font-size="11" fill="#475569">${esc(m.lbl)}</text>`;
    if (m.act !== null) {
      const y = yPos(m.act);
      actPts.push(`${x},${y}`);
      dots += `<circle cx="${x}" cy="${y}" r="4.5" fill="#1E3A8A"/>`;
      dots += `<text x="${x}" y="${y - 10}" text-anchor="middle" font-size="10" fill="#1E3A8A">${m.act.toLocaleString('tr-TR')}</text>`;
    }
    if (m.sma !== null) {
      const y = yPos(m.sma);
      smaPts.push(`${x},${y}`);
      dots += `<circle cx="${x}" cy="${y}" r="4.5" fill="#10B981"/>`;
      if (m.act === null) {
        dots += `<text x="${x}" y="${y - 12}" text-anchor="middle" font-size="11" font-weight="bold" fill="#059669">${m.sma.toLocaleString('tr-TR')} ₺</text>`;
      }
    }
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="640" viewBox="0 0 1200 640">
  <rect width="1200" height="640" fill="#F8FAFC"/>
  <rect x="24" y="20" width="1152" height="600" rx="12" fill="#FFFFFF" stroke="#E2E8F0"/>
  <text x="48" y="54" font-size="16" font-weight="bold" fill="#0F172A">İstatistiksel Proses Kontrolü (İPK) ve 3 Aylık SMA Tahminleme</text>
  <text x="48" y="74" font-size="12" fill="#64748B">Kontrol Limitleri: CL = μ, UCL = μ + 1,5σ · Mevcut 6 aylık baz senaryo ile stres testi karşılaştırması</text>

  <!-- Two SPC Summary Cards -->
  <rect x="48" y="94" width="540" height="196" rx="10" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1.5"/>
  <text x="68" y="122" font-size="13" font-weight="bold" fill="#065F46">Baz Dönem İPK Durumu (Aralık 2026 — 144 İşlem): KONTROL ALTINDA</text>
  <text x="68" y="148" font-size="12" fill="#334155">• Kira ve Faturalar: 14.550,00 ₺ (UCL: 14.628,94 ₺) — Normal</text>
  <text x="68" y="170" font-size="12" fill="#334155">• Market ve Gıda: 4.400,00 ₺ (UCL: 4.498,55 ₺) — Normal</text>
  <text x="68" y="192" font-size="12" fill="#334155">• Dışarıda Yeme: 1.900,00 ₺ (Ort: 2.000,00 ₺ | UCL: 2.218,66 ₺) — Normal</text>
  <text x="68" y="214" font-size="12" fill="#334155">• Eğlence ve Sosyal: 1.800,00 ₺ (UCL: 1.933,58 ₺) — Normal</text>
  <text x="68" y="236" font-size="12" fill="#334155">• Ulaşım: 1.750,00 ₺ | Giyim: 1.600,00 ₺ | Eğitim: 800,00 ₺ — Normal</text>
  <text x="68" y="268" font-size="11.5" font-weight="bold" fill="#047857">Tüm 7 kategori μ + 1,5σ üst kontrol sınırının altında seyretmektedir.</text>

  <rect x="612" y="94" width="540" height="196" rx="10" fill="#FEF2F2" stroke="#FECACA" stroke-width="1.5"/>
  <text x="632" y="122" font-size="13" font-weight="bold" fill="#991B1B">Anomali Stres Testi (Fiş/Hızlı Giriş ile +5.000 ₺ Yemek Harcaması)</text>
  <text x="632" y="150" font-size="12" fill="#7F1D1D">• Tetiklenen Kategori: Dışarıda Yeme</text>
  <text x="632" y="174" font-size="12" fill="#7F1D1D">• Güncel Harcama: 6.900,00 ₺ (Geçmiş Ort: 2.000,00 ₺)</text>
  <text x="632" y="198" font-size="12" fill="#7F1D1D">• Üst Kontrol Limiti (UCL = μ + 1,5σ): 2.218,66 ₺</text>
  <text x="632" y="222" font-size="12" font-weight="bold" fill="#DC2626">• Sapma Oranı: Ortalamanın +%245,0 üzerinde (UCL aşımı: +4.681,34 ₺)</text>
  <text x="632" y="268" font-size="11.5" font-weight="bold" fill="#991B1B">Sistem anlık kırmızı anomali alarmı üretir ve AI Bütçe Koçu'na iletir.</text>

  <!-- SMA Forecast Chart -->
  <rect x="48" y="310" width="1104" height="292" rx="10" fill="#F8FAFC" stroke="#E2E8F0"/>
  <text x="68" y="338" font-size="14" font-weight="bold" fill="#0F172A">3 Dönemlik Basit Hareketli Ortalama (SMA) — Ocak 2027 Tahmini: 27.040,00 ₺ (+%0,9)</text>
  <text x="68" y="356" font-size="11" fill="#64748B">Mavi Çizgi: Gerçekleşen Aylık Gider | Yeşil Çizgi: 3 Aylık SMA Tahmini (Eki-Kas-Ara Ortalaması)</text>

  <line x1="${x0}" y1="${y0 + h}" x2="${x0 + w}" y2="${y0 + h}" stroke="#CBD5E1"/>
  <polyline fill="none" stroke="#1E3A8A" stroke-width="2.5" points="${actPts.join(' ')}"/>
  <polyline fill="none" stroke="#10B981" stroke-width="2.5" stroke-dasharray="6,4" points="${smaPts.join(' ')}"/>
  ${dots}
  ${labels}
</svg>`;
}

function buildFig43LpOptimizerUiSvg(): string {
  const rows = [
    { cat: 'Kira ve Faturalar', cur: 14550, lim: 14550, cut: 0, w: 100, e: '%0' },
    { cat: 'Market ve Gıda', cur: 4400, lim: 4280, cut: 120, w: 65, e: '%20' },
    { cat: 'Dışarıda Yeme', cur: 1900, lim: 760, cut: 1140, w: 35, e: '%60' },
    { cat: 'Eğlence ve Sosyal', cur: 1800, lim: 540, cut: 1260, w: 25, e: '%70' },
    { cat: 'Ulaşım ve Yakıt', cur: 1750, lim: 1750, cut: 0, w: 75, e: '%15' },
    { cat: 'Giyim ve Kişisel', cur: 1600, lim: 320, cut: 1280, w: 15, e: '%80' },
    { cat: 'Eğitim ve Kitap', cur: 800, lim: 800, cut: 0, w: 85, e: '%10' },
  ];

  let tableRows = '';
  rows.forEach((r, idx) => {
    const y = 248 + idx * 44;
    tableRows += `<rect x="48" y="${y}" width="1104" height="42" fill="${
      idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC'
    }" stroke="#E2E8F0"/>`;
    tableRows += `<text x="66" y="${y + 26}" font-size="12" font-weight="bold" fill="#0F172A">${esc(r.cat)}</text>`;
    tableRows += `<text x="330" y="${y + 26}" text-anchor="middle" font-size="12" fill="#475569">${esc(r.e)}</text>`;
    tableRows += `<text x="480" y="${y + 26}" text-anchor="middle" font-size="12" fill="#475569">${r.w}</text>`;
    tableRows += `<text x="670" y="${y + 26}" text-anchor="end" font-size="12" fill="#0F172A">${r.cur.toLocaleString('tr-TR')},00 ₺</text>`;
    tableRows += `<text x="890" y="${y + 26}" text-anchor="end" font-size="12" font-weight="bold" fill="${
      r.cut > 0 ? '#DC2626' : '#64748B'
    }">${r.cut > 0 ? '-' : ''}${r.cut.toLocaleString('tr-TR')},00 ₺</text>`;
    tableRows += `<text x="1125" y="${y + 26}" text-anchor="end" font-size="12" font-weight="bold" fill="#1E3A8A">${r.lim.toLocaleString('tr-TR')},00 ₺</text>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#F8FAFC"/>
  <rect x="24" y="20" width="1152" height="590" rx="12" fill="#FFFFFF" stroke="#E2E8F0"/>
  <text x="48" y="54" font-size="16" font-weight="bold" fill="#0F172A">Yöneylem Araştırması: Optimal Bütçe Planlayıcı (Doğrusal Programlama - LP)</text>
  <text x="48" y="75" font-size="12" fill="#64748B">Amaç: Min Z = Σ (wj · Kj) · Mevcut Gelir: 35.000,00 ₺ | Mevcut Gider: 26.800,00 ₺ | Hedef Tasarruf: 12.000,00 ₺</text>

  <!-- Optimal Banner -->
  <rect x="48" y="96" width="1104" height="54" rx="10" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1.5"/>
  <text x="70" y="120" font-size="13" font-weight="bold" fill="#065F46">Çözüm Durumu: OPTİMAL — Hedeflenen 12.000,00 ₺ tasarruf için 3.800,00 ₺ toplam kesinti planlandı</text>
  <text x="70" y="140" font-size="11.5" fill="#047857">Önerilen Toplam Harcama Limiti: 23.000,00 ₺ | Ulaşılabilir Maksimum Tasarruf Sınırı: 13.102,50 ₺</text>

  <!-- Table Header -->
  <rect x="48" y="200" width="1104" height="48" rx="6" fill="#1E3A8A"/>
  <text x="66" y="229" font-size="12" font-weight="bold" fill="#FFFFFF">Harcama Kategorisi</text>
  <text x="330" y="229" text-anchor="middle" font-size="12" font-weight="bold" fill="#FFFFFF">Maks. Esneklik (ej)</text>
  <text x="480" y="229" text-anchor="middle" font-size="12" font-weight="bold" fill="#FFFFFF">Fayda Ağırlığı (wj)</text>
  <text x="670" y="229" text-anchor="end" font-size="12" font-weight="bold" fill="#FFFFFF">Mevcut Harcama (₺)</text>
  <text x="890" y="229" text-anchor="end" font-size="12" font-weight="bold" fill="#FFFFFF">Önerilen Kesinti (₺)</text>
  <text x="1125" y="229" text-anchor="end" font-size="12" font-weight="bold" fill="#FFFFFF">Optimal Limit (₺)</text>

  <!-- Total Summary Pill Row -->
  <rect x="48" y="162" width="355" height="28" rx="6" fill="#EFF6FF"/>
  <text x="62" y="180" font-size="11.5" font-weight="bold" fill="#1E3A8A">Giyim &amp; Eğlence &amp; Yeme tam esnek kesildi</text>
  <rect x="418" y="162" width="355" height="28" rx="6" fill="#EFF6FF"/>
  <text x="432" y="180" font-size="11.5" font-weight="bold" fill="#1E3A8A">Market'ten yalnızca 120,00 ₺ kısıldı</text>
  <rect x="788" y="162" width="364" height="28" rx="6" fill="#EFF6FF"/>
  <text x="802" y="180" font-size="11.5" font-weight="bold" fill="#1E3A8A">Kira, Eğitim ve Ulaşım %100 korundu</text>

  ${tableRows}

  <rect x="48" y="556" width="1104" height="38" rx="6" fill="#F1F5F9" stroke="#CBD5E1"/>
  <text x="66" y="580" font-size="12" font-weight="bold" fill="#0F172A">TOPLAM</text>
  <text x="670" y="580" text-anchor="end" font-size="12" font-weight="bold" fill="#0F172A">26.800,00 ₺</text>
  <text x="890" y="580" text-anchor="end" font-size="12" font-weight="bold" fill="#DC2626">-3.800,00 ₺</text>
  <text x="1125" y="580" text-anchor="end" font-size="12" font-weight="bold" fill="#1E3A8A">23.000,00 ₺</text>
</svg>`;
}

function buildFig44AiCoachImportUiSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="580" viewBox="0 0 1200 580">
  <rect width="1200" height="580" fill="#F8FAFC"/>

  <!-- Left Card: Mobile Camera & PDF Import Module -->
  <rect x="24" y="20" width="440" height="540" rx="12" fill="#FFFFFF" stroke="#E2E8F0"/>
  <text x="46" y="54" font-size="15" font-weight="bold" fill="#0F172A">İçe Veri Aktar &amp; Kamera OCR Modülü</text>
  <text x="46" y="74" font-size="11" fill="#64748B">PDF Banka Ekstresi, Excel/CSV/JSON ve Canlı Mobil Kamera</text>

  <rect x="46" y="92" width="396" height="176" rx="10" fill="#0F172A"/>
  <rect x="78" y="112" width="332" height="136" rx="8" fill="#1E293B" stroke="#FFFFFF" stroke-opacity="0.55" stroke-dasharray="6,4"/>
  <text x="244" y="160" text-anchor="middle" font-size="13" font-weight="bold" fill="#FFFFFF">Canlı Arka Kamera Vizörü (getUserMedia)</text>
  <text x="244" y="182" text-anchor="middle" font-size="11" fill="#CBD5E1">Fiş / POS Slibi / Ekstre Fotoğrafı Çerçevesi</text>
  <text x="244" y="206" text-anchor="middle" font-size="10.5" fill="#34D399">Tarih ve Toplam Tutar Otomatik Yakalanır</text>

  <rect x="46" y="282" width="396" height="38" rx="8" fill="#059669"/>
  <text x="244" y="306" text-anchor="middle" font-size="12.5" font-weight="bold" fill="#FFFFFF">Fişi Çek ve Oku (POST /api/import-receipt-image)</text>

  <rect x="46" y="330" width="192" height="34" rx="8" fill="#EFF6FF" stroke="#BFDBFE"/>
  <text x="142" y="351" text-anchor="middle" font-size="11.5" font-weight="bold" fill="#1E3A8A">Telefon Kamerası (Doğrudan)</text>
  <rect x="250" y="330" width="192" height="34" rx="8" fill="#F8FAFC" stroke="#CBD5E1"/>
  <text x="346" y="351" text-anchor="middle" font-size="11.5" font-weight="bold" fill="#334155">Galeriden Seç</text>

  <rect x="46" y="378" width="396" height="162" rx="10" fill="#F8FAFC" stroke="#E2E8F0"/>
  <text x="64" y="404" font-size="12" font-weight="bold" fill="#1E3A8A">Akıllı Ekstre &amp; Fiş Filtreleme Kuralları:</text>
  <text x="64" y="428" font-size="11" fill="#334155">✓ Önceki Dönem Hesap Özeti Bakiyesi hariç tutulur</text>
  <text x="64" y="450" font-size="11" fill="#334155">✓ "Ödemeniz İçin Teşekkürler" ve "VİRMAN" satırları elenir</text>
  <text x="64" y="472" font-size="11" fill="#334155">✓ (+/-) işaretler ve son sütun Açıklama alanı korunur</text>
  <text x="64" y="494" font-size="11" fill="#334155">✓ Kuruş hassasiyeti (ör. 56,66 ₺ / 49,44 ₺) bozulmaz</text>
  <text x="64" y="516" font-size="11" fill="#334155">✓ Üniversite ödemeleri "Eğitim ve Kitap" kategorisine atanır</text>

  <!-- Right Card: AI Budget Coach -->
  <rect x="488" y="20" width="688" height="540" rx="12" fill="#FFFFFF" stroke="#E2E8F0"/>
  <text x="514" y="54" font-size="15" font-weight="bold" fill="#0F172A">AI Bütçe Koçu (Google Gemini API — gemini-4-hydrogen)</text>
  <text x="514" y="74" font-size="11" fill="#64748B">POST /api/budget-coach · Sunucu Taraflı Güvenli JSON Bağlam Enjeksiyonu</text>

  <rect x="514" y="92" width="636" height="114" rx="10" fill="#EFF6FF" stroke="#BFDBFE"/>
  <text x="534" y="118" font-size="12.5" font-weight="bold" fill="#1E3A8A">1. Mevcut Durum Değerlendirmesi</text>
  <text x="534" y="142" font-size="11.5" fill="#334155">Aralık 2026 döneminde 35.000,00 ₺ gelire karşılık 26.800,00 ₺ gider gerçekleşmiş,</text>
  <text x="534" y="162" font-size="11.5" fill="#334155">8.200,00 ₺ net bakiye ve %23,4 tasarruf oranı yakalanmıştır. Pareto A sınıfı</text>
  <text x="534" y="182" font-size="11.5" fill="#334155">kalemler (Kira, Market, Dışarıda Yeme, Eğlence) giderlerin %84,5'ini oluşturmaktadır.</text>

  <rect x="514" y="220" width="636" height="114" rx="10" fill="#ECFDF5" stroke="#A7F3D0"/>
  <text x="534" y="246" font-size="12.5" font-weight="bold" fill="#065F46">2. Anomali ve Risk Uyarısı</text>
  <text x="534" y="270" font-size="11.5" fill="#334155">Baz senaryoda tüm harcama kategorileri μ + 1,5σ üst kontrol sınırının altında kalarak</text>
  <text x="534" y="290" font-size="11.5" fill="#334155">istatistiksel kontrol altındadır. Ancak Ocak 2027 için 27.040,00 ₺ (+%0,9) SMA</text>
  <text x="534" y="310" font-size="11.5" fill="#334155">tahmini göz önünde bulundurularak esnek harcama disiplini korunmalıdır.</text>

  <rect x="514" y="348" width="636" height="192" rx="10" fill="#F8FAFC" stroke="#CBD5E1"/>
  <text x="534" y="374" font-size="12.5" font-weight="bold" fill="#0F172A">3. Aksiyon Planı (3 Somut Endüstri Mühendisliği Adımı)</text>
  <text x="534" y="402" font-size="11.5" fill="#334155">1) İsteğe bağlı en esnek kalemler olan Giyim (%80) ve Eğlence (%70) harcamalarına</text>
  <text x="550" y="421" font-size="11.5" fill="#334155">LP modelinin önerdiği tavan limitler tanımlanmalıdır.</text>
  <text x="534" y="451" font-size="11.5" fill="#334155">2) Dışarıda Yeme giderleri haftalık 450 ₺ tavanıyla sınırlandırılmalıdır.</text>
  <text x="534" y="481" font-size="11.5" fill="#334155">3) Günlük alışveriş fişleri "Kamerayla Fiş Tara" modülüyle anlık sisteme işlenip</text>
  <text x="550" y="500" font-size="11.5" fill="#334155">ay ortası İPK sapmaları dönem bitmeden yakalanmalıdır.</text>
</svg>`;
}

export function generateThesisFigures(): ThesisFigures {
  return {
    fig31Flowchart: renderSvgToPng(buildFig31FlowchartSvg(), 1400),
    fig32ErDiagram: renderSvgToPng(buildFig32ErDiagramSvg(), 1300),
    fig41ParetoUi: renderSvgToPng(buildFig41ParetoUiSvg(), 1400),
    fig42SpcForecastUi: renderSvgToPng(buildFig42SpcForecastUiSvg(), 1400),
    fig43LpOptimizerUi: renderSvgToPng(buildFig43LpOptimizerUiSvg(), 1400),
    fig44AiCoachImportUi: renderSvgToPng(buildFig44AiCoachImportUiSvg(), 1400),
  };
}
