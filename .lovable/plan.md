# Remove teacher rating + "Get the app" install options

## 1. Remove the rating from the home page
- In the "Meet a teacher" profile, delete the "4.9 Rating" stat. Students and Mock tests stay.

## 2. Make the app installable on phones and Windows
- Add an app name, icon and colours so the app can be added to the home screen (Android, iPhone) or installed from Chrome/Edge (Windows) and opens in its own window.
- Check every page fits small phone screens (header, dashboards, exam screen) and fix anything that squishes.

## 3. "Get the app" section on the home page
Three choice cards; tapping one shows the steps for that device:
- **Android** — one-tap "Install app" button where the browser supports it; otherwise: Chrome menu → "Add to Home screen".
- **iPhone** — Safari → Share → "Add to Home Screen" (Apple has no one-tap button).
- **Windows** — "Install app" button in Chrome/Edge, plus a downloadable Windows app (.zip) that opens the published site.
- If the app is already installed, the section says so.

## Technical details
- Manifest + icons only (no service worker, so the preview never goes stale); `beforeinstallprompt` captured in a client-only hook; `display-mode: standalone` detects installed state.
- Windows download: Electron window loading the published URL (sign-in and Cloud work there); packaged with @electron/packager, served as a file. Requires the app to be published first.
- Not included: real Play Store / App Store apps — those need native builds and store accounts.
