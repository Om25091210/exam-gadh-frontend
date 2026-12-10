# ExamGadh phone app (React Native + Expo)

Android student app. Hindi/English, light indigo theme, screenshots and screen recording blocked while signed in.
It talks to the same API as the website and shares the typed API client, the Hindi/English dictionaries and the
exam logic (timer, autosave, question palette) with the web app (see `metro.config.js`).

## Run on an Android phone over USB
Google sign-in uses a native library, so Expo Go cannot run this app. Build and install the development client instead.

### One-time computer setup
- Install Android Studio and a Java 17+ JDK (Java 21 is supported).
- In Android Studio, open **SDK Manager** and install **Android SDK Platform 36**, **Android SDK Build-Tools 36.0.0**, and **Android SDK Platform-Tools**. Accept the SDK licenses when prompted.
- Set `ANDROID_HOME` to the SDK location shown in SDK Manager. The default on Windows is `%LOCALAPPDATA%\Android\Sdk`. Add `%ANDROID_HOME%\platform-tools` to `PATH` if `adb` is not recognized in a new terminal.
- The project configures a shorter CMake object-path limit to avoid Windows' 260-character path limit during native compilation.

### One-time phone setup
- Enable **Developer options** and **USB debugging** on the phone.
- Connect with a USB data cable, unlock the phone, and accept the **Allow USB debugging** prompt.
- From the repository root, confirm the device state is `device` (not `unauthorized`):

```powershell
adb devices -l
```

### Build, install, and run
From the repository root:

```powershell
Set-Location .\mobile
npm install --legacy-peer-deps
npm run android
```

The first run generates the Android project, builds the native app, installs it on the connected
phone, and starts it. Approve any Android build/license prompts. After that, run `npm start` in
`mobile` to start Metro; JavaScript changes reload in the installed development client without
rebuilding the native app.

**B. Cloud build, then install straight onto the phone (no Android Studio).** The cloud build itself is what takes long
(a free Expo account queues builds); installing is one command:
```bash
cd mobile
eas build -p android --profile preview        # once; wait for it to finish
eas build:run -p android --latest             # downloads the latest build and installs it on the connected phone
```

## Google sign-in on Android (read this if the button says "did not work")
The app uses the native Google account picker. It only needs the **web** client id (already built in). Google recognises the
app by its **package name `com.examgadh.app` + the SHA-1 of the key that signed the build**, so each way of building needs its
SHA-1 registered once in Google Cloud Console > APIs & Services > Credentials > Create credentials > OAuth client ID > Android
(package `com.examgadh.app`):
- Cloud build (`eas build`): run `eas credentials -p android` and copy the SHA-1 fingerprint of the keystore.
- Local build (`expo run:android`): uses `%USERPROFILE%\.android\debug.keystore` with alias `AndroidDebugKey`. Get its SHA-1 with `keytool -list -v -keystore "$env:USERPROFILE\.android\debug.keystore" -alias AndroidDebugKey -storepass android`.
- Play Store: the SHA-1 shown under Play Console > App integrity > App signing.
Several Android clients (one per SHA-1) can exist side by side. Changes can take a few minutes to apply.

## What is in the app
Home (streak, stats, live/continue, Explore tiles, daily quiz, series), Tests (filters, detail, exam player with
server-authoritative timer + offline-safe autosave + palette, result with rank/percentile, answer review),
Learn (Notes you can read and like, Current affairs, Previous year papers, PDFs/videos, Interview prep),
Leaderboard (podium), Profile (language, plan, privacy), Notifications.
Plans and payments (Razorpay checkout in a secure web view; cards, net banking, wallets and UPI), Doubts desk (text + photo, answers from teachers, ratings), Study planner (ask a mentor for a plan, today's tasks, weekly view) and the 1-v-1 battle are all in the app.

Animations are built in code (Reanimated + SVG), so there are no extra files to bundle. Lottie or Canva artwork can be dropped into `assets/` later.
