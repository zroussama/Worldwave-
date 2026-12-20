import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Info,
  Radio,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { ANDROID_APP_CONFIG, isApkDownloadReady } from '../../config/androidApp.ts';
import { useAudioPlayer } from '../../hooks/useAudioPlayer.ts';
import { isNativeAndroid } from '../../services/nativePlatformService.ts';

const DISMISS_STORAGE_KEY = 'ww_android_cta_dismissed_v1';

function AndroidIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.6 9.48l1.84-3.18a.63.63 0 0 0-.23-.86.63.63 0 0 0-.86.23l-1.88 3.24a11.46 11.46 0 0 0-8.94 0L5.65 5.67a.63.63 0 0 0-.86-.23.63.63 0 0 0-.23.86l1.84 3.18A10.67 10.67 0 0 0 1 18.5h22a10.67 10.67 0 0 0-5.4-9.02zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z" />
    </svg>
  );
}

export function AndroidDownloadBanner() {
  const player = useAudioPlayer();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISMISS_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  // Never show website APK download banner inside the installed Android app
  if (isNativeAndroid() || dismissed) {
    return null;
  }

  const apkReady = isApkDownloadReady();
  const hasActivePlayer = player.currentStation !== null;

  // Position cleanly above PersistentPlayer bar without ever overlapping it
  const bottomOffsetClass = hasActivePlayer
    ? 'bottom-[calc(6.75rem+env(safe-area-inset-bottom))] sm:bottom-[calc(6.85rem+env(safe-area-inset-bottom))]'
    : 'bottom-[calc(4.9rem+env(safe-area-inset-bottom))]';

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <>
      <aside
        aria-label="Download WorldWave for Android"
        className={`pointer-events-none fixed left-3 right-3 z-40 mx-auto max-w-7xl transition-all duration-300 sm:left-6 sm:right-6 ${bottomOffsetClass}`}
      >
        <div className="ww-cta-enter pointer-events-auto ml-auto flex max-w-xl items-center justify-between gap-3 rounded-[22px] border border-white/95 bg-white/84 p-2.5 pl-3 shadow-[0_20px_54px_rgba(23,27,38,0.12),0_4px_14px_rgba(23,27,38,0.05),inset_0_1px_0_rgba(255,255,255,0.94)] backdrop-blur-2xl sm:gap-4 sm:p-3 sm:pl-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[14px] border border-[#E8EDF3] bg-white shadow-[0_6px_18px_rgba(23,27,38,0.08)] sm:h-12 sm:w-12">
              <img
                src="/worldwave-icon.jpg"
                alt="WorldWave Android app icon"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold tracking-tight text-[#171B26] sm:text-sm">
                Take WorldWave everywhere.
              </p>
              <p className="truncate text-[11px] text-[#8490A0] sm:text-xs">
                Discover the world of radio on Android.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {apkReady && ANDROID_APP_CONFIG.apkDownloadUrl ? (
              <a
                href={ANDROID_APP_CONFIG.apkDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-blue-600 to-blue-500 px-3.5 text-xs font-semibold text-white shadow-[0_8px_22px_rgba(37,99,235,0.3)] transition-all hover:from-blue-700 hover:to-blue-600 active:scale-95 sm:h-10 sm:px-4"
              >
                <AndroidIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Download Android App</span>
                <span className="sm:hidden">Get App</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-blue-600 to-blue-500 px-3.5 text-xs font-semibold text-white shadow-[0_8px_22px_rgba(37,99,235,0.3)] transition-all hover:from-blue-700 hover:to-blue-600 active:scale-95 sm:h-10 sm:px-4"
              >
                <AndroidIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Download Android App</span>
                <span className="sm:hidden">Android</span>
              </button>
            )}

            {apkReady && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                aria-label="Android app details"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#8490A0] transition-colors hover:bg-[#F1F5F9] hover:text-[#171B26]"
              >
                <Info className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss Android download banner"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#8490A0] transition-colors hover:bg-[#F1F5F9] hover:text-[#171B26]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Luxury White Glassmorphism Android Release & Details Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="WorldWave for Android"
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#171B26]/28 p-4 backdrop-blur-md"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="ww-cta-enter relative w-full max-w-md overflow-hidden rounded-[28px] border border-white/95 bg-white/94 p-6 shadow-[0_28px_80px_rgba(23,27,38,0.22),0_4px_16px_rgba(23,27,38,0.06)] backdrop-blur-3xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close Android app details"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-[#8490A0] transition-colors hover:bg-[#F1F5F9] hover:text-[#171B26]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="w-44 overflow-hidden rounded-2xl border border-[#E8EDF3] bg-white px-3 py-2 shadow-sm">
                <img
                  src="/worldwave-logo.jpg"
                  alt="WorldWave"
                  className="h-auto w-full object-contain"
                />
              </div>

              <h2 className="mt-5 text-xl font-bold tracking-tight text-[#171B26]">
                WorldWave for Android
              </h2>
              <p className="mt-1.5 text-sm text-[#8490A0]">
                A world of sound. In your pocket.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC]/90 p-3 text-center">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8490A0]">
                  Version
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#171B26]">
                  v{ANDROID_APP_CONFIG.versionName}
                </p>
              </div>
              <div className="border-x border-[#E8EDF3]">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8490A0]">
                  Requires
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#171B26]">
                  {ANDROID_APP_CONFIG.minAndroidVersion}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8490A0]">
                  Format
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#171B26]">
                  Signed APK
                </p>
              </div>
            </div>

            <ul className="mt-5 space-y-2.5 text-xs text-[#171B26]">
              <li className="flex items-center gap-2.5">
                <Radio className="h-4 w-4 shrink-0 text-blue-600" />
                <span>Live global radio with HLS &amp; automatic stream reconnection</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Smartphone className="h-4 w-4 shrink-0 text-blue-600" />
                <span>Lock-screen, notification, and Bluetooth media controls</span>
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600" />
                <span>Package ID: <span className="font-mono text-[11px] text-[#8490A0]">{ANDROID_APP_CONFIG.packageId}</span></span>
              </li>
            </ul>

            {apkReady && ANDROID_APP_CONFIG.apkDownloadUrl ? (
              <div className="mt-6 space-y-3">
                <a
                  href={ANDROID_APP_CONFIG.apkDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(37,99,235,0.34)] transition-all hover:from-blue-700 hover:to-blue-600 active:scale-[0.98]"
                >
                  <Download className="h-4 w-4" />
                  Download APK (v{ANDROID_APP_CONFIG.versionName})
                  <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                </a>
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Served over verified HTTPS</span>
                </p>
                {ANDROID_APP_CONFIG.apkSha256 && (
                  <div className="rounded-xl border border-[#E8EDF3] bg-[#F8FAFC] p-2.5 text-[10px] text-[#8490A0]">
                    <p className="font-semibold uppercase tracking-wider text-[#171B26]">SHA-256</p>
                    <p className="mt-1 break-all font-mono">{ANDROID_APP_CONFIG.apkSha256}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/75 px-4 py-3 text-xs leading-relaxed text-amber-900">
                  <p className="font-semibold">Direct APK download awaiting release hosting</p>
                  <p className="mt-1 text-amber-800/90">
                    The Android Studio Capacitor project is ready to sign and compile. Once the
                    signed APK is uploaded to an HTTPS URL and configured via{' '}
                    <span className="font-mono text-[11px]">VITE_ANDROID_APK_URL</span>, the live
                    download button activates automatically.
                  </p>
                </div>

                <button
                  type="button"
                  disabled
                  className="flex h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-[#E8EDF3] text-sm font-semibold text-[#8490A0]"
                >
                  <AndroidIcon className="h-4 w-4" />
                  APK Download Coming Soon
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
