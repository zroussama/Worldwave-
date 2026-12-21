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
import { ANDROID_APP_CONFIG } from '../../config/androidApp.ts';
import { useAudioPlayer } from '../../hooks/useAudioPlayer.ts';
import {
  isAppAlreadyInstalled,
  markApkDownloaded,
  markAppInstalled,
} from '../../services/nativePlatformService.ts';

const DISMISS_STORAGE_KEY = 'ww_android_cta_dismissed_v1';
const GITHUB_RELEASES_URL = 'https://github.com/zroussama/Worldwave-/releases';
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface RemoteAppVersion {
  versionName?: string;
  minAndroidVersion?: string;
  packageId?: string;
  apkReady?: boolean;
  apkDownloadUrl?: string | null;
  apkSha256?: string | null;
}

function AndroidIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.6 9.48l1.84-3.18a.63.63 0 0 0-.23-.86.63.63 0 0 0-.86.23l-1.88 3.24a11.46 11.46 0 0 0-8.94 0L5.65 5.67a.63.63 0 0 0-.86-.23.63.63 0 0 0-.23.86l1.84 3.18A10.67 10.67 0 0 0 1 18.5h22a10.67 10.67 0 0 0-5.4-9.02zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z" />
    </svg>
  );
}

export function AndroidDownloadBanner() {
  const player = useAudioPlayer();
  const [hidden, setHidden] = useState<boolean>(() => {
    if (isAppAlreadyInstalled()) return true;
    try {
      return localStorage.getItem(DISMISS_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [remoteInfo, setRemoteInfo] = useState<RemoteAppVersion | null>(null);

  // Sync live APK release availability from backend API (non-blocking)
  useEffect(() => {
    if (hidden) return;
    let cancelled = false;
    fetch(`${API_BASE}/app/version`, { headers: { Accept: 'application/json' } })
      .then((res) => {
        const contentType = res.headers.get('content-type') || '';
        return res.ok && contentType.toLowerCase().includes('json')
          ? (res.json() as Promise<RemoteAppVersion>)
          : null;
      })
      .then((data) => {
        if (!cancelled && data) setRemoteInfo(data);
      })
      .catch(() => {
        // Fallback gracefully to static ANDROID_APP_CONFIG
      });
    return () => {
      cancelled = true;
    };
  }, [hidden]);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      if (!isAppAlreadyInstalled()) {
        setInstallPrompt(e as BeforeInstallPromptEvent);
      }
    };
    const onInstalled = () => {
      markAppInstalled();
      setInstallPrompt(null);
      setModalOpen(false);
      setHidden(true);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  // Never show download banner if installed (native Android, PWA standalone, already downloaded) or dismissed
  if (hidden || isAppAlreadyInstalled()) {
    return null;
  }

  const apkDownloadUrl =
    remoteInfo?.apkReady && remoteInfo.apkDownloadUrl && remoteInfo.apkDownloadUrl.startsWith('https://')
      ? remoteInfo.apkDownloadUrl
      : ANDROID_APP_CONFIG.apkDownloadUrl;
  const apkReady = Boolean(apkDownloadUrl);
  const versionName = remoteInfo?.versionName || ANDROID_APP_CONFIG.versionName;
  const minAndroidVersion = remoteInfo?.minAndroidVersion || ANDROID_APP_CONFIG.minAndroidVersion;
  const packageId = remoteInfo?.packageId || ANDROID_APP_CONFIG.packageId;
  const apkSha256 = remoteInfo?.apkSha256 || ANDROID_APP_CONFIG.apkSha256;

  const hasActivePlayer = player.currentStation !== null;
  const bottomOffsetClass = hasActivePlayer
    ? 'bottom-[calc(6.75rem+env(safe-area-inset-bottom))] sm:bottom-[calc(6.85rem+env(safe-area-inset-bottom))]'
    : 'bottom-[calc(4.9rem+env(safe-area-inset-bottom))]';

  const handleDismiss = () => {
    setHidden(true);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  const handleApkDownloadClick = () => {
    markApkDownloaded();
    setModalOpen(false);
    setHidden(true);
  };

  const handleInstallWebApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      markAppInstalled();
      setModalOpen(false);
      setHidden(true);
    }
    setInstallPrompt(null);
  };

  return (
    <>
      <aside
        aria-label="Download WorldWave for Android"
        className={`pointer-events-none fixed left-2.5 right-2.5 z-40 mx-auto max-w-7xl transition-all duration-300 sm:left-6 sm:right-6 ${bottomOffsetClass}`}
      >
        <div className="ww-cta-enter pointer-events-auto ml-auto flex max-w-xl items-center justify-between gap-2 rounded-[20px] border border-white/95 bg-white/88 p-2 pl-2.5 shadow-[0_20px_54px_rgba(23,27,38,0.12),0_4px_14px_rgba(23,27,38,0.05),inset_0_1px_0_rgba(255,255,255,0.94)] backdrop-blur-2xl sm:gap-4 sm:rounded-[22px] sm:p-3 sm:pl-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[13px] border border-[#E8EDF3] bg-white shadow-[0_6px_18px_rgba(23,27,38,0.08)] sm:h-12 sm:w-12 sm:rounded-[14px]">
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

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {apkReady && apkDownloadUrl ? (
              <a
                href={apkDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleApkDownloadClick}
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
            className="ww-cta-enter relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-[28px] border border-white/95 bg-white/95 p-5 shadow-[0_28px_80px_rgba(23,27,38,0.22),0_4px_16px_rgba(23,27,38,0.06)] backdrop-blur-3xl sm:p-7"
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
                  v{versionName}
                </p>
              </div>
              <div className="border-x border-[#E8EDF3]">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8490A0]">
                  Requires
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#171B26]">
                  {minAndroidVersion}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8490A0]">
                  Format
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#171B26]">
                  {apkReady ? 'Signed APK' : 'Android App'}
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
                <span>
                  Package ID:{' '}
                  <span className="font-mono text-[11px] text-[#8490A0]">
                    {packageId}
                  </span>
                </span>
              </li>
            </ul>

            {apkReady && apkDownloadUrl ? (
              <div className="mt-6 space-y-3">
                <a
                  href={apkDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleApkDownloadClick}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(37,99,235,0.34)] transition-all hover:from-blue-700 hover:to-blue-600 active:scale-[0.98]"
                >
                  <Download className="h-4 w-4" />
                  Download APK (v{versionName})
                  <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                </a>
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Served over verified HTTPS</span>
                </p>
                {apkSha256 && (
                  <div className="rounded-xl border border-[#E8EDF3] bg-[#F8FAFC] p-2.5 text-[10px] text-[#8490A0]">
                    <p className="font-semibold uppercase tracking-wider text-[#171B26]">SHA-256</p>
                    <p className="mt-1 break-all font-mono">{apkSha256}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                {installPrompt ? (
                  <button
                    type="button"
                    onClick={() => void handleInstallWebApp()}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(37,99,235,0.34)] transition-all hover:from-blue-700 hover:to-blue-600 active:scale-[0.98]"
                  >
                    <AndroidIcon className="h-4 w-4" />
                    Install WorldWave Now
                  </button>
                ) : (
                  <div className="rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs leading-relaxed text-[#171B26]">
                    <p className="font-semibold text-blue-900">Install instantly on Android</p>
                    <p className="mt-1 text-[#4B5563]">
                      Open WorldWave in Chrome, tap the menu (<span className="font-semibold">⋮</span>),
                      and select <span className="font-semibold">Install app</span> or{' '}
                      <span className="font-semibold">Add to Home screen</span> for a full-screen app experience.
                    </p>
                  </div>
                )}

                <a
                  href={GITHUB_RELEASES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-full border border-[#E8EDF3] bg-white text-xs font-semibold text-[#171B26] shadow-xs transition-all hover:border-blue-500/35 hover:bg-[#F8FAFC]"
                >
                  <Download className="h-3.5 w-3.5 text-[#8490A0]" />
                  Signed APK Releases on GitHub
                  <ExternalLink className="h-3 w-3 text-[#8490A0]" />
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
