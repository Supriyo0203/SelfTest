# Evening dark mode

## What you'll get
- A small sun/moon button in the top bar of every page (home, admin, teacher, student, exam).
- Light stays the default; tapping the button switches to a soft dark theme and back.
- The choice is remembered on that device, so it stays on after reloading.
- No flash of white when a page opens in dark mode.

## Dark colours (eye comfort, not pure black)
- Background: deep slate-blue, around #1B2129, not black, to reduce glare and halos.
- Cards: a slightly lighter slate so they stand apart.
- Text: warm off-white, around #E4E6EA, not pure white.
- Buttons: lighter teal so they still stand out; sage and clay accents dimmed to match.
- Outlines and shadows softened so the bordered cards don't glow.
- Warning, error and success colours kept readable but muted.

## Technical details
- `src/styles.css`: add a `.dark` token block that mirrors every `:root` variable (the dark variant is already declared); adjust `card-pop` border/shadow opacity for dark.
- New `ThemeToggle` component: toggles the `dark` class on `<html>` and saves it in localStorage under `selftest-theme`; it reads the saved value only in the browser, after mount.
- `src/routes/__root.tsx`: tiny inline head script that applies the saved class before the page paints; `suppressHydrationWarning` on `<html>`.
- Place the toggle in `AppHeader` and the landing page header.
- Check light and dark screenshots of home, admin, teacher and student; fix any hard-coded light colours (for example the dark teacher banner and DemoBar).
