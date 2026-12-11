import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, RotateCcw } from 'lucide-react';
import { QuickAddSidebar } from './components/QuickAddSidebar';
import { ExecutiveParetoTab } from './components/ExecutiveParetoTab';
import { AnomalyForecastTab } from './components/AnomalyForecastTab';
import { BudgetOptimizerTab } from './components/BudgetOptimizerTab';
import { DataTableTab } from './components/DataTableTab';
import { AiBudgetCoachTab } from './components/AiBudgetCoachTab';
import { generateInitialDataset } from './data/seedData';
import { Transaction } from './types/finance';
import {
  getAvailableMonths,
  getCurrentMonthKey,
} from './utils/analytics';
import { normalizeTurkishFold } from './utils/statementFilter';

const STORAGE_KEY = 'kds_personal_finance_transactions_v2';
const LEGACY_STORAGE_KEY = 'kds_personal_finance_transactions_v1';

type TabId = 'pareto' | 'anomaly' | 'optimizer' | 'table' | 'coach';

const TABS: { id: TabId; label: string }[] = [
  { id: 'pareto', label: '📈 Yönetici Özeti & Pareto Analizi' },
  { id: 'anomaly', label: '🚨 Anomali & Tahminleme' },
  { id: 'optimizer', label: '⚙️ Optimal Bütçe Planlayıcı (LP)' },
  { id: 'table', label: '📋 Veri Tablosu' },
  { id: 'coach', label: '🤖 AI Bütçe Koçu' },
];

function loadInitialTransactions(): Transaction[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return (parsed as Transaction[]).map((tx) => {
          if (
            tx.type === 'Gider' &&
            tx.category === 'Market ve Gıda' &&
            /yesevi|univers|\buniv\b/.test(normalizeTurkishFold(tx.description))
          ) {
            return { ...tx, category: 'Eğitim ve Kitap' };
          }
          return tx;
        });
      }
    }

    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw);
      if (Array.isArray(legacyParsed) && legacyParsed.length > 0) {
        const cleaned = (legacyParsed as Transaction[]).filter(
          (tx) =>
            !(
              tx.category === 'Dışarıda Yeme' &&
              tx.amount === 6500 &&
              tx.description === 'Özel Kutlama & Kalabalık Grup Restoran Ödemesi'
            )
        );
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
        return cleaned;
      }
    }
  } catch {
    // Fall back to fresh synthetic dataset
  }
  const seeded = generateInitialDataset();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
  } catch {
    // Ignore storage quota issues
  }
  return seeded;
}

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    loadInitialTransactions()
  );
  const [activeTab, setActiveTab] = useState<TabId>('pareto');
  const [selectedPeriod, setSelectedPeriod] = useState<string>(() =>
    getCurrentMonthKey()
  );
  const [resetDone, setResetDone] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch {
      // Ignore storage quota issues
    }
  }, [transactions]);

  const availableMonths = useMemo(
    () => getAvailableMonths(transactions),
    [transactions]
  );

  const currentMonthSummary = useMemo(() => {
    const mk = getCurrentMonthKey();
    let income = 0;
    let expense = 0;
    let count = 0;
    for (const tx of transactions) {
      if (tx.date.startsWith(mk)) {
        count += 1;
        if (tx.type === 'Gelir') income += tx.amount;
        else expense += tx.amount;
      }
    }
    return { income, expense, count };
  }, [transactions]);

  const handleAddTransaction = (newTx: Omit<Transaction, 'id'>) => {
    const id = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const created: Transaction = { id, ...newTx };
    setTransactions((prev) => [created, ...prev]);

    // If user adds a transaction to a different month, keep current period or switch if desired;
    // keeping current view reactive ensures immediate feedback.
    const txMonth = newTx.date.slice(0, 7);
    if (
      selectedPeriod !== 'ALL' &&
      selectedPeriod !== txMonth &&
      txMonth === getCurrentMonthKey()
    ) {
      setSelectedPeriod(txMonth);
    }
  };

  const handleImportTransactions = (items: Omit<Transaction, 'id'>[]) => {
    const baseTime = Date.now();
    const created: Transaction[] = items.map((item, idx) => ({
      id: `tx-${baseTime}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      ...item,
    }));
    setTransactions((prev) => [...created, ...prev]);

    if (
      created.length > 0 &&
      selectedPeriod !== 'ALL' &&
      !created.some((tx) => tx.date.startsWith(selectedPeriod))
    ) {
      const latestImportedMonth = created
        .map((tx) => tx.date.slice(0, 7))
        .sort()
        .pop();
      if (latestImportedMonth) {
        setSelectedPeriod(latestImportedMonth);
      }
    }
  };

  const handleUpdateTransaction = (updated: Transaction) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === updated.id ? updated : tx))
    );
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
  };

  const handleClearAllTransactions = () => {
    setTransactions([]);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Ignore storage quota issues
    }
  };

  const handleResetDemoData = () => {
    const fresh = generateInitialDataset();
    setTransactions(fresh);
    setSelectedPeriod(getCurrentMonthKey());
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Ignore storage quota issues
    }
    setResetDone(true);
    window.setTimeout(() => setResetDone(false), 2500);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Top Executive Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div className="flex items-center justify-between gap-3 shrink-0">
            <h1 className="text-base font-bold tracking-tight text-[#1E3A8A] whitespace-nowrap">
              Kişisel Finans ve Karar Destek Sistemi (KDS)
            </h1>
            <button
              type="button"
              onClick={handleResetDemoData}
              title="Yeni eklenen verileri kaldırıp varsayılan test verilerine dön"
              className={`xl:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                resetDone
                  ? 'bg-emerald-50 text-[#10B981] border-emerald-200'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
              }`}
            >
              {resetDone ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{resetDone ? 'Sıfırlandı' : 'Test Verisi'}</span>
            </button>
          </div>

          <nav
            aria-label="KDS Analiz Modülleri"
            className="flex items-center gap-1 overflow-x-auto pb-1 xl:pb-0 min-w-0"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden xl:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetDemoData}
              title="Yeni eklenen verileri kaldırıp varsayılan test verilerine dön"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                resetDone
                  ? 'bg-emerald-50 text-[#10B981] border-emerald-200'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
              }`}
            >
              {resetDone ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{resetDone ? 'Test Verisi Yüklendi' : 'Test Verisine Dön'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace: Persistent Left Sidebar + Active Tab Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <QuickAddSidebar
            onAddTransaction={handleAddTransaction}
            onImportTransactions={handleImportTransactions}
            currentIncome={currentMonthSummary.income}
            currentExpense={currentMonthSummary.expense}
            currentTransactionCount={currentMonthSummary.count}
          />

          <section className="flex-1 min-w-0 w-full">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeTab === 'pareto' && (
                  <ExecutiveParetoTab
                    transactions={transactions}
                    availableMonths={availableMonths}
                    selectedPeriod={selectedPeriod}
                    onSelectPeriod={setSelectedPeriod}
                    onOpenAiCoach={() => setActiveTab('coach')}
                  />
                )}
                {activeTab === 'anomaly' && (
                  <AnomalyForecastTab transactions={transactions} />
                )}
                {activeTab === 'optimizer' && (
                  <BudgetOptimizerTab transactions={transactions} />
                )}
                {activeTab === 'table' && (
                  <DataTableTab
                    transactions={transactions}
                    availableMonths={availableMonths}
                    onImportTransactions={handleImportTransactions}
                    onUpdateTransaction={handleUpdateTransaction}
                    onDeleteTransaction={handleDeleteTransaction}
                    onClearAllTransactions={handleClearAllTransactions}
                    onResetDemoData={handleResetDemoData}
                  />
                )}
                {activeTab === 'coach' && (
                  <AiBudgetCoachTab transactions={transactions} />
                )}
              </motion.div>
            </AnimatePresence>
          </section>
        </div>
      </main>
    </div>
  );
}
