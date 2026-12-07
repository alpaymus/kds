export type TransactionType = 'Gider' | 'Gelir';

export type ExpenseCategory =
  | 'Kira ve Faturalar'
  | 'Market ve Gıda'
  | 'Dışarıda Yeme'
  | 'Ulaşım ve Yakıt'
  | 'Eğlence ve Sosyal'
  | 'Giyim ve Kişisel'
  | 'Eğitim ve Kitap';

export type IncomeCategory = 'Maaş/Burs' | 'Ek Gelir';

export type Category = ExpenseCategory | IncomeCategory;

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: Category;
  amount: number;
  description: string;
}

export interface ParetoItem {
  category: ExpenseCategory;
  amount: number;
  sharePct: number;
  cumulativeAmount: number;
  cumulativePct: number;
  isVitalFew: boolean;
}

export interface ExecutiveSummary {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  savingsRatePct: number;
  dailyAverageExpense: number;
  periodDays: number;
  paretoData: ParetoItem[];
  vitalFewCategories: ParetoItem[];
  vitalFewCombinedPct: number;
}

export interface SpcCategoryResult {
  category: ExpenseCategory;
  currentMonthSpend: number;
  historicalMean: number;
  historicalStdDev: number;
  ucl: number;
  isAnomaly: boolean;
  deviationFromMeanPct: number;
  excessOverUcl: number;
  historicalMonthsCount: number;
}

export interface SpcControlChartPoint {
  monthKey: string;
  label: string;
  spend: number;
  mean: number;
  ucl: number;
  lcl: number;
  isOutOfControl: boolean;
  isCurrentMonth: boolean;
}

export interface SpcControlChartSeries {
  category: ExpenseCategory;
  points: SpcControlChartPoint[];
  mean: number;
  stdDev: number;
  ucl: number;
  lcl: number;
}

export interface MonthlyExpensePoint {
  monthKey: string;
  label: string;
  actualExpense: number | null;
  smaForecast: number | null;
  isForecast?: boolean;
}

export interface ForecastingResult {
  series: MonthlyExpensePoint[];
  nextMonthLabel: string;
  predictedExpense: number;
  currentMonthExpense: number;
  projectedChangePct: number;
  windowMonths: string[];
}

export interface CategoryConstraintSpec {
  category: ExpenseCategory;
  maxCutRate: number; // 0.0 to 0.8
  utilityWeight: number; // higher = more essential / costly to cut
  elasticityLabel: string;
}

export interface BudgetOptimizationRow {
  category: ExpenseCategory;
  currentSpend: number;
  maxCutRate: number;
  maxPossibleCut: number;
  recommendedCut: number;
  recommendedLimit: number;
  utilityWeight: number;
  elasticityLabel: string;
}

export interface BudgetOptimizationResult {
  isFeasible: boolean;
  noCutNeeded: boolean;
  currentIncome: number;
  currentTotalSpend: number;
  currentSavings: number;
  targetSavings: number;
  targetMaxSpend: number;
  requiredCut: number;
  achievedCut: number;
  maxAchievableCut: number;
  maxAchievableSavings: number;
  totalRecommendedSpend: number;
  projectedSavings: number;
  totalUtilityLoss: number;
  rows: BudgetOptimizationRow[];
}
