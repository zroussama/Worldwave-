import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

const APP_INSTALLED_KEY = 'ww_app_installed_v1';
const APK_DOWNLOADED_KEY = 'ww_apk_downloaded_v1';

let initialized = false;

export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const standaloneMatch =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches;
    const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    const fromAndroidApp = document.referrer.startsWith('android-app://');
    return standaloneMatch || iosStandalone || fromAndroidApp;
  } catch {
    return false;
  }
}

export function isAppAlreadyInstalled(): boolean {
  if (isNativePlatform() || isStandalonePwa()) return true;
  try {
    return (
      localStorage.getItem(APP_INSTALLED_KEY) === '1' ||
      localStorage.getItem(APK_DOWNLOADED_KEY) === '1'
    );
  } catch {
    return false;
  }
}

export function markAppInstalled(): void {
  try {
    localStorage.setItem(APP_INSTALLED_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

export function markApkDownloaded(): void {
  try {
    localStorage.setItem(APK_DOWNLOADED_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

/**
 * Initializes native Capacitor chrome (white status bar, splash screen fade,
 * Android hardware back button routing). Safe no-op on web browsers.
 */
export async function initializeNativePlatform(): Promise<void> {
  if (initialized || !isNativePlatform()) return;
  initialized = true;

  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({ color: '#FFFFFF' });
    await StatusBar.setStyle({ style: Style.Light });
  } catch {
    // Ignore when plugin unavailable
  }

  try {
    await SplashScreen.hide({ fadeOutDuration: 280 });
  } catch {
    // Ignore when plugin unavailable
  }

  try {
    await CapApp.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back();
      } else {
        void CapApp.minimizeApp();
      }
    });
  } catch {
    // Ignore when plugin unavailable
  }
}
