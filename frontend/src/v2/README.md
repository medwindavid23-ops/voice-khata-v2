# Voice Khata 2.0 — UI notes

## Design goals
- **Shopkeeper-first:** big tap targets, Hinglish labels, high-contrast colours.
- **Voice-first:** the mic is the biggest control on Home; typing is a fallback.
- **Grows cleanly:** screens, navigation and the roadmap come from one registry.

## Page system

All navigation lives in `registry.js`. `main.js` contains only the renderers.

To add a new screen:

1. Add a page to a group in `NAV_GROUPS` in `registry.js`:

   ```js
   {
     id: 'expenses',          // also the URL: #/expenses
     label: 'Expenses',
     short: 'Expense',        // bottom-nav label
     icon: 'wallet',          // add to ICONS in main.js if missing
     tone: 'coral',           // sun | teal | mint | violet | coral | neutral
     description: 'Kharcha aur bill track karein',
   }
   ```

2. Add its renderer to `RENDERERS` in `main.js`:

   ```js
   const RENDERERS = {
     // ...
     expenses: viewExpenses,
   };
   ```

3. Optional: add the id to `MOBILE_NAV_IDS` if it should get a bottom tab.

Sidebar groups, mobile tabs, page titles, hash routes and the **More** page cards are generated automatically. No other navigation code needs editing.

Features that are not built yet can go in `PLANNED_FEATURES`; they appear in the roadmap section without a renderer.

## Visual system

Colours and spacing are CSS variables at the top of `styles.css`:

- `--forest` — primary actions, sidebar, topbar
- `--saffron` — mic / primary accent
- `--mint` — money received, positive state
- `--coral` — udhaar, due, destructive actions
- `--violet` / `--sky` — secondary accents
- `--paper`, `--surface` — warm backgrounds

Use the existing `.card`, `.btn`, `.badge`, `.stat-card`, `.feature-card` and `.quick-card` classes so new pages match the rest of the app.

## Mobile rules

Phone styles live in two media queries at the bottom of `styles.css`:

- `max-width: 960px` — sidebar becomes a topbar + bottom tab bar, grids collapse, inputs go to 16px so iOS does not zoom on focus, and small controls get a 42px minimum tap height.
- `max-width: 620px` — tighter cards, smaller mic, full-width modal actions, and a nav bar that shares the screen with safe-area insets.
- `max-width: 360px` — last-resort sizing for very small phones.

When adding a control, give it a visible label and check it at 360px. Keep `env(safe-area-inset-bottom)` on anything fixed near the bottom so it clears the iPhone home bar.

## Switching between the old and new UI

Both entry points call `mountUiSwitcher()` from `src/ui-switcher.js`. It adds the same edge tab to either app; edit only that file to change the destination, label, or styling. The tab reads **New UI** in the legacy app and **Old UI** here.

- Legacy app: `index-legacy.html` (entry `src/main.js`)
- v2 app: `index.html` (entry `src/v2/main.js`)

For a quick side-by-side at 375px, open `frontend/mobile-preview.html` while the Vite dev server is running.

## Demo mode

With no `GNANI_API_KEY`, `/health` reports `tts_available: false`. The UI skips `/voice/speak` and uses browser speech synthesis, so there are no failed TTS calls in demo mode.
