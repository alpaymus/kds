import React, { useEffect, useRef, useState } from 'react';
import {
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Upload,
  FileText,
  FileSpreadsheet,
  Loader2,
  Camera,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../data/seedData';
import { Category, Transaction, TransactionType } from '../types/finance';
import {
  formatDateDMY,
  formatTRY,
  getTodayISO,
  parseDMYToISO,
  parseTurkishAmount,
} from '../utils/analytics';
import {
  importTransactionsFromFile,
  isImageFile,
} from '../utils/transactionImport';
import { CameraReceiptModal } from './CameraReceiptModal';

interface QuickAddSidebarProps {
  onAddTransaction: (tx: Omit<Transaction, 'id'>) => void;
  onImportTransactions: (items: Omit<Transaction, 'id'>[]) => void;
  currentIncome: number;
  currentExpense: number;
  currentTransactionCount: number;
}

type SidebarTab = 'quickAdd' | 'import';

export const QuickAddSidebar: React.FC<QuickAddSidebarProps> = ({
  onAddTransaction,
  onImportTransactions,
  currentIncome,
  currentExpense,
  currentTransactionCount,
}) => {
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('quickAdd');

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

  // Import tab state
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState<boolean>(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<{
    url: string;
    fileName: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (receiptPreview?.url) {
        URL.revokeObjectURL(receiptPreview.url);
      }
    };
  }, [receiptPreview]);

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
    const parsedAmount = parseTurkishAmount(amountStr);

    if (!isoDate) {
      setError('Lütfen geçerli bir tarih giriniz (GG/AA/YYYY).');
      return;
    }

    if (parsedAmount === null || parsedAmount <= 0) {
      setError('Tutar sıfırdan büyük pozitif bir sayı olmalıdır (örn. 1250,50).');
      return;
    }

    onAddTransaction({
      date: isoDate,
      type,
      category,
      amount: parsedAmount,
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

  const clearReceiptPreview = () => {
    setReceiptPreview((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
  };

  const processImportFile = async (file: File) => {
    setImportError(null);
    setImportSuccess(null);
    setIsImporting(true);

    if (isImageFile(file)) {
      const nextUrl = URL.createObjectURL(file);
      setReceiptPreview((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return { url: nextUrl, fileName: file.name || 'Fiş Fotoğrafı' };
      });
    } else {
      clearReceiptPreview();
    }

    try {
      const result = await importTransactionsFromFile(file);
      onImportTransactions(result.imported);
      setImportSuccess(result.summaryText);
      window.setTimeout(() => setImportSuccess(null), 5000);
    } catch (err) {
      setImportError(
        err instanceof Error
          ? err.message
          : 'Dosya okunamadı. Lütfen geçerli bir PDF, Excel, CSV, JSON veya fiş fotoğrafı seçiniz.'
      );
    } finally {
      setIsImporting(false);
    }
  };

  const handleImportInputChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processImportFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isImporting) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processImportFile(file);
    }
  };

  const net = currentIncome - currentExpense;

  return (
    <aside className="w-full lg:w-[310px] xl:w-[330px] shrink-0 bg-white border border-slate-200 rounded-xl p-5 h-fit lg:sticky lg:top-6">
      {/* Sidebar Mode Tabs: Hızlı İşlem Ekle | İçe Veri Aktar */}
      <div className="pb-4 border-b border-slate-100">
        <div
          role="tablist"
          aria-label="İşlem Giriş Yöntemi"
          className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sidebarTab === 'quickAdd'}
            onClick={() => setSidebarTab('quickAdd')}
            className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              sidebarTab === 'quickAdd'
                ? 'bg-white text-[#1E3A8A] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Hızlı İşlem Ekle
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sidebarTab === 'import'}
            onClick={() => setSidebarTab('import')}
            className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              sidebarTab === 'import'
                ? 'bg-white text-[#1E3A8A] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            İçe Veri Aktar
          </button>
        </div>
        <p className="text-xs text-slate-500 mt-2.5">
          {sidebarTab === 'quickAdd'
            ? 'Eklenen her kayıt tüm KDS analizlerini anlık olarak günceller.'
            : 'PDF ekstresi, telefon kamerasıyla fiş fotoğrafı, Excel, CSV veya JSON ile veri aktarın.'}
        </p>
      </div>

      {sidebarTab === 'quickAdd' ? (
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
                type="text"
                inputMode="decimal"
                placeholder="Örn: 1250,50"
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
      ) : (
        <div className="mt-4 space-y-3.5">
          {/* Primary Actions: PDF Statement & Camera Receipt Scanner */}
          <div className="space-y-2">
            <label
              className={`relative w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#1E3A8A] hover:bg-[#172e6e] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap overflow-hidden select-none ${
                isImporting
                  ? 'opacity-60 pointer-events-none'
                  : 'cursor-pointer'
              }`}
            >
              {isImporting ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <FileText className="w-4 h-4 shrink-0" />
              )}
              <span>
                {isImporting
                  ? 'Dosya Çözümleniyor...'
                  : 'PDF Ekstresi Ekle (.pdf)'}
              </span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                disabled={isImporting}
                onChange={handleImportInputChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                aria-label="PDF ekstresi dosyası seç"
              />
            </label>

            <button
              type="button"
              disabled={isImporting}
              onClick={() => setIsCameraModalOpen(true)}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {isImporting ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Camera className="w-4 h-4 shrink-0" />
              )}
              <span>
                {isImporting ? 'Fiş Okunuyor...' : 'Kamerayla Fiş Tara'}
              </span>
            </button>
          </div>

          {/* Receipt Thumbnail Preview */}
          {receiptPreview && (
            <div className="relative border border-slate-200 rounded-xl p-2 bg-slate-50/70">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-medium text-slate-600 truncate">
                  {receiptPreview.fileName}
                </span>
                {!isImporting && (
                  <button
                    type="button"
                    onClick={clearReceiptPreview}
                    aria-label="Fiş önizlemesini kapat"
                    className="p-0.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <img
                src={receiptPreview.url}
                alt="Taranan fiş önizlemesi"
                className="w-full h-28 object-contain rounded-lg bg-white border border-slate-100"
              />
            </div>
          )}

          {/* Dropzone */}
          <label
            onDragOver={(e) => {
              e.preventDefault();
              if (!isImporting) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`relative block border-2 border-dashed rounded-xl p-4 text-center transition-colors overflow-hidden select-none ${
              isImporting ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
            } ${
              isDragging
                ? 'border-[#1E3A8A] bg-blue-50/60'
                : 'border-slate-200 hover:border-[#1E3A8A]/50 hover:bg-slate-50'
            }`}
          >
            <div className="mx-auto w-9 h-9 rounded-full bg-blue-50 text-[#1E3A8A] flex items-center justify-center">
              {isImporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
            </div>
            <p className="mt-2 text-xs font-semibold text-slate-800">
              {isImporting
                ? 'Fiş veya dosya çözümleniyor...'
                : 'Dosya veya fotoğraf seçin / sürükleyin'}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              PDF, Fiş Görseli (.jpg/.png), Excel, CSV veya JSON
            </p>
            <input
              type="file"
              accept=".pdf,.xlsx,.xls,.csv,.json,image/*"
              disabled={isImporting}
              onChange={handleImportInputChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              aria-label="PDF, Excel, CSV, JSON veya fiş görseli seç"
            />
          </label>

          {/* Format Picker Buttons */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-700">
              Diğer Dosya Formatları
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              <label
                className={`relative flex items-center justify-center gap-1 px-2 py-2 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap overflow-hidden select-none ${
                  isImporting
                    ? 'opacity-60 pointer-events-none'
                    : 'cursor-pointer'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                <span>Excel</span>
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  disabled={isImporting}
                  onChange={handleImportInputChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  aria-label="Excel dosyası seç"
                />
              </label>

              <label
                className={`relative flex items-center justify-center gap-1 px-2 py-2 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap overflow-hidden select-none ${
                  isImporting
                    ? 'opacity-60 pointer-events-none'
                    : 'cursor-pointer'
                }`}
              >
                <Upload className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>CSV/JSON</span>
                <input
                  type="file"
                  accept=".csv,.json"
                  disabled={isImporting}
                  onChange={handleImportInputChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  aria-label="CSV veya JSON dosyası seç"
                />
              </label>

              <label
                className={`relative flex items-center justify-center gap-1 px-2 py-2 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap overflow-hidden select-none ${
                  isImporting
                    ? 'opacity-60 pointer-events-none'
                    : 'cursor-pointer'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
                <span>Galeri</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isImporting}
                  onChange={handleImportInputChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  aria-label="Galeriden fiş fotoğrafı seç"
                />
              </label>
            </div>
          </div>

          {importError && (
            <div
              role="alert"
              className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#EF4444]" />
              <span>{importError}</span>
            </div>
          )}

          {importSuccess && (
            <div
              role="status"
              className="flex items-start gap-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#10B981]" />
              <span>{importSuccess}</span>
            </div>
          )}
        </div>
      )}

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

      <CameraReceiptModal
        isOpen={isCameraModalOpen}
        onClose={() => setIsCameraModalOpen(false)}
        onCaptureFile={(file) => {
          void processImportFile(file);
        }}
      />
    </aside>
  );
};
