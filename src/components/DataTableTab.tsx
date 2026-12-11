import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertCircle,
  ArrowDown,
  ArrowDownLeft,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Camera,
  Check,
  ChevronDown,
  Download,
  FileDown,
  FileSpreadsheet,
  FileText,
  Loader2,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../data/seedData';
import { Category, Transaction, TransactionType } from '../types/finance';
import {
  formatDateDMY,
  formatMonthLabel,
  formatTRY,
  parseDMYToISO,
  parseTurkishAmount,
  roundKurus,
} from '../utils/analytics';
import { importTransactionsFromFile } from '../utils/transactionImport';
import { CameraReceiptModal } from './CameraReceiptModal';

interface DataTableTabProps {
  transactions: Transaction[];
  availableMonths: string[];
  onImportTransactions: (items: Omit<Transaction, 'id'>[]) => void;
  onUpdateTransaction: (updated: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onClearAllTransactions: () => void;
  onResetDemoData: () => void;
}

function escapeCsvCell(value: string): string {
  if (/[;"\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export const DataTableTab: React.FC<DataTableTabProps> = ({
  transactions,
  availableMonths,
  onImportTransactions,
  onUpdateTransaction,
  onDeleteTransaction,
  onClearAllTransactions,
  onResetDemoData,
}) => {
  const actionsMenuRef = useRef<HTMLDivElement | null>(null);
  const [openMenu, setOpenMenu] = useState<'export' | 'import' | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [isExportingDocx, setIsExportingDocx] = useState<boolean>(false);
  const [isImportingFile, setIsImportingFile] = useState<boolean>(false);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionType>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [monthFilter, setMonthFilter] = useState<string>('ALL');
  const [sortConfig, setSortConfig] = useState<{
    key: 'date' | 'type' | 'category' | 'description' | 'amount' | 'actions';
    direction: 'asc' | 'desc';
  }>({ key: 'date', direction: 'desc' });
  const [resetNotice, setResetNotice] = useState<boolean>(false);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        actionsMenuRef.current &&
        !actionsMenuRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState<string>('');
  const [editType, setEditType] = useState<TransactionType>('Gider');
  const [editCategory, setEditCategory] = useState<Category>('Market ve Gıda');
  const [editDescription, setEditDescription] = useState<string>('');
  const [editAmount, setEditAmount] = useState<string>('');
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccessMsg, setEditSuccessMsg] = useState<string | null>(null);
  const [transferNotice, setTransferNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const allCategories = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

  const handleSort = (
    key: 'date' | 'type' | 'category' | 'description' | 'amount' | 'actions'
  ) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return {
          key,
          direction: prev.direction === 'asc' ? 'desc' : 'asc',
        };
      }
      const defaultDir =
        key === 'date' || key === 'amount' || key === 'actions'
          ? 'desc'
          : 'asc';
      return { key, direction: defaultDir };
    });
  };

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    const dir = sortConfig.direction === 'asc' ? 1 : -1;

    const getTxOrderScore = (id: string): number => {
      const match = id.match(/^tx-(\d+)/);
      return match ? Number(match[1]) : 0;
    };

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
      .sort((a, b) => {
        let cmp = 0;
        switch (sortConfig.key) {
          case 'date':
            cmp = a.date.localeCompare(b.date);
            break;
          case 'type':
            cmp = a.type.localeCompare(b.type, 'tr-TR');
            break;
          case 'category':
            cmp = a.category.localeCompare(b.category, 'tr-TR');
            break;
          case 'description':
            cmp = a.description.localeCompare(b.description, 'tr-TR');
            break;
          case 'amount':
            cmp = a.amount - b.amount;
            break;
          case 'actions':
            cmp = getTxOrderScore(a.id) - getTxOrderScore(b.id);
            break;
        }
        if (cmp !== 0) return cmp * dir;
        return b.date.localeCompare(a.date);
      });
  }, [
    transactions,
    searchQuery,
    typeFilter,
    categoryFilter,
    monthFilter,
    sortConfig,
  ]);

  const filteredTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filteredTransactions) {
      if (tx.type === 'Gelir') income += tx.amount;
      else expense += tx.amount;
    }
    return {
      income: roundKurus(income),
      expense: roundKurus(expense),
    };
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

  const handleClearAll = () => {
    cancelEdit();
    onClearAllTransactions();
    setSearchQuery('');
    setTypeFilter('ALL');
    setCategoryFilter('ALL');
    setMonthFilter('ALL');
    setTransferNotice({
      kind: 'success',
      text: 'Tüm işlem kayıtları temizlendi.',
    });
    window.setTimeout(() => setTransferNotice(null), 3500);
  };

  const handleTypeFilterChange = (nextType: 'ALL' | TransactionType) => {
    setTypeFilter(nextType);
    if (nextType === 'Gelir') {
      setCategoryFilter('Maaş/Burs');
    } else if (nextType === 'Gider') {
      if (
        categoryFilter !== 'ALL' &&
        !(EXPENSE_CATEGORIES as readonly string[]).includes(categoryFilter)
      ) {
        setCategoryFilter('ALL');
      }
    } else {
      setCategoryFilter('ALL');
    }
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
    setEditAmount(tx.amount.toFixed(2).replace('.', ','));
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

    const parsedAmount = parseTurkishAmount(editAmount);
    if (parsedAmount === null || parsedAmount <= 0) {
      setEditError('Tutar sıfırdan büyük pozitif bir sayı olmalıdır (örn. 1250,50).');
      return;
    }

    onUpdateTransaction({
      id,
      date: isoDate,
      type: editType,
      category: editCategory,
      amount: parsedAmount,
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

  const handleExportExcel = () => {
    setOpenMenu(null);
    const rowsToExport = filteredTransactions;
    if (rowsToExport.length === 0) {
      setTransferNotice({
        kind: 'error',
        text: 'Dışa aktarılacak kayıt bulunamadı.',
      });
      window.setTimeout(() => setTransferNotice(null), 3500);
      return;
    }

    const sheetRows = rowsToExport.map((tx) => ({
      Tarih: formatDateDMY(tx.date),
      Tür: tx.type,
      Kategori: tx.category,
      Açıklama: tx.description,
      'Tutar (₺)': tx.amount,
    }));

    const worksheet = XLSX.utils.json_to_sheet(sheetRows);
    for (let r = 1; r <= sheetRows.length; r++) {
      const cellRef = XLSX.utils.encode_cell({ r, c: 4 });
      if (worksheet[cellRef]) {
        worksheet[cellRef].z = '#,##0.00';
      }
    }
    worksheet['!cols'] = [
      { wch: 13 },
      { wch: 10 },
      { wch: 22 },
      { wch: 40 },
      { wch: 14 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'İşlem Kayıtları');
    const todayStamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `KDS_Islemler_${todayStamp}.xlsx`);

    setTransferNotice({
      kind: 'success',
      text: `${rowsToExport.length} işlem kaydı Excel (.xlsx) olarak dışa aktarıldı.`,
    });
    window.setTimeout(() => setTransferNotice(null), 3500);
  };

  const handleExportPdf = async () => {
    setOpenMenu(null);
    const rowsToExport = filteredTransactions;
    if (rowsToExport.length === 0) {
      setTransferNotice({
        kind: 'error',
        text: 'Dışa aktarılacak kayıt bulunamadı.',
      });
      window.setTimeout(() => setTransferNotice(null), 3500);
      return;
    }

    setIsExportingPdf(true);
    try {
      const filterParts: string[] = [];
      if (typeFilter !== 'ALL') filterParts.push(`Tür: ${typeFilter}`);
      if (categoryFilter !== 'ALL')
        filterParts.push(`Kategori: ${categoryFilter}`);
      if (monthFilter !== 'ALL')
        filterParts.push(`Dönem: ${formatMonthLabel(monthFilter, true)}`);
      if (searchQuery.trim())
        filterParts.push(`Arama: "${searchQuery.trim()}"`);

      const response = await fetch('/api/transactions-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactions: rowsToExport.map((tx) => ({
            date: tx.date,
            type: tx.type,
            category: tx.category,
            description: tx.description,
            amount: tx.amount,
          })),
          totalIncome: filteredTotals.income,
          totalExpense: filteredTotals.expense,
          netBalance: filteredTotals.income - filteredTotals.expense,
          filterSummary:
            filterParts.length > 0
              ? `Aktif Filtreler: ${filterParts.join(' · ')}`
              : undefined,
        }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(
          typeof errBody?.error === 'string'
            ? errBody.error
            : 'PDF dosyası oluşturulamadı.'
        );
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const todayStamp = new Date().toISOString().slice(0, 10);
      link.download = `KDS_Islemler_${todayStamp}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setTransferNotice({
        kind: 'success',
        text: `${rowsToExport.length} işlem kaydı PDF (.pdf) olarak dışa aktarıldı.`,
      });
      window.setTimeout(() => setTransferNotice(null), 3500);
    } catch (err) {
      setTransferNotice({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'PDF dışa aktarma sırasında bir hata oluştu.',
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportCsv = () => {
    setOpenMenu(null);
    const rowsToExport = filteredTransactions;
    if (rowsToExport.length === 0) {
      setTransferNotice({
        kind: 'error',
        text: 'Dışa aktarılacak kayıt bulunamadı.',
      });
      window.setTimeout(() => setTransferNotice(null), 3500);
      return;
    }

    const header = ['Tarih', 'Tür', 'Kategori', 'Açıklama', 'Tutar'].join(';');
    const body = rowsToExport.map((tx) =>
      [
        escapeCsvCell(formatDateDMY(tx.date)),
        escapeCsvCell(tx.type),
        escapeCsvCell(tx.category),
        escapeCsvCell(tx.description),
        escapeCsvCell(tx.amount.toFixed(2).replace('.', ',')),
      ].join(';')
    );

    const csvContent = `\uFEFF${[header, ...body].join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const todayStamp = new Date().toISOString().slice(0, 10);
    link.download = `KDS_Islemler_${todayStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setTransferNotice({
      kind: 'success',
      text: `${rowsToExport.length} işlem kaydı CSV (.csv) olarak dışa aktarıldı.`,
    });
    window.setTimeout(() => setTransferNotice(null), 3500);
  };

  const handleExportThesisDocx = async () => {
    setOpenMenu(null);
    setIsExportingDocx(true);

    try {
      const response = await fetch('/api/thesis-docx');
      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(
          typeof errBody?.error === 'string'
            ? errBody.error
            : 'Word proje raporu oluşturulamadı.'
        );
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'TEML-401-01_Uygulama_Projesi_Mustafa_ALPAY_Guncel.docx';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setTransferNotice({
        kind: 'success',
        text: 'Güncel dönem proje raporu Word (.docx) olarak indirildi.',
      });
      window.setTimeout(() => setTransferNotice(null), 4000);
    } catch (err) {
      setTransferNotice({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Word raporu indirilirken bir hata oluştu.',
      });
    } finally {
      setIsExportingDocx(false);
    }
  };

  const processImportedFile = async (file: File) => {
    setOpenMenu(null);
    setIsImportingFile(true);

    try {
      const result = await importTransactionsFromFile(file);
      onImportTransactions(result.imported);
      setTransferNotice({
        kind: 'success',
        text: result.summaryText,
      });
      window.setTimeout(() => setTransferNotice(null), 5000);
    } catch (err) {
      setTransferNotice({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Dosya okunamadı. Lütfen geçerli bir Excel, PDF, CSV, JSON veya fiş görseli seçiniz.',
      });
    } finally {
      setIsImportingFile(false);
    }
  };

  const handleImportFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processImportedFile(file);
  };

  return (
    <div className="space-y-5">
      {/* Header & Import/Export/Reset Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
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

        <div
          ref={actionsMenuRef}
          className="flex flex-wrap items-center gap-2.5 shrink-0"
        >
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

          {/* Export Dropdown (Excel / PDF / CSV) */}
          <div className="relative">
            <button
              type="button"
              disabled={isExportingPdf || isExportingDocx}
              aria-expanded={openMenu === 'export'}
              aria-haspopup="menu"
              onClick={() =>
                setOpenMenu((prev) => (prev === 'export' ? null : 'export'))
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] bg-blue-50/70 border border-blue-200 hover:bg-blue-100/70 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isExportingPdf || isExportingDocx ? (
                <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {isExportingPdf
                  ? 'PDF Hazırlanıyor...'
                  : isExportingDocx
                  ? 'Word Hazırlanıyor...'
                  : 'Dışa Aktar (Export)'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-75" />
            </button>

            {openMenu === 'export' && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-60 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-30"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportExcel}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1E3A8A] text-left cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#10B981] shrink-0" />
                  <div>
                    <div className="font-semibold">Excel İndir (.xlsx)</div>
                    <div className="text-[11px] text-slate-400">
                      Tablo ve formül uyumlu
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportPdf}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1E3A8A] text-left cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#EF4444] shrink-0" />
                  <div>
                    <div className="font-semibold">PDF İndir (.pdf)</div>
                    <div className="text-[11px] text-slate-400">
                      Özet kartlı A4 döküm
                    </div>
                  </div>
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportCsv}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 text-left cursor-pointer"
                >
                  <FileDown className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>CSV İndir (.csv)</span>
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportThesisDocx}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1E3A8A] text-left cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#1E3A8A] shrink-0" />
                  <div>
                    <div className="font-semibold">Proje Raporu İndir (.docx)</div>
                    <div className="text-[11px] text-slate-400">
                      Güncel Word dönem projesi
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Import Dropdown (Excel / PDF) */}
          <div className="relative">
            <button
              type="button"
              disabled={isImportingFile}
              aria-expanded={openMenu === 'import'}
              aria-haspopup="menu"
              onClick={() =>
                setOpenMenu((prev) => (prev === 'import' ? null : 'import'))
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1E3A8A] hover:bg-[#172554] disabled:opacity-60 border border-[#1E3A8A] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isImportingFile ? (
                <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {isImportingFile ? 'Yükleniyor...' : 'İçe Aktar (Import)'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-85" />
            </button>

            {openMenu === 'import' && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-64 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-30"
              >
                <label
                  role="menuitem"
                  className="relative w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1E3A8A] text-left cursor-pointer overflow-hidden select-none"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#10B981] shrink-0" />
                  <div>
                    <div className="font-semibold">
                      Excel / CSV Yükle (.xlsx, .xls, .csv)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Tarih, Tür, Kategori, Açıklama, Tutar
                    </div>
                  </div>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv,.json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,application/json"
                    onChange={handleImportFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    aria-label="Excel, CSV veya JSON dosyası yükle"
                  />
                </label>
                <label
                  role="menuitem"
                  className="relative w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1E3A8A] text-left cursor-pointer overflow-hidden select-none"
                >
                  <FileText className="w-4 h-4 text-[#EF4444] shrink-0" />
                  <div>
                    <div className="font-semibold">PDF Dosyasından Yükle (.pdf)</div>
                    <div className="text-[11px] text-slate-400">
                      KDS raporu veya banka/kredi kartı ekstresi
                    </div>
                  </div>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleImportFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    aria-label="PDF dosyası yükle"
                  />
                </label>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpenMenu(null);
                    setIsCameraModalOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#059669] text-left cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-[#059669] shrink-0" />
                  <div>
                    <div className="font-semibold">Kamerayla Fiş Tara</div>
                    <div className="text-[11px] text-slate-400">
                      Telefondan fiş veya dekont fotoğrafı çek
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Verileri Sıfırla (Demo Modu)</span>
          </button>

          <button
            type="button"
            disabled={transactions.length === 0}
            onClick={handleClearAll}
            title="Tablodaki tüm işlem kayıtlarını sil"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#EF4444] bg-white border border-red-200 hover:bg-red-50 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>Verileri Temizle</span>
          </button>
        </div>
      </div>

      {/* Import / Export Status Banner */}
      {transferNotice && (
        <div
          role={transferNotice.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 p-3 rounded-lg border text-xs font-medium ${
            transferNotice.kind === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {transferNotice.kind === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0 text-[#EF4444]" />
            ) : (
              <Check className="w-4 h-4 shrink-0 text-[#10B981]" />
            )}
            <span>{transferNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setTransferNotice(null)}
            aria-label="Bildirimi kapat"
            className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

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
            handleTypeFilterChange(e.target.value as 'ALL' | TransactionType)
          }
          aria-label="İşlem türüne göre filtrele"
          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
        >
          <option value="ALL">Tüm Türler (Gelir & Gider)</option>
          <option value="Gider">Sadece Giderler</option>
          <option value="Gelir">Sadece Gelirler</option>
        </select>

        <select
          value={typeFilter === 'Gelir' ? 'Maaş/Burs' : categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Kategoriye göre filtrele"
          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
        >
          {typeFilter === 'Gelir' ? (
            <option value="Maaş/Burs">Maaş/Burs</option>
          ) : (
            <>
              <option value="ALL">Tüm Kategoriler</option>
              {(typeFilter === 'Gider' ? EXPENSE_CATEGORIES : allCategories).map(
                (cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                )
              )}
            </>
          )}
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
              {transactions.length === 0
                ? 'Tabloda henüz işlem kaydı bulunmuyor.'
                : 'Seçili kriterlere uygun işlem kaydı bulunamadı.'}
            </p>
            {transactions.length === 0 ? (
              <p className="mt-1.5 text-xs text-slate-500">
                Soldaki formdan işlem ekleyebilir, İçe Aktar ile dosya yükleyebilir veya Verileri Sıfırla ile demo verisine dönebilirsiniz.
              </p>
            ) : (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 px-4 py-2 text-xs font-semibold text-[#1E3A8A] border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Tüm Kayıtları Göster
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[580px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  {(
                    [
                      { key: 'date', label: 'Tarih', align: 'left', px: 'px-4' },
                      { key: 'type', label: 'Tür', align: 'left', px: 'px-3' },
                      {
                        key: 'category',
                        label: 'Kategori',
                        align: 'left',
                        px: 'px-3',
                      },
                      {
                        key: 'description',
                        label: 'Açıklama',
                        align: 'left',
                        px: 'px-3',
                      },
                      {
                        key: 'amount',
                        label: 'Tutar (₺)',
                        align: 'right',
                        px: 'px-4',
                      },
                      {
                        key: 'actions',
                        label: 'İşlemler',
                        align: 'right',
                        px: 'px-4',
                      },
                    ] as const
                  ).map((col) => {
                    const isActive = sortConfig.key === col.key;
                    const ariaSort = isActive
                      ? sortConfig.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none';
                    return (
                      <th
                        key={col.key}
                        aria-sort={ariaSort}
                        className={`${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        } py-3 ${col.px} font-medium whitespace-nowrap`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSort(col.key)}
                          title={`${col.label} sütununa göre sırala`}
                          className={`inline-flex items-center gap-1 cursor-pointer select-none transition-colors ${
                            col.align === 'right' ? 'justify-end' : ''
                          } ${
                            isActive
                              ? 'text-[#1E3A8A] font-semibold'
                              : 'text-slate-500 hover:text-[#1E3A8A]'
                          }`}
                        >
                          <span>{col.label}</span>
                          {isActive ? (
                            sortConfig.direction === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3 h-3 shrink-0 opacity-45" />
                          )}
                        </button>
                      </th>
                    );
                  })}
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
                            type="text"
                            inputMode="decimal"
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

      <CameraReceiptModal
        isOpen={isCameraModalOpen}
        onClose={() => setIsCameraModalOpen(false)}
        onCaptureFile={(file) => {
          void processImportedFile(file);
        }}
      />
    </div>
  );
};
