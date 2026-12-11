import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Smartphone,
  X,
} from 'lucide-react';

interface CameraReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCaptureFile: (file: File) => void;
}

export const CameraReceiptModal: React.FC<CameraReceiptModalProps> = ({
  isOpen,
  onClose,
  onCaptureFile,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(
    'environment'
  );
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [isStreamReady, setIsStreamReady] = useState<boolean>(false);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsStreamReady(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      setCameraError(null);
      setIsStarting(false);
      setIsCapturing(false);
      return;
    }

    let cancelled = false;

    const startCamera = async () => {
      stopCameraStream();
      setCameraError(null);
      setIsStarting(true);

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        setIsStarting(false);
        setCameraError(
          'Tarayıcıda canlı kamera akışı başlatılamadı. Aşağıdaki "Telefon Kamerası" veya "Galeriden Seç" butonlarını kullanabilirsiniz.'
        );
        return;
      }

      const attempts: MediaStreamConstraints[] = [
        {
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        },
        {
          video: { facingMode: { ideal: facingMode } },
          audio: false,
        },
        {
          video: true,
          audio: false,
        },
      ];

      let acquiredStream: MediaStream | null = null;
      let lastErr: unknown = null;

      for (const constraints of attempts) {
        try {
          acquiredStream = await navigator.mediaDevices.getUserMedia(
            constraints
          );
          break;
        } catch (err) {
          lastErr = err;
          const errName = err instanceof Error ? err.name : '';
          if (
            errName === 'NotAllowedError' ||
            errName === 'PermissionDeniedError' ||
            errName === 'SecurityError'
          ) {
            break;
          }
        }
      }

      if (cancelled) {
        if (acquiredStream) {
          acquiredStream.getTracks().forEach((t) => t.stop());
        }
        return;
      }

      if (!acquiredStream) {
        setIsStarting(false);
        const errName = lastErr instanceof Error ? lastErr.name : '';
        if (
          errName === 'NotAllowedError' ||
          errName === 'PermissionDeniedError'
        ) {
          setCameraError(
            'Tarayıcı kamera izni verilmedi. İzin verip tekrar deneyebilir veya aşağıdaki "Telefon Kamerası" / "Galeriden Seç" ile devam edebilirsiniz.'
          );
        } else if (errName === 'NotFoundError') {
          setCameraError(
            'Cihazda aktif kamera bulunamadı. Aşağıdaki "Telefon Kamerası" veya "Galeriden Seç" butonlarını kullanabilirsiniz.'
          );
        } else {
          setCameraError(
            'Canlı kamera açılamadı. Aşağıdaki "Telefon Kamerası" veya "Galeriden Seç" butonlarıyla fiş fotoğrafı yükleyebilirsiniz.'
          );
        }
        return;
      }

      streamRef.current = acquiredStream;
      const videoEl = videoRef.current;
      if (videoEl) {
        videoEl.srcObject = acquiredStream;
        try {
          await videoEl.play();
        } catch {
          // AutoPlay fallback handled via playsInline/muted attributes
        }
        if (!cancelled) {
          setIsStreamReady(true);
        }
      }
      if (!cancelled) {
        setIsStarting(false);
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [isOpen, facingMode, stopCameraStream]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCapturePhoto = async () => {
    const videoEl = videoRef.current;
    if (!videoEl || !isStreamReady || isCapturing) return;

    setIsCapturing(true);
    try {
      const width = videoEl.videoWidth || 1280;
      const height = videoEl.videoHeight || 720;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Kamera görüntüsü yakalanamadı.');
      }

      ctx.drawImage(videoEl, 0, 0, width, height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.9)
      );
      if (!blob || blob.size === 0) {
        throw new Error('Kamera görüntüsü oluşturulamadı.');
      }

      const file = new File([blob], `fis_${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });
      stopCameraStream();
      onClose();
      onCaptureFile(file);
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? err.message
          : 'Fotoğraf çekilemedi. Lütfen tekrar deneyin.'
      );
      setIsCapturing(false);
    }
  };

  const handleNativeFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    stopCameraStream();
    onClose();
    onCaptureFile(file);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-receipt-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-3 sm:p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-[#059669] flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="camera-receipt-title"
                className="text-sm font-semibold text-slate-900 truncate"
              >
                Kamerayla Fiş Tara
              </h3>
              <p className="text-[11px] text-slate-500 truncate">
                Fişi çerçeve içine alıp fotoğraf çekin
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                setFacingMode((prev) =>
                  prev === 'environment' ? 'user' : 'environment'
                )
              }
              title="Ön / Arka Kamerayı Değiştir"
              aria-label="Kamerayı değiştir"
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kamerayı kapat"
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Camera Viewfinder */}
        <div className="relative bg-slate-950 aspect-[3/4] max-h-[52vh] w-full flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onLoadedMetadata={() => setIsStreamReady(true)}
            className={`w-full h-full object-cover ${
              isStreamReady ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Receipt framing overlay */}
          {isStreamReady && !cameraError && (
            <div className="pointer-events-none absolute inset-5 border-2 border-dashed border-white/55 rounded-xl flex items-end justify-center pb-2">
              <span className="px-2.5 py-1 rounded-md bg-slate-900/65 text-[11px] font-medium text-white">
                Tarih ve Toplam Tutar net görünmelidir
              </span>
            </div>
          )}

          {isStarting && !cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white px-4 text-center">
              <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
              <span className="text-xs font-medium text-slate-200">
                Kamera başlatılıyor...
              </span>
            </div>
          )}

          {cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 px-5 text-center bg-slate-900/95">
              <AlertCircle className="w-8 h-8 text-amber-400 shrink-0" />
              <p className="text-xs leading-relaxed text-slate-200">
                {cameraError}
              </p>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="p-4 space-y-2.5 bg-white border-t border-slate-100">
          {isStreamReady && !cameraError && (
            <button
              type="button"
              disabled={isCapturing}
              onClick={handleCapturePhoto}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-60"
            >
              {isCapturing ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Camera className="w-4 h-4 shrink-0" />
              )}
              <span>
                {isCapturing ? 'Görüntü Alınıyor...' : 'Fişi Çek ve Oku'}
              </span>
            </button>
          )}

          {/* Direct native touch inputs (no display:none / no programmatic .click()) */}
          <div className="grid grid-cols-2 gap-2">
            <label className="relative flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-[#1E3A8A] bg-blue-50/80 hover:bg-blue-100/80 border border-blue-200 rounded-xl transition-colors cursor-pointer select-none overflow-hidden">
              <Smartphone className="w-4 h-4 shrink-0" />
              <span>Telefon Kamerası</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleNativeFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                aria-label="Telefonun yerel kamerası ile fotoğraf çek"
              />
            </label>

            <label className="relative flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer select-none overflow-hidden">
              <ImageIcon className="w-4 h-4 shrink-0 text-slate-600" />
              <span>Galeriden Seç</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleNativeFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                aria-label="Galeriden fiş fotoğrafı seç"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
