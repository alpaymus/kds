import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Calendar,
  ChevronRight,
  Lightbulb,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  computeExecutiveSummary,
  formatMonthLabel,
  formatPercent,
  formatTRY,
} from '../utils/analytics';
import { Transaction } from '../types/finance';

interface ExecutiveParetoTabProps {
  transactions: Transaction[];
  availableMonths: string[];
  selectedPeriod: string;
  onSelectPeriod: (period: string) => void;
  onOpenAiCoach: () => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    dataKey?: string;
    payload?: {
      category: string;
      amount: number;
      sharePct: number;
      cumulativePct: number;
      isVitalFew: boolean;
    };
  }>;
}

const ParetoTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }
  const item = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-md text-xs space-y-1.5 min-w-[210px]">
      <div className="font-semibold text-slate-900 border-b border-slate-100 pb-1">
        {item.category}
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-500">Harcama Tutarı:</span>
        <span className="font-mono-num font-semibold text-[#1E3A8A]">
          {formatTRY(item.amount)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-500">Kategori Payı:</span>
        <span className="font-mono-num font-medium text-slate-800">
          {formatPercent(item.sharePct)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-500">Kümülatif Pay:</span>
        <span className="font-mono-num font-semibold text-[#10B981]">
          {formatPercent(item.cumulativePct)}
        </span>
      </div>
      <div className="pt-1 border-t border-slate-100 text-[11px] text-slate-500">
        {item.isVitalFew
          ? 'Pareto A Grubu (Öncelikli Maliyet Odağı)'
          : 'Pareto B/C Grubu (İkincil Maliyet)'}
      </div>
    </div>
  );
};

function formatDateDMY(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export const ExecutiveParetoTab: React.FC<ExecutiveParetoTabProps> = ({
  transactions,
  availableMonths,
  selectedPeriod,
  onSelectPeriod,
  onOpenAiCoach,
}) => {
  const [activeListModal, setActiveListModal] = useState<'Gelir' | 'Gider' | null>(
    null
  );

  useEffect(() => {
    if (!activeListModal) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveListModal(null);
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [activeListModal]);

  const summary = computeExecutiveSummary(transactions, selectedPeriod);
  const periodLabel =
    selectedPeriod === 'ALL'
      ? 'Tüm Zamanlar'
      : formatMonthLabel(selectedPeriod, true);

  const incomeTransactions = useMemo(() => {
    return transactions
      .filter(
        (tx) =>
          tx.type === 'Gelir' &&
          (selectedPeriod === 'ALL' || tx.date.startsWith(selectedPeriod))
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, selectedPeriod]);

  const expenseTransactions = useMemo(() => {
    return transactions
      .filter(
        (tx) =>
          tx.type === 'Gider' &&
          (selectedPeriod === 'ALL' || tx.date.startsWith(selectedPeriod))
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, selectedPeriod]);

  const modalTransactions =
    activeListModal === 'Gelir' ? incomeTransactions : expenseTransactions;

  const vitalNames = summary.vitalFewCategories.map((c) => c.category);

  return (
    <div className="space-y-6">
      {/* Header & Period Filter */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 bg-white border border-slate-200 rounded-xl p-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Yönetici Özeti & Pareto Analizi (80/20 Kuralı)
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Seçili dönem: <span className="font-medium text-slate-700">{periodLabel}</span> ·{' '}
            {summary.periodDays} günlük analiz penceresi
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <label htmlFor="period-filter" className="text-xs font-medium text-slate-600 whitespace-nowrap">
              Dönem Filtresi:
            </label>
            <select
              id="period-filter"
              value={selectedPeriod}
              onChange={(e) => onSelectPeriod(e.target.value)}
              className="px-3 py-2 text-sm font-medium bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
            >
              {availableMonths.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthLabel(mk, true)}
                </option>
              ))}
              <option value="ALL">Tüm Zamanlar</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onOpenAiCoach}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1E3A8A] hover:bg-[#172e6e] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>✨ Yapay Zeka ile Bütçemi Yorumla</span>
          </button>
        </div>
      </div>

      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Toplam Gelir (Clickable -> Opens Income Modal) */}
        <button
          type="button"
          onClick={() => setActiveListModal('Gelir')}
          className="bg-white border border-slate-200 hover:border-emerald-300 hover:shadow-sm rounded-xl p-5 text-left w-full transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Toplam Gelir (₺)
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#10B981] transition-colors shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono-num">
            {formatTRY(summary.totalIncome)}
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between gap-2">
            <span>Sabit ve ek gelir toplamı</span>
            <span className="text-[#1E3A8A] font-medium group-hover:underline">
              Listele ({incomeTransactions.length})
            </span>
          </div>
        </button>

        {/* KPI 2: Toplam Gider (Clickable -> Opens Expense Modal) */}
        <button
          type="button"
          onClick={() => setActiveListModal('Gider')}
          className="bg-white border border-slate-200 hover:border-blue-300 hover:shadow-sm rounded-xl p-5 text-left w-full transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Toplam Gider (₺)
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#1E3A8A] transition-colors shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono-num">
            {formatTRY(summary.totalExpense)}
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between gap-2">
            <span>{summary.paretoData.length} aktif gider kategorisi</span>
            <span className="text-[#1E3A8A] font-medium group-hover:underline">
              Listele ({expenseTransactions.length})
            </span>
          </div>
        </button>

        {/* KPI 3: Net Bakiye + Tasarruf Oranı % */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Net Bakiye (₺)
            </span>
            <span
              className={`inline-flex items-center gap-1 text-xs font-semibold font-mono-num ${
                summary.savingsRatePct >= 0
                  ? 'text-[#10B981]'
                  : 'text-[#EF4444]'
              }`}
            >
              {summary.savingsRatePct >= 0 ? (
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>Tasarruf: {formatPercent(summary.savingsRatePct)}</span>
            </span>
          </div>
          <div
            className={`mt-2 text-2xl font-bold font-mono-num ${
              summary.netBalance >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
            }`}
          >
            {formatTRY(summary.netBalance)}
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Gelir − Gider net nakit akışı
          </div>
        </div>

        {/* KPI 4: Günlük Ortalama Harcama */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Günlük Ortalama Harcama (₺)
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1E3A8A] font-mono-num">
            {formatTRY(summary.dailyAverageExpense)}
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {summary.periodDays} gün üzerinden günlük harcama hızı
          </div>
        </div>
      </div>

      {/* Pareto Chart + Engineering Insight */}
      {summary.paretoData.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            Seçili dönem için gider kaydı bulunmamaktadır.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Sol panelden yeni bir gider ekleyerek Pareto analizini başlatabilirsiniz.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          {/* Combination Pareto Chart */}
          <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Pareto Harcama Dağılımı ve Kümülatif Etki Grafiği
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kategoriler harcama tutarına göre azalan sırada dizilmiştir (%80 kesme sınırı kırmızı kesikli çizgi ile gösterilir).
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#1E3A8A] inline-block" />
                  <span>Öncelikli (%80)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-slate-400 inline-block" />
                  <span>Diğer</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#10B981] inline-block" />
                  <span>Kümülatif %</span>
                </span>
              </div>
            </div>

            <div className="mt-5 h-[360px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={summary.paretoData}
                  margin={{ top: 16, right: 20, left: 8, bottom: 28 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    interval={0}
                    angle={-16}
                    textAnchor="end"
                    height={56}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    tickFormatter={(val: number) =>
                      `${new Intl.NumberFormat('tr-TR', { notation: 'compact' }).format(val)} ₺`
                    }
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#475569' }}
                    tickFormatter={(val: number) => `%${val}`}
                  />
                  <Tooltip content={<ParetoTooltip />} />
                  <ReferenceLine
                    yAxisId="right"
                    y={80}
                    stroke="#EF4444"
                    strokeDasharray="6 4"
                    strokeWidth={1.75}
                    label={{
                      value: '%80 Pareto Eşiği',
                      position: 'insideTopRight',
                      fill: '#EF4444',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="amount"
                    name="Harcama (₺)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={54}
                  >
                    {summary.paretoData.map((entry) => (
                      <Cell
                        key={entry.category}
                        fill={entry.isVitalFew ? '#1E3A8A' : '#94A3B8'}
                      />
                    ))}
                  </Bar>
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="cumulativePct"
                    name="Kümülatif Pay (%)"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#10B981', stroke: '#ffffff', strokeWidth: 1.5 }}
                    activeDot={{ r: 6 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Dynamic Engineering Insight Box + Category Breakdown */}
          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-2 text-[#1E3A8A]">
                <Lightbulb className="w-5 h-5 shrink-0" />
                <h3 className="text-base font-semibold text-slate-900">
                  Endüstri Mühendisliği İçgörüsü
                </h3>
              </div>

              <p className="mt-3 text-sm text-slate-700 leading-relaxed">
                Pareto (80/20) prensibine göre, toplam{' '}
                <span className="font-mono-num font-semibold text-slate-900">
                  {formatTRY(summary.totalExpense)}
                </span>{' '}
                giderin{' '}
                <span className="font-mono-num font-semibold text-[#1E3A8A]">
                  {formatPercent(summary.vitalFewCombinedPct)}
                </span>{' '}
                bölümü yalnızca{' '}
                <span className="font-semibold text-slate-900">
                  {vitalNames.length} temel kategoriden
                </span>{' '}
                oluşmaktadır:
              </p>

              <ul className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                {summary.vitalFewCategories.map((item, idx) => (
                  <li
                    key={item.category}
                    className="flex items-center justify-between text-xs py-1"
                  >
                    <span className="font-medium text-slate-800">
                      {idx + 1}. {item.category}
                    </span>
                    <span className="font-mono-num text-slate-600">
                      {formatTRY(item.amount)} ({formatPercent(item.sharePct)})
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                <strong className="text-slate-900">Öneri:</strong> Maliyet düşürme
                ve bütçe optimizasyonu çalışmalarını ikincil kalemler yerine ilk
                aşamada{' '}
                <span className="font-medium text-[#1E3A8A]">
                  {vitalNames.join(', ')}
                </span>{' '}
                kategorilerine odaklamak en yüksek tasarruf kaldıracını sağlar.
              </div>
            </div>

            {/* Compact Pareto Table */}
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h4 className="text-sm font-semibold text-slate-900 mb-3">
                Kategori Kümülatif Tablosu
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="text-left py-2 font-medium">Kategori</th>
                      <th className="text-right py-2 font-medium">Tutar</th>
                      <th className="text-right py-2 font-medium">Küm. %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summary.paretoData.map((row) => (
                      <tr key={row.category} className="hover:bg-slate-50">
                        <td className="py-2 pr-2 font-medium text-slate-800">
                          {row.category}
                        </td>
                        <td className="py-2 text-right font-mono-num text-slate-700">
                          {formatTRY(row.amount)}
                        </td>
                        <td
                          className={`py-2 text-right font-mono-num font-semibold ${
                            row.isVitalFew ? 'text-[#1E3A8A]' : 'text-slate-500'
                          }`}
                        >
                          {formatPercent(row.cumulativePct)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Income / Expense Breakdown Modal */}
      {activeListModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[1px] p-4"
          onClick={() => setActiveListModal(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tx-list-modal-title"
        >
          <div
            className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h3
                  id="tx-list-modal-title"
                  className="text-base font-semibold text-slate-900"
                >
                  {activeListModal === 'Gelir' ? 'Gelir Kayıtları' : 'Gider Kayıtları'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dönem: <span className="font-medium text-slate-700">{periodLabel}</span> ·{' '}
                  {modalTransactions.length}{' '}
                  {activeListModal === 'Gelir' ? 'gelir işlemi' : 'gider işlemi'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveListModal(null)}
                aria-label="Kapat"
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className={`px-5 py-3 border-b flex items-center justify-between gap-4 ${
                activeListModal === 'Gelir'
                  ? 'bg-emerald-50/70 border-emerald-100'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <span className="text-xs font-medium text-slate-600">
                {activeListModal === 'Gelir'
                  ? 'Seçili Dönem Toplam Gelir'
                  : 'Seçili Dönem Toplam Gider'}
              </span>
              <span
                className={`text-base font-bold font-mono-num ${
                  activeListModal === 'Gelir' ? 'text-[#10B981]' : 'text-slate-900'
                }`}
              >
                {activeListModal === 'Gelir' ? '+' : '-'}
                {formatTRY(
                  activeListModal === 'Gelir'
                    ? summary.totalIncome
                    : summary.totalExpense
                )}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto">
              {modalTransactions.length === 0 ? (
                <div className="py-12 px-5 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    {activeListModal === 'Gelir'
                      ? 'Seçili dönem için gelir kaydı bulunmamaktadır.'
                      : 'Seçili dönem için gider kaydı bulunmamaktadır.'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Sol panelden yeni bir kayıt ekleyebilir veya Veri Tablosu sekmesinden içe aktarabilirsiniz.
                  </p>
                </div>
              ) : (
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 sticky top-0">
                    <tr>
                      <th className="text-left px-5 py-2.5 font-semibold whitespace-nowrap">
                        Tarih
                      </th>
                      <th className="text-left px-3 py-2.5 font-semibold whitespace-nowrap">
                        Kategori
                      </th>
                      <th className="text-left px-3 py-2.5 font-semibold">
                        Açıklama
                      </th>
                      <th className="text-right px-5 py-2.5 font-semibold whitespace-nowrap">
                        Tutar (₺)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {modalTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-mono-num text-slate-600 whitespace-nowrap">
                          {formatDateDMY(tx.date)}
                        </td>
                        <td className="px-3 py-3 font-medium text-slate-800 whitespace-nowrap">
                          {tx.category}
                        </td>
                        <td className="px-3 py-3 text-slate-600 break-words">
                          {tx.description}
                        </td>
                        <td
                          className={`px-5 py-3 text-right font-mono-num font-semibold whitespace-nowrap ${
                            activeListModal === 'Gelir'
                              ? 'text-[#10B981]'
                              : 'text-slate-900'
                          }`}
                        >
                          {activeListModal === 'Gelir' ? '+' : '-'}
                          {formatTRY(tx.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveListModal(null)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
