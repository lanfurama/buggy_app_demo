import React, { useEffect, useRef, useState } from 'react';
import { X, Camera, AlertCircle } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { useTranslation } from '../../../../contexts/LanguageContext';
import type { QrLocationData } from '../types';

interface QrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (data: QrLocationData) => void;
}

/**
 * Expected QR code JSON format:
 * { "locationId": "pool-bar-t3", "locationName": "Pool Bar - Table 3", "area": "POOL" }
 */
const parseQrPayload = (raw: string): QrLocationData | null => {
  try {
    const parsed = JSON.parse(raw);
    if (parsed.locationId && parsed.locationName) {
      return {
        locationId: parsed.locationId,
        locationName: parsed.locationName,
        area: parsed.area ?? undefined,
      };
    }
  } catch {
    // Not JSON — ignore
  }
  return null;
};

const QR_READER_ID = 'qr-reader-region';

const QrScannerModal: React.FC<QrScannerModalProps> = ({ isOpen, onClose, onScanSuccess }) => {
  const { t } = useTranslation();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setError(null);
    setStarting(true);

    // Small delay so the DOM element is rendered before we attach the scanner
    const timer = setTimeout(async () => {
      try {
        const scanner = new Html5Qrcode(QR_READER_ID);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            const data = parseQrPayload(decodedText);
            if (data) {
              onScanSuccess(data);
              // Stop after successful scan
              scanner.stop().catch(() => {});
              scannerRef.current = null;
            } else {
              setError(t('qr_invalid_code'));
            }
          },
          () => {}, // ignore scan failures (no QR in frame)
        );

        if (cancelled) {
          scanner.stop().catch(() => {});
          scannerRef.current = null;
        }
      } catch (err: any) {
        if (!cancelled) {
          console.error('QR scanner start error:', err);
          setError(t('qr_camera_error'));
        }
      } finally {
        if (!cancelled) setStarting(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/60 z-50" onClick={onClose} />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden relative"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-emerald-600" />
              <h3 className="text-base font-semibold text-gray-900">{t('qr_scan_title')}</h3>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 touch-manipulation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scanner area */}
          <div className="relative bg-black">
            <div id={QR_READER_ID} className="w-full" style={{ minHeight: 280 }} />
            {starting && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                <div className="text-center">
                  <div className="w-10 h-10 border-3 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-white/80 text-sm">{t('qr_starting_camera')}</p>
                </div>
              </div>
            )}
          </div>

          {/* Error / instructions */}
          <div className="px-4 py-3">
            {error ? (
              <div className="flex items-start gap-2 text-red-600 bg-red-50 rounded-xl p-3">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <p className="text-sm">{error}</p>
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center">{t('qr_scan_hint')}</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default QrScannerModal;
