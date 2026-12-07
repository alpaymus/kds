import { ExpenseCategory, IncomeCategory, Transaction } from '../types/finance';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Kira ve Faturalar',
  'Market ve Gıda',
  'Dışarıda Yeme',
  'Ulaşım ve Yakıt',
  'Eğlence ve Sosyal',
  'Giyim ve Kişisel',
  'Eğitim ve Kitap',
];

export const INCOME_CATEGORIES: IncomeCategory[] = ['Maaş/Burs', 'Ek Gelir'];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function formatDate(year: number, monthIndex0: number, day: number): string {
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const safeDay = Math.min(Math.max(1, day), daysInMonth);
  return `${year}-${pad2(monthIndex0 + 1)}-${pad2(safeDay)}`;
}

// Deterministic pseudo-random helper for reproducible demo resets
function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

interface MonthlyTemplate {
  monthOffset: number; // -5 to 0
  rentBase: number;
  utilities: [number, number, number]; // Elektrik+Su, Doğalgaz, İnternet+Telefon
  marketAmounts: number[];
  diningAmounts: number[];
  transportAmounts: number[];
  entertainmentAmounts: number[];
  clothingAmounts: number[];
  educationAmounts: number[];
}

const MONTHLY_TEMPLATES: MonthlyTemplate[] = [
  {
    // M-5
    monthOffset: -5,
    rentBase: 12000,
    utilities: [920, 810, 690],
    marketAmounts: [960, 880, 1020, 790, 640],
    diningAmounts: [420, 540, 380, 510],
    transportAmounts: [580, 620, 490],
    entertainmentAmounts: [680, 520, 460],
    clothingAmounts: [950, 580],
    educationAmounts: [480, 290],
  },
  {
    // M-4
    monthOffset: -4,
    rentBase: 12000,
    utilities: [980, 740, 690],
    marketAmounts: [1040, 910, 860, 820, 720],
    diningAmounts: [490, 580, 460, 570],
    transportAmounts: [610, 540, 630],
    entertainmentAmounts: [740, 610, 490],
    clothingAmounts: [1120, 640],
    educationAmounts: [520, 340],
  },
  {
    // M-3
    monthOffset: -3,
    rentBase: 12000,
    utilities: [1060, 790, 690],
    marketAmounts: [990, 1080, 870, 760, 680],
    diningAmounts: [440, 510, 470, 530],
    transportAmounts: [590, 680, 510],
    entertainmentAmounts: [650, 590, 520],
    clothingAmounts: [890, 710],
    educationAmounts: [450, 360],
  },
  {
    // M-2
    monthOffset: -2,
    rentBase: 12000,
    utilities: [950, 860, 690],
    marketAmounts: [1120, 930, 840, 910, 690],
    diningAmounts: [530, 610, 490, 570],
    transportAmounts: [640, 580, 550],
    entertainmentAmounts: [790, 620, 510],
    clothingAmounts: [1050, 620],
    educationAmounts: [560, 310],
  },
  {
    // M-1
    monthOffset: -1,
    rentBase: 12000,
    utilities: [1010, 920, 690],
    marketAmounts: [1050, 890, 960, 810, 710],
    diningAmounts: [460, 490, 430, 520],
    transportAmounts: [620, 660, 530],
    entertainmentAmounts: [710, 560, 480],
    clothingAmounts: [920, 660],
    educationAmounts: [490, 330],
  },
  {
    // M-0 (Current Month)
    monthOffset: 0,
    rentBase: 12000,
    utilities: [980, 880, 690],
    marketAmounts: [1020, 940, 890, 840, 710],
    diningAmounts: [480, 520, 440, 460],
    transportAmounts: [610, 590, 550],
    entertainmentAmounts: [690, 580, 530],
    clothingAmounts: [980, 620],
    educationAmounts: [470, 330],
  },
];

const MARKET_NOTES = [
  'Migros Haftalık Market',
  'BİM Temel Gıda Alışverişi',
  'CarrefourSA Şarküteri & Sebze',
  'File Market Alışverişi',
  'Semt Pazarı Taze Meyve-Sebze',
];

const DINING_NOTES = [
  'Öğle Yemeği & Kahve',
  'Kadıköy Akşam Yemeği',
  'Ofis Çevresi Restoran',
  'Hafta Sonu Kahvaltı & Kafe',
];

const TRANSPORT_NOTES = [
  'Opet Akaryakıt Dolumu',
  'İstanbulkart Aylık Abonman',
  'Shell Yakıt & Otoyol Geçişi',
];

const ENTERTAINMENT_NOTES = [
  'Sinema & Tiyatro Bileti',
  'Konser & Sosyal Etkinlik',
  'Dijital Platform & Müze Kart',
];

const CLOTHING_NOTES = [
  'Mevsimlik Giyim Alışverişi',
  'Kişisel Bakım & Eczane',
];

const EDUCATION_NOTES = [
  'Teknik Kitap & Akademik Kaynak',
  'Online Kurs & Kırtasiye',
];

export function generateInitialDataset(referenceDate: Date = new Date()): Transaction[] {
  const rand = createSeededRandom(20261130);
  const transactions: Transaction[] = [];
  let seq = 1;

  const baseYear = referenceDate.getFullYear();
  const baseMonth0 = referenceDate.getMonth();
  const todayDay = referenceDate.getDate();

  for (const tpl of MONTHLY_TEMPLATES) {
    const target = new Date(baseYear, baseMonth0 + tpl.monthOffset, 1);
    const y = target.getFullYear();
    const m0 = target.getMonth();
    const isCurrentMonth = tpl.monthOffset === 0;
    const maxAllowedDay = isCurrentMonth
      ? Math.max(1, todayDay)
      : new Date(y, m0 + 1, 0).getDate();

    const clampDay = (idealDay: number) => {
      if (!isCurrentMonth) return idealDay;
      return Math.max(1, Math.min(idealDay, maxAllowedDay));
    };

    // 1. Fixed Monthly Income: Maaş/Burs (35.000 TL)
    transactions.push({
      id: `tx-${seq++}`,
      date: formatDate(y, m0, 1),
      type: 'Gelir',
      category: 'Maaş/Burs',
      amount: 35000,
      description: 'Aylık Düzenli Maaş / Burs Ödemesi',
    });

    // 2. Fixed Rent
    transactions.push({
      id: `tx-${seq++}`,
      date: formatDate(y, m0, clampDay(2)),
      type: 'Gider',
      category: 'Kira ve Faturalar',
      amount: tpl.rentBase,
      description: 'Aylık Konut Kira Ödemesi',
    });

    // 3. Utilities (3 bills -> total Kira ve Faturalar ~14.500 TL)
    const utilityNames = [
      'BEDAŞ Elektrik & İSKİ Su Faturası',
      'İGDAŞ Doğalgaz Faturası',
      'Fiber İnternet & Mobil Hat Faturası',
    ];
    const utilityDays = [8, 12, 15];
    tpl.utilities.forEach((amt, idx) => {
      transactions.push({
        id: `tx-${seq++}`,
        date: formatDate(y, m0, clampDay(utilityDays[idx])),
        type: 'Gider',
        category: 'Kira ve Faturalar',
        amount: amt,
        description: utilityNames[idx],
      });
    });

    // 4. Market ve Gıda (5 tx/month)
    tpl.marketAmounts.forEach((amt, idx) => {
      const idealDay = Math.min(28, 3 + idx * 5 + Math.floor(rand() * 2));
      transactions.push({
        id: `tx-${seq++}`,
        date: formatDate(y, m0, clampDay(idealDay)),
        type: 'Gider',
        category: 'Market ve Gıda',
        amount: amt,
        description: MARKET_NOTES[idx % MARKET_NOTES.length],
      });
    });

    // 5. Dışarıda Yeme (4 tx/month)
    tpl.diningAmounts.forEach((amt, idx) => {
      const idealDay = Math.min(28, 4 + idx * 6 + Math.floor(rand() * 2));
      transactions.push({
        id: `tx-${seq++}`,
        date: formatDate(y, m0, clampDay(idealDay)),
        type: 'Gider',
        category: 'Dışarıda Yeme',
        amount: amt,
        description: DINING_NOTES[idx % DINING_NOTES.length],
      });
    });

    // 6. Ulaşım ve Yakıt (3 tx/month)
    tpl.transportAmounts.forEach((amt, idx) => {
      const idealDay = Math.min(28, 5 + idx * 9);
      transactions.push({
        id: `tx-${seq++}`,
        date: formatDate(y, m0, clampDay(idealDay)),
        type: 'Gider',
        category: 'Ulaşım ve Yakıt',
        amount: amt,
        description: TRANSPORT_NOTES[idx % TRANSPORT_NOTES.length],
      });
    });

    // 7. Eğlence ve Sosyal (3 tx/month)
    tpl.entertainmentAmounts.forEach((amt, idx) => {
      const idealDay = Math.min(28, 7 + idx * 8);
      transactions.push({
        id: `tx-${seq++}`,
        date: formatDate(y, m0, clampDay(idealDay)),
        type: 'Gider',
        category: 'Eğlence ve Sosyal',
        amount: amt,
        description: ENTERTAINMENT_NOTES[idx % ENTERTAINMENT_NOTES.length],
      });
    });

    // 8. Giyim ve Kişisel (2 tx/month)
    tpl.clothingAmounts.forEach((amt, idx) => {
      const idealDay = Math.min(28, 10 + idx * 12);
      transactions.push({
        id: `tx-${seq++}`,
        date: formatDate(y, m0, clampDay(idealDay)),
        type: 'Gider',
        category: 'Giyim ve Kişisel',
        amount: amt,
        description: CLOTHING_NOTES[idx % CLOTHING_NOTES.length],
      });
    });

    // 9. Eğitim ve Kitap (2 tx/month)
    tpl.educationAmounts.forEach((amt, idx) => {
      const idealDay = Math.min(28, 11 + idx * 11);
      transactions.push({
        id: `tx-${seq++}`,
        date: formatDate(y, m0, clampDay(idealDay)),
        type: 'Gider',
        category: 'Eğitim ve Kitap',
        amount: amt,
        description: EDUCATION_NOTES[idx % EDUCATION_NOTES.length],
      });
    });
  }

  // Total transactions: 6 * 20 = 120 transactions
  return transactions.sort((a, b) => b.date.localeCompare(a.date));
}
