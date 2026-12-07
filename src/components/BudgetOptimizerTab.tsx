import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Calculator, CheckCircle2, Sliders } from 'lucide-react';
import {
  formatMonthLabel,
  formatPercent,
  formatTRY,
  getCurrentMonthKey,
  solveOptimalBudgetLP,
} from '../utils/analytics';
import { Transaction } from '../types/finance';

interface BudgetOptimizerTabProps {
  transactions: Transaction[];
}

interface LpTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
  }>;
}

const LpChartTooltip: React.FC<LpTooltipProps> = ({ active, label, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-md text-xs space-y-1.5 min-w-[200px]">
      <div className="font-semibold text-slate-900 border-b border-slate-100 pb-1">
        {label}
      </div>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4">
          <span className="text-slate-600">{entry.name}:</span>
          <span
            className="font-mono-num font-semibold"
            style={{ color: entry.color }}
          >
            {formatTRY(entry.value ?? 0)}
          </span>
        </div>
      ))}
    </div>
  );
};

export const BudgetOptimizerTab: React.FC<BudgetOptimizerTabProps> = ({
  transactions,
}) => {
  const [targetInput, setTargetInput] = useState<string>('5000');
  const [appliedTarget, setAppliedTarget] = useState<number>(5000);
  const [inputError, setInputError] = useState<string | null>(null);

  const result = solveOptimalBudgetLP(transactions, appliedTarget);
  const currentMonthLabel = formatMonthLabel(getCurrentMonthKey());

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    setInputError(null);
    const val = Number(targetInput.replace(',', '.').trim());
    if (Number.isNaN(val) || val < 0) {
      setInputError('Lütfen 0 veya pozitif geçerli bir tasarruf tutarı giriniz.');
      return;
    }
    setAppliedTarget(val);
  };

  const chartData = result.rows.map((r) => ({
    category: r.category,
    currentSpend: r.currentSpend,
    recommendedLimit: r.recommendedLimit,
  }));

  return (
    <div className="space-y-6">
      {/* LP Header & Solver Input */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div className="max-w-2xl">
            <h2 className="text-lg font-semibold text-slate-900">
              Optimal Bütçe Planlayıcı (Doğrusal Optimizasyon / LP Modeli)
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {currentMonthLabel} gelir ve harcamalarınızı baz alarak, kategori
              esneklik sınırları altında{' '}
              <span className="font-medium text-slate-700">
                toplam fayda kaybını minimize eden
              </span>{' '}
              optimal kesinti planını hesaplar.
            </p>
          </div>

          <form
            onSubmit={handleCalculate}
            className="flex flex-col sm:flex-row sm:items-end gap-3 shrink-0"
          >
            <div>
              <label
                htmlFor="target-savings-input"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Hedeflenen Aylık Tasarruf Tutarı (₺)
              </label>
              <div className="relative">
                <input
                  id="target-savings-input"
                  type="number"
                  min="0"
                  step="100"
                  value={targetInput}
                  onChange={(e) => {
                    setTargetInput(e.target.value);
                    if (inputError) setInputError(null);
                  }}
                  className="w-full sm:w-56 pl-3 pr-8 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A] font-mono-num"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                  ₺
                </span>
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#1E3A8A] hover:bg-[#172e6e] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Calculator className="w-4 h-4 shrink-0" />
              <span>Optimal Bütçeyi Hesapla</span>
            </button>
          </form>
        </div>

        {inputError && (
          <p className="mt-2 text-xs text-[#EF4444] font-medium">{inputError}</p>
        )}
      </div>

      {/* LP Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Mevcut Ay Geliri (I)
          </div>
          <div className="mt-1.5 text-xl font-bold text-slate-900 font-mono-num">
            {formatTRY(result.currentIncome)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Mevcut Toplam Gider
          </div>
          <div className="mt-1.5 text-xl font-bold text-slate-900 font-mono-num">
            {formatTRY(result.currentTotalSpend)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Gerekli Toplam Kesinti
          </div>
          <div className="mt-1.5 text-xl font-bold text-[#1E3A8A] font-mono-num">
            {formatTRY(result.requiredCut)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Maks. Uygulanabilir Tasarruf
          </div>
          <div className="mt-1.5 text-xl font-bold text-[#10B981] font-mono-num">
            {formatTRY(result.maxAchievableSavings)}
          </div>
        </div>
      </div>

      {/* Feasibility Status Banner */}
      {!result.isFeasible ? (
        <div
          role="alert"
          className="bg-red-50/70 border border-red-200 rounded-xl p-5 flex items-start gap-3.5"
        >
          <div className="w-9 h-9 rounded-lg bg-[#EF4444] text-white flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Matematiksel Olarak Uygulanamaz (Infeasible Solution)
            </h3>
            <p className="text-sm text-red-900 mt-1 leading-relaxed">
              Hedeflenen{' '}
              <span className="font-mono-num font-semibold">
                {formatTRY(result.targetSavings)}
              </span>{' '}
              tasarrufa ulaşmak için{' '}
              <span className="font-mono-num font-semibold">
                {formatTRY(result.requiredCut)}
              </span>{' '}
              kesinti gerekmektedir; ancak kategori esneklik kısıtları (ör.
              Kira %0 sabit) altında yapılabilecek maksimum toplam kesinti{' '}
              <span className="font-mono-num font-semibold">
                {formatTRY(result.maxAchievableCut)}
              </span>{' '}
              tutarındadır. Mevcut kısıtlarla ulaşılabilecek en yüksek aylık
              tasarruf{' '}
              <span className="font-mono-num font-semibold">
                {formatTRY(result.maxAchievableSavings)}
              </span>{' '}
              olarak hesaplanmıştır. Aşağıdaki tabloda sınır değer çözümü
              gösterilmektedir.
            </p>
          </div>
        </div>
      ) : result.noCutNeeded ? (
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-5 flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-lg bg-[#10B981] text-white flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Hedef Tasarruf Halihazırda Sağlanıyor
            </h3>
            <p className="text-sm text-emerald-900 mt-0.5">
              Mevcut net bakiyeniz (
              <span className="font-mono-num font-semibold">
                {formatTRY(result.currentSavings)}
              </span>
              ) hedeflediğiniz{' '}
              <span className="font-mono-num font-semibold">
                {formatTRY(result.targetSavings)}
              </span>{' '}
              tasarruf tutarının üzerindedir. Ek kesintiye gerek yoktur.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-5 flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-lg bg-[#10B981] text-white flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Optimal Bütçe Çözümü Bulundu (Feasible Optimum)
            </h3>
            <p className="text-sm text-emerald-900 mt-0.5">
              Toplam{' '}
              <span className="font-mono-num font-semibold">
                {formatTRY(result.achievedCut)}
              </span>{' '}
              tutarında kesinti öncelikle en yüksek esnekliğe sahip (en düşük
              fayda ağırlıklı) kategorilerden yapılarak{' '}
              <span className="font-mono-num font-semibold">
                {formatTRY(result.projectedSavings)}
              </span>{' '}
              tasarruf hedefine ulaşıldı.
            </p>
          </div>
        </div>
      )}

      {/* Comparison Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#1E3A8A]" />
            <h3 className="text-base font-semibold text-slate-900">
              Optimal Bütçe Dağılım Tablosu
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Kısıt: Toplam Önerilen Harcama ≤{' '}
            <span className="font-mono-num font-medium text-slate-800">
              {formatTRY(Math.max(0, result.targetMaxSpend))}
            </span>
          </span>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="text-left py-2.5 pr-4 font-medium">Kategori</th>
                <th className="text-left py-2.5 px-3 font-medium">
                  Kesinti Esnekliği (Kısıt)
                </th>
                <th className="text-right py-2.5 px-3 font-medium">
                  Mevcut Harcama (₺)
                </th>
                <th className="text-right py-2.5 px-3 font-medium">
                  Önerilen Yeni Limit (₺)
                </th>
                <th className="text-right py-2.5 pl-3 font-medium">
                  Yapılacak Kesinti (₺)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.rows.map((row) => {
                const cutShare =
                  row.currentSpend > 0
                    ? (row.recommendedCut / row.currentSpend) * 100
                    : 0;
                return (
                  <tr key={row.category} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      {row.category}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600">
                      {row.elasticityLabel}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-slate-700">
                      {formatTRY(row.currentSpend)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold text-[#1E3A8A]">
                      {formatTRY(row.recommendedLimit)}
                    </td>
                    <td
                      className={`py-3 pl-3 text-right font-mono-num font-semibold ${
                        row.recommendedCut > 0
                          ? 'text-[#EF4444]'
                          : 'text-slate-400'
                      }`}
                    >
                      {row.recommendedCut > 0
                        ? `-${formatTRY(row.recommendedCut)} (${formatPercent(cutShare, 0)})`
                        : '0 ₺'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50/70 font-semibold text-slate-900">
                <td className="py-3 pr-4">Toplam</td>
                <td className="py-3 px-3 text-xs font-normal text-slate-500">
                  Fayda kaybı minimize edildi
                </td>
                <td className="py-3 px-3 text-right font-mono-num">
                  {formatTRY(result.currentTotalSpend)}
                </td>
                <td className="py-3 px-3 text-right font-mono-num text-[#1E3A8A]">
                  {formatTRY(result.totalRecommendedSpend)}
                </td>
                <td className="py-3 pl-3 text-right font-mono-num text-[#10B981]">
                  -{formatTRY(result.achievedCut)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Visual Comparison Bar Chart + Mathematical Formulation */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
            Mevcut Harcama vs. Önerilen Optimal Limit
          </h3>
          <div className="mt-4 h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 12, right: 16, left: 8, bottom: 28 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#E2E8F0"
                  vertical={false}
                />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  interval={0}
                  angle={-16}
                  textAnchor="end"
                  height={56}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  tickFormatter={(val: number) =>
                    `${new Intl.NumberFormat('tr-TR', { notation: 'compact' }).format(val)} ₺`
                  }
                />
                <Tooltip content={<LpChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="currentSpend"
                  name="Mevcut Harcama (₺)"
                  fill="#94A3B8"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="recommendedLimit"
                  name="Önerilen Limit (₺)"
                  fill="#10B981"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-base font-semibold text-slate-900 pb-2 border-b border-slate-100">
            Matematiksel LP Formülasyonu
          </h3>
          <div className="text-xs text-slate-600 space-y-2.5 leading-relaxed">
            <div>
              <div className="font-semibold text-slate-800">Karar Değişkeni:</div>
              <div className="font-mono-num text-[11px] bg-slate-50 border border-slate-200 rounded-md p-2 mt-1 text-slate-800">
                xᵢ ≥ 0 : i kategorisindeki kesinti tutarı (₺)
              </div>
            </div>
            <div>
              <div className="font-semibold text-slate-800">Amaç Fonksiyonu (Fayda Kaybı Min.):</div>
              <div className="font-mono-num text-[11px] bg-slate-50 border border-slate-200 rounded-md p-2 mt-1 text-slate-800">
                min Z = Σ wᵢ · xᵢ
              </div>
            </div>
            <div>
              <div className="font-semibold text-slate-800">Kısıtlar:</div>
              <div className="font-mono-num text-[11px] bg-slate-50 border border-slate-200 rounded-md p-2 mt-1 text-slate-800 space-y-1">
                <div>1) Σ (Cᵢ − xᵢ) ≤ Gelir − Tasarruf Hedefi</div>
                <div>2) 0 ≤ xᵢ ≤ αᵢ · Cᵢ (Esneklik Üst Sınırı)</div>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 pt-1">
              Algoritma, zorunlu kalemleri (Kira %0) koruyarak kesintileri en
              yüksek esneklik katsayısına (αᵢ) sahip kategorilerden başlatır.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
