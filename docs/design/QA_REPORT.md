# QA Report

## Executed

- `npm test` passed.
- `npm run validate` passed.
- `npm run test:a11y-browser` passed 7/7 browser scenarios.
- Chromium Playwright screenshots captured at 1440, 768, 390 and 320 px.
- Desktop Today, Dictionary, Practice and mobile term detail were visually inspected.
- No horizontal overflow was measured at 1440, 768, 390 or 320 px.
- The app loads and renders 24 initial dictionary cards.
- Term detail loads `duct bank` correctly at 390 px.

## Browser evidence

Browser runtime plugin bridge was unavailable, so visual screenshots and interaction checks were produced by a temporary local Playwright/Chromium installation. Playwright was not added to the application manifest or runtime PWA dependencies.

## Accessibility

Automated browser scenarios covered:

- Onboarding keyboard trap, Escape and focus return.
- Settings file-picker keyboard access.
- 320 px reflow and empty dictionary.
- Dark color scheme.
- Forced colors and focus.
- Reduced motion.
- Server fetch error/retry state.

## Limits

- Firefox and WebKit were not executed.
- A physical iPhone or Android device was not tested.
- VoiceOver, TalkBack and NVDA/JAWS manual review remain outstanding.
- 200 percent zoom and mobile keyboard behavior need manual verification.
- Offline behavior passed existing PWA source gates, but production Pages deployment was not claimed.
