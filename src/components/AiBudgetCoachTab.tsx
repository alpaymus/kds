import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Code2,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Transaction } from '../types/finance';
import {
  computeExecutiveSummary,
  computeExpenseForecasting,
  computeSpcAnomalies,
  formatMonthLabel,
  formatPercent,
  formatTRY,
  getCurrentMonthKey,
} from '../utils/analytics';
import { MarkdownRenderer } from './MarkdownRenderer';

interface AiBudgetCoachTabProps {
  transactions: Transaction[];
}

export const AiBudgetCoachTab: React.FC<AiBudgetCoachTabProps> = ({
  transactions,
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [advice, setAdvice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [showContextJson, setShowContextJson] = useState<boolean>(false);

  const currentMonthKey = getCurrentMonthKey();
  const currentMonthLabel = formatMonthLabel(currentMonthKey);

  const financialContext = useMemo(() => {
    const exec = computeExecutiveSummary(transactions, currentMonthKey);
    const spc = computeSpcAnomalies(transactions);
    const anomalies = spc.filter((r) => r.isAnomaly);
    const forecast = computeExpenseForecasting(transactions);

    return {
      monthLabel: currentMonthLabel,
      totalIncome: Math.round(exec.totalIncome * 100) / 100,
      totalExpense: Math.round(exec.totalExpense * 100) / 100,
      netBalance: Math.round(exec.netBalance * 100) / 100,
      savingsRatePct: Math.round(exec.savingsRatePct * 10) / 10,
      paretoTopCategories: exec.vitalFewCategories.map((c) => ({
        category: c.category,
        amount: Math.round(c.amount * 100) / 100,
        sharePct: Math.round(c.sharePct * 10) / 10,
        cumulativePct: Math.round(c.cumulativePct * 10) / 10,
      })),
      anomalies: anomalies.map((a) => ({
        category: a.category,
        currentMonthSpend: Math.round(a.currentMonthSpend * 100) / 100,
        historicalMean: Math.round(a.historicalMean * 100) / 100,
        ucl: Math.round(a.ucl * 100) / 100,
        deviationFromMeanPct: Math.round(a.deviationFromMeanPct * 10) / 10,
      })),
      forecastNextMonth: {
        nextMonthLabel: forecast.nextMonthLabel,
        predictedExpense: Math.round(forecast.predictedExpense * 100) / 100,
        projectedChangePct: Math.round(forecast.projectedChangePct * 10) / 10,
      },
    };
  }, [transactions, currentMonthKey, currentMonthLabel]);

  const handleAnalyze = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/budget-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(financialContext),
      });

      const data = (await response.json().catch(() => ({}))) as {
        advice?: string;
        error?: string;
        generatedAt?: string;
      };

      if (!response.ok) {
        throw new Error(
          data.error ||
            'Yapay zeka koçuna şu anda erişilemiyor. Lütfen daha sonra tekrar deneyiniz.'
        );
      }

      if (!data.advice) {
        throw new Error('Modelden geçerli bir yanıt alınamadı.');
      }

      setAdvice(data.advice);
      setGeneratedAt(data.generatedAt ?? new Date().toISOString());
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Bağlantı hatası oluştu. Lütfen tekrar deneyiniz.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Action Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#1E3A8A] text-white flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Gemini AI Bütçe Koçu
                </h2>
                <p className="text-xs text-slate-500">
                  Endüstri Mühendisliği KDS Metrikleri + Yapay Zeka Finans Danışmanlığı
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600 mt-3 leading-relaxed">
              {currentMonthLabel} ayına ait gelir, gider, Pareto 80/20 odak
              kategorileri, SPC anomali uyarıları ve 3 aylık hareketli ortalama
              tahmin verileriniz analiz edilerek size özel 3 adımlı eylem planı
              oluşturulur.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowContextJson((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Code2 className="w-4 h-4 text-slate-500 shrink-0" />
              <span>
                {showContextJson ? 'Veri Özetini Gizle' : 'Analiz Verisini Gör'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#1E3A8A] hover:bg-[#172e6e] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Analiz Ediliyor...</span>
                </>
              ) : advice ? (
                <>
                  <RefreshCw className="w-4 h-4 shrink-0" />
                  <span>Yeniden Analiz Et</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Analiz Et ve Tavsiye Ver</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Live Financial Context Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">
            Mevcut Ay Gelir / Gider
          </div>
          <div className="mt-1.5 text-sm font-bold text-slate-900 font-mono-num">
            {formatTRY(financialContext.totalIncome)} /{' '}
            {formatTRY(financialContext.totalExpense)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Net: {formatTRY(financialContext.netBalance)} (Tasarruf:{' '}
            {formatPercent(financialContext.savingsRatePct)})
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">
            Pareto Odak Kategorileri (%80)
          </div>
          <div className="mt-1.5 text-sm font-semibold text-[#1E3A8A] truncate">
            {financialContext.paretoTopCategories.length > 0
              ? financialContext.paretoTopCategories
                  .map((c) => c.category)
                  .join(', ')
              : 'Veri yok'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {financialContext.paretoTopCategories.length} öncelikli maliyet kalemi
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">
            SPC Anomali Durumu
          </div>
          <div
            className={`mt-1.5 text-sm font-bold flex items-center gap-1.5 ${
              financialContext.anomalies.length > 0
                ? 'text-[#EF4444]'
                : 'text-[#10B981]'
            }`}
          >
            {financialContext.anomalies.length > 0 ? (
              <>
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {financialContext.anomalies.length} Anomali (
                  {financialContext.anomalies.map((a) => a.category).join(', ')})
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Kontrol Limitleri Dahilinde</span>
              </>
            )}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Eşik değer: μ + 1.5σ
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">
            {financialContext.forecastNextMonth.nextMonthLabel} Tahmini
          </div>
          <div className="mt-1.5 text-sm font-bold text-slate-900 font-mono-num">
            {formatTRY(financialContext.forecastNextMonth.predictedExpense)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            3 Aylık Hareketli Ortalama (SMA-3)
          </div>
        </div>
      </div>

      {/* Optional JSON Context Inspector */}
      {showContextJson && (
        <div className="bg-slate-900 text-slate-100 rounded-xl p-4 border border-slate-800 overflow-x-auto">
          <div className="text-xs font-medium text-slate-400 mb-2">
            Gemini API&apos;ye Gönderilen Güncel JSON Özeti
          </div>
          <pre className="text-xs font-mono leading-relaxed text-emerald-300">
            {JSON.stringify(financialContext, null, 2)}
          </pre>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div
          role="status"
          className="bg-white border border-slate-200 rounded-xl p-10 flex flex-col items-center justify-center text-center"
        >
          <Loader2 className="w-8 h-8 text-[#1E3A8A] animate-spin" />
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Gemini verilerinizi analiz ediyor...
          </p>
          <p className="mt-1 text-xs text-slate-500 max-w-md">
            Pareto harcama dağılımı, SPC kontrol limitleri ve SMA-3 tahminleme
            metriklerinize göre kişiselleştirilmiş finansal aksiyon planı
            hazırlanıyor.
          </p>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div
          role="alert"
          className="bg-red-50/70 border border-red-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#EF4444] text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Analiz Tamamlanamadı
              </h3>
              <p className="text-sm text-red-900 mt-1 leading-relaxed">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleAnalyze}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#EF4444] hover:bg-red-600 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start"
          >
            Tekrar Dene
          </button>
        </div>
      )}

      {/* Rendered Advice Output */}
      {!loading && !error && advice && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#1E3A8A]" />
              <span className="text-sm font-semibold text-slate-900">
                Kişiselleştirilmiş Finansal Danışmanlık Raporu
              </span>
            </div>
            {generatedAt && (
              <span className="text-xs text-slate-500 font-mono-num">
                Oluşturulma:{' '}
                {new Date(generatedAt).toLocaleTimeString('tr-TR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            )}
          </div>

          <MarkdownRenderer content={advice} />
        </div>
      )}

      {/* Initial Empty State */}
      {!loading && !error && !advice && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-[#1E3A8A] flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            Yapay Zeka Destekli Bütçe Yorumlamaya Hazır
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 max-w-lg mx-auto">
            Yukarıdaki <strong>&ldquo;Analiz Et ve Tavsiye Ver&rdquo;</strong>{' '}
            butonuna tıklayarak mevcut ay metriklerinize göre durum
            değerlendirmesi, anomali risk analizi ve 3 somut aksiyon önerisi
            alabilirsiniz.
          </p>
        </div>
      )}
    </div>
  );
};
