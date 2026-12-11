export const VALID_EXPENSE_CATEGORIES = [
  'Kira ve Faturalar',
  'Market ve Gıda',
  'Dışarıda Yeme',
  'Ulaşım ve Yakıt',
  'Eğlence ve Sosyal',
  'Giyim ve Kişisel',
  'Eğitim ve Kitap',
] as const;

export const VALID_INCOME_CATEGORIES = ['Maaş/Burs', 'Ek Gelir'] as const;

export type ValidExpenseCategory = (typeof VALID_EXPENSE_CATEGORIES)[number];
export type ValidIncomeCategory = (typeof VALID_INCOME_CATEGORIES)[number];
export type ValidCategory = ValidExpenseCategory | ValidIncomeCategory;

/**
 * Folds Turkish characters and common legacy Win-1254 PDF encoding artifacts
 * into lowercase ASCII for resilient matching across Turkish bank statements.
 */
export function normalizeTurkishFold(input: string): string {
  return input
    .replace(/[İIıÝý]/g, 'i')
    .replace(/[ŞşÞþ]/g, 's')
    .replace(/[ĞğÐð]/g, 'g')
    .replace(/[Üü]/g, 'u')
    .replace(/[Öö]/g, 'o')
    .replace(/[Çç]/g, 'c')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s./-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const EXCLUDED_PHRASES = [
  'onceki donem hesap ozeti bakiyeniz',
  'onceki donem hesap ozeti bakiye',
  'onceki donem bakiyeniz',
  'onceki donem bakiyesi',
  'onceki donem borcu',
  'onceki hesap ozeti bakiye',
  'odemeniz icin tesekkurler',
  'odemeniz icin tesekkur',
  'hesap kesim tarihi',
  'bir sonraki hesap kesim',
  'son odeme tarihi',
  'donem borcunuz',
  'asgari odeme tutari',
  'asgari odeme orani',
  'toplam donem borcu',
  'kalan donem borcu',
  'donem ici harcamalar',
  'donem harcamalari toplami',
  'toplam harcamalar',
  'devreden bakiye',
  'donem basi bakiye',
  'donem sonu bakiye',
  'kullanilabilir kart limiti',
  'kullanilabilir nakit avans',
  'toplam kart limiti',
  'kazanilan toplam bonus',
  'kullanilabilir bonus',
  'kullanilabilir puan',
  'toplam maxipuan',
  'toplam worldpuan',
  'toplam chip para',
  'toplam parapuan',
  'gecikme faiz orani',
  'gecikme faizi orani',
  'akdi faiz orani',
  'alisveris faiz orani',
  'nakit avans faiz orani',
  'kisisel finans ve karar destek',
  'islem veri tablosu ve kayit',
];

const EXCLUDED_PREFIXES = [
  'tarih ',
  'sayfa ',
  'toplam gelir',
  'toplam gider',
  'net bakiye',
  'filtrelenen ',
  'donem borcu ',
  'toplam borc ',
  'genel toplam ',
  'donem toplami ',
  'odeme toplami ',
  'onceki bakiye ',
];

/**
 * Returns true if the PDF / statement row is a non-transaction summary,
 * previous statement balance ("ÖNCEKİ DÖNEM HESAP ÖZETİ BAKİYENİZ"),
 * or thank-you payment confirmation ("ÖDEMENİZ İÇİN TEŞEKKÜRLER") that
 * must NOT be imported as an income/expense record.
 */
export function isExcludedStatementText(rawText: string): boolean {
  if (!rawText) return false;
  const norm = normalizeTurkishFold(rawText);
  if (!norm) return false;

  for (const phrase of EXCLUDED_PHRASES) {
    if (norm.includes(phrase)) {
      return true;
    }
  }

  for (const prefix of EXCLUDED_PREFIXES) {
    if (norm.startsWith(prefix)) {
      return true;
    }
  }

  // Catch slight word variations of the two user-specified exclusions
  if (
    norm.includes('onceki donem') &&
    (norm.includes('bakiy') || norm.includes('hesap ozeti'))
  ) {
    return true;
  }

  if (
    norm.includes('tesekkur') &&
    (norm.includes('odeme') || norm.includes('odemeniz'))
  ) {
    return true;
  }

  // Exclude internal account transfers (Virman)
  if (/\bvirman[a-z]*\b/.test(norm)) {
    return true;
  }

  return false;
}

export function inferCategoryFromText(
  text: string,
  txType: 'Gelir' | 'Gider'
): ValidCategory {
  const rawLow = text.toLocaleLowerCase('tr-TR');
  const folded = normalizeTurkishFold(text);

  for (const cat of VALID_INCOME_CATEGORIES) {
    if (
      rawLow.includes(cat.toLocaleLowerCase('tr-TR')) ||
      folded.includes(normalizeTurkishFold(cat))
    ) {
      return cat;
    }
  }
  for (const cat of VALID_EXPENSE_CATEGORIES) {
    if (
      rawLow.includes(cat.toLocaleLowerCase('tr-TR')) ||
      folded.includes(normalizeTurkishFold(cat))
    ) {
      return cat;
    }
  }

  if (txType === 'Gelir') {
    if (/\b(maas|burs|ucret|bordro|kyk|avans|emekli)\b/.test(folded)) {
      return 'Maaş/Burs';
    }
    return 'Ek Gelir';
  }

  // Check dining/delivery food BEFORE generic market/getir/trendyol
  if (
    /getiryemek|yemeksepeti|trendyol yemek|starbucks|kahve dunyasi|espressolab|gloria jeans|caribou|mcdonald|burger king|popeyes|kfc|domino|little caesars|baydoner|hd iskender|tavuk dunyasi|komagene/.test(
      folded
    ) ||
    /\b(yemek|restoran|restaurant|kafe|cafe|kahve|kahvalti|lokanta|kebap|lahmacun|pide|doner|kofteci|pastane|simit|bistro)\b/.test(
      folded
    )
  ) {
    return 'Dışarıda Yeme';
  }

  if (
    /kira|fatura|elektrik|bedas|ck bogazici|enerjisa|gediz|toroslar|aydem|iski|aski|izsu|buski|dogalgaz|igdas|baskent|izmirgaz|bursagaz|internet|superonline|turknet|turkcell|vodafone|turk telekom|ttnet|telefon|aidat|apartman|site yonetim|digiturk|d-smart|tivibu|dask|sigorta|gecikme faiz|akdi faiz|alisveris faiz|nakit (avans|cekim) faiz|b\.?s\.?m\.?v|k\.?k\.?d\.?f|kart (aidat|ucret)|uyelik ucreti|hesap isletim|islem bedeli|komisyon/.test(
      folded
    ) ||
    /\bfaiz\b/.test(folded)
  ) {
    return 'Kira ve Faturalar';
  }

  if (
    /market|migros|macrocenter|bim|a101|sok\b|carrefour|hakmar|onur market|happy center|mopas|tarim kredi|getir|banabi|istegelsin|manav|kasap|firin|ekmek|gida|pazar/.test(
      folded
    ) ||
    /\bfile\b/.test(folded)
  ) {
    return 'Market ve Gıda';
  }

  if (
    /yakit|akaryakit|benzin|motorin|otoyol|hgs|ogs|avrasya|istanbulkart|belbim|ankarakart|eshot|ulasim|bitaksi|uber|marti|binbin|shell|opet|petrol ofisi|aytemiz|alpet|turk hava|thy\b|pegasus|ajet|sunexpress|tcdd|ido\b|budo|kamil koc|pamukkale|obilet|otopark|ispark/.test(
      folded
    ) ||
    /\b(bp|ego|taksi)\b/.test(folded)
  ) {
    return 'Ulaşım ve Yakıt';
  }

  if (
    /sinema|cinemaximum|cineverse|biletix|passo|bubilet|biletinial|tiyatro|konser|etkinlik|muze|eglence|sosyal|netflix|spotify|youtube|disney|amazon prime|exxen|blutv|gain\b|mubi|apple\.com|playstation|xbox|steam|nintendo|epic games/.test(
      folded
    )
  ) {
    return 'Eğlence ve Sosyal';
  }

  if (
    /kitap|d&r|kitapyurdu|bkm kitap|idefix|kirtasiye|kurs|egitim|okul|univers|univ\b|yesevi|fakulte|enstitu|yuksekokul|akademi|kolej|ogrenci|harc\b|sinav|osym|udemy|coursera|edx|duolingo|dershane/.test(
      folded
    )
  ) {
    return 'Eğitim ve Kitap';
  }

  if (
    /giyim|kiyafet|ayakkabi|eczane|saglik|hastane|klinik|doktor|optik|gozluk|bakim|kisisel|kuafor|berber|kozmetik|gratis|watsons|rossmann|sephora|flormar|zara|lc waikiki|lcw|mavi\b|koton|defacto|boyner|beymen|vakko|ipekyol|bershka|pull&bear|stradivarius|mango|nike|adidas|puma|decathlon|flo\b|trendyol|hepsiburada|n11/.test(
      folded
    )
  ) {
    return 'Giyim ve Kişisel';
  }

  return 'Market ve Gıda';
}

export function normalizeCategoryForType(
  rawCategory: string,
  txType: 'Gelir' | 'Gider',
  description: string
): ValidCategory {
  const normRaw = normalizeTurkishFold(rawCategory);
  if (txType === 'Gelir') {
    for (const cat of VALID_INCOME_CATEGORIES) {
      if (normalizeTurkishFold(cat) === normRaw) return cat;
    }
    return inferCategoryFromText(`${rawCategory} ${description}`, 'Gelir');
  }

  for (const cat of VALID_EXPENSE_CATEGORIES) {
    if (normalizeTurkishFold(cat) === normRaw) return cat;
  }
  return inferCategoryFromText(`${rawCategory} ${description}`, 'Gider');
}
