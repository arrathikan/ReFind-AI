# ReFind AI mobile app

The React Native foundation provides Android and iOS navigation, onboarding, a guest profile, report placeholders, and service checks. It reuses the public website’s teal palette, brand mark, and original hero artwork. Native system text supports font scaling and the app follows the system color scheme. The artwork entrance respects reduced-motion preferences.

## Stack

| Area | Version |
| --- | --- |
| Runtime | Node.js 26 LTS and npm |
| SDK and navigation | Expo SDK 58 (expo 58.1.2), Expo Router 58.0.35 |
| App | React Native 0.88.2, React 19.3.0, strict TypeScript 6.0.3 |
| Design and motion | NativeWind 4.2.7, Tailwind CSS 3.4.19, Lucide React Native 1.89.0, Reanimated 4.7.1 |
| Networking and preferences | TanStack Query 5.108.7, Zod 4.6.7, AsyncStorage 2.2.0 |
| Verification | ESLint 10.16.0, Jest 30.5.2, jest-expo 58.0.16, React Native Testing Library 14.1.1, Expo Doctor 1.21.9 |

The exact dependencies are recorded in [package-lock.json](package-lock.json). The two development application identifiers are `com.refindai.mobile.dev`. Confirm organization ownership and production identifiers before publication.

## Install and start

Use Node.js 26 LTS. From any directory inside the repository:

```bash
cd "$(git rev-parse --show-toplevel)/mobile" &&
npm ci &&
(test -e .env || cp .env.example .env) &&
npm start
```

| Target | Start | Development API origin |
| --- | --- | --- |
| iOS simulator on the Mac | `npm run ios` | `http://127.0.0.1:8000` |
| Android Studio emulator | `npm run android` | `http://10.0.2.2:8000` |
| Physical Android or iOS device | `npm start`, then open the QR code with SDK 58-compatible Expo Go | `http://<development-computer-LAN-IP>:8000` in `.env` |

The iOS simulator requires Xcode and a simulator runtime. Android requires Android Studio, the Android SDK, and a running emulator. On a physical device, localhost refers to the device itself. Keep the phone and development computer on the same trusted network, bind FastAPI to a reachable development address, and set `EXPO_PUBLIC_API_URL` to that address. If the device cannot load the development bundle, check Expo Go SDK compatibility and the network or firewall settings.

Expo Go is useful for previewing SDK-supported modules. Test this app’s own native identifiers, icon, splash screen, and future native push credentials in a local development build. A compatible Expo Go release and an Expo account may be required by Expo. Later development builds can use `expo run:android` or `expo run:ios` once the native tooling is available. Distribution will require store accounts, signing, and release verification. [Expo Go and development builds](https://docs.expo.dev/develop/development-builds/introduction/)

## Backend and environment

`EXPO_PUBLIC_API_URL` is a **public** origin included in the app bundle. Keep all credentials and private configuration in the backend. Use HTTP for local development only. Release builds require an explicit HTTPS origin and ordinary certificate validation.

From the repository root, start the native backend on its default port 8000. For a physical device on a trusted network, use `HOST=<development-computer-LAN-IP>` with the backend command. The app uses the existing `GET /health`, `GET /ready`, and `GET /api/v1/status` contracts. Requests have a 1.8-second timeout. Settings shows a generic availability message and lets the user retry. The rest of the app remains usable while the backend is down. [Backend setup](../backend/README.md)

For database readiness, run the existing Compose commands from `infrastructure/database/` and configure the backend’s runtime credentials. The mobile app accesses only FastAPI. [Database runbook](../infrastructure/database/README.md)

## Screens and current scope

- Bottom tabs for Home, Search, Notifications, and Profile.
- Skippable onboarding, lost and found report placeholders, AI Matches, Messages, Settings, About, and Privacy.
- A loading indicator, empty states, safe error messages, and a not-found fallback.
- The Home screen places lost and found action cards above the recovery artwork. The cards follow the device theme and stack when the available width or accessibility text size requires more space.
- Report placeholders describe planned photo uploads, camera capture, text, audio, video, categories, characteristics, approximate locations, dates, and private evidence.

The app stores an onboarding completion flag and holds refresh credentials in SecureStore after sign-in. Keycloak hosts credential forms. The app has no permission prompts for reporting, analytics, messaging, real reports, or administrative controls.

## Identity and development builds

The app uses the same Keycloak identity as the website with system browser sign-in, authorization code and PKCE. `EXPO_PUBLIC_OIDC_ISSUER` is the public realm URL. Refresh tokens use Expo SecureStore and access tokens stay in memory. Sign-out clears the local session, attempts refresh-token revocation and opens Keycloak’s confirmation to close the browser session.

Install an unsigned Android debug build using `npm exec -- expo run:android` or an iOS simulator build using `npm exec -- expo run:ios`. Start Metro with `npm start -- --dev-client`. Physical iOS installation requires an appropriate local signing identity. Expo Go still supports guest browsing and explains that account sign-in requires a development build. Use the same reachable issuer across services. [Issuer and device setup](../infrastructure/auth/README.md#native-development-and-production-boundary)

## Future notifications

Push delivery will use Expo Notifications with Expo Push Service, Firebase Cloud Messaging for Android, and Apple Push Notification Service for iOS. FastAPI will manage opt-in device tokens and revocation. Background workers will handle delivery, and notification deep links will validate targets and enforce access after opening. Production will require native configuration, permissions, and device credentials.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run config
npm run deps:check
npm run doctor
npm run bundle
```

Jest uses mocked dependencies and checks the app routing and service responses without a database. The last command exports production Metro bundles to ignored `dist/android/` and `dist/ios/`. Metro exports verify the JavaScript and assets for each target. Native installation and on-device behavior require a simulator or physical device. [Mobile CI](../.github/workflows/mobile.yml)

The npm advisory review found moderate issues in transitive Jest and Expo tooling. No high or critical advisories were reported. The project retains the SDK-compatible versions.
