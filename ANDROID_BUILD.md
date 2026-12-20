# WorldWave — Android Build & Release Guide

WorldWave is packaged for Android using **Capacitor 7** (`com.worldwave.radio`), preserving the full React + TypeScript + Tailwind CSS app, Radio-Browser integration, HLS streaming, favorites, listening history, and 3D Earth / Dotted Globe visualizations.

> **Note:** Building binary `.apk` / `.aab` files requires a machine with **JDK 17+**, **Android SDK**, and **Android Studio** installed. This repository already contains the complete, ready-to-compile Capacitor Android project under `android/`.

---

## 1. Point the Android app at your backend API

Inside the Android WebView, relative `/api` paths do not hit your web server. Before building the web bundle for Android, set `VITE_API_BASE_URL` to your deployed HTTPS WorldWave backend:

```bash
VITE_API_BASE_URL="https://your-worldwave-backend.example.com/api" npm run cap:sync
```

This builds `dist/` and syncs all web assets and Capacitor plugins into `android/`.

---

## 2. Generate a Debug APK

From the project root:

```bash
cd android
./gradlew assembleDebug
```

Output:
```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Or open the project in Android Studio (`npm run android:open`) and select **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

---

## 3. Generate a Signed Release APK

### Step A — Create your signing keystore (keep this file safe!)

```bash
keytool -genkey -v \
  -keystore android/release-upload-key.jks \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -alias worldwave
```

### Step B — Create `android/keystore.properties`

Copy `android/keystore.properties.example` to `android/keystore.properties` and fill in your credentials (already gitignored):

```properties
storeFile=release-upload-key.jks
storePassword=YOUR_KEYSTORE_PASSWORD
keyAlias=worldwave
keyPassword=YOUR_KEY_PASSWORD
```

### Step C — Build the signed APK

```bash
cd android
./gradlew assembleRelease
```

Output:
```text
android/app/build/outputs/apk/release/app-release.apk
```

Compute its SHA-256 checksum (optional, shown in the website modal):

```bash
shasum -a 256 android/app/build/outputs/apk/release/app-release.apk
```

---

## 4. Generate an Android App Bundle (AAB) for Google Play

```bash
cd android
./gradlew bundleRelease
```

Output:
```text
android/app/build/outputs/bundle/release/app-release.aab
```

Upload `app-release.aab` in Google Play Console under **Release → Testing / Production**.

---

## 5. Versioning Future Releases

Update both values before each release in `android/app/build.gradle`:

- `versionCode` — strictly increasing integer (`1`, `2`, `3`, …)
- `versionName` — semantic version (`"1.0.0"`, `"1.0.1"`, `"1.1.0"`, …)

---

## 6. Activate the Live Website Download Button

The website download CTA never displays a fake or broken link. Once your signed APK is uploaded to a real HTTPS host (e.g. Cloudflare R2, S3, GitHub Releases, or your domain), set these environment variables on your web deployment and rebuild:

```bash
VITE_ANDROID_APK_URL="https://your-domain.example.com/downloads/worldwave-1.0.0.apk"
VITE_ANDROID_APK_VERSION="1.0.0"
VITE_ANDROID_APK_VERSION_CODE="1"
VITE_ANDROID_APK_SHA256="paste-sha256-checksum-here"
```

When `VITE_ANDROID_APK_URL` is a valid `https://` URL, the floating **Download Android App** banner and details modal automatically switch to live direct download mode. Inside the native Android app itself, the banner is automatically hidden.

---

## 7. Audio & Background Playback Notes

- `audioPlayerService` uses the **Media Session API** for lock-screen metadata, notification controls, play/pause/next/previous actions, Bluetooth headset buttons, and automatic reconnection across Wi-Fi / cellular handoffs.
- `AndroidManifest.xml` includes `INTERNET`, `ACCESS_NETWORK_STATE`, `WAKE_LOCK`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, `POST_NOTIFICATIONS`, and `BLUETOOTH_CONNECT`.
- **Optional deeper background persistence:** For guaranteed uninterrupted playback during aggressive OEM battery optimization on Android 12+, consider adding a native Media3/ExoPlayer foreground service plugin (such as a Capacitor background-audio/media-session plugin) and registering your station artwork notification channel.
- **Launcher icons & splash screen:** Adaptive vector icons (`ic_launcher_foreground.xml`) and the pure white splash theme are already pre-configured with the WorldWave W-wave mark and blue signal dot. To regenerate all legacy PNG mipmap densities from `public/worldwave-icon.jpg`, run `npx @capacitor/assets generate --android` or use Android Studio → **Image Asset Studio**.
