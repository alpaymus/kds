import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../data/seedData';
import { Category, Transaction, TransactionType } from '../types/finance';
import {
  formatDateDMY,
  formatMonthLabel,
  formatTRY,
  parseDMYToISO,
} from '../utils/analytics';

interface DataTableTabProps {
  transactions: Transaction[];
  availableMonths: string[];
  onUpdateTransaction: (updated: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onResetDemoData: () => void;
}

export const DataTableTab: React.FC<DataTableTabProps> = ({
  transactions,
  availableMonths,
  onUpdateTransaction,
  onDeleteTransaction,
  onResetDemoData,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionType>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [monthFilter, setMonthFilter] = useState<string>('ALL');
  const [resetNotice, setResetNotice] = useState<boolean>(false);

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState<string>('');
  const [editType, setEditType] = useState<TransactionType>('Gider');
  const [editCategory, setEditCategory] = useState<Category>('Market ve Gıda');
  const [editDescription, setEditDescription] = useState<string>('');
  const [editAmount, setEditAmount] = useState<string>('');
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccessMsg, setEditSuccessMsg] = useState<string | null>(null);

  const allCategories = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    return transactions
      .filter((tx) => {
        if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'ALL' && tx.category !== categoryFilter)
          return false;
        if (monthFilter !== 'ALL' && !tx.date.startsWith(monthFilter))
          return false;
        if (q) {
          const dmyDate = formatDateDMY(tx.date);
          const haystack =
            `${tx.description} ${tx.category} ${dmyDate} ${tx.date} ${tx.amount}`.toLocaleLowerCase(
              'tr-TR'
            );
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, searchQuery, typeFilter, categoryFilter, monthFilter]);

  const filteredTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filteredTransactions) {
      if (tx.type === 'Gelir') income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense };
  }, [filteredTransactions]);

  const handleReset = () => {
    cancelEdit();
    onResetDemoData();
    setSearchQuery('');
    setTypeFilter('ALL');
    setCategoryFilter('ALL');
    setMonthFilter('ALL');
    setResetNotice(true);
    window.setTimeout(() => setResetNotice(false), 3000);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setTypeFilter('ALL');
    setCategoryFilter('ALL');
    setMonthFilter('ALL');
  };

  const startEdit = (tx: Transaction) => {
    setEditingId(tx.id);
    setEditDate(formatDateDMY(tx.date));
    setEditType(tx.type);
    setEditCategory(tx.category);
    setEditDescription(tx.description);
    setEditAmount(String(tx.amount));
    setEditError(null);
    setEditSuccessMsg(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditError(null);
  };

  const handleEditDateChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    let formatted = digits;
    if (digits.length > 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    } else if (digits.length > 2) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    setEditDate(formatted);
    if (editError) setEditError(null);
  };

  const handleEditTypeChange = (nextType: TransactionType) => {
    setEditType(nextType);
    const list: Category[] =
      nextType === 'Gider' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
    if (!list.includes(editCategory)) {
      setEditCategory(list[0]);
    }
  };

  const saveEdit = (id: string) => {
    setEditError(null);
    const isoDate = parseDMYToISO(editDate);
    if (!isoDate) {
      setEditError('Geçersiz tarih formatı. Lütfen GG/AA/YYYY şeklinde giriniz.');
      return;
    }

    const normalizedAmount = editAmount.replace(',', '.').trim();
    const parsedAmount = Number(normalizedAmount);
    if (!normalizedAmount || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setEditError('Tutar sıfırdan büyük pozitif bir sayı olmalıdır.');
      return;
    }

    onUpdateTransaction({
      id,
      date: isoDate,
      type: editType,
      category: editCategory,
      amount: Math.round(parsedAmount * 100) / 100,
      description: editDescription.trim() || `${editCategory} (${editType})`,
    });

    setEditingId(null);
    setEditSuccessMsg('İşlem kaydı güncellendi.');
    window.setTimeout(() => setEditSuccessMsg(null), 2500);
  };

  const handleEditKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>,
    id: string
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveEdit(id);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Demo Reset Button */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            İşlem Veri Tablosu ve Kayıt Yönetimi
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Toplam{' '}
            <span className="font-mono-num font-semibold text-slate-800">
              {transactions.length}
            </span>{' '}
            kayıt · Filtrelenen:{' '}
            <span className="font-mono-num font-semibold text-slate-800">
              {filteredTransactions.length}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {resetNotice && (
            <span className="text-xs font-medium text-[#10B981]">
              Demo verisi geri yüklendi.
            </span>
          )}
          {editSuccessMsg && (
            <span className="text-xs font-medium text-[#10B981]">
              {editSuccessMsg}
            </span>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Verileri Sıfırla (Demo Modu)</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Açıklama, kategori veya GG/AA/YYYY..."
            aria-label="İşlemlerde ara"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) =>
            setTypeFilter(e.target.value as 'ALL' | TransactionType)
          }
          aria-label="İşlem türüne göre filtrele"
          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
        >
          <option value="ALL">Tüm Türler (Gelir & Gider)</option>
          <option value="Gider">Sadece Giderler</option>
          <option value="Gelir">Sadece Gelirler</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Kategoriye göre filtrele"
          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
        >
          <option value="ALL">Tüm Kategoriler</option>
          {allCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          aria-label="Aya göre filtrele"
          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
        >
          <option value="ALL">Tüm Aylar</option>
          {availableMonths.map((mk) => (
            <option key={mk} value={mk}>
              {formatMonthLabel(mk, true)}
            </option>
          ))}
        </select>
      </div>

      {/* Inline Edit Validation Error */}
      {editError && (
        <div
          role="alert"
          className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-[#EF4444]" />
          <span>{editError}</span>
        </div>
      )}

      {/* Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-1 text-xs text-slate-600">
        <div>
          Filtrelenen Gelir Toplamı:{' '}
          <span className="font-mono-num font-semibold text-[#10B981]">
            {formatTRY(filteredTotals.income)}
          </span>
          <span className="mx-2 text-slate-300">|</span>
          Filtrelenen Gider Toplamı:{' '}
          <span className="font-mono-num font-semibold text-slate-900">
            {formatTRY(filteredTotals.expense)}
          </span>
        </div>
        {(searchQuery ||
          typeFilter !== 'ALL' ||
          categoryFilter !== 'ALL' ||
          monthFilter !== 'ALL') && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-[#1E3A8A] hover:underline font-medium cursor-pointer"
          >
            Filtreleri Temizle
          </button>
        )}
      </div>

      {/* Data Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              Seçili kriterlere uygun işlem kaydı bulunamadı.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-3 px-4 py-2 text-xs font-semibold text-[#1E3A8A] border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Tüm Kayıtları Göster
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[580px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="text-left py-3 px-4 font-medium">Tarih</th>
                  <th className="text-left py-3 px-3 font-medium">Tür</th>
                  <th className="text-left py-3 px-3 font-medium">Kategori</th>
                  <th className="text-left py-3 px-3 font-medium">Açıklama</th>
                  <th className="text-right py-3 px-4 font-medium">Tutar (₺)</th>
                  <th className="text-right py-3 px-4 font-medium">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.map((tx) => {
                  const isEditing = editingId === tx.id;
                  const isIncome = tx.type === 'Gelir';

                  if (isEditing) {
                    const editCategories: Category[] =
                      editType === 'Gider'
                        ? EXPENSE_CATEGORIES
                        : INCOME_CATEGORIES;

                    return (
                      <tr key={tx.id} className="bg-blue-50/50">
                        <td className="py-2 px-3 whitespace-nowrap">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={10}
                            value={editDate}
                            onChange={(e) => handleEditDateChange(e.target.value)}
                            onKeyDown={(e) => handleEditKeyDown(e, tx.id)}
                            aria-label="Tarihi düzenle"
                            className="w-[106px] px-2 py-1.5 text-xs bg-white border border-[#1E3A8A]/40 rounded-md font-mono-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                          />
                        </td>
                        <td className="py-2 px-2 whitespace-nowrap">
                          <select
                            value={editType}
                            onChange={(e) =>
                              handleEditTypeChange(
                                e.target.value as TransactionType
                              )
                            }
                            onKeyDown={(e) => handleEditKeyDown(e, tx.id)}
                            aria-label="Türü düzenle"
                            className="px-2 py-1.5 text-xs bg-white border border-[#1E3A8A]/40 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                          >
                            <option value="Gider">Gider</option>
                            <option value="Gelir">Gelir</option>
                          </select>
                        </td>
                        <td className="py-2 px-2 whitespace-nowrap">
                          <select
                            value={editCategory}
                            onChange={(e) =>
                              setEditCategory(e.target.value as Category)
                            }
                            onKeyDown={(e) => handleEditKeyDown(e, tx.id)}
                            aria-label="Kategoriyi düzenle"
                            className="px-2 py-1.5 text-xs bg-white border border-[#1E3A8A]/40 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                          >
                            {editCategories.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            maxLength={80}
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            onKeyDown={(e) => handleEditKeyDown(e, tx.id)}
                            aria-label="Açıklamayı düzenle"
                            className="w-full min-w-[160px] px-2.5 py-1.5 text-xs bg-white border border-[#1E3A8A]/40 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                          />
                        </td>
                        <td className="py-2 px-3 text-right whitespace-nowrap">
                          <input
                            type="number"
                            min="0.01"
                            step="any"
                            value={editAmount}
                            onChange={(e) => {
                              setEditAmount(e.target.value);
                              if (editError) setEditError(null);
                            }}
                            onKeyDown={(e) => handleEditKeyDown(e, tx.id)}
                            aria-label="Tutarı düzenle"
                            className="w-[104px] px-2 py-1.5 text-xs text-right bg-white border border-[#1E3A8A]/40 rounded-md font-mono-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                          />
                        </td>
                        <td className="py-2 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveEdit(tx.id)}
                              aria-label="Değişiklikleri kaydet"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#10B981] hover:bg-emerald-600 rounded-md transition-colors cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Kaydet</span>
                            </button>
                            <button
                              type="button"
                              onClick={cancelEdit}
                              aria-label="Düzenlemeyi iptal et"
                              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>İptal</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                        {formatDateDMY(tx.date)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            isIncome ? 'text-[#10B981]' : 'text-slate-700'
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                          )}
                          <span>{tx.type}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-800 whitespace-nowrap">
                        {tx.category}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 max-w-[320px] truncate">
                        {tx.description}
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono-num font-semibold whitespace-nowrap ${
                          isIncome ? 'text-[#10B981]' : 'text-slate-900'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatTRY(tx.amount)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(tx)}
                            aria-label={`${tx.description} kaydını düzenle`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#1E3A8A] hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Düzenle</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (editingId === tx.id) cancelEdit();
                              onDeleteTransaction(tx.id);
                            }}
                            aria-label={`${tx.description} kaydını sil`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-[#EF4444] hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Sil</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
