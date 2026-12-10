# Mobile Android device setup

## Acceptance criteria
- A developer can build and install the native mobile app on an authorized USB-connected Android device with one project command.
- Starting Metro after the first install uses the development client, not Expo Go.
- The mobile README explains the required Android SDK components, Java version, USB authorization, and run commands.
- Mobile typechecking can resolve React imports from shared workspace source.

## Chosen approach
Use Expo's local native build (`expo run:android --device`) with the existing Expo development-client workflow. Document Android Studio SDK Manager setup and USB debugging. Map React imports to the mobile app's installed `@types/react` declarations for TypeScript, since shared i18n source is outside the mobile package and cannot otherwise resolve React types from the workspace root. Set CMake's object-path limit to 240 for the Windows native build because generated C++ object paths exceed Windows' default 260-character limit.

Expo Go was rejected because the app uses native Google Sign-In. An EAS cloud build remains documented as an alternative, but local USB install is the primary workflow requested.

## Data, API, and UI
- No data, API contract, or end-user UI changes.
- Mobile scripts switch to custom development-client startup and local Android build/install.
- Mobile TypeScript paths resolve React from `mobile/node_modules` for imported shared source.
- A local Expo config plugin adds a bounded CMake object path setting to the generated Android Gradle project.

## Migration and rollout
No production migration, backfill, or feature flag. Existing mobile app users and backend contracts are unaffected. This is a local developer setup change; developers need the SDK components and an authorized Android device once.

## Security and performance
No credentials or runtime security boundaries change. Android SDK downloads come from Google's official repository. USB debugging should only be enabled for trusted development computers. The first local build downloads Gradle/Android dependencies; later JavaScript-only edits use Metro without rebuilding.

## Test plan and risks
- Run the mobile TypeScript check and validate Expo configuration.
- Verify `adb devices -l` reports the phone as `device`.
- Run the Android build/install command and confirm the app opens on the phone.
- Risk: a mismatched SDK platform, missing license acceptance, an unauthorized USB prompt, or an incompatible device can block the first local build/install.

## Effort estimate
- Mobile tooling and documentation: 0.25 person-days, high confidence.
