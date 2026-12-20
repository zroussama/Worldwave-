import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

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
