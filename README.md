# BERUANG v4.0.4 PRO — Smart Couple Finance OS

**Smart Money. Happier Together.**

**BERUANG** is a zero-dependency, monochrome editorial FinTech Progressive Web App (PWA) crafted for couples and young households to master their money as a team — with enterprise-grade accuracy, local-first security, and effortless multi-device UX.

## Core Capabilities (v4.0.4 PRO)

1. **Smart Allocation Strategy & Monthly Snapshots**: Flexible household budgeting (including `50/30/20 Classic`, `55/25/20 Newlywed`, and `45/25/30 Fast Freedom` presets) with isolated monthly snapshots (`YYYY-MM`), one-click **Copy Last Month**, **Compound 5-Year Wealth Projection** (adjustable `0–30%` expected return), and **Emergency Fund Runway** (in months of essential Primary coverage).
2. **Precision Math & Cross-Month Accuracy**: Hardened against floating-point drift, `-0.00`, `NaN`, `Infinity`, and division-by-zero; accurate active-month transaction dating, cross-month recurring bill statuses, non-settlement calendar dots, and daily average spending across past/current/future periods.
3. **Static Nominal Precision + Optional Live Currency Converter**: Household budgets, incomes, bills, goals, debts, and transactions use immutable static conversion rates with 6-decimal internal USD precision so user-entered amounts (IDR, CZK, EUR, USD, etc.) never drift with market FX fluctuations, while the **Live Currency Converter Drawer** remains available anytime to inspect real-time exchange rates.
4. **Enterprise-Grade Security Hardening**:
   - **Cloud Sync Conflict Detection** before pushing (choose *Pull Latest* vs *Force Push*), with safe remote-metadata checks and config preservation on pull.
   - **Optional Client-Side E2E Encryption** (`AES-256-GCM` + `PBKDF2-SHA256`, 120k iterations) via Web Crypto API for Supabase & Firebase Realtime DB sync.
   - **4-Digit App Lock (Local PIN)** stored as salted SHA-256 hash with `inert` background lock, print protection, and full keyboard/keypad support.
   - **CSV Formula Injection Protection** (sanitizes leading `=`, `+`, `-`, `@`, `\t`, `\r` cells), full HTML attribute escaping, and **Strict Deep JSON Sanitizer** (anti-prototype-pollution & schema bounds).
   - **Storage Quota Protection** (`QuotaExceededError` alert) & subtle **30-Day Local Backup Reminder**.
5. **Multi-Device UX & Productivity**:
   - **Interactive 4-Step Onboarding Wizard** with live Fair Split preview & Reactive Monochrome Bear Mascot.
   - **Quick Command Palette (`Ctrl+K` / `Cmd+K`)** for instant navigation and actions.
   - **Savings Contribution Modal** with quick chips (*Monthly Plan*, *25% Left*, *Complete Goal*).
   - **RFC 5545 `.ics` Calendar Export** with H-1 `VALARM` reminders for paydays, bills, loans, and savings.
   - **5-Second Undo Toast** across Budget, Transactions, Bills, Goals, Debts, and Couple Hub deletes.
   - **Mobile-First Ergonomics**: `44×44px` minimum touch targets, `safe-area-inset-bottom`, Fixed Bottom Navigation, Bottom Sheet modals, Privacy Mode blur toggle, and clean 1–2 page executive `@media print` statement.
6. **Multilingual (`EN` / `ID` / `CS`) & Offline PWA**: Full real-time translation across English (default), Bahasa Indonesia, and Čeština with `sw.js` (`beruang-pwa-v4.0.4-pro`), `manifest.json`, and rasterized PWA icons (`icon-192.png`, `icon-512.png`, `icon-512.svg`).

## Modular Zero-Build Architecture

All scripts are classic `<script defer>` modules sharing the `window.BERUANG` namespace — zero bundlers or external dependencies required, working seamlessly on both `file://` and `http://`/`https://`:

- `i18n.js` — Multilingual dictionaries (`en`, `id`, `cs`) and template translator.
- `currency.js` — Static nominal FX engine + optional live converter rate cache.
- `analytics.js` — Financial metrics, Planned vs Actual, Smart Insights, Debt Snowball/Avalanche simulator, Fair Split, calendar events, and `.ics` generator.
- `sync.js` — JSON backup/restore, Supabase/Firebase cloud sync, AES-GCM E2E encryption, SHA-256 PIN lock, cross-tab broadcast, and PWA registration.
- `state.js` — `localStorage` persistence (v4 + legacy v1–v3 migration), deep state normalization, monthly snapshots, shared runtime state (`window.BERUANG.App`), and core helpers.
- `ui-render.js` — Theme, Privacy Mode, static i18n hydration, and all 5 dashboard tab renderers.
- `modals.js` — Modals, drawers, 4-step Onboarding Wizard, Cloud Sync conflict flow, PIN Lock overlay, Command Palette (`Ctrl+K`), and formula-safe CSV export.
- `events.js` — DOM event delegation, keyboard shortcuts, app bootstrap, and safe background auto-pull.

## How to Run

Open `index.html` directly for instant local use, or serve the folder over HTTP/HTTPS (e.g., localhost, Netlify, GitHub Pages, or Cloudflare Pages) to unlock PWA Home Screen installation, Web Crypto AES-GCM, and offline caching.

---

© 2026 BERUANG · Crafted by Risyad Syah Rosyidi. All rights reserved.

Terima Kasih / Dekuju!
