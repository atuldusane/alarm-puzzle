# UpHype

An Expo / React Native alarm clock. An alarm only stops once you solve a quick puzzle. On iOS 26+ alarms ring through AlarmKit.

## Setup

```bash
npm install
```

Metro for this app runs on **port 8083**, because port 8081 is used by another local project. If the app crashes with `TurboModuleRegistry 'PlatformConstants' could not be found`, it connected to the wrong Metro server.

## Everyday development

```bash
npx expo start --port 8083   # start Metro; then press i (iOS), a (Android), w (web)
npx tsc --noEmit             # typecheck
npx expo lint                # lint
```

A development build on a phone reconnects to the running Metro server. Run the `run:*` commands below again only after changing native settings (`app.json`, config plugins, icons) or adding a package with native code.

## iOS

Physical iPhone builds are signed with a free Apple ID (Personal Team). Free accounts can't sign the Time Sensitive Notifications entitlement, so `FREE_SIGNING=1` tells `app.config.ts` to drop it. Builds without the flag, including EAS builds, keep it. On iOS 26+ alarms ring through AlarmKit, which doesn't need it.

| What | Command |
|---|---|
| Regenerate the native project (after `app.json`, icon or plugin changes) | `FREE_SIGNING=1 npx expo prebuild -p ios --clean` |
| Development build on iPhone (launcher + live reload, needs the Mac) | `FREE_SIGNING=1 npx expo run:ios --device --port 8083` |
| Release build on iPhone (standalone, no Mac needed) | `FREE_SIGNING=1 npx expo run:ios --device --configuration Release` |
| Simulator | `npx expo run:ios --port 8083` |

- Keep `--clean` on prebuild when switching `FREE_SIGNING`. Without it, the old entitlement stays in `ios/UpHype/UpHype.entitlements` and signing fails.
- First install: on the iPhone, go to **Settings → General → VPN & Device Management**, open your developer certificate and tap **Trust**. Developer Mode must also be on (**Settings → Privacy & Security**).
- Free-signed builds stop opening after 7 days. Run the build command again to renew.

### Install the Release build on your iPhone over USB

1. Plug the iPhone into the Mac with a cable and unlock it. Tap **Trust** if it asks.
2. One-time setup on the iPhone: turn on **Developer Mode** (**Settings → Privacy & Security → Developer Mode**). The phone restarts.
3. If `app.json`, icons or plugins changed since the last build, regenerate the iOS project:
   ```bash
   FREE_SIGNING=1 npx expo prebuild -p ios --clean
   ```
4. Build, install and open the app:
   ```bash
   FREE_SIGNING=1 npx expo run:ios --device --configuration Release
   ```
   Pick your iPhone from the list. The build takes a few minutes.
5. First install only: if iOS refuses to open the app, go to **Settings → General → VPN & Device Management**, tap your developer certificate and tap **Trust**. Then open UpHype.
6. Unplug the phone. The Release build has the JavaScript bundled in, so it runs without the Mac or Metro.

Troubleshooting:
- **"the device is locked"**: the app is already installed. Unlock the phone and tap the UpHype icon.
- **"Personal development teams ... do not support the Time Sensitive Notifications capability"**: you left out `FREE_SIGNING=1`, or skipped the `--clean` prebuild. Redo steps 3 and 4.
- **The app stops opening after 7 days**: builds signed with a free Apple ID expire. Repeat step 4.
- **"Provisioning profile ... doesn't include the currently selected device"** (first build on a new iPhone): let Xcode register the phone, then install the built app:
  ```bash
  (cd ios && xcodebuild -workspace UpHype.xcworkspace -scheme UpHype -configuration Release \
    -destination id=<iphone-udid> -allowProvisioningUpdates -allowProvisioningDeviceRegistration build)
  xcrun devicectl device install app --device <iphone-udid> \
    ~/Library/Developer/Xcode/DerivedData/UpHype-*/Build/Products/Release-iphoneos/UpHype.app
  ```
  Find the UDID with `xcrun devicectl list devices`. After this, step 4 works for that phone.
- **The Mac doesn't see the iPhone and no "Trust" prompt appears**: the cable or adapter is probably power-only (often a dongle with a built-in hub). Use a direct USB-C to Lightning (or USB-C) data cable.

## Android

On the phone, turn on Developer Options (tap **Build number** 7 times), then turn on **USB debugging**. Check that the Mac sees it with `adb devices`.

| What | Command |
|---|---|
| Regenerate the native project | `npx expo prebuild -p android --clean` |
| Development build on device | `npx expo run:android --device --port 8083` |
| Release build on device (standalone) | `npx expo run:android --device --variant release` |
| Emulator | `npx expo run:android --port 8083` |

## Web

| What | Command |
|---|---|
| Dev server in the browser | `npx expo start --web --port 8083` |
| Static production build (output in `dist/`) | `npx expo export -p web` |

Alarms don't ring on the web. AlarmKit, exact alarms and notification sounds only work on phones. Use the web version for checking the UI.

## Cloud builds (EAS)

iOS builds through EAS keep the time-sensitive entitlement, so they need a paid Apple Developer account.

```bash
npx eas-cli@latest device:create                        # register an iPhone for internal builds
npx eas-cli@latest build -p ios --profile development   # dev client build
npx eas-cli@latest build -p ios --profile preview       # installable standalone iPhone build
npx eas-cli@latest build -p android --profile preview   # APK you can install directly
npx eas-cli@latest build -p all --profile production    # store builds
npx eas-cli@latest submit -p ios                        # upload to TestFlight / App Store
```
