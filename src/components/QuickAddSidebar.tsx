import React, { useRef, useState } from 'react';
import { PlusCircle, CheckCircle2, AlertCircle, Calendar } from 'lucide-react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../data/seedData';
import { Category, Transaction, TransactionType } from '../types/finance';
import {
  formatDateDMY,
  formatTRY,
  getTodayISO,
  parseDMYToISO,
} from '../utils/analytics';

interface QuickAddSidebarProps {
  onAddTransaction: (tx: Omit<Transaction, 'id'>) => void;
  currentIncome: number;
  currentExpense: number;
  currentTransactionCount: number;
}

export const QuickAddSidebar: React.FC<QuickAddSidebarProps> = ({
  onAddTransaction,
  currentIncome,
  currentExpense,
  currentTransactionCount,
}) => {
  const [dateInput, setDateInput] = useState<string>(() =>
    formatDateDMY(getTodayISO())
  );
  const hiddenPickerRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<TransactionType>('Gider');
  const [category, setCategory] = useState<Category>('Market ve Gıda');
  const [amountStr, setAmountStr] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const availableCategories: Category[] =
    type === 'Gider' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setCategory(
      nextType === 'Gider' ? EXPENSE_CATEGORIES[1] : INCOME_CATEGORIES[0]
    );
    setError(null);
  };

  const handleDateTextChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    let formatted = digits;
    if (digits.length > 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    } else if (digits.length > 2) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    setDateInput(formatted);
    if (error) setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const isoDate = parseDMYToISO(dateInput);
    const normalized = amountStr.replace(',', '.').trim();
    const parsedAmount = Number(normalized);

    if (!isoDate) {
      setError('Lütfen geçerli bir tarih giriniz (GG/AA/YYYY).');
      return;
    }

    if (!normalized || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Tutar sıfırdan büyük pozitif bir sayı olmalıdır.');
      return;
    }

    onAddTransaction({
      date: isoDate,
      type,
      category,
      amount: Math.round(parsedAmount * 100) / 100,
      description: description.trim() || `${category} (${type})`,
    });

    setAmountStr('');
    setDescription('');
    setSuccessMsg(
      `${formatTRY(parsedAmount)} tutarında ${type.toLowerCase()} eklendi.`
    );
    window.setTimeout(() => {
      setSuccessMsg(null);
    }, 3200);
  };

  const net = currentIncome - currentExpense;

  return (
    <aside className="w-full lg:w-[310px] xl:w-[330px] shrink-0 bg-white border border-slate-200 rounded-xl p-5 h-fit lg:sticky lg:top-6">
      <div className="pb-4 border-b border-slate-100">
        <h2 className="text-base font-semibold text-slate-900">
          Hızlı İşlem Ekle
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Eklenen her kayıt tüm KDS analizlerini anlık olarak günceller.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
        {/* İşlem Türü */}
        <div>
          <span className="block text-xs font-medium text-slate-700 mb-1.5">
            İşlem Türü
          </span>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => handleTypeChange('Gider')}
              className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                type === 'Gider'
                  ? 'bg-white text-[#1E3A8A] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Gider
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('Gelir')}
              className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                type === 'Gelir'
                  ? 'bg-white text-[#10B981] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Gelir
            </button>
          </div>
        </div>

        {/* Tarih (GG/AA/YYYY) */}
        <div>
          <label
            htmlFor="quick-date"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Tarih (GG/AA/YYYY)
          </label>
          <div className="relative">
            <input
              id="quick-date"
              type="text"
              inputMode="numeric"
              maxLength={10}
              placeholder="GG/AA/YYYY"
              value={dateInput}
              onChange={(e) => handleDateTextChange(e.target.value)}
              className="w-full pl-3 pr-10 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A] font-mono-num"
            />
            <button
              type="button"
              onClick={() => {
                const picker = hiddenPickerRef.current;
                if (!picker) return;
                if (typeof picker.showPicker === 'function') {
                  picker.showPicker();
                } else {
                  picker.click();
                }
              }}
              aria-label="Takvimden tarih seç"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#1E3A8A] rounded cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
            </button>
            <input
              ref={hiddenPickerRef}
              type="date"
              tabIndex={-1}
              aria-hidden="true"
              value={parseDMYToISO(dateInput) ?? getTodayISO()}
              onChange={(e) => {
                if (e.target.value) {
                  setDateInput(formatDateDMY(e.target.value));
                  if (error) setError(null);
                }
              }}
              className="sr-only"
            />
          </div>
        </div>

        {/* Kategori */}
        <div>
          <label
            htmlFor="quick-category"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Kategori
          </label>
          <select
            id="quick-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
          >
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Tutar */}
        <div>
          <label
            htmlFor="quick-amount"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Tutar (₺)
          </label>
          <div className="relative">
            <input
              id="quick-amount"
              type="number"
              min="0.01"
              step="any"
              inputMode="decimal"
              placeholder="Örn: 1250"
              value={amountStr}
              onChange={(e) => {
                setAmountStr(e.target.value);
                if (error) setError(null);
              }}
              className="w-full pl-3 pr-9 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A] font-mono-num"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 pointer-events-none">
              ₺
            </span>
          </div>
        </div>

        {/* Açıklama */}
        <div>
          <label
            htmlFor="quick-desc"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Açıklama (İsteğe Bağlı)
          </label>
          <input
            id="quick-desc"
            type="text"
            maxLength={80}
            placeholder="Örn: Market alışverişi..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#EF4444]" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="flex items-start gap-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#10B981]" />
            <span>{successMsg}</span>
          </div>
        )}

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#1E3A8A] hover:bg-[#172e6e] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <PlusCircle className="w-4 h-4 shrink-0" />
          <span>İşlemi Kaydet</span>
        </button>
      </form>

      {/* Mevcut Ay Kısa Durum Özeti */}
      <div className="mt-6 pt-4 border-t border-slate-100 space-y-2.5">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-medium text-slate-700">Mevcut Ay Durumu</span>
          <span className="tabular-nums">{currentTransactionCount} işlem</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">Gelir</span>
          <span className="font-mono-num font-medium text-slate-900">
            {formatTRY(currentIncome)}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">Gider</span>
          <span className="font-mono-num font-medium text-slate-900">
            {formatTRY(currentExpense)}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
          <span className="font-medium text-slate-700">Net Bakiye</span>
          <span
            className={`font-mono-num font-semibold ${
              net >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
            }`}
          >
            {formatTRY(net)}
          </span>
        </div>
      </div>
    </aside>
  );
};
