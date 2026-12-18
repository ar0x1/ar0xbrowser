# ar0x

An independent, minimal browser foundation. Desktop uses Electron, React and TypeScript; Android uses Kotlin, Compose and the system Android WebView. Searches go to the Brave Search website using a normal URL. There is no account requirement, cloud backend or paid API. This is an early foundation, not a production-ready browser.

## Desktop

Requires Node.js 22 and npm, a supported graphical desktop, and the OS libraries required by Electron. From the repository root:

```sh
cd desktop
npm ci
npm run build
npm test
npm run dev
```

`npm run dev` builds and starts Electron; it is not a hot-reload server. Electron's installer downloads its platform binary from GitHub. `npm ci` must be run without `ELECTRON_SKIP_BINARY_DOWNLOAD` to launch it.

## Android

Install Android Studio, JDK 17, Android SDK Platform 35 and Gradle 8.9. Open `android/` in Android Studio, let it sync, and run the `app` configuration on an API 26+ device or emulator with an up-to-date Android System WebView. Alternatively, with those tools installed:

```sh
cd android
gradle :app:testDebugUnitTest :app:assembleDebug
```

Set `ANDROID_HOME` or configure the SDK through Android Studio. The debug APK is at `android/app/build/outputs/apk/debug/`. A Gradle wrapper is not included; use the specified local Gradle version.

## Architecture and limitations

* Desktop chrome is a local, CSP-restricted renderer with a narrow preload bridge. Websites run in a separate sandboxed `WebContentsView`, without Node.js or the app preload; IPC commands are accepted only from the chrome. Website permissions are denied by default. HTTP(S) navigation is allowed, while other schemes are blocked. Popup requests are opened in the same view, so flows relying on a popup/opener relationship may not work.
* Desktop website data uses a persistent Electron session partition. Android uses WebView's persistent cookies and DOM storage, including third-party cookies for website compatibility. Cookies can track users across sites. HTTP is permitted for explicitly entered HTTP URLs and links; it is not encrypted. No TLS errors are bypassed.
* Android enables JavaScript for ordinary websites but exposes no JavaScript interface. File and content access are disabled, and external schemes are not opened. WebView popups, downloads, file uploads, and runtime permission prompts are not implemented. Android WebView is not a full Chrome browser and some sites or authentication providers may reject embedded browsers.
* No user-agent spoofing or security bypass is used. Google sign-in may reject Electron or WebView, and compatibility is **not established**. Sessions persist only as allowed by the site and platform; session cookies, explicit sign-out, storage clearing, and site policies can change that behavior.
* No ad/tracker blocking or ar0x Shield control is implemented in this milestone.

## Verification and manual acceptance

In the development environment, desktop TypeScript/Vite build, address unit test and `npm audit` were run successfully. Electron's binary download failed certificate verification; no graphical runtime was available. Java, Android SDK and Gradle were unavailable, so Android compilation and tests were not run. Live website loading, navigation, restart persistence and Google account compatibility have **not** been tested on either platform.

On each supported desktop and an Android device/emulator, verify before release:

1. Search for a phrase and confirm the Brave results URL; open an HTTPS site and an explicit HTTP site, then test back, forward and reload.
2. Sign into a test site that sets persistent cookies, fully quit and relaunch the app, and check that the session remains. Repeat after signing out; don't use production credentials for testing.
3. Try Google sign-in with a disposable test account, recording platform, versions, the exact flow, and any rejection. Do not alter identity or circumvent security checks.
4. Check unsupported schemes and website permission requests do not gain privileged access. Exercise popup-dependent login flows separately.

## Dependency licenses

Desktop lockfile metadata was checked: dependencies declare MIT, ISC, Apache-2.0, BSD-3-Clause, BlueOak-1.0.0 or CC-BY-4.0 licenses. Electron and Chromium bundle additional third-party notices in their distributions; retain those notices when distributing. Android's direct AndroidX, Kotlin and Android Gradle Plugin dependencies are Apache-2.0; JUnit is EPL-1.0. Android transitive dependency and bundled notice review remains necessary after a successful Gradle resolution, before distribution. Recheck all licenses and security advisories when updating dependencies.
