/* ==========================================================================
   BERUANG v4.0.4 PRO — Core State, Storage, Normalization & Shared Helpers
   Manages localStorage persistence (v4 + legacy v1-v3 migration), monthly
   budget snapshots, shared runtime state (window.BERUANG.App), i18n/currency
   helpers, recurring bill/debt budget sync, and dropdown population.
   ========================================================================== */

(function () {
  'use strict';

  const { I18N, t, Currency, Analytics, Sync, MathUtils } = window.BERUANG;
  const { safeNum, roundCents, roundUsd, clampNum, safeDiv } = MathUtils;
  const App = (window.BERUANG.App = window.BERUANG.App || {});

  const STORAGE_KEY = 'beruang_state_v4';
  const LEGACY_V3_KEY = 'beruang_state_v3';
  const LEGACY_V2_KEY = 'beruang_state_v2';
  const LEGACY_V1_KEY = 'beruang_state_v1';

  const CATEGORY_ICONS = {
    housing:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M9.5 20v-6h5v6"/></svg>',
    groceries:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    electricity:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
    internet:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20" stroke-width="2.6" stroke-linecap="round"/></svg>',
    transport:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10l-2-4H8L6 10l-2.5 1.1C2.7 11.3 2 12.1 2 13v3c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>',
    health:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
    entertainment:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m10 9 5 3-5 3V9Z"/></svg>',
    dining:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
    home:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M4 11V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M2 11h20v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6Z"/><path d="M6 19v2m12-2v2"/></svg>',
    gifts:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/></svg>',
    savings:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>',
    invest:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
    travel:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    other:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
  };

  const EDIT_ICON =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const DELETE_ICON =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m2 0v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6h12Z" /></svg>';

  /* ------------------------------------------------------------------------
     Reactive Monochrome Bear Mascot SVG Generator (56x56)
     Moods: 'healthy' | 'caution' | 'danger' | 'deficit' | 'no-income'
     ------------------------------------------------------------------------ */
  function renderBearMascotSvg(mood = 'healthy') {
    const animClass =
      mood === 'deficit'
        ? 'bear-anim-shake'
        : mood === 'danger'
        ? 'bear-anim-pulse'
        : mood === 'caution'
        ? 'bear-anim-tilt'
        : mood === 'no-income'
        ? 'bear-anim-sleep'
        : 'bear-anim-breathe';

    let faceSvg = '';
    if (mood === 'caution') {
      // One raised eyebrow + side-glancing eyes + subtle flat smirk
      faceSvg = `
        <path d="M18 22.5 Q21.5 19.5 25 22" stroke="var(--bg-surface)" stroke-width="1.8" stroke-linecap="round" fill="none"/>
        <line x1="31.5" y1="22.5" x2="37.5" y2="22.5" stroke="var(--bg-surface)" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="23.2" cy="26.5" r="2.1" fill="var(--bg-surface)"/>
        <circle cx="35.2" cy="26.5" r="2.1" fill="var(--bg-surface)"/>
        <ellipse cx="28" cy="34.5" rx="7.2" ry="5.5" fill="var(--bg-surface)"/>
        <ellipse cx="28" cy="32.4" rx="2.7" ry="1.8" fill="currentColor"/>
        <line x1="25.2" y1="36.8" x2="31" y2="36.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
      `;
    } else if (mood === 'danger') {
      // Wide alert eyes + 1 sweat drop + open worried mouth
      faceSvg = `
        <circle cx="21.5" cy="26" r="3.1" fill="var(--bg-surface)"/>
        <circle cx="21.5" cy="26" r="1.4" fill="currentColor"/>
        <circle cx="34.5" cy="26" r="3.1" fill="var(--bg-surface)"/>
        <circle cx="34.5" cy="26" r="1.4" fill="currentColor"/>
        <ellipse cx="28" cy="35" rx="7.2" ry="5.5" fill="var(--bg-surface)"/>
        <ellipse cx="28" cy="32.4" rx="2.6" ry="1.7" fill="currentColor"/>
        <circle cx="28" cy="36.8" r="2.1" fill="currentColor"/>
        <path d="M44 17.5 C44 17.5 47.5 22.2 47.5 24.5 A3.5 3.5 0 0 1 40.5 24.5 C40.5 22.2 44 17.5 44 17.5Z" fill="var(--danger-accent)" stroke="var(--bg-surface)" stroke-width="1.2"/>
      `;
    } else if (mood === 'deficit') {
      // Dizzy X X eyes + 2 sweat drops + wavy stressed mouth
      faceSvg = `
        <path d="M19 23.5 L24 28.5 M24 23.5 L19 28.5" stroke="var(--bg-surface)" stroke-width="2" stroke-linecap="round"/>
        <path d="M32 23.5 L37 28.5 M37 23.5 L32 28.5" stroke="var(--bg-surface)" stroke-width="2" stroke-linecap="round"/>
        <ellipse cx="28" cy="35" rx="7.2" ry="5.5" fill="var(--bg-surface)"/>
        <ellipse cx="28" cy="32.4" rx="2.6" ry="1.7" fill="currentColor"/>
        <path d="M24 37.2 Q26 35.2 28 37.2 Q30 39 32 37.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none"/>
        <path d="M45 16.5 C45 16.5 48 20.5 48 22.5 A3 3 0 0 1 42 22.5 C42 20.5 45 16.5 45 16.5Z" fill="var(--deficit-accent)" stroke="var(--bg-surface)" stroke-width="1"/>
        <path d="M10.5 19 C10.5 19 13 22.4 13 24 A2.5 2.5 0 0 1 8 24 C8 22.4 10.5 19 10.5 19Z" fill="var(--deficit-accent)" stroke="var(--bg-surface)" stroke-width="1"/>
      `;
    } else if (mood === 'no-income') {
      // Sleeping closed eyes (- -) + floating zZz
      faceSvg = `
        <line x1="18.5" y1="26.5" x2="24.5" y2="26.5" stroke="var(--bg-surface)" stroke-width="2" stroke-linecap="round"/>
        <line x1="31.5" y1="26.5" x2="37.5" y2="26.5" stroke="var(--bg-surface)" stroke-width="2" stroke-linecap="round"/>
        <ellipse cx="28" cy="34.8" rx="7.2" ry="5.5" fill="var(--bg-surface)"/>
        <ellipse cx="28" cy="32.6" rx="2.6" ry="1.7" fill="currentColor"/>
        <circle cx="28" cy="36.8" r="1.4" fill="currentColor"/>
        <g class="bear-zzz" fill="currentColor" font-family="var(--font-mono)" font-weight="700">
          <text x="41" y="13" font-size="8">z</text>
          <text x="46" y="8" font-size="9.5">Z</text>
        </g>
      `;
    } else {
      // Healthy: warm happy curved eyes (^ ^) + gentle smile
      faceSvg = `
        <path d="M18.5 26.8 Q21.5 23.2 24.5 26.8" stroke="var(--bg-surface)" stroke-width="2" stroke-linecap="round" fill="none"/>
        <path d="M31.5 26.8 Q34.5 23.2 37.5 26.8" stroke="var(--bg-surface)" stroke-width="2" stroke-linecap="round" fill="none"/>
        <ellipse cx="28" cy="34.8" rx="7.2" ry="5.5" fill="var(--bg-surface)"/>
        <ellipse cx="28" cy="32.4" rx="2.7" ry="1.8" fill="currentColor"/>
        <path d="M24.8 36 Q28 38.6 31.2 36" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none"/>
      `;
    }

    return `
      <svg class="bear-mascot-svg ${animClass}" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="15.5" cy="17" r="6.8" fill="currentColor"/>
        <circle cx="40.5" cy="17" r="6.8" fill="currentColor"/>
        <circle cx="15.5" cy="17" r="3.1" fill="var(--bg-surface)" opacity="0.24"/>
        <circle cx="40.5" cy="17" r="3.1" fill="var(--bg-surface)" opacity="0.24"/>
        <circle cx="28" cy="31" r="17.5" fill="currentColor"/>
        ${faceSvg}
      </svg>
    `;
  }

  function renderEmptyState(message, mood = 'no-income') {
    return `
      <div class="empty-state-box">
        ${renderBearMascotSvg(mood)}
        <p>${escapeHtml(message)}</p>
      </div>
    `;
  }

  const PAYMENT_METHODS = ['debit', 'credit', 'transfer', 'cash', 'ewallet'];
  const GOAL_TYPES = ['emergency', 'travel', 'car', 'home', 'education', 'personal'];

  function getCurrentYearMonth() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }

  function getLocalDateStamp(date = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function sanitizeId(val, fallback) {
    const clean = String(val ?? '')
      .replace(/[^a-zA-Z0-9._-]/g, '')
      .slice(0, 80);
    return clean || fallback;
  }

  function normalizeRatios(rawRatios) {
    let p = Math.round(clampNum(rawRatios?.primary ?? 50, 0, 100));
    let s = Math.round(clampNum(rawRatios?.secondary ?? 30, 0, 100));
    let tVal = Math.round(clampNum(rawRatios?.tertiary ?? 20, 0, 100));
    const sum = p + s + tVal;
    if (sum === 100) return { primary: p, secondary: s, tertiary: tVal };
    if (sum <= 0) return { primary: 50, secondary: 30, tertiary: 20 };
    p = Math.round((p / sum) * 100);
    s = Math.round((s / sum) * 100);
    if (p + s > 100) s = Math.max(0, 100 - p);
    tVal = Math.max(0, 100 - p - s);
    return { primary: p, secondary: s, tertiary: tVal };
  }

  function getNowDateTimeLocal() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }

  function getDateTimeForActiveMonth(preferredDay) {
    const currentYm = getCurrentYearMonth();
    if (App.state.month === currentYm) {
      return getNowDateTimeLocal();
    }
    const [yr, mo] = String(App.state.month || currentYm).split('-').map(Number);
    const year = clampNum(yr || new Date().getFullYear(), 1970, 2200);
    const monthNum = clampNum(mo || 1, 1, 12);
    const maxDay = Analytics.daysInMonth(year, monthNum - 1);
    const desired = preferredDay !== undefined ? safeNum(preferredDay, 1) : new Date().getDate();
    const day = Math.max(1, Math.min(maxDay, Math.round(desired)));
    const pad = (n) => String(n).padStart(2, '0');
    return `${year}-${pad(monthNum)}-${pad(day)}T12:00`;
  }

  function createBaseExpenses() {
    return [
      { id: 'exp_rent', defaultKey: 'rent', customName: null, tier: 'primary', category: 'housing', amountUsd: 1100, payer: 'joint', paid: true, sourceType: 'bill', sourceId: 'bill_rent' },
      { id: 'exp_groceries', defaultKey: 'groceries', customName: null, tier: 'primary', category: 'groceries', amountUsd: 420, payer: 'joint', paid: true },
      { id: 'exp_electricity', defaultKey: 'electricity', customName: null, tier: 'primary', category: 'electricity', amountUsd: 130, payer: 'partner1', paid: true, sourceType: 'bill', sourceId: 'bill_elec' },
      { id: 'exp_internet', defaultKey: 'internet', customName: 'Home Fiber Internet', tier: 'primary', category: 'internet', amountUsd: 55, payer: 'partner2', paid: false, sourceType: 'bill', sourceId: 'bill_net' },
      { id: 'exp_phone', defaultKey: null, customName: 'Phone Subscriptions (2 Lines)', tier: 'primary', category: 'internet', amountUsd: 30, payer: 'partner2', paid: false, sourceType: 'bill', sourceId: 'bill_phone' },
      { id: 'exp_transport', defaultKey: 'transport', customName: 'Transportation Subscriptions', tier: 'primary', category: 'transport', amountUsd: 95, payer: 'joint', paid: false, sourceType: 'bill', sourceId: 'bill_transit' },
      { id: 'exp_health', defaultKey: 'healthcare', customName: 'Health & Home Insurance', tier: 'primary', category: 'health', amountUsd: 150, payer: 'joint', paid: false, sourceType: 'bill', sourceId: 'bill_ins' },

      { id: 'exp_ent', defaultKey: 'entertainment', customName: null, tier: 'secondary', category: 'entertainment', amountUsd: 60, payer: 'partner1', paid: true },
      { id: 'exp_dining', defaultKey: 'dining', customName: null, tier: 'secondary', category: 'dining', amountUsd: 290, payer: 'joint', paid: false },
      { id: 'exp_home', defaultKey: 'homeDecor', customName: null, tier: 'secondary', category: 'home', amountUsd: 220, payer: 'partner2', paid: false },
      { id: 'exp_hobbies', defaultKey: 'hobbies', customName: null, tier: 'secondary', category: 'entertainment', amountUsd: 140, payer: 'partner1', paid: false },
      { id: 'exp_gifts', defaultKey: 'familyGifts', customName: null, tier: 'secondary', category: 'gifts', amountUsd: 220, payer: 'joint', paid: false },

      { id: 'exp_ef', defaultKey: 'emergencyFund', customName: null, tier: 'tertiary', category: 'savings', amountUsd: 450, payer: 'joint', paid: true },
      { id: 'exp_invest', defaultKey: 'investments', customName: null, tier: 'tertiary', category: 'invest', amountUsd: 350, payer: 'joint', paid: true },
      { id: 'exp_travel', defaultKey: 'travelFund', customName: null, tier: 'tertiary', category: 'travel', amountUsd: 200, payer: 'joint', paid: false },
    ];
  }

  /* ------------------------------------------------------------------------
     Default Rich Newlywed Dataset (v3 with 6 Monthly Snapshots + FX Locks)
     ------------------------------------------------------------------------ */
  function createDefaultState() {
    const ym = getCurrentYearMonth();
    const prev1 = Analytics.getPrevMonthStr(ym, 1);
    const prev2 = Analytics.getPrevMonthStr(ym, 2);
    const prev3 = Analytics.getPrevMonthStr(ym, 3);
    const prev4 = Analytics.getPrevMonthStr(ym, 4);
    const prev5 = Analytics.getPrevMonthStr(ym, 5);

    const monthlyBudgets = {
      [prev5]: {
        incomeUsd: { partner1: 2600, partner2: 2050, extra: 0 },
        ratios: { primary: 50, secondary: 30, tertiary: 20 },
        expenses: createBaseExpenses().map((e) => ({ ...e, paid: true })),
        historicalActual: { spendUsd: 3120, savingsUsd: 1530 },
      },
      [prev4]: {
        incomeUsd: { partner1: 2600, partner2: 2100, extra: 100 },
        ratios: { primary: 50, secondary: 30, tertiary: 20 },
        expenses: createBaseExpenses().map((e) => ({ ...e, paid: true })),
        historicalActual: { spendUsd: 3290, savingsUsd: 1510 },
      },
      [prev3]: {
        incomeUsd: { partner1: 2700, partner2: 2100, extra: 0 },
        ratios: { primary: 50, secondary: 30, tertiary: 20 },
        expenses: createBaseExpenses().map((e) => ({ ...e, paid: true })),
        historicalActual: { spendUsd: 2980, savingsUsd: 1820 },
      },
      [prev2]: {
        incomeUsd: { partner1: 2750, partner2: 2150, extra: 150 },
        ratios: { primary: 50, secondary: 30, tertiary: 20 },
        expenses: createBaseExpenses().map((e) => ({ ...e, paid: true })),
        historicalActual: { spendUsd: 3380, savingsUsd: 1670 },
      },
      [prev1]: {
        incomeUsd: { partner1: 2800, partner2: 2200, extra: 0 },
        ratios: { primary: 50, secondary: 30, tertiary: 20 },
        expenses: createBaseExpenses().map((e) => ({ ...e, paid: true })),
        historicalActual: { spendUsd: 3195, savingsUsd: 1805 },
      },
      [ym]: {
        incomeUsd: { partner1: 2800, partner2: 2200, extra: 0 },
        ratios: { primary: 50, secondary: 30, tertiary: 20 },
        expenses: createBaseExpenses(),
      },
    };

    return {
      schemaVersion: 4,
      lang: 'en',
      currency: 'USD',
      theme: 'light',
      month: ym,
      partner1Name: null,
      partner2Name: null,
      paydays: { partner1: 25, partner2: 28 },
      converter: { amount: 1000, from: 'USD', to: 'CZK' },
      approvalThresholdUsd: 250,
      debtStrategy: 'avalanche',
      debtExtraMonthlyUsd: 100,
      expectedReturnPct: 6,
      fairSplitMode: 'proportional',
      trendRange: 6,
      monthlyBudgets,

      transactions: [
        {
          id: 'tx_1',
          dateTime: `${ym}-01T09:15`,
          title: 'Monthly Apartment Rent Transfer',
          category: 'housing',
          tier: 'primary',
          amountUsd: 1100,
          originalAmount: 1100,
          originalCurrency: 'USD',
          fxRateAtTime: 1,
          method: 'transfer',
          payer: 'joint',
          notes: 'Standing order sent to landlord',
          approvalStatus: 'approved',
          comments: [{ id: 'c_1', author: 'partner2', text: 'Confirmed receipt on landlord portal.' }],
        },
        {
          id: 'tx_2',
          dateTime: `${ym}-02T17:40`,
          title: 'Weekly Supermarket & Fresh Produce',
          category: 'groceries',
          tier: 'primary',
          amountUsd: 165,
          originalAmount: 165,
          originalCurrency: 'USD',
          fxRateAtTime: 1,
          method: 'debit',
          payer: 'partner2',
          notes: 'Vegetables, pantry staples, coffee beans',
          approvalStatus: 'standard',
          comments: [],
        },
        {
          id: 'tx_3',
          dateTime: `${ym}-02T19:30`,
          title: 'Friday Cozy Dinner Date',
          category: 'dining',
          tier: 'secondary',
          amountUsd: 92,
          originalAmount: 84.64,
          originalCurrency: 'EUR',
          fxRateAtTime: 0.92,
          method: 'credit',
          payer: 'partner1',
          notes: 'Italian bistro downtown (FX locked in EUR)',
          approvalStatus: 'standard',
          comments: [],
        },
        {
          id: 'tx_4',
          dateTime: `${ym}-03T10:00`,
          title: 'Emergency Fund Auto-Transfer',
          category: 'savings',
          tier: 'tertiary',
          amountUsd: 450,
          originalAmount: 450,
          originalCurrency: 'USD',
          fxRateAtTime: 1,
          method: 'transfer',
          payer: 'joint',
          notes: 'High-yield joint savings vault',
          approvalStatus: 'approved',
          comments: [],
        },
        {
          id: 'tx_5',
          dateTime: `${ym}-04T14:20`,
          title: 'Grocery Restock & Household Soap',
          category: 'groceries',
          tier: 'primary',
          amountUsd: 195,
          originalAmount: 195,
          originalCurrency: 'USD',
          fxRateAtTime: 1,
          method: 'ewallet',
          payer: 'partner1',
          notes: 'Bulk rice, laundry detergent, fruits',
          approvalStatus: 'standard',
          comments: [],
        },
        {
          id: 'tx_6',
          dateTime: `${ym}-05T08:45`,
          title: 'Electricity & Gas Utility Payment',
          category: 'electricity',
          tier: 'primary',
          amountUsd: 128,
          originalAmount: 128,
          originalCurrency: 'USD',
          fxRateAtTime: 1,
          method: 'transfer',
          payer: 'partner1',
          notes: 'Winter heating slightly higher',
          approvalStatus: 'standard',
          comments: [],
        },
        {
          id: 'tx_7',
          dateTime: `${ym}-06T12:10`,
          title: 'Home Fiber Internet & Mobile',
          category: 'internet',
          tier: 'primary',
          amountUsd: 85,
          originalAmount: 85,
          originalCurrency: 'USD',
          fxRateAtTime: 1,
          method: 'debit',
          payer: 'partner2',
          notes: 'Dual SIM + 500 Mbps fiber bundle',
          approvalStatus: 'standard',
          comments: [],
        },
        {
          id: 'tx_8',
          dateTime: `${ym}-07T16:05`,
          title: 'Dining Out & Weekend Brunch',
          category: 'dining',
          tier: 'secondary',
          amountUsd: 138,
          originalAmount: 138,
          originalCurrency: 'USD',
          fxRateAtTime: 1,
          method: 'credit',
          payer: 'joint',
          notes: 'Sunday brunch with friends',
          approvalStatus: 'standard',
          comments: [],
        },
        {
          id: 'tx_9',
          dateTime: `${ym}-08T11:30`,
          title: 'Kitchen Espresso Grinder Upgrade',
          category: 'home',
          tier: 'secondary',
          amountUsd: 265,
          originalAmount: 265,
          originalCurrency: 'USD',
          fxRateAtTime: 1,
          method: 'credit',
          payer: 'partner1',
          notes: 'Exceeds partner threshold — waiting quick OK',
          approvalStatus: 'pending',
          comments: [{ id: 'c_2', author: 'partner1', text: 'Found a 20% seasonal discount, saves cafe spend!' }],
        },
        {
          id: 'tx_10',
          dateTime: `${ym}-09T09:00`,
          title: 'Index ETF Monthly Investment',
          category: 'invest',
          tier: 'tertiary',
          amountUsd: 350,
          originalAmount: 350,
          originalCurrency: 'USD',
          fxRateAtTime: 1,
          method: 'transfer',
          payer: 'joint',
          notes: 'Automated global index portfolio',
          approvalStatus: 'approved',
          comments: [],
        },
        // Prior-month benchmark transactions for MoM insights & Trend chart
        {
          id: 'tx_prev_1',
          dateTime: `${prev1}-10T16:00`,
          title: 'Prior Month Groceries Total',
          category: 'groceries',
          tier: 'primary',
          amountUsd: 305,
          originalAmount: 305,
          originalCurrency: 'USD',
          fxRateAtTime: 1,
          method: 'debit',
          payer: 'joint',
          notes: 'Previous month benchmark',
          approvalStatus: 'standard',
          comments: [],
        },
        {
          id: 'tx_prev_2',
          dateTime: `${prev1}-14T19:00`,
          title: 'Prior Month Dining & Housing Benchmark',
          category: 'housing',
          tier: 'primary',
          amountUsd: 2890,
          originalAmount: 2890,
          originalCurrency: 'USD',
          fxRateAtTime: 1,
          method: 'transfer',
          payer: 'joint',
          notes: 'Prior month settled living costs',
          approvalStatus: 'approved',
          comments: [],
        },
      ],

      recurringBills: [
        { id: 'bill_rent', name: 'Rent / Mortgage', category: 'housing', tier: 'primary', amountUsd: 1100, dueDay: 1, freq: 'monthly', payer: 'joint', startMonth: prev5, lastPaidMonth: ym, paidMonths: { [prev5]: true, [prev4]: true, [prev3]: true, [prev2]: true, [prev1]: true, [ym]: true }, paidTxIds: {}, syncToBudget: true },
        { id: 'bill_elec', name: 'Electricity & Gas', category: 'electricity', tier: 'primary', amountUsd: 130, dueDay: 5, freq: 'monthly', payer: 'partner1', startMonth: prev5, lastPaidMonth: ym, paidMonths: { [prev5]: true, [prev4]: true, [prev3]: true, [prev2]: true, [prev1]: true, [ym]: true }, paidTxIds: {}, syncToBudget: true },
        { id: 'bill_net', name: 'Home Fiber Internet', category: 'internet', tier: 'primary', amountUsd: 55, dueDay: 8, freq: 'monthly', payer: 'partner2', startMonth: prev5, lastPaidMonth: prev1, paidMonths: { [prev5]: true, [prev4]: true, [prev3]: true, [prev2]: true, [prev1]: true }, paidTxIds: {}, syncToBudget: true },
        { id: 'bill_ins', name: 'Health & Home Insurance', category: 'health', tier: 'primary', amountUsd: 150, dueDay: 12, freq: 'monthly', payer: 'joint', startMonth: prev5, lastPaidMonth: prev1, paidMonths: { [prev5]: true, [prev4]: true, [prev3]: true, [prev2]: true, [prev1]: true }, paidTxIds: {}, syncToBudget: true },
        { id: 'bill_phone', name: 'Phone Subscriptions (2 Lines)', category: 'internet', tier: 'primary', amountUsd: 30, dueDay: 16, freq: 'monthly', payer: 'partner2', startMonth: prev5, lastPaidMonth: prev1, paidMonths: { [prev5]: true, [prev4]: true, [prev3]: true, [prev2]: true, [prev1]: true }, paidTxIds: {}, syncToBudget: true },
        { id: 'bill_transit', name: 'Transportation Subscriptions', category: 'transport', tier: 'primary', amountUsd: 95, dueDay: 20, freq: 'monthly', payer: 'joint', startMonth: prev5, lastPaidMonth: prev1, paidMonths: { [prev5]: true, [prev4]: true, [prev3]: true, [prev2]: true, [prev1]: true }, paidTxIds: {}, syncToBudget: true },
      ],

      savingsGoals: [
        { id: 'goal_ef', type: 'emergency', name: 'Emergency Fund (6 Months)', targetUsd: 12000, savedUsd: 8400, monthlyContributionUsd: 450, deadline: '2027-08-31', contributionDay: 3 },
        { id: 'goal_travel', type: 'travel', name: 'Anniversary Holiday & Travel', targetUsd: 3500, savedUsd: 1450, monthlyContributionUsd: 200, deadline: '2027-10-15', contributionDay: 6 },
        { id: 'goal_car', type: 'car', name: 'New Family Car Upgrade', targetUsd: 15000, savedUsd: 4200, monthlyContributionUsd: 250, deadline: '2029-12-31', contributionDay: 9 },
        { id: 'goal_home', type: 'home', name: 'Home Purchase Down Payment', targetUsd: 45000, savedUsd: 14800, monthlyContributionUsd: 350, deadline: '2031-06-30', contributionDay: 10 },
        { id: 'goal_edu', type: 'education', name: 'Education & Certifications', targetUsd: 4000, savedUsd: 1100, monthlyContributionUsd: 100, deadline: '2028-09-01', contributionDay: 14 },
        { id: 'goal_personal', type: 'personal', name: 'Personal Goals & Home Studio', targetUsd: 2000, savedUsd: 950, monthlyContributionUsd: 100, deadline: '2027-11-30', contributionDay: 18 },
      ],

      debts: [
        { id: 'debt_appl', name: 'Home Appliances 0% Plan', originalUsd: 1800, balanceUsd: 650, monthlyInstallmentUsd: 110, apr: 0, dueDay: 10, syncToBudget: false },
        { id: 'debt_cc', name: 'Wedding Travel Credit Card', originalUsd: 2600, balanceUsd: 1450, monthlyInstallmentUsd: 150, apr: 18.9, dueDay: 18, syncToBudget: false },
        { id: 'debt_car', name: 'Family Car Loan', originalUsd: 12000, balanceUsd: 7400, monthlyInstallmentUsd: 260, apr: 6.4, dueDay: 22, syncToBudget: false },
      ],

      approvals: [
        {
          id: 'appr_1',
          title: 'Robot Vacuum & Mop Combo',
          amountUsd: 380,
          tier: 'secondary',
          proposer: 'partner2',
          reason: 'Saves 3 hours of weekend cleaning; currently 15% off.',
          status: 'pending',
          createdAt: `${ym}-02`,
        },
        {
          id: 'appr_2',
          title: 'Winter Safety Tires Set',
          amountUsd: 460,
          tier: 'primary',
          proposer: 'partner1',
          reason: 'Needed before our December family road trip.',
          status: 'approved',
          createdAt: `${ym}-01`,
        },
      ],
      commitments: [
        { id: 'com_1', text: 'Always check in together before any single purchase above our partner threshold.' },
        { id: 'com_2', text: 'Automate Emergency Fund and Investment transfers within 3 days after payday.' },
        { id: 'com_3', text: 'Hold a relaxed 15-minute Sunday evening money chat with coffee or tea.' },
      ],
      reviews: {
        [ym]: 'Great start to the month — rent, utilities, and emergency fund transfers went out smoothly on time. Let’s keep an eye on groceries and dining out during holiday weeks.',
      },
    };
  }

  function normalizeState(rawInput, isExistingStorage = true) {
    const rawObj = Sync.sanitizeDeep(rawInput && typeof rawInput === 'object' ? rawInput : {});
    const def = createDefaultState();
    const s = { ...def, ...rawObj };
    s.schemaVersion = 4;
    s.lang = I18N[rawObj.lang] ? rawObj.lang : 'en';
    s.currency = Currency.currencies[rawObj.currency] ? rawObj.currency : 'USD';
    s.theme = rawObj.theme === 'dark' ? 'dark' : 'light';
    s.month = /^\d{4}-\d{2}$/.test(String(rawObj.month || '')) ? rawObj.month : def.month;
    s.expectedReturnPct = clampNum(rawObj.expectedReturnPct ?? 6, 0, 30);
    s.approvalThresholdUsd = clampNum(rawObj.approvalThresholdUsd ?? def.approvalThresholdUsd, 0, 1e9);
    s.debtExtraMonthlyUsd = clampNum(rawObj.debtExtraMonthlyUsd ?? def.debtExtraMonthlyUsd, 0, 1e9);
    s.debtStrategy = rawObj.debtStrategy === 'snowball' ? 'snowball' : 'avalanche';
    s.fairSplitMode = rawObj.fairSplitMode === 'equal' ? 'equal' : 'proportional';
    s.trendRange = Number(rawObj.trendRange) === 12 ? 12 : 6;
    s.onboardingCompleted = rawObj.onboardingCompleted !== undefined ? Boolean(rawObj.onboardingCompleted) : isExistingStorage;
    s.activePartner = rawObj.activePartner === 'partner2' ? 'partner2' : 'partner1';
    s.privacyMode = Boolean(rawObj.privacyMode);
    s.collapsedSections = {
      insights: false,
      trend: false,
      pva: false,
      ...(rawObj.collapsedSections || {}),
    };
    s.paydays = {
      partner1: Math.round(clampNum(rawObj.paydays?.partner1 ?? def.paydays.partner1, 1, 28)),
      partner2: Math.round(clampNum(rawObj.paydays?.partner2 ?? def.paydays.partner2, 1, 28)),
    };
    s.converter = {
      amount: clampNum(rawObj.converter?.amount ?? def.converter.amount, 0, 1e11),
      from: Currency.currencies[rawObj.converter?.from] ? rawObj.converter.from : 'USD',
      to: Currency.currencies[rawObj.converter?.to] ? rawObj.converter.to : 'CZK',
    };

    const validTier = (v) => (['primary', 'secondary', 'tertiary'].includes(v) ? v : 'primary');
    const validCat = (v) => (CATEGORY_ICONS[v] ? v : 'other');
    const validPayer = (v) => (['joint', 'partner1', 'partner2'].includes(v) ? v : 'joint');
    const validFreq = (v) => (['monthly', 'quarterly', 'yearly', 'weekly'].includes(v) ? v : 'monthly');
    const validApprStatus = (v) => (['pending', 'approved', 'declined'].includes(v) ? v : 'pending');
    const validTxStatus = (v) => (['pending', 'approved', 'standard'].includes(v) ? v : 'standard');
    const isLegacyOrPartialExisting =
      isExistingStorage &&
      rawInput &&
      typeof rawInput === 'object' &&
      Object.keys(rawInput).length > 0;

    // Migrate legacy v1/v2 global incomeUsd/ratios/expenses into monthlyBudgets without injecting fake demo history
    if (!rawObj.monthlyBudgets || typeof rawObj.monthlyBudgets !== 'object') {
      const mKey = s.month || getCurrentYearMonth();
      if (isLegacyOrPartialExisting && (rawObj.incomeUsd || rawObj.ratios || Array.isArray(rawObj.expenses))) {
        s.monthlyBudgets = {
          [mKey]: {
            incomeUsd: { partner1: 0, partner2: 0, extra: 0, ...(rawObj.incomeUsd || {}) },
            ratios: normalizeRatios(rawObj.ratios),
            expenses: Array.isArray(rawObj.expenses) ? rawObj.expenses : [],
          },
        };
      } else {
        s.monthlyBudgets = {
          ...def.monthlyBudgets,
          [mKey]: {
            incomeUsd: { ...def.monthlyBudgets[def.month].incomeUsd, ...(rawObj.incomeUsd || {}) },
            ratios: { ...def.monthlyBudgets[def.month].ratios, ...(rawObj.ratios || {}) },
            expenses: Array.isArray(rawObj.expenses) ? rawObj.expenses : createBaseExpenses(),
          },
        };
      }
    }

    // Sanitize monthly budget snapshots (preserve 6-decimal USD precision for lossless IDR/CZK/KRW round-trips)
    const cleanBudgets = {};
    Object.keys(s.monthlyBudgets || {}).forEach((ymKey) => {
      if (!/^\d{4}-\d{2}$/.test(ymKey)) return;
      const b = s.monthlyBudgets[ymKey] && typeof s.monthlyBudgets[ymKey] === 'object' ? s.monthlyBudgets[ymKey] : {};
      cleanBudgets[ymKey] = {
        incomeUsd: {
          partner1: roundUsd(clampNum(b.incomeUsd?.partner1, 0, 1e11)),
          partner2: roundUsd(clampNum(b.incomeUsd?.partner2, 0, 1e11)),
          extra: roundUsd(clampNum(b.incomeUsd?.extra, 0, 1e11)),
        },
        ratios: normalizeRatios(b.ratios),
        expenses: (Array.isArray(b.expenses) ? b.expenses : [])
          .filter((e) => e && typeof e === 'object')
          .map((e, i) => ({
            ...e,
            id: sanitizeId(e.id, `exp_${ymKey}_${i}`),
            tier: validTier(e.tier),
            category: validCat(e.category),
            payer: validPayer(e.payer),
            amountUsd: roundUsd(clampNum(e.amountUsd, 0, 1e11)),
            paid: Boolean(e.paid),
            ...(e.sourceType ? { sourceType: e.sourceType === 'debt' ? 'debt' : 'bill' } : {}),
            ...(e.sourceId ? { sourceId: sanitizeId(e.sourceId, `src_${i}`) } : {}),
          })),
        ...(b.historicalActual && typeof b.historicalActual === 'object'
          ? {
              historicalActual: {
                spendUsd: roundUsd(clampNum(b.historicalActual.spendUsd, 0, 1e11)),
                savingsUsd: roundUsd(clampNum(b.historicalActual.savingsUsd, 0, 1e11)),
              },
            }
          : {}),
      };
    });
    s.monthlyBudgets = cleanBudgets;

    const fallbackList = (rawList, defList) =>
      Array.isArray(rawList) ? rawList : isLegacyOrPartialExisting ? [] : defList;

    // Ensure every transaction has safe numeric + historical FX lock fields + safe IDs/comments
    s.transactions = fallbackList(rawObj.transactions, def.transactions)
      .filter((tx) => tx && typeof tx === 'object')
      .map((tx, i) => {
        const origCur = Currency.currencies[tx.originalCurrency] ? tx.originalCurrency : 'USD';
        const fx = Math.max(1e-6, safeNum(tx.fxRateAtTime, 1));
        const amtUsd = roundUsd(clampNum(tx.amountUsd, 0, 1e11));
        const origAmt = Number.isFinite(Number(tx.originalAmount)) ? clampNum(tx.originalAmount, 0, 1e12) : amtUsd;
        const cleanComments = (Array.isArray(tx.comments) ? tx.comments : [])
          .filter((c) => c && typeof c === 'object')
          .map((c, ci) => ({
            id: sanitizeId(c.id, `c_${i}_${ci}`),
            author: validPayer(c.author),
            text: String(c.text ?? '').slice(0, 300),
          }));
        return {
          ...tx,
          id: sanitizeId(tx.id, `tx_migr_${i}`),
          dateTime: String(tx.dateTime || '').slice(0, 32),
          title: String(tx.title || 'Transaction').slice(0, 120),
          category: validCat(tx.category),
          tier: validTier(tx.tier),
          payer: validPayer(tx.payer),
          method: PAYMENT_METHODS.includes(tx.method) ? tx.method : 'debit',
          amountUsd: amtUsd,
          originalAmount: origAmt,
          originalCurrency: origCur,
          fxRateAtTime: fx,
          notes: String(tx.notes ?? '').slice(0, 300),
          approvalStatus: validTxStatus(tx.approvalStatus),
          isSettlement: Boolean(tx.isSettlement),
          ...(tx.settlementFrom ? { settlementFrom: tx.settlementFrom === 'partner2' ? 'partner2' : 'partner1' } : {}),
          ...(tx.settlementTo ? { settlementTo: tx.settlementTo === 'partner2' ? 'partner2' : 'partner1' } : {}),
          comments: cleanComments,
        };
      });

    s.recurringBills = fallbackList(rawObj.recurringBills, def.recurringBills)
      .filter((b) => b && typeof b === 'object')
      .map((b, i) => {
        const paidMonths = {};
        if (b.paidMonths && typeof b.paidMonths === 'object') {
          Object.keys(b.paidMonths).forEach((k) => {
            if (/^\d{4}-\d{2}$/.test(k) && b.paidMonths[k]) paidMonths[k] = true;
          });
        }
        const lastPaid = /^\d{4}-\d{2}$/.test(String(b.lastPaidMonth || '')) ? String(b.lastPaidMonth) : '';
        if (lastPaid) paidMonths[lastPaid] = true;
        const paidKeys = Object.keys(paidMonths).sort();
        const latestPaid = paidKeys.length > 0 ? paidKeys[paidKeys.length - 1] : '';

        const paidTxIds = {};
        if (b.paidTxIds && typeof b.paidTxIds === 'object') {
          Object.keys(b.paidTxIds).forEach((k) => {
            if (/^\d{4}-\d{2}$/.test(k) && b.paidTxIds[k]) {
              paidTxIds[k] = sanitizeId(b.paidTxIds[k], '');
            }
          });
        }

        return {
          ...b,
          id: sanitizeId(b.id, `bill_migr_${i}`),
          name: String(b.name || 'Bill').slice(0, 90),
          category: validCat(b.category),
          tier: validTier(b.tier),
          payer: validPayer(b.payer),
          freq: validFreq(b.freq),
          startMonth: /^\d{4}-\d{2}$/.test(String(b.startMonth || '')) ? String(b.startMonth) : s.month,
          amountUsd: roundUsd(clampNum(b.amountUsd, 0, 1e11)),
          dueDay: Math.round(clampNum(b.dueDay ?? 1, 1, 28)),
          lastPaidMonth: latestPaid,
          paidMonths,
          paidTxIds,
          syncToBudget: b.syncToBudget !== undefined ? Boolean(b.syncToBudget) : true,
        };
      });

    s.savingsGoals = fallbackList(rawObj.savingsGoals, def.savingsGoals)
      .filter((g) => g && typeof g === 'object')
      .map((g, i) => ({
        ...g,
        id: sanitizeId(g.id, `goal_migr_${i}`),
        name: String(g.name || 'Goal').slice(0, 90),
        type: GOAL_TYPES.includes(g.type) ? g.type : 'personal',
        targetUsd: roundUsd(clampNum(g.targetUsd, 0.01, 1e11)),
        savedUsd: roundUsd(clampNum(g.savedUsd, 0, 1e11)),
        monthlyContributionUsd: roundUsd(clampNum(g.monthlyContributionUsd, 0, 1e10)),
        deadline: String(g.deadline || '').slice(0, 20),
        contributionDay: Math.round(clampNum(g.contributionDay ?? 5, 1, 28)),
      }));

    s.debts = fallbackList(rawObj.debts, def.debts)
      .filter((d) => d && typeof d === 'object')
      .map((d, i) => {
        const bal = roundUsd(clampNum(d.balanceUsd, 0, 1e11));
        const orig = Math.max(bal, roundUsd(clampNum(d.originalUsd, 0.01, 1e11)));
        return {
          ...d,
          id: sanitizeId(d.id, `debt_migr_${i}`),
          name: String(d.name || 'Loan').slice(0, 90),
          originalUsd: orig,
          balanceUsd: bal,
          monthlyInstallmentUsd: roundUsd(clampNum(d.monthlyInstallmentUsd, 0.01, 1e10)),
          apr: clampNum(d.apr, 0, 100),
          dueDay: Math.round(clampNum(d.dueDay ?? 15, 1, 28)),
          syncToBudget: d.syncToBudget !== undefined ? Boolean(d.syncToBudget) : false,
        };
      });

    s.approvals = fallbackList(rawObj.approvals, def.approvals)
      .filter((a) => a && typeof a === 'object')
      .map((a, i) => ({
        id: sanitizeId(a.id, `appr_migr_${i}`),
        title: String(a.title || 'Proposal').slice(0, 100),
        amountUsd: roundUsd(clampNum(a.amountUsd, 0, 1e11)),
        tier: validTier(a.tier),
        proposer: a.proposer === 'partner2' ? 'partner2' : 'partner1',
        reason: String(a.reason ?? '').slice(0, 300),
        status: validApprStatus(a.status),
        createdAt: String(a.createdAt || '').slice(0, 20),
      }));

    s.commitments = fallbackList(rawObj.commitments, def.commitments)
      .filter((c) => c && typeof c === 'object')
      .map((c, i) => ({
        id: sanitizeId(c.id, `com_migr_${i}`),
        text: String(c.text ?? '').slice(0, 200),
      }))
      .filter((c) => c.text.trim().length > 0);

    const rawReviews = rawObj.reviews && typeof rawObj.reviews === 'object' ? rawObj.reviews : isLegacyOrPartialExisting ? {} : def.reviews;
    const cleanReviews = {};
    Object.keys(rawReviews || {}).forEach((k) => {
      if (/^\d{4}-\d{2}$/.test(k) && typeof rawReviews[k] === 'string') {
        cleanReviews[k] = rawReviews[k].slice(0, 4000);
      }
    });
    s.reviews = cleanReviews;
    return s;
  }

  App.isFreshUserWithoutStorage = false;
  let lastQuotaToastAt = 0;
  let lastAutoPushErrorToastAt = 0;

  function loadState() {
    try {
      const v4 = localStorage.getItem(STORAGE_KEY);
      if (v4) return normalizeState(JSON.parse(v4), true);
      const v3 = localStorage.getItem(LEGACY_V3_KEY);
      if (v3) {
        const migrated = normalizeState(JSON.parse(v3), true);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        } catch (e) {
          // ignore
        }
        return migrated;
      }
      const v2 = localStorage.getItem(LEGACY_V2_KEY);
      if (v2) return normalizeState(JSON.parse(v2), true);
      const v1 = localStorage.getItem(LEGACY_V1_KEY);
      if (v1) return normalizeState(JSON.parse(v1), true);
    } catch (e) {
      // fallback
    }
    App.isFreshUserWithoutStorage = true;
    const fresh = normalizeState(createDefaultState(), false);
    fresh.onboardingCompleted = false;
    return fresh;
  }

  App.state = loadState();
  App.uiFilters = { tier: 'all', paid: 'all', search: '' };
  App.txFilters = { search: '', method: 'all', payer: 'all' };
  App.modalInputMode = 'nominal';
  App.editing = { tx: null, bill: null, goal: null, debt: null };
  App.contributingGoalId = null;
  App.inFlight = { push: false, pull: false, submit: false };
  App.cmdActiveIdx = 0;
  App.cmdFilteredItems = [];
  App.selectedTrendMonth = App.state.month;
  App.onbDraft = {
    step: 1,
    lang: App.state.lang,
    currency: App.state.currency,
    p1Name: '',
    p1Payday: 25,
    p1IncomeLocal: '',
    p2Name: '',
    p2Payday: 28,
    p2IncomeLocal: '',
    preset: '50-30-20',
    mode: 'template',
  };

  // Calendar state
  const initParts = (App.state.month || getCurrentYearMonth()).split('-').map(Number);
  App.calYear = initParts[0] || new Date().getFullYear();
  App.calMonthIdx = (initParts[1] || 1) - 1;
  App.calSelectedDate = Analytics.dateKey(
    App.calYear,
    App.calMonthIdx,
    Math.min(new Date().getDate(), Analytics.daysInMonth(App.calYear, App.calMonthIdx))
  );

  function findNearestSnapshot(targetYm) {
    const keys = Object.keys(App.state.monthlyBudgets || {}).filter((k) => /^\d{4}-\d{2}$/.test(k) && k !== targetYm);
    if (keys.length === 0) return null;
    const toNum = (ym) => {
      const [y, m] = ym.split('-').map(Number);
      return (y || 0) * 12 + ((m || 1) - 1);
    };
    const tNum = toNum(targetYm);
    keys.sort((a, b) => Math.abs(toNum(a) - tNum) - Math.abs(toNum(b) - tNum));
    return App.state.monthlyBudgets[keys[0]] || null;
  }

  function ensureActiveSnapshot() {
    if (!App.state.monthlyBudgets) App.state.monthlyBudgets = {};
    if (!App.state.monthlyBudgets[App.state.month]) {
      const prevYm = Analytics.getPrevMonthStr(App.state.month, 1);
      const sourceSnap = App.state.monthlyBudgets[prevYm] || findNearestSnapshot(App.state.month);
      if (sourceSnap) {
        App.state.monthlyBudgets[App.state.month] = {
          incomeUsd: { ...sourceSnap.incomeUsd },
          ratios: { ...sourceSnap.ratios },
          expenses: (sourceSnap.expenses || []).map((e) => ({ ...e, paid: false })),
        };
      } else {
        // Truly blank workspace — never inject fake hardcoded demo data
        App.state.monthlyBudgets[App.state.month] = {
          incomeUsd: { partner1: 0, partner2: 0, extra: 0 },
          ratios: { primary: 50, secondary: 30, tertiary: 20 },
          expenses: [],
        };
      }
    }
    return App.state.monthlyBudgets[App.state.month];
  }

  function syncCalendarToStateMonth() {
    App.selectedTrendMonth = App.state.month;
    const [y, mo] = String(App.state.month || getCurrentYearMonth()).split('-').map(Number);
    if (y && mo) {
      App.calYear = y;
      App.calMonthIdx = mo - 1;
      const now = new Date();
      const targetDay =
        App.state.month === getCurrentYearMonth()
          ? Math.min(now.getDate(), Analytics.daysInMonth(App.calYear, App.calMonthIdx))
          : 1;
      App.calSelectedDate = Analytics.dateKey(App.calYear, App.calMonthIdx, targetDay);
    }
  }

  function saveState(skipBroadcast = false) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(App.state));
    } catch (e) {
      const now = Date.now();
      if (now - lastQuotaToastAt > 12000) {
        lastQuotaToastAt = now;
        showToast(tr('toasts.quotaExceeded'), { duration: 6000 });
      }
    }
    if (!skipBroadcast) {
      Sync.notifyOtherTabs(App.state);
      Sync.scheduleAutoPush(
        () => App.state,
        (status, res) => {
          App.updateSyncStatusUi(status === 'syncing' ? 'syncing' : 'idle');
          if (status === 'conflict' && res?.remoteUpdatedAt) {
            App.openSyncConflictModal(res.remoteUpdatedAt);
          } else if (status === 'error' && res?.error) {
            const now = Date.now();
            if (now - lastAutoPushErrorToastAt > 15000) {
              lastAutoPushErrorToastAt = now;
              if (res.error === 'PASSPHRASE_REQUIRED') {
                showToast(tr('toasts.syncPassphraseNeeded'), { duration: 4500 });
              } else if (res.error === 'INVALID_PASSPHRASE') {
                showToast(tr('toasts.syncInvalidPassphrase'), { duration: 4500 });
              } else {
                showToast(tr('toasts.syncAutoPushError', { error: res.error }), { duration: 4500 });
              }
            }
          }
        }
      );
    }
  }

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function tr(key, params) {
    return t(App.state.lang, key, params);
  }

  function uiLocale() {
    return (I18N[App.state.lang] || I18N.en).locale;
  }

  function fmt(usdAmount, opts = {}) {
    return Currency.format(Currency.fromUsd(usdAmount, App.state.currency), App.state.currency, uiLocale(), opts);
  }

  function fmtLocal(localAmount, currencyCode, opts = {}) {
    return Currency.format(localAmount, currencyCode, uiLocale(), opts);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getPartnerLabel(which) {
    if (which === 'partner1') return App.state.partner1Name?.trim() || tr('income.partner1Placeholder');
    if (which === 'partner2') return App.state.partner2Name?.trim() || tr('income.partner2Placeholder');
    return tr('payers.joint');
  }

  function getItemTitle(item) {
    if (item.customName?.trim()) return item.customName.trim();
    if (item.defaultKey) return tr(`defaultItems.${item.defaultKey}`);
    return tr('categories.other');
  }

  function getBillName(bill) {
    return bill.name;
  }

  function getGoalName(goal) {
    return goal.name || tr(`goals.types.${goal.type || 'personal'}`);
  }

  function formatMonthsHuman(months) {
    if (!months || months <= 0) return tr('debt.monthsUnit', { n: 0 });
    if (months >= 600) return tr('debt.overFiftyYears');
    if (months < 12) return tr('debt.monthsUnit', { n: months });
    const y = Math.floor(months / 12);
    const m = months % 12;
    return m === 0 ? tr('debt.yearsOnly', { y }) : tr('debt.yearsMonths', { y, m });
  }

  function showToast(msg, opts = {}) {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';

    const span = document.createElement('span');
    span.textContent = msg;
    el.appendChild(span);

    const hasUndo = typeof opts.onUndo === 'function';
    const duration = hasUndo ? opts.duration || 5000 : opts.duration || 3100;
    let dismissed = false;

    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'opacity 180ms ease, transform 180ms ease';
      setTimeout(() => el.remove(), 200);
    };

    const timer = setTimeout(dismiss, duration);

    if (hasUndo) {
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'toast-undo-btn';
      undoBtn.textContent = tr('common.undo');
      undoBtn.addEventListener('click', () => {
        clearTimeout(timer);
        dismiss();
        opts.onUndo();
      });
      el.appendChild(undoBtn);

      const bar = document.createElement('span');
      bar.className = 'toast-timer-bar';
      el.appendChild(bar);
    }

    container.appendChild(el);
  }

  function makeAnalyticsHelpers() {
    return { tr, fmt, getPartnerLabel, getBillName, getGoalName };
  }

  /* ------------------------------------------------------------------------
     Feature 3.1: Auto-Sync Recurring Bills & Debts into Active Month Budget
     ------------------------------------------------------------------------ */
  function monthlyEquivalentUsd(bill) {
    const amt = Math.max(0, Number(bill.amountUsd) || 0);
    if (bill.freq === 'weekly') return amt * 4;
    if (bill.freq === 'quarterly') return amt / 3;
    if (bill.freq === 'yearly') return amt / 12;
    return amt;
  }

  function syncBillsAndDebtsIntoActiveMonth(showFeedback = false, skipSave = false) {
    const snap = ensureActiveSnapshot();
    let touched = 0;

    const activeBillIds = new Set();
    (App.state.recurringBills || []).forEach((bill) => {
      if (!bill.syncToBudget) return;
      activeBillIds.add(bill.id);
      const monthlyAmt = monthlyEquivalentUsd(bill);
      const isPaidThisMonth = Analytics.isBillPaidInMonth(bill, App.state.month);
      const existing = snap.expenses.find((e) => e.sourceType === 'bill' && e.sourceId === bill.id);
      if (existing) {
        existing.customName = bill.name;
        existing.amountUsd = monthlyAmt;
        existing.category = bill.category;
        existing.tier = bill.tier || 'primary';
        existing.payer = bill.payer || 'joint';
        existing.paid = isPaidThisMonth;
      } else {
        snap.expenses.unshift({
          id: `exp_sync_bill_${bill.id}`,
          defaultKey: null,
          customName: bill.name,
          tier: bill.tier || 'primary',
          category: bill.category || 'other',
          amountUsd: monthlyAmt,
          payer: bill.payer || 'joint',
          paid: isPaidThisMonth,
          sourceType: 'bill',
          sourceId: bill.id,
        });
      }
      touched += 1;
    });

    const activeDebtIds = new Set();
    (App.state.debts || []).forEach((debt) => {
      if (!debt.syncToBudget || Number(debt.balanceUsd) <= 0.01) return;
      activeDebtIds.add(debt.id);
      const existing = snap.expenses.find((e) => e.sourceType === 'debt' && e.sourceId === debt.id);
      if (existing) {
        existing.customName = debt.name;
        existing.amountUsd = Number(debt.monthlyInstallmentUsd) || 0;
      } else {
        snap.expenses.unshift({
          id: `exp_sync_debt_${debt.id}`,
          defaultKey: null,
          customName: debt.name,
          tier: 'primary',
          category: 'other',
          amountUsd: Number(debt.monthlyInstallmentUsd) || 0,
          payer: 'joint',
          paid: false,
          sourceType: 'debt',
          sourceId: debt.id,
        });
      }
      touched += 1;
    });

    // Clean out unchecked or deleted synced rows
    snap.expenses = snap.expenses.filter((e) => {
      if (e.sourceType === 'bill' && !activeBillIds.has(e.sourceId)) return false;
      if (e.sourceType === 'debt' && !activeDebtIds.has(e.sourceId)) return false;
      return true;
    });

    if (!skipSave) saveState();
    if (showFeedback) {
      showToast(tr('toasts.syncedBillsDebts', { count: touched, month: App.state.month }));
    }
  }

  /* ------------------------------------------------------------------------
     Dropdown Population
     ------------------------------------------------------------------------ */
  function populateCurrencyDropdowns() {
    const selects = [
      document.getElementById('currencySelect'),
      document.getElementById('convFrom'),
      document.getElementById('convTo'),
      document.getElementById('txCurrencyInput'),
      document.getElementById('onbCurrencySelect'),
    ];
    const codes = Object.keys(Currency.currencies);
    selects.forEach((sel) => {
      if (!sel) return;
      const prev = sel.value;
      sel.innerHTML = '';
      codes.forEach((code) => {
        const meta = Currency.currencies[code];
        const opt = document.createElement('option');
        opt.value = code;
        opt.textContent =
          sel.id === 'currencySelect' || sel.id === 'onbCurrencySelect'
            ? `${code} (${meta.symbol}) · ${meta.name}`
            : `${code} (${meta.symbol})`;
        sel.appendChild(opt);
      });
      if (prev && Currency.currencies[prev]) sel.value = prev;
    });

    document.getElementById('currencySelect').value = App.state.currency;
    document.getElementById('convFrom').value = App.state.converter.from;
    document.getElementById('convTo').value = App.state.converter.to;
    document.getElementById('convAmount').value = App.state.converter.amount;
    if (!document.getElementById('txCurrencyInput').value) {
      document.getElementById('txCurrencyInput').value = App.state.currency;
    }
    const onbCur = document.getElementById('onbCurrencySelect');
    if (onbCur) onbCur.value = App.onbDraft.currency || App.state.currency;
  }

  function populateDynamicSelects() {
    ['newExpenseCategory', 'txCategoryInput', 'billCategoryInput'].forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      const prev = sel.value || 'groceries';
      sel.innerHTML = '';
      Object.keys(CATEGORY_ICONS).forEach((catKey) => {
        const opt = document.createElement('option');
        opt.value = catKey;
        opt.textContent = tr(`categories.${catKey}`);
        sel.appendChild(opt);
      });
      sel.value = CATEGORY_ICONS[prev] ? prev : 'groceries';
    });

    const payerOpts = [
      { value: 'joint', label: getPartnerLabel('joint') },
      { value: 'partner1', label: getPartnerLabel('partner1') },
      { value: 'partner2', label: getPartnerLabel('partner2') },
    ];
    ['newExpensePayer', 'txPayerInput', 'billPayerInput'].forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      const prev = sel.value || 'joint';
      sel.innerHTML = payerOpts.map((p) => `<option value="${p.value}">${escapeHtml(p.label)}</option>`).join('');
      sel.value = prev;
    });

    const propSel = document.getElementById('approvalProposerInput');
    if (propSel) {
      const prev = propSel.value || 'partner1';
      propSel.innerHTML = `
        <option value="partner1">${escapeHtml(getPartnerLabel('partner1'))}</option>
        <option value="partner2">${escapeHtml(getPartnerLabel('partner2'))}</option>
      `;
      propSel.value = prev;
    }

    const methodSel = document.getElementById('txMethodInput');
    if (methodSel) {
      const prev = methodSel.value || 'debit';
      methodSel.innerHTML = PAYMENT_METHODS.map(
        (m) => `<option value="${m}">${escapeHtml(tr(`transactions.methods.${m}`))}</option>`
      ).join('');
      methodSel.value = prev;
    }

    const methodFilter = document.getElementById('txMethodFilter');
    if (methodFilter) {
      methodFilter.innerHTML =
        `<option value="all">${escapeHtml(tr('transactions.allMethods'))}</option>` +
        PAYMENT_METHODS.map((m) => `<option value="${m}">${escapeHtml(tr(`transactions.methods.${m}`))}</option>`).join('');
      methodFilter.value = App.txFilters.method;
    }

    const payerFilter = document.getElementById('txPayerFilter');
    if (payerFilter) {
      payerFilter.innerHTML =
        `<option value="all">${escapeHtml(tr('transactions.allPayers'))}</option>` +
        payerOpts.map((p) => `<option value="${p.value}">${escapeHtml(p.label)}</option>`).join('');
      payerFilter.value = App.txFilters.payer;
    }

    const goalTypeSel = document.getElementById('goalTypeInput');
    if (goalTypeSel) {
      const prev = goalTypeSel.value || 'emergency';
      goalTypeSel.innerHTML = GOAL_TYPES.map(
        (gt) => `<option value="${gt}">${escapeHtml(tr(`goals.types.${gt}`))}</option>`
      ).join('');
      goalTypeSel.value = prev;
    }
  }

  Object.assign(App, {
    CATEGORY_ICONS,
    EDIT_ICON,
    DELETE_ICON,
    renderBearMascotSvg,
    renderEmptyState,
    getCurrentYearMonth,
    getLocalDateStamp,
    getNowDateTimeLocal,
    getDateTimeForActiveMonth,
    createBaseExpenses,
    createDefaultState,
    normalizeState,
    ensureActiveSnapshot,
    syncCalendarToStateMonth,
    saveState,
    tr,
    uiLocale,
    fmt,
    fmtLocal,
    escapeHtml,
    getPartnerLabel,
    getItemTitle,
    formatMonthsHuman,
    showToast,
    makeAnalyticsHelpers,
    monthlyEquivalentUsd,
    syncBillsAndDebtsIntoActiveMonth,
    populateCurrencyDropdowns,
    populateDynamicSelects,
  });
})();
