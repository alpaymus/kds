import { EXPENSE_CATEGORIES } from '../data/seedData';
import {
  BudgetOptimizationResult,
  BudgetOptimizationRow,
  CategoryConstraintSpec,
  ExecutiveSummary,
  ExpenseCategory,
  ForecastingResult,
  MonthlyExpensePoint,
  ParetoItem,
  SpcCategoryResult,
  SpcControlChartPoint,
  SpcControlChartSeries,
  Transaction,
} from '../types/finance';

export const CATEGORY_OPTIMIZATION_SPECS: Record<ExpenseCategory, CategoryConstraintSpec> = {
  'Kira ve Faturalar': {
    category: 'Kira ve Faturalar',
    maxCutRate: 0.0,
    utilityWeight: 100,
    elasticityLabel: 'Sabit / Zorunlu (%0)',
  },
  'Eğitim ve Kitap': {
    category: 'Eğitim ve Kitap',
    maxCutRate: 0.1,
    utilityWeight: 85,
    elasticityLabel: 'Çok Düşük Esneklik (%10)',
  },
  'Ulaşım ve Yakıt': {
    category: 'Ulaşım ve Yakıt',
    maxCutRate: 0.15,
    utilityWeight: 75,
    elasticityLabel: 'Düşük Esneklik (%15)',
  },
  'Market ve Gıda': {
    category: 'Market ve Gıda',
    maxCutRate: 0.2,
    utilityWeight: 65,
    elasticityLabel: 'Orta-Düşük Esneklik (%20)',
  },
  'Dışarıda Yeme': {
    category: 'Dışarıda Yeme',
    maxCutRate: 0.6,
    utilityWeight: 35,
    elasticityLabel: 'Yüksek Esneklik (%60)',
  },
  'Eğlence ve Sosyal': {
    category: 'Eğlence ve Sosyal',
    maxCutRate: 0.7,
    utilityWeight: 25,
    elasticityLabel: 'Çok Yüksek Esneklik (%70)',
  },
  'Giyim ve Kişisel': {
    category: 'Giyim ve Kişisel',
    maxCutRate: 0.8,
    utilityWeight: 15,
    elasticityLabel: 'En Yüksek Esneklik (%80)',
  },
};

const TURKISH_MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

export function roundKurus(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Math.abs(rounded) < 0.005 ? 0 : rounded;
}

export function parseTurkishAmount(raw: string): number | null {
  let work = raw.replace(/[₺\s]/g, '').replace(/TRY|TL/gi, '').trim();
  if (!work) return null;

  let sign = 1;
  if (work.startsWith('-')) {
    sign = -1;
    work = work.slice(1).trim();
  } else if (work.startsWith('+')) {
    work = work.slice(1).trim();
  }

  if (!work || !/^\d[\d.,]*\d$|^\d$/.test(work)) return null;

  if (work.includes(',') && work.includes('.')) {
    if (work.lastIndexOf(',') > work.lastIndexOf('.')) {
      work = work.replace(/\./g, '').replace(',', '.');
    } else {
      work = work.replace(/,/g, '');
    }
  } else if (work.includes(',')) {
    const parts = work.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      work = `${parts[0]}.${parts[1]}`;
    } else {
      work = work.replace(/,/g, '');
    }
  } else if (work.includes('.')) {
    const parts = work.split('.');
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      work = work.replace(/\./g, '');
    }
  }

  const val = Number(work);
  if (!Number.isFinite(val)) return null;
  return roundKurus(sign * val);
}

export function formatTRY(value: number, showDecimals = true): string {
  const safeVal =
    !Number.isFinite(value) || Math.abs(value) < 0.005 ? 0 : value;
  const formatted = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safeVal);
  return `${formatted} ₺`;
}

export function formatPercent(value: number, decimals = 1): string {
  const formatted = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number.isFinite(value) ? value : 0);
  return `%${formatted}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateDMY(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function parseDMYToISO(dmy: string): string | null {
  const match = dmy.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const day = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const year = parseInt(match[3], 10);
  if (month < 1 || month > 12 || day < 1 || year < 1900 || year > 2100) {
    return null;
  }
  const check = new Date(year, month - 1, day);
  if (
    check.getFullYear() !== year ||
    check.getMonth() !== month - 1 ||
    check.getDate() !== day
  ) {
    return null;
  }
  return `${match[3]}-${match[2]}-${match[1]}`;
}

export function getCurrentMonthKey(): string {
  return getTodayISO().slice(0, 7);
}

export function formatMonthLabel(monthKey: string, includeCurrentBadge = false): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const monthIdx = parseInt(monthStr, 10) - 1;
  const monthName = TURKISH_MONTHS[monthIdx] ?? monthStr;
  const base = `${monthName} ${yearStr}`;
  if (includeCurrentBadge && monthKey === getCurrentMonthKey()) {
    return `${base} (Mevcut Ay)`;
  }
  return base;
}

export function getNextMonthKey(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = parseInt(yearStr, 10);
  const month0 = parseInt(monthStr, 10) - 1;
  const next = new Date(year, month0 + 1, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
}

export function getAvailableMonths(transactions: Transaction[]): string[] {
  const set = new Set<string>([getCurrentMonthKey()]);
  for (const tx of transactions) {
    if (tx.date && tx.date.length >= 7) {
      set.add(tx.date.slice(0, 7));
    }
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

function getPeriodDayCount(periodKey: string, filteredTransactions: Transaction[]): number {
  const today = new Date();
  const currentMonthKey = getCurrentMonthKey();

  if (periodKey === 'ALL') {
    if (filteredTransactions.length === 0) return 1;
    const dates = filteredTransactions.map((t) => t.date).sort();
    const minDate = new Date(dates[0]);
    const maxDate = new Date(dates[dates.length - 1]);
    const diffDays = Math.round((maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return Math.max(1, diffDays);
  }

  if (periodKey === currentMonthKey) {
    return Math.max(1, today.getDate());
  }

  const [yStr, mStr] = periodKey.split('-');
  const y = parseInt(yStr, 10);
  const m = parseInt(mStr, 10);
  return Math.max(1, new Date(y, m, 0).getDate());
}

/**
 * Module B: Executive Summary KPIs & Pareto 80/20 Analysis
 */
export function computeExecutiveSummary(
  transactions: Transaction[],
  periodKey: string
): ExecutiveSummary {
  const periodTx =
    periodKey === 'ALL'
      ? transactions
      : transactions.filter((tx) => tx.date.startsWith(periodKey));

  let totalIncome = 0;
  let totalExpense = 0;
  const categoryTotals = new Map<ExpenseCategory, number>();
  EXPENSE_CATEGORIES.forEach((cat) => categoryTotals.set(cat, 0));

  for (const tx of periodTx) {
    if (tx.type === 'Gelir') {
      totalIncome += tx.amount;
    } else {
      totalExpense += tx.amount;
      const cat = tx.category as ExpenseCategory;
      categoryTotals.set(cat, (categoryTotals.get(cat) ?? 0) + tx.amount);
    }
  }

  totalIncome = roundKurus(totalIncome);
  totalExpense = roundKurus(totalExpense);
  const netBalance = roundKurus(totalIncome - totalExpense);
  const savingsRatePct = totalIncome > 0 ? (netBalance / totalIncome) * 100 : 0;
  const periodDays = getPeriodDayCount(periodKey, periodTx);
  const dailyAverageExpense = roundKurus(totalExpense / periodDays);

  const sortedCategories = Array.from(categoryTotals.entries())
    .map(([category, amt]) => [category, roundKurus(amt)] as [ExpenseCategory, number])
    .filter(([, amt]) => amt > 0)
    .sort((a, b) => b[1] - a[1]);

  let cumulativeAmount = 0;
  let reachedEighty = false;
  const paretoData: ParetoItem[] = sortedCategories.map(([category, amount]) => {
    const sharePct = totalExpense > 0 ? (amount / totalExpense) * 100 : 0;
    const prevCumPct = totalExpense > 0 ? (cumulativeAmount / totalExpense) * 100 : 0;
    cumulativeAmount = roundKurus(cumulativeAmount + amount);
    const cumulativePct = totalExpense > 0 ? (cumulativeAmount / totalExpense) * 100 : 0;

    // Pareto Class A ("Vital Few"): items up to and including the item that crosses 80%
    const isVitalFew = !reachedEighty && prevCumPct < 80;
    if (cumulativePct >= 80) {
      reachedEighty = true;
    }

    return {
      category,
      amount,
      sharePct,
      cumulativeAmount,
      cumulativePct,
      isVitalFew,
    };
  });

  const vitalFewCategories = paretoData.filter((item) => item.isVitalFew);
  const vitalFewCombinedPct =
    vitalFewCategories.length > 0
      ? vitalFewCategories[vitalFewCategories.length - 1].cumulativePct
      : 0;

  return {
    totalIncome,
    totalExpense,
    netBalance,
    savingsRatePct,
    dailyAverageExpense,
    periodDays,
    paretoData,
    vitalFewCategories,
    vitalFewCombinedPct,
  };
}

/**
 * Module C1: Statistical Process Control (SPC) Anomaly Detection
 * Compares current month spending against historical months (monthKey < currentMonthKey).
 * UCL = μ + 1.5σ
 */
export function computeSpcAnomalies(transactions: Transaction[]): SpcCategoryResult[] {
  const currentMonthKey = getCurrentMonthKey();

  const historicalMonthSet = new Set<string>();
  for (const tx of transactions) {
    const mk = tx.date.slice(0, 7);
    if (mk < currentMonthKey) {
      historicalMonthSet.add(mk);
    }
  }
  const historicalMonths = Array.from(historicalMonthSet).sort();

  return EXPENSE_CATEGORIES.map((category) => {
    const currentMonthSpend = transactions
      .filter(
        (tx) =>
          tx.type === 'Gider' &&
          tx.category === category &&
          tx.date.startsWith(currentMonthKey)
      )
      .reduce((sum, tx) => sum + tx.amount, 0);

    const monthlyValues = historicalMonths.map((mk) =>
      transactions
        .filter(
          (tx) =>
            tx.type === 'Gider' && tx.category === category && tx.date.startsWith(mk)
        )
        .reduce((sum, tx) => sum + tx.amount, 0)
    );

    const n = monthlyValues.length;
    if (n === 0) {
      return {
        category,
        currentMonthSpend,
        historicalMean: 0,
        historicalStdDev: 0,
        ucl: 0,
        isAnomaly: false,
        deviationFromMeanPct: 0,
        excessOverUcl: 0,
        historicalMonthsCount: 0,
      };
    }

    const mean = monthlyValues.reduce((s, v) => s + v, 0) / n;
    const variance =
      n > 1
        ? monthlyValues.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / (n - 1)
        : 0;
    const stdDev = Math.sqrt(variance);
    const ucl = mean + 1.5 * stdDev;

    const isAnomaly = currentMonthSpend > ucl && currentMonthSpend > 0;
    const deviationFromMeanPct =
      mean > 0 ? ((currentMonthSpend - mean) / mean) * 100 : 0;
    const excessOverUcl = Math.max(0, currentMonthSpend - ucl);

    return {
      category,
      currentMonthSpend,
      historicalMean: mean,
      historicalStdDev: stdDev,
      ucl,
      isAnomaly,
      deviationFromMeanPct,
      excessOverUcl,
      historicalMonthsCount: n,
    };
  });
}

/**
 * Shewhart SPC Control Chart time-series for a given expense category.
 * Control limits (CL = μ, UCL = μ + 1.5σ, LCL = max(0, μ - 1.5σ)) are derived
 * from historical months (monthKey < currentMonthKey).
 */
export function computeSpcControlChart(
  transactions: Transaction[],
  category: ExpenseCategory
): SpcControlChartSeries {
  const currentMonthKey = getCurrentMonthKey();

  const monthSet = new Set<string>([currentMonthKey]);
  for (const tx of transactions) {
    const mk = tx.date.slice(0, 7);
    if (mk <= currentMonthKey) {
      monthSet.add(mk);
    }
  }
  const allMonths = Array.from(monthSet).sort();
  const historicalMonths = allMonths.filter((mk) => mk < currentMonthKey);

  const spendForMonth = (mk: string) =>
    transactions
      .filter(
        (tx) =>
          tx.type === 'Gider' &&
          tx.category === category &&
          tx.date.startsWith(mk)
      )
      .reduce((sum, tx) => sum + tx.amount, 0);

  const histValues = historicalMonths.map(spendForMonth);
  const n = histValues.length;
  const mean = n > 0 ? histValues.reduce((s, v) => s + v, 0) / n : 0;
  const variance =
    n > 1
      ? histValues.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / (n - 1)
      : 0;
  const stdDev = Math.sqrt(variance);
  const ucl = mean + 1.5 * stdDev;
  const lcl = Math.max(0, mean - 1.5 * stdDev);

  const displayMonths = allMonths.slice(-6);
  const points: SpcControlChartPoint[] = displayMonths.map((mk) => {
    const spend = spendForMonth(mk);
    const isOutOfControl =
      n > 0 && ((spend > ucl && spend > 0) || (lcl > 0 && spend < lcl));
    return {
      monthKey: mk,
      label: formatMonthLabel(mk),
      spend,
      mean,
      ucl,
      lcl,
      isOutOfControl,
      isCurrentMonth: mk === currentMonthKey,
    };
  });

  return {
    category,
    points,
    mean,
    stdDev,
    ucl,
    lcl,
  };
}

/**
 * Module C2: 3-Month Simple Moving Average (SMA) Forecasting
 */
export function computeExpenseForecasting(transactions: Transaction[]): ForecastingResult {
  const monthTotals = new Map<string, number>();
  const currentMonthKey = getCurrentMonthKey();

  // Gather all months up to current month
  for (const tx of transactions) {
    if (tx.type === 'Gider') {
      const mk = tx.date.slice(0, 7);
      monthTotals.set(mk, (monthTotals.get(mk) ?? 0) + tx.amount);
    }
  }
  if (!monthTotals.has(currentMonthKey)) {
    monthTotals.set(currentMonthKey, 0);
  }

  const sortedMonths = Array.from(monthTotals.keys()).sort();
  const recentMonths = sortedMonths.slice(-6);

  const series: MonthlyExpensePoint[] = recentMonths.map((mk, idx) => {
    const actual = monthTotals.get(mk) ?? 0;
    let sma: number | null = null;
    if (idx >= 2) {
      const m0 = monthTotals.get(recentMonths[idx - 2]) ?? 0;
      const m1 = monthTotals.get(recentMonths[idx - 1]) ?? 0;
      const m2 = actual;
      sma = (m0 + m1 + m2) / 3;
    }
    return {
      monthKey: mk,
      label: formatMonthLabel(mk),
      actualExpense: actual,
      smaForecast: sma,
      isForecast: false,
    };
  });

  const lastThreeMonths = recentMonths.slice(-3);
  const predictedExpense =
    lastThreeMonths.length > 0
      ? lastThreeMonths.reduce((sum, mk) => sum + (monthTotals.get(mk) ?? 0), 0) /
        lastThreeMonths.length
      : 0;

  const latestMonthKey = recentMonths[recentMonths.length - 1] ?? currentMonthKey;
  const nextMonthKey = getNextMonthKey(latestMonthKey);
  const nextMonthLabel = `${formatMonthLabel(nextMonthKey)} (Tahmin)`;

  series.push({
    monthKey: nextMonthKey,
    label: nextMonthLabel,
    actualExpense: null,
    smaForecast: predictedExpense,
    isForecast: true,
  });

  const currentMonthExpense = monthTotals.get(currentMonthKey) ?? 0;
  const projectedChangePct =
    currentMonthExpense > 0
      ? ((predictedExpense - currentMonthExpense) / currentMonthExpense) * 100
      : 0;

  return {
    series,
    nextMonthLabel: formatMonthLabel(nextMonthKey),
    predictedExpense,
    currentMonthExpense,
    projectedChangePct,
    windowMonths: lastThreeMonths.map((m) => formatMonthLabel(m)),
  };
}

/**
 * Module D: Operations Research / Linear Optimization Budget Solver
 *
 * LP Formulation:
 *   min Z = sum_i (utilityWeight_i * cut_i)
 *   s.t.
 *     sum_i (currentSpend_i - cut_i) <= currentIncome - targetSavings
 *     0 <= cut_i <= maxCutRate_i * currentSpend_i
 *
 * Since this is a bounded continuous linear knapsack with a single >= constraint,
 * ordering variables ascending by utilityWeight (equivalently descending by flexibility)
 * yields the exact global optimum.
 */
export function solveOptimalBudgetLP(
  transactions: Transaction[],
  targetSavings: number
): BudgetOptimizationResult {
  const currentMonthKey = getCurrentMonthKey();
  const currentTx = transactions.filter((tx) => tx.date.startsWith(currentMonthKey));

  const currentIncome = roundKurus(
    currentTx
      .filter((tx) => tx.type === 'Gelir')
      .reduce((sum, tx) => sum + tx.amount, 0)
  );

  const spendMap = new Map<ExpenseCategory, number>();
  EXPENSE_CATEGORIES.forEach((cat) => spendMap.set(cat, 0));

  for (const tx of currentTx) {
    if (tx.type === 'Gider') {
      const cat = tx.category as ExpenseCategory;
      spendMap.set(cat, roundKurus((spendMap.get(cat) ?? 0) + tx.amount));
    }
  }

  const currentTotalSpend = roundKurus(
    Array.from(spendMap.values()).reduce((s, v) => s + v, 0)
  );
  const currentSavings = roundKurus(currentIncome - currentTotalSpend);
  const safeTargetSavings = roundKurus(Math.max(0, targetSavings));
  const targetMaxSpend = roundKurus(currentIncome - safeTargetSavings);
  const requiredCut = roundKurus(Math.max(0, currentTotalSpend - targetMaxSpend));

  // Order by ascending utilityWeight (least essential / most elastic categories cut first)
  const orderedSpecs = EXPENSE_CATEGORIES.map((cat) => ({
    spec: CATEGORY_OPTIMIZATION_SPECS[cat],
    currentSpend: spendMap.get(cat) ?? 0,
  })).sort((a, b) => a.spec.utilityWeight - b.spec.utilityWeight);

  const maxAchievableCut = roundKurus(
    orderedSpecs.reduce(
      (sum, item) => sum + item.currentSpend * item.spec.maxCutRate,
      0
    )
  );
  const maxAchievableSavings = roundKurus(
    currentIncome - (currentTotalSpend - maxAchievableCut)
  );

  const isFeasible = requiredCut <= maxAchievableCut + 0.005 && targetMaxSpend >= -0.005;
  const noCutNeeded = requiredCut <= 0.005;

  let remainingCut = Math.min(requiredCut, maxAchievableCut);
  let totalUtilityLoss = 0;

  const allocationMap = new Map<ExpenseCategory, BudgetOptimizationRow>();

  for (const { spec, currentSpend } of orderedSpecs) {
    const maxPossibleCut = roundKurus(currentSpend * spec.maxCutRate);
    const cut = roundKurus(
      remainingCut > 0 ? Math.min(remainingCut, maxPossibleCut) : 0
    );
    remainingCut = roundKurus(Math.max(0, remainingCut - cut));
    totalUtilityLoss += cut * spec.utilityWeight;

    allocationMap.set(spec.category, {
      category: spec.category,
      currentSpend,
      maxCutRate: spec.maxCutRate,
      maxPossibleCut,
      recommendedCut: cut,
      recommendedLimit: roundKurus(Math.max(0, currentSpend - cut)),
      utilityWeight: spec.utilityWeight,
      elasticityLabel: spec.elasticityLabel,
    });
  }

  // Return rows sorted by currentSpend descending for crisp executive presentation
  const rows = EXPENSE_CATEGORIES.map((cat) => allocationMap.get(cat)!).sort(
    (a, b) => b.currentSpend - a.currentSpend
  );

  const achievedCut = roundKurus(rows.reduce((s, r) => s + r.recommendedCut, 0));
  const totalRecommendedSpend = roundKurus(currentTotalSpend - achievedCut);
  const projectedSavings = roundKurus(currentIncome - totalRecommendedSpend);

  return {
    isFeasible,
    noCutNeeded,
    currentIncome,
    currentTotalSpend,
    currentSavings,
    targetSavings: safeTargetSavings,
    targetMaxSpend,
    requiredCut,
    achievedCut,
    maxAchievableCut,
    maxAchievableSavings,
    totalRecommendedSpend,
    projectedSavings,
    totalUtilityLoss,
    rows,
  };
}
