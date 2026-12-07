import React, { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  Activity,
  TrendingUp,
} from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../data/seedData';
import {
  computeExpenseForecasting,
  computeSpcAnomalies,
  computeSpcControlChart,
  formatMonthLabel,
  formatPercent,
  formatTRY,
  getCurrentMonthKey,
} from '../utils/analytics';
import {
  ExpenseCategory,
  SpcControlChartPoint,
  Transaction,
} from '../types/finance';

interface AnomalyForecastTabProps {
  transactions: Transaction[];
}

interface ForecastTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    name?: string;
    value?: number | null;
    color?: string;
  }>;
}

const ForecastTooltip: React.FC<ForecastTooltipProps> = ({
  active,
  label,
  payload,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-md text-xs space-y-1.5 min-w-[200px]">
      <div className="font-semibold text-slate-900 border-b border-slate-100 pb-1">
        {label}
      </div>
      {payload.map((entry) =>
        entry.value !== null && entry.value !== undefined ? (
          <div
            key={entry.name}
            className="flex items-center justify-between gap-4"
          >
            <span className="text-slate-600">{entry.name}:</span>
            <span
              className="font-mono-num font-semibold"
              style={{ color: entry.color }}
            >
              {formatTRY(entry.value)}
            </span>
          </div>
        ) : null
      )}
    </div>
  );
};

interface SpcTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: SpcControlChartPoint;
  }>;
}

const SpcTooltip: React.FC<SpcTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }
  const p = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-md text-xs space-y-1.5 min-w-[225px]">
      <div className="font-semibold text-slate-900 border-b border-slate-100 pb-1">
        {p.label} {p.isCurrentMonth ? '(Mevcut Ay)' : ''}
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">Gerçekleşen Harcama:</span>
        <span
          className={`font-mono-num font-semibold ${
            p.isOutOfControl ? 'text-[#EF4444]' : 'text-[#1E3A8A]'
          }`}
        >
          {formatTRY(p.spend)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">Merkez Çizgisi (CL = μ):</span>
        <span className="font-mono-num font-medium text-[#10B981]">
          {formatTRY(p.mean)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">Üst Limit (UCL):</span>
        <span className="font-mono-num font-medium text-[#EF4444]">
          {formatTRY(p.ucl)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">Alt Limit (LCL):</span>
        <span className="font-mono-num font-medium text-slate-600">
          {formatTRY(p.lcl)}
        </span>
      </div>
      <div
        className={`pt-1 border-t border-slate-100 font-semibold text-[11px] ${
          p.isOutOfControl ? 'text-[#EF4444]' : 'text-[#10B981]'
        }`}
      >
        {p.isOutOfControl
          ? 'Kontrol Dışı Sinyal (Limit İhlali)'
          : 'İstatistiksel Kontrol Altında'}
      </div>
    </div>
  );
};

interface CustomSpcDotProps {
  cx?: number;
  cy?: number;
  payload?: SpcControlChartPoint;
}

const CustomSpcDot: React.FC<CustomSpcDotProps> = ({ cx, cy, payload }) => {
  if (cx === undefined || cy === undefined || !payload) return null;
  const isAlert = payload.isOutOfControl;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={isAlert ? 6.5 : 4.5}
      fill={isAlert ? '#EF4444' : '#1E3A8A'}
      stroke="#FFFFFF"
      strokeWidth={2}
    />
  );
};

export const AnomalyForecastTab: React.FC<AnomalyForecastTabProps> = ({
  transactions,
}) => {
  const spcResults = computeSpcAnomalies(transactions);
  const anomalies = spcResults.filter((r) => r.isAnomaly);
  const forecast = computeExpenseForecasting(transactions);
  const currentMonthLabel = formatMonthLabel(getCurrentMonthKey());

  const [selectedSpcCategory, setSelectedSpcCategory] =
    useState<ExpenseCategory>(() => anomalies[0]?.category ?? 'Dışarıda Yeme');

  // If dataset changes (e.g. demo reset), keep selected category valid or surface active anomaly
  useEffect(() => {
    if (!EXPENSE_CATEGORIES.includes(selectedSpcCategory)) {
      setSelectedSpcCategory(anomalies[0]?.category ?? 'Dışarıda Yeme');
    }
  }, [anomalies, selectedSpcCategory]);

  const spcChartSeries = computeSpcControlChart(
    transactions,
    selectedSpcCategory
  );
  const maxSpendInChart = Math.max(
    spcChartSeries.ucl * 1.15,
    ...spcChartSeries.points.map((p) => p.spend * 1.12),
    100
  );

  return (
    <div className="space-y-6">
      {/* Section Header: SPC */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              İstatistiksel Proses Kontrolü (SPC) — Harcama Anomali Tespiti
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {currentMonthLabel} harcamaları, geçmiş ayların ortalaması (μ) ve
              standart sapması (σ) kullanılarak{' '}
              <span className="font-mono-num font-medium text-slate-700">
                Üst Kontrol Sınırı (UCL = μ + 1.5σ)
              </span>{' '}
              ile karşılaştırılır.
            </p>
          </div>
          <div className="text-xs font-medium text-slate-600 shrink-0">
            İncelenen Kategori: {spcResults.length} · Anomali:{' '}
            <span
              className={`font-mono-num font-semibold ${
                anomalies.length > 0 ? 'text-[#EF4444]' : 'text-[#10B981]'
              }`}
            >
              {anomalies.length}
            </span>
          </div>
        </div>
      </div>

      {/* Prominent Alert Cards OR Green Nominal Card */}
      {anomalies.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {anomalies.map((item) => (
            <div
              key={item.category}
              role="alert"
              className="bg-red-50/70 border border-red-200 rounded-xl p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#EF4444] text-white flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#EF4444]">
                      Kontrol Limiti Aşıldı (UCL İhlali)
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {item.category}
                    </h3>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Ortalamadan Sapma</div>
                  <div className="text-sm font-bold text-[#EF4444] font-mono-num">
                    +{formatPercent(item.deviationFromMeanPct)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-red-200/70">
                <div>
                  <div className="text-[11px] text-slate-600">
                    Mevcut Harcama
                  </div>
                  <div className="text-sm font-bold text-[#EF4444] font-mono-num mt-0.5">
                    {formatTRY(item.currentMonthSpend)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-600">
                    Geçmiş Ort. (μ)
                  </div>
                  <div className="text-sm font-semibold text-slate-800 font-mono-num mt-0.5">
                    {formatTRY(item.historicalMean)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-600">
                    Üst Limit (UCL)
                  </div>
                  <div className="text-sm font-semibold text-slate-800 font-mono-num mt-0.5">
                    {formatTRY(item.ucl)}
                  </div>
                </div>
              </div>

              <div className="mt-3 text-xs text-red-800">
                Bu kategori, üst kontrol sınırının{' '}
                <span className="font-mono-num font-semibold">
                  {formatTRY(item.excessOverUcl)}
                </span>{' '}
                üzerinde seyretmektedir. Özel nedenli (assignable cause) sapma
                incelenmelidir.
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-5 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#10B981] text-white flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Kontrol Limitleri Dahilinde
            </h3>
            <p className="text-sm text-emerald-900 mt-0.5">
              {currentMonthLabel} döneminde hiçbir harcama kategorisi geçmiş
              verilerden hesaplanan üst kontrol sınırını (μ + 1.5σ) aşmamıştır.
              Tüm harcama süreçleri istatistiksel olarak kararlı durumdadır.
            </p>
          </div>
        </div>
      )}

      {/* Interactive Shewhart SPC Control Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#1E3A8A]" />
              <h3 className="text-base font-semibold text-slate-900">
                Shewhart SPC Kontrol Grafiği — {selectedSpcCategory}
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Seçili kategorinin son 6 aylık harcaması, Merkez Çizgisi (CL = μ),
              Üst Kontrol Sınırı (UCL = μ + 1.5σ) ve Alt Kontrol Sınırı (LCL) ile
              gösterilir. Kırmızı noktalar kontrol dışı sinyalleri temsil eder.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="flex items-center gap-2">
              <label
                htmlFor="spc-category-select"
                className="text-xs font-medium text-slate-600 whitespace-nowrap"
              >
                Kategori Seç:
              </label>
              <select
                id="spc-category-select"
                value={selectedSpcCategory}
                onChange={(e) =>
                  setSelectedSpcCategory(e.target.value as ExpenseCategory)
                }
                className="px-3 py-1.5 text-sm font-medium bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
              >
                {EXPENSE_CATEGORIES.map((cat) => {
                  const hasAlert = anomalies.some((a) => a.category === cat);
                  return (
                    <option key={cat} value={cat}>
                      {cat}
                      {hasAlert ? ' (Anomali)' : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        </div>

        {/* Control Limit Readouts */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pb-2">
          <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
            <div className="text-[11px] text-slate-500">
              Merkez Çizgisi (CL = μ)
            </div>
            <div className="text-sm font-bold text-[#10B981] font-mono-num mt-0.5">
              {formatTRY(spcChartSeries.mean)}
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
            <div className="text-[11px] text-slate-500">
              Standart Sapma (σ)
            </div>
            <div className="text-sm font-bold text-slate-800 font-mono-num mt-0.5">
              {formatTRY(spcChartSeries.stdDev)}
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
            <div className="text-[11px] text-slate-500">
              Üst Limit (UCL = μ + 1.5σ)
            </div>
            <div className="text-sm font-bold text-[#EF4444] font-mono-num mt-0.5">
              {formatTRY(spcChartSeries.ucl)}
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
            <div className="text-[11px] text-slate-500">
              Alt Limit (LCL = max(0, μ − 1.5σ))
            </div>
            <div className="text-sm font-bold text-slate-700 font-mono-num mt-0.5">
              {formatTRY(spcChartSeries.lcl)}
            </div>
          </div>
        </div>

        <div className="mt-3 h-[310px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={spcChartSeries.points}
              margin={{ top: 20, right: 28, left: 12, bottom: 12 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#E2E8F0"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#475569' }}
              />
              <YAxis
                domain={[0, Math.ceil(maxSpendInChart)]}
                tick={{ fontSize: 11, fill: '#475569' }}
                tickFormatter={(val: number) =>
                  `${new Intl.NumberFormat('tr-TR', { notation: 'compact' }).format(val)} ₺`
                }
              />
              <Tooltip content={<SpcTooltip />} />
              <ReferenceLine
                y={spcChartSeries.ucl}
                stroke="#EF4444"
                strokeDasharray="6 4"
                strokeWidth={1.75}
                label={{
                  value: `UCL: ${formatTRY(spcChartSeries.ucl)}`,
                  position: 'insideTopRight',
                  fill: '#EF4444',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              />
              <ReferenceLine
                y={spcChartSeries.mean}
                stroke="#10B981"
                strokeDasharray="4 3"
                strokeWidth={1.5}
                label={{
                  value: `CL (μ): ${formatTRY(spcChartSeries.mean)}`,
                  position: 'insideBottomRight',
                  fill: '#10B981',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              />
              {spcChartSeries.lcl > 0 && (
                <ReferenceLine
                  y={spcChartSeries.lcl}
                  stroke="#64748B"
                  strokeDasharray="3 3"
                  strokeWidth={1.25}
                  label={{
                    value: `LCL: ${formatTRY(spcChartSeries.lcl)}`,
                    position: 'insideBottomLeft',
                    fill: '#64748B',
                    fontSize: 10,
                    fontWeight: 500,
                  }}
                />
              )}
              <Line
                type="monotone"
                dataKey="spend"
                name={`${selectedSpcCategory} Harcaması`}
                stroke="#1E3A8A"
                strokeWidth={2.5}
                dot={<CustomSpcDot />}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Full SPC Control Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#1E3A8A]" />
            <h3 className="text-base font-semibold text-slate-900">
              Kategori Bazlı İstatistiksel Proses Kontrol Özeti
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Grafikte incelemek için bir kategori satırına tıklayabilirsiniz.
          </span>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="text-left py-2.5 pr-4 font-medium">Kategori</th>
                <th className="text-right py-2.5 px-3 font-medium">
                  Geçmiş Ort. (μ)
                </th>
                <th className="text-right py-2.5 px-3 font-medium">
                  Std. Sapma (σ)
                </th>
                <th className="text-right py-2.5 px-3 font-medium">
                  UCL (μ + 1.5σ)
                </th>
                <th className="text-right py-2.5 px-3 font-medium">
                  Mevcut Ay (₺)
                </th>
                <th className="text-right py-2.5 px-3 font-medium">Sapma</th>
                <th className="text-right py-2.5 pl-3 font-medium">
                  Proses Durumu
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {spcResults.map((row) => {
                const isSelected = row.category === selectedSpcCategory;
                return (
                  <tr
                    key={row.category}
                    onClick={() => setSelectedSpcCategory(row.category)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <td className="py-2.5 pr-4 font-medium text-slate-900">
                      <span
                        className={isSelected ? 'text-[#1E3A8A] font-semibold' : ''}
                      >
                        {row.category}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-700">
                      {formatTRY(row.historicalMean)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-600">
                      {formatTRY(row.historicalStdDev)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-800 font-medium">
                      {formatTRY(row.ucl)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono-num font-semibold ${
                        row.isAnomaly ? 'text-[#EF4444]' : 'text-slate-900'
                      }`}
                    >
                      {formatTRY(row.currentMonthSpend)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono-num text-xs ${
                        row.deviationFromMeanPct > 0
                          ? row.isAnomaly
                            ? 'text-[#EF4444] font-semibold'
                            : 'text-slate-600'
                          : 'text-[#10B981]'
                      }`}
                    >
                      {row.deviationFromMeanPct > 0 ? '+' : ''}
                      {formatPercent(row.deviationFromMeanPct)}
                    </td>
                    <td className="py-2.5 pl-3 text-right text-xs font-semibold">
                      {row.isAnomaly ? (
                        <span className="inline-flex items-center gap-1 text-[#EF4444]">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Anomali (UCL Aşıldı)</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#10B981]">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Kontrol Altında</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 2: 3-Month Simple Moving Average Forecasting */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#1E3A8A]" />
              <h3 className="text-base font-semibold text-slate-900">
                Talep & Harcama Tahminleme — 3 Aylık Basit Hareketli Ortalama (SMA-3)
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Son 6 aylık gerçekleşen harcama trendi ve{' '}
              <span className="font-medium text-slate-700">
                {forecast.windowMonths.join(', ')}
              </span>{' '}
              dönemleri baz alınarak gelecek ay harcama projeksiyonu hesaplanır.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 shrink-0">
            <div>
              <div className="text-xs text-slate-500">
                {forecast.nextMonthLabel} Tahmini
              </div>
              <div className="text-xl font-bold text-[#1E3A8A] font-mono-num">
                {formatTRY(forecast.predictedExpense)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Mevcut Aya Göre Fark</div>
              <div
                className={`text-sm font-semibold font-mono-num ${
                  forecast.projectedChangePct <= 0
                    ? 'text-[#10B981]'
                    : 'text-[#EF4444]'
                }`}
              >
                {forecast.projectedChangePct > 0 ? '+' : ''}
                {formatPercent(forecast.projectedChangePct)}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={forecast.series}
              margin={{ top: 16, right: 24, left: 12, bottom: 16 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#E2E8F0"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#475569' }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#475569' }}
                tickFormatter={(val: number) =>
                  `${new Intl.NumberFormat('tr-TR', { notation: 'compact' }).format(val)} ₺`
                }
              />
              <Tooltip content={<ForecastTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Line
                type="monotone"
                dataKey="actualExpense"
                name="Gerçekleşen Aylık Gider"
                stroke="#1E3A8A"
                strokeWidth={2.5}
                dot={{ r: 4.5, fill: '#1E3A8A', stroke: '#ffffff', strokeWidth: 1.5 }}
                activeDot={{ r: 6 }}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="smaForecast"
                name="3 Aylık Hareketli Ortalama (SMA)"
                stroke="#10B981"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={{ r: 4.5, fill: '#10B981', stroke: '#ffffff', strokeWidth: 1.5 }}
                activeDot={{ r: 6 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
