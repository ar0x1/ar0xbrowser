# ar0xium

An independent, minimal browser foundation. Desktop uses Electron, React and TypeScript; Android uses Kotlin, Compose and the system Android WebView. The local ar0xium start page uses DuckDuckGo by default; Google, Bing and Brave Search can be selected in Settings. Searches use ordinary URLs. There is no account requirement, cloud backend or paid API. This is an early foundation, not a production-ready browser.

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

* Desktop chrome is a local, CSP-restricted renderer with a narrow preload bridge. Websites run in a separate sandboxed `WebContentsView`, without Node.js or the app preload; IPC commands are accepted only from the chrome. Website permissions are denied by default. HTTP(S) navigation is allowed, while other schemes are blocked. Popup requests for HTTP(S) URLs open in a new tab, without an opener relationship, so some login flows may not work.
* Desktop tabs have independent navigation histories but share a persistent Electron session partition (and therefore cookies); tab URLs and the active tab are restored from local storage. This is not per-tab cookie isolation or private browsing. Website data uses a persistent Electron session partition. Android uses WebView's persistent cookies and DOM storage, including third-party cookies for website compatibility. Cookies can track users across sites. HTTP is permitted for explicitly entered HTTP URLs and links; it is not encrypted. No TLS errors are bypassed.
* Android has a visual tab switcher with per-tab WebViews and in-memory page previews. Tabs share WebView cookies and site data, are limited to 30, and are not restored as a group after a full restart. Previews may be unavailable for protected or hardware-rendered content. Tab switching and previews require device testing.
* Android enables JavaScript for ordinary websites but exposes no JavaScript interface. File and content access are disabled, and external schemes are not opened. WebView popups, file uploads, and runtime permission prompts are not implemented. Android downloads use the system DownloadManager and do not forward WebView cookies, so authenticated or blob downloads may fail. Android WebView is not a full Chrome browser and some sites or authentication providers may reject embedded browsers.
* No user-agent spoofing or security bypass is used. Google sign-in may reject Electron or WebView, and compatibility is **not established**. Sessions persist only as allowed by the site and platform; session cookies, explicit sign-out, storage clearing, and site policies can change that behavior.
* Milestone 2 is incomplete: Android tab restoration after a full restart is not implemented; full download management, general settings, private browsing, page progress indicators and favicons are not implemented. Desktop download management can reveal completed files in the system file manager; direct opening is not implemented. Search-provider settings are available from the browser menu. Desktop tab restore and popup handling need runtime verification. No ad/tracker blocking or ar0xium Shield control is implemented. An isolated, inactive Shield rules/settings prototype is described in [the design notes](docs/shield-design.md).

## Verification and manual acceptance

In the development environment, desktop TypeScript/Vite build, address unit test and `npm audit` were run successfully. Electron's binary download failed certificate verification; no graphical runtime was available. Java, Android SDK and Gradle were unavailable, so Android compilation and tests were not run. Live website loading, navigation, restart persistence and Google account compatibility have **not** been tested on either platform.

On each supported desktop and an Android device/emulator, verify before release:

1. Search for a phrase and confirm the selected provider’s results URL; open an HTTPS site and an explicit HTTP site, then test back, forward and reload.
2. Sign into a test site that sets persistent cookies, fully quit and relaunch the app, and check that the session remains. Repeat after signing out; don't use production credentials for testing.
3. Try Google sign-in with a disposable test account, recording platform, versions, the exact flow, and any rejection. Do not alter identity or circumvent security checks.
4. Check unsupported schemes and website permission requests do not gain privileged access. Exercise popup-dependent login flows separately.

### Authentication investigation

[Google's OAuth policies](https://developers.google.com/identity/protocols/oauth2/policies) prohibit directing Google OAuth authorization requests to embedded user agents under the developer's control. [RFC 8252](https://datatracker.ietf.org/doc/rfc8252/) recommends external user agents for native app OAuth. A system browser or Android Custom Tab may be appropriate for a native app's own OAuth flow, but authenticating in a separate browser does not automatically transfer its cookies into ar0xium. No such flow has been implemented or verified here; do not assume Google, Gmail, YouTube or Microsoft account compatibility.

## Dependency licenses

Desktop lockfile metadata was checked: dependencies declare MIT, ISC, Apache-2.0, BSD-3-Clause, BlueOak-1.0.0 or CC-BY-4.0 licenses. Electron and Chromium bundle additional third-party notices in their distributions; retain those notices when distributing. Android's direct AndroidX, Kotlin and Android Gradle Plugin dependencies are Apache-2.0; JUnit is EPL-1.0. Android transitive dependency and bundled notice review remains necessary after a successful Gradle resolution, before distribution. Recheck all licenses and security advisories when updating dependencies.

## Privacy and release status

See [privacy information](PRIVACY.md) and [Shield design notes](docs/shield-design.md). No installable desktop release builds or Android APK/AAB were produced or verified in this environment. This is not a final release.

The new tab page is local. Open the three-dot menu and choose Settings to access search settings and bundled wallpapers, solid colors, and a custom image picker. Wallpaper settings and the chosen image are stored locally. Custom images must be PNG, JPEG or WebP, up to 3 MB and 16 megapixels. History and desktop download metadata are stored locally. The removed frequency counters are cleared on startup. Previously saved bookmark data is retained locally but the bookmark interface has been removed. Use the three-dot menu for history, downloads, tools, About and browsing-data clearing. On Android 10 and later, downloads are saved in the device Downloads folder; Android 8–9 uses app-specific external storage (removed on uninstall). The system manages Android transfers and the app can open or cancel them. Authenticated downloads may fail because WebView cookies are not forwarded. Clearing data may sign you out; open pages can recreate data. Legacy bookmark data, open tabs, settings and downloaded files are not removed. The supplied ar0xium artwork is used for the application icon and start page.

### Identity and existing data

The repository remains `ar0x1/ar0xbrowser`. The Android application ID (`com.ar0x.browser`) and its existing preference keys remain unchanged. Desktop continues to use the existing `ar0x-desktop` Electron user-data directory so the rename does not intentionally relocate cookies, tabs or bookmarks. Back up your profile before testing: migration and session preservation have not yet been verified in a running build. The internal new-tab identifier and asset filenames are retained for compatibility and are not product names.

No desktop installer or packaging configuration, Android release signing configuration, onboarding screen, or notification branding currently exists in this repository; installer and executable display names cannot yet be verified. Electron's `productName` and Android's application label are set to ar0xium for future packaging.
