/* ==========================================================================
   BERUANG v4.0 PRO — Complete Couple Household Finance OS Controller
   Upgrades: Precision Math Guards, Compound 5Y Projection, EF Runway,
   Active-Month Date Helpers, Cross-Month Accuracy, Quota Protection,
   Cloud Sync Conflict Detection, Optional AES-GCM E2E Encryption,
   4-Digit PIN Lock, CSV Formula Injection Guard, Contribute Modal,
   Command Palette (Ctrl+K), ICS Calendar Export, 30-Day Backup Reminder
   ========================================================================== */

(function () {
  const { I18N, t, Currency, Analytics, Sync, MathUtils } = window.BERUANG;
  const { safeNum, roundCents, roundUsd, clampNum, safeDiv } = MathUtils;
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
    if (state.month === currentYm) {
      return getNowDateTimeLocal();
    }
    const [yr, mo] = String(state.month || currentYm).split('-').map(Number);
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

  let isFreshUserWithoutStorage = false;
  let lastQuotaToastAt = 0;
  let lastAutoPushErrorToastAt = 0;
  let pinErrorTimer = null;
  let onboardingOpenedForExistingUser = false;
  let onboardingPrevLang = null;
  let onboardingPrevCurrency = null;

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
    isFreshUserWithoutStorage = true;
    const fresh = normalizeState(createDefaultState(), false);
    fresh.onboardingCompleted = false;
    return fresh;
  }

  let state = loadState();
  let uiFilters = { tier: 'all', paid: 'all', search: '' };
  let txFilters = { search: '', method: 'all', payer: 'all' };
  let modalInputMode = 'nominal';
  let editing = { tx: null, bill: null, goal: null, debt: null };
  let contributingGoalId = null;
  let inFlight = { push: false, pull: false, submit: false };
  let pinEntry = '';
  let cmdActiveIdx = 0;
  let cmdFilteredItems = [];
  let selectedTrendMonth = state.month;
  let lastRenderedMood = null;
  let onbDraft = {
    step: 1,
    lang: state.lang,
    currency: state.currency,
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
  const initParts = (state.month || getCurrentYearMonth()).split('-').map(Number);
  let calYear = initParts[0] || new Date().getFullYear();
  let calMonthIdx = (initParts[1] || 1) - 1;
  let calSelectedDate = Analytics.dateKey(
    calYear,
    calMonthIdx,
    Math.min(new Date().getDate(), Analytics.daysInMonth(calYear, calMonthIdx))
  );

  function findNearestSnapshot(targetYm) {
    const keys = Object.keys(state.monthlyBudgets || {}).filter((k) => /^\d{4}-\d{2}$/.test(k) && k !== targetYm);
    if (keys.length === 0) return null;
    const toNum = (ym) => {
      const [y, m] = ym.split('-').map(Number);
      return (y || 0) * 12 + ((m || 1) - 1);
    };
    const tNum = toNum(targetYm);
    keys.sort((a, b) => Math.abs(toNum(a) - tNum) - Math.abs(toNum(b) - tNum));
    return state.monthlyBudgets[keys[0]] || null;
  }

  function ensureActiveSnapshot() {
    if (!state.monthlyBudgets) state.monthlyBudgets = {};
    if (!state.monthlyBudgets[state.month]) {
      const prevYm = Analytics.getPrevMonthStr(state.month, 1);
      const sourceSnap = state.monthlyBudgets[prevYm] || findNearestSnapshot(state.month);
      if (sourceSnap) {
        state.monthlyBudgets[state.month] = {
          incomeUsd: { ...sourceSnap.incomeUsd },
          ratios: { ...sourceSnap.ratios },
          expenses: (sourceSnap.expenses || []).map((e) => ({ ...e, paid: false })),
        };
      } else {
        // Truly blank workspace — never inject fake hardcoded demo data
        state.monthlyBudgets[state.month] = {
          incomeUsd: { partner1: 0, partner2: 0, extra: 0 },
          ratios: { primary: 50, secondary: 30, tertiary: 20 },
          expenses: [],
        };
      }
    }
    return state.monthlyBudgets[state.month];
  }

  function syncCalendarToStateMonth() {
    selectedTrendMonth = state.month;
    const [y, mo] = String(state.month || getCurrentYearMonth()).split('-').map(Number);
    if (y && mo) {
      calYear = y;
      calMonthIdx = mo - 1;
      const now = new Date();
      const targetDay =
        state.month === getCurrentYearMonth()
          ? Math.min(now.getDate(), Analytics.daysInMonth(calYear, calMonthIdx))
          : 1;
      calSelectedDate = Analytics.dateKey(calYear, calMonthIdx, targetDay);
    }
  }

  function saveState(skipBroadcast = false) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      const now = Date.now();
      if (now - lastQuotaToastAt > 12000) {
        lastQuotaToastAt = now;
        showToast(tr('toasts.quotaExceeded'), { duration: 6000 });
      }
    }
    if (!skipBroadcast) {
      Sync.notifyOtherTabs(state);
      Sync.scheduleAutoPush(
        () => state,
        (status, res) => {
          updateSyncStatusUi(status === 'syncing' ? 'syncing' : 'idle');
          if (status === 'conflict' && res?.remoteUpdatedAt) {
            openSyncConflictModal(res.remoteUpdatedAt);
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
    return t(state.lang, key, params);
  }

  function uiLocale() {
    return (I18N[state.lang] || I18N.en).locale;
  }

  function fmt(usdAmount, opts = {}) {
    return Currency.format(Currency.fromUsd(usdAmount, state.currency), state.currency, uiLocale(), opts);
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
    if (which === 'partner1') return state.partner1Name?.trim() || tr('income.partner1Placeholder');
    if (which === 'partner2') return state.partner2Name?.trim() || tr('income.partner2Placeholder');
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
    (state.recurringBills || []).forEach((bill) => {
      if (!bill.syncToBudget) return;
      activeBillIds.add(bill.id);
      const monthlyAmt = monthlyEquivalentUsd(bill);
      const isPaidThisMonth = Analytics.isBillPaidInMonth(bill, state.month);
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
    (state.debts || []).forEach((debt) => {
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
      showToast(tr('toasts.syncedBillsDebts', { count: touched, month: state.month }));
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

    document.getElementById('currencySelect').value = state.currency;
    document.getElementById('convFrom').value = state.converter.from;
    document.getElementById('convTo').value = state.converter.to;
    document.getElementById('convAmount').value = state.converter.amount;
    if (!document.getElementById('txCurrencyInput').value) {
      document.getElementById('txCurrencyInput').value = state.currency;
    }
    const onbCur = document.getElementById('onbCurrencySelect');
    if (onbCur) onbCur.value = onbDraft.currency || state.currency;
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
      methodFilter.value = txFilters.method;
    }

    const payerFilter = document.getElementById('txPayerFilter');
    if (payerFilter) {
      payerFilter.innerHTML =
        `<option value="all">${escapeHtml(tr('transactions.allPayers'))}</option>` +
        payerOpts.map((p) => `<option value="${p.value}">${escapeHtml(p.label)}</option>`).join('');
      payerFilter.value = txFilters.payer;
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

  /* ------------------------------------------------------------------------
     Theme, i18n, Rate Status & Cloud Sync Pill
     ------------------------------------------------------------------------ */
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.getElementById('iconSun').classList.toggle('hidden', state.theme !== 'dark');
    document.getElementById('iconMoon').classList.toggle('hidden', state.theme === 'dark');
  }

  function applyPrivacyMode() {
    const on = Boolean(state.privacyMode);
    document.body.classList.toggle('privacy-mode', on);
    const btn = document.getElementById('btnPrivacyToggle');
    if (btn) {
      btn.classList.toggle('is-active', on);
      btn.title = on ? tr('header.privacyOff') : tr('header.privacyOn');
    }
    document.getElementById('iconEyeOpen')?.classList.toggle('hidden', on);
    document.getElementById('iconEyeOff')?.classList.toggle('hidden', !on);
  }

  function renderActivePartnerUi() {
    const lbl = document.getElementById('activePartnerLabel');
    if (lbl) lbl.textContent = getPartnerLabel(state.activePartner || 'partner1');
    const btn = document.getElementById('btnActivePartner');
    if (btn) btn.title = tr('header.activePartnerTooltip');
  }

  function applyCollapsedSections() {
    const collapsed = state.collapsedSections || {};
    ['insights', 'trend', 'pva'].forEach((key) => {
      const card = document.querySelector(`.collapsible-card[data-section="${key}"]`);
      const btn = document.querySelector(`[data-collapse-toggle="${key}"]`);
      const isCol = Boolean(collapsed[key]);
      if (card) card.classList.toggle('is-collapsed', isCol);
      if (btn) {
        btn.setAttribute('aria-expanded', String(!isCol));
        btn.title = isCol ? tr('common.expand') : tr('common.collapse');
      }
    });
  }

  function updateSyncStatusUi(mode = 'idle') {
    const cfg = Sync.getConfig();
    const dot = document.getElementById('syncStatusDot');
    const pill = document.getElementById('syncModalStatusPill');
    const label = document.getElementById('syncStatusLabel');
    dot.classList.remove('is-connected', 'is-syncing');

    if (mode === 'syncing') {
      dot.classList.add('is-syncing');
      label.textContent = tr('syncModal.statusSyncing');
      pill.textContent = tr('syncModal.statusSyncing');
    } else if (Sync.isConfigured()) {
      dot.classList.add('is-connected');
      const shortTxt = tr('syncModal.statusConnected', { room: cfg.roomCode });
      label.textContent = tr('header.syncBackup');
      pill.textContent = shortTxt;
    } else {
      label.textContent = tr('header.syncBackup');
      pill.textContent = tr('syncModal.statusLocal');
    }
  }

  function renderPinUi() {
    const active = Sync.hasPin();
    const badge = document.getElementById('pinStatusBadge');
    if (badge) badge.textContent = active ? tr('syncModal.pinEnabledBadge') : tr('syncModal.pinDisabledBadge');
    document.getElementById('btnLockNowFromModal')?.classList.toggle('hidden', !active);
    document.getElementById('btnDisablePin')?.classList.toggle('hidden', !active);
    document.getElementById('btnLockAppMenu')?.classList.toggle('hidden', !active);
  }

  function renderBackupReminder() {
    const banner = document.getElementById('backupReminderBanner');
    if (!banner) return;
    banner.classList.toggle('hidden', !Sync.shouldShowBackupReminder());
  }

  function applyStaticTranslations() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === state.lang);
    });
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const translated = tr(el.getAttribute('data-i18n'));
      if (typeof translated === 'string') el.textContent = translated;
    });

    const c = state.currency;
    document.getElementById('expenseSearch').placeholder = tr('expenses.searchPlaceholder');
    document.getElementById('txSearch').placeholder = tr('transactions.searchPlaceholder');
    document.getElementById('newExpenseName').placeholder = tr('modal.namePlaceholder');
    document.getElementById('txTitleInput').placeholder = tr('transactions.namePlaceholder');
    document.getElementById('txNotesInput').placeholder = tr('transactions.notesPlaceholder');
    document.getElementById('billNameInput').placeholder = tr('recurring.namePlaceholder');
    document.getElementById('goalNameInput').placeholder = tr('goals.namePlaceholder');
    document.getElementById('debtNameInput').placeholder = tr('debt.namePlaceholder');
    document.getElementById('approvalItemInput').placeholder = tr('couple.itemPlaceholder');
    document.getElementById('approvalReasonInput').placeholder = tr('couple.reasonPlaceholder');
    document.getElementById('newCommitmentInput').placeholder = tr('couple.sharedGoalsPlaceholder');
    document.getElementById('monthlyReviewTextarea').placeholder = tr('couple.reviewPlaceholder');
    document.getElementById('syncEndpointInput').placeholder = tr('syncModal.endpointPlaceholder');
    document.getElementById('syncApiKeyInput').placeholder = tr('syncModal.apiKeyPlaceholder');
    const passEl = document.getElementById('syncPassphraseInput');
    if (passEl) passEl.placeholder = tr('syncModal.passphrasePlaceholder');
    const pinEl = document.getElementById('pinSetupInput');
    if (pinEl) pinEl.placeholder = tr('syncModal.pinInputPlaceholder');
    const cmdInp = document.getElementById('cmdSearchInput');
    if (cmdInp) cmdInp.placeholder = tr('cmd.placeholder');

    document.getElementById('btnModeNominal').textContent = tr('modal.modeNominal', { currency: c });
    document.getElementById('btnModePercent').textContent = tr('modal.modePercent');
    document.getElementById('lblModalAmount').textContent = tr('modal.amountLabel', { currency: c });
    document.getElementById('lblBillAmount').textContent = tr('recurring.amountLabel', { currency: c });
    document.getElementById('lblGoalTarget').textContent = tr('goals.targetAmountLabel', { currency: c });
    document.getElementById('lblGoalSaved').textContent = tr('goals.savedAmountLabel', { currency: c });
    document.getElementById('lblGoalMonthly').textContent = tr('goals.monthlyLabel', { currency: c });
    const lblContrib = document.getElementById('lblContribAmount');
    if (lblContrib) lblContrib.textContent = tr('contributeModal.amountLabel', { currency: c });
    document.getElementById('lblDebtOriginal').textContent = tr('debt.originalLabel', { currency: c });
    document.getElementById('lblDebtBalance').textContent = tr('debt.balanceLabel', { currency: c });
    document.getElementById('lblDebtInstallment').textContent = tr('debt.installmentInputLabel', { currency: c });
    document.getElementById('lblDebtExtra').textContent = tr('debt.extraPaymentLabel', { currency: c });
    document.getElementById('lblApprovalThreshold').textContent = tr('couple.thresholdLabel', { currency: c });
    document.getElementById('lblApprovalAmount').textContent = tr('couple.amountLabel', { currency: c });
    document.getElementById('monthlyReviewHeading').textContent = tr('couple.reviewTitle', { month: state.month });

    const txCur = document.getElementById('txCurrencyInput')?.value || c;
    document.getElementById('lblTxAmount').textContent = tr('transactions.amountLabel', { currency: txCur });

    document.getElementById('btnRefreshRates').title = tr('header.refreshRates');
    document.getElementById('btnOpenConverter').title = tr('header.openConverter');
    document.getElementById('btnMoreMenu').title = tr('header.moreMenu');
    document.getElementById('fabAddTx').title = tr('common.fabAddTx');
    document.getElementById('fabAddTx').setAttribute('aria-label', tr('common.fabAddTx'));
    document.getElementById('btnSwapConv').title = tr('converter.swap');
    document.getElementById('btnThemeToggle').title =
      state.theme === 'dark' ? tr('header.themeLight') : tr('header.themeDark');

    const p1 = document.getElementById('partner1Name');
    const p2 = document.getElementById('partner2Name');
    if (document.activeElement !== p1) p1.value = getPartnerLabel('partner1');
    if (document.activeElement !== p2) p2.value = getPartnerLabel('partner2');
    document.getElementById('partner1Payday').value = state.paydays.partner1 || 25;
    document.getElementById('partner2Payday').value = state.paydays.partner2 || 28;

    renderActivePartnerUi();
    applyPrivacyMode();
    applyCollapsedSections();
    populateDynamicSelects();
    renderRateStatus();
    updateSyncStatusUi();
    renderPinUi();
    renderBackupReminder();
  }

  function renderRateStatus() {
    const dot = document.getElementById('rateStatusDot');
    const text = document.getElementById('rateStatusText');
    let labelKey = 'header.rateFallback';
    if (Currency.source === 'live') labelKey = 'header.rateLive';
    else if (Currency.source === 'cached') labelKey = 'header.rateCached';

    let label = tr(labelKey);
    if (Currency.updatedAt) {
      try {
        const timeStr = new Date(Currency.updatedAt).toLocaleTimeString(uiLocale(), { hour: '2-digit', minute: '2-digit' });
        label = `${label} · ${timeStr}`;
      } catch (e) {
        // ignore
      }
    }
    text.textContent = label;
    dot.classList.toggle('is-fallback', Currency.source === 'fallback');
  }

  function renderNavBadges(m) {
    document.getElementById('navBadgeTx').textContent = String(m.monthTransactions.length);
    const [yr, mo] = String(state.month || getCurrentYearMonth()).split('-').map(Number);
    const unpaidBills = (state.recurringBills || []).filter(
      (b) => Analytics.isBillDueInMonth(b, yr || new Date().getFullYear(), (mo || 1) - 1) && !Analytics.isBillPaidInMonth(b, state.month)
    ).length;
    const billsBadge = document.getElementById('navBadgeBills');
    billsBadge.textContent = String(unpaidBills);
    billsBadge.classList.toggle('hidden', unpaidBills === 0);

    const apprBadge = document.getElementById('navBadgeApprovals');
    apprBadge.textContent = String(m.pendingApprovalsTotal);
    apprBadge.classList.toggle('hidden', m.pendingApprovalsTotal === 0);
  }

  /* ------------------------------------------------------------------------
     Tab 1: Overview, 50/30/20, Smart Insights, Multi-Month Trend, Planned vs Actual
     ------------------------------------------------------------------------ */
  function syncIncomeInputsFromState(m) {
    const sym = Currency.currencies[state.currency].symbol;
    document.querySelectorAll('[data-currency-symbol]').forEach((el) => (el.textContent = sym));
    document.getElementById('activeCurrencyBadge').textContent = state.currency;

    const pairs = [
      ['partner1Income', m.inc1],
      ['partner2Income', m.inc2],
      ['extraIncome', m.incExtra],
      ['debtExtraInput', state.debtExtraMonthlyUsd],
      ['approvalThresholdInput', state.approvalThresholdUsd],
    ];
    pairs.forEach(([id, usdVal]) => {
      const el = document.getElementById(id);
      if (el && document.activeElement !== el) {
        el.value = Currency.roundForInput(Currency.fromUsd(usdVal, state.currency), state.currency);
      }
    });

    const retInp = document.getElementById('expectedReturnInput');
    if (retInp && document.activeElement !== retInp) {
      retInp.value = clampNum(state.expectedReturnPct ?? 6, 0, 30);
    }
  }

  function renderAlertBanner(m) {
    const banner = document.getElementById('healthAlertBanner');
    const titleEl = document.getElementById('alertTitle');
    const descEl = document.getElementById('alertDesc');
    const extraEl = document.getElementById('alertExtra');
    const badgeEl = document.getElementById('alertUsageBadge');
    const fillEl = document.getElementById('alertMeterFill');

    banner.className = 'alert-banner';
    const pctDisplay =
      m.totalIncomeUsd > 0 ? m.spentPct.toFixed(1) : m.healthLevel === 'deficit' ? '100+' : '0.0';
    badgeEl.textContent = `${pctDisplay}%`;
    fillEl.style.width = `${Math.min(100, Math.max(0, m.spentPct))}%`;

    // Render Reactive Bear Mascot SVG (re-triggers shake animation smoothly on deficit transition)
    const mascotSlot = document.getElementById('alertMascotSlot');
    if (mascotSlot && lastRenderedMood !== m.healthLevel) {
      mascotSlot.innerHTML = renderBearMascotSvg(m.healthLevel);
      lastRenderedMood = m.healthLevel;
    }

    if (m.healthLevel === 'no-income') {
      banner.classList.add('alert-caution');
      titleEl.textContent = tr('status.noIncomeTitle');
      descEl.textContent = tr('status.noIncomeDesc');
      extraEl.classList.add('hidden');
      return;
    }

    if (m.healthLevel === 'deficit') {
      banner.classList.add('alert-deficit');
      titleEl.textContent = tr('status.deficitTitle');
      descEl.textContent = tr('status.deficitDesc', { deficit: fmt(Math.abs(m.worstRemainingUsd)), pct: pctDisplay });
      const worst =
        m.overPillars.length > 0
          ? m.overPillars.slice().sort((a, b) => b.overUsd - a.overUsd)[0].tier
          : 'secondary';
      extraEl.textContent = tr('status.actionTrim', {
        bucket: tr(`tiers.${worst}.name`),
        amount: fmt(Math.abs(m.worstRemainingUsd)),
      });
      extraEl.classList.remove('hidden');
      return;
    }

    if (m.healthLevel === 'danger') {
      banner.classList.add('alert-danger');
      titleEl.textContent = tr('status.dangerTitle');
      descEl.textContent = tr('status.dangerDesc', { pct: pctDisplay, remaining: fmt(m.worstRemainingUsd) });
    } else if (m.healthLevel === 'caution') {
      banner.classList.add('alert-caution');
      titleEl.textContent = tr('status.cautionTitle');
      descEl.textContent = tr('status.cautionDesc', { pct: pctDisplay, remaining: fmt(m.worstRemainingUsd) });
    } else {
      banner.classList.add('alert-healthy');
      titleEl.textContent = tr('status.healthyTitle');
      descEl.textContent = tr('status.healthyDesc', { remaining: fmt(m.worstRemainingUsd) });
    }

    if (m.overPillars.length > 0) {
      const names = m.overPillars.map((o) => `${tr(`tiers.${o.tier}.name`)} (+${fmt(o.overUsd)})`).join(', ');
      extraEl.textContent = tr('status.pillarOverrunHint', { pillars: names });
      extraEl.classList.remove('hidden');
    } else {
      extraEl.classList.add('hidden');
    }
  }

  function renderIncomeAndKpis(m) {
    let s1 = 0;
    let s2 = 0;
    let s3 = 0;
    if (m.totalIncomeUsd > 0) {
      s1 = Math.round((m.inc1 / m.totalIncomeUsd) * 100);
      s2 = m.incExtra > 0 ? Math.round((m.inc2 / m.totalIncomeUsd) * 100) : 100 - s1;
      if (s1 + s2 > 100) s2 = Math.max(0, 100 - s1);
      s3 = Math.max(0, 100 - s1 - s2);
    }

    document.getElementById('partner1Share').textContent = tr('income.shareLabel', { pct: s1 });
    document.getElementById('partner2Share').textContent = tr('income.shareLabel', { pct: s2 });
    document.getElementById('extraShare').textContent = tr('income.shareLabel', { pct: s3 });
    document.getElementById('totalIncomeDisplay').textContent = fmt(m.totalIncomeUsd);

    document.getElementById('kpiTotalExpenses').textContent = fmt(m.totalPlannedUsd);
    document.getElementById('kpiExpensePct').textContent = tr('kpi.ofIncome', {
      pct: m.totalIncomeUsd > 0 ? m.plannedPct.toFixed(1) : '0.0',
    });
    document.getElementById('kpiExpenseBar').style.width = `${Math.min(100, m.plannedPct)}%`;
    document.getElementById('kpiActualMeta').textContent = tr('kpi.actualMeta', {
      actual: fmt(m.totalActualUsd),
      pct: m.actualPct.toFixed(1),
    });
    document.getElementById('kpiPaidMeta').textContent = tr('kpi.paidCount', { paid: m.paidCount, total: m.totalItems });

    const balCard = document.getElementById('kpiBalanceCard');
    const balTag = document.getElementById('kpiBalanceTag');
    const balSub = document.getElementById('kpiBalanceSub');
    balCard.className = 'card kpi-card kpi-balance';
    document.getElementById('kpiNetBalance').textContent = fmt(m.remainingUsd);
    document.getElementById('kpiActualLeft').textContent = tr('kpi.actualLeft', { amount: fmt(m.actualRemainingUsd) });

    if (m.healthLevel === 'deficit') {
      balCard.classList.add('is-deficit');
      balTag.textContent = tr('kpi.deficitTag');
      balSub.textContent = tr('formula.overBy', { amount: fmt(Math.abs(m.worstRemainingUsd)) });
    } else if (m.healthLevel === 'danger') {
      balCard.classList.add('is-danger');
      balTag.textContent = tr('kpi.tightTag');
      balSub.textContent = `${Math.max(0, 100 - m.spentPct).toFixed(1)}%`;
    } else if (m.healthLevel === 'caution') {
      balCard.classList.add('is-caution');
      balTag.textContent = tr('kpi.tightTag');
      balSub.textContent = `${Math.max(0, 100 - m.spentPct).toFixed(1)}%`;
    } else {
      balTag.textContent = tr('kpi.surplusTag');
      balSub.textContent = `${Math.max(0, 100 - m.plannedPct).toFixed(1)}%`;
    }

    document.getElementById('kpiAnnualSavings').textContent = fmt(m.annualSavingsUsd);
    document.getElementById('kpiFiveYear').textContent = tr('kpi.fiveYearCompound', {
      rate: m.expectedReturnPct,
      amount: fmt(m.fiveYearSavingsUsd, { compact: true }),
    });
    document.getElementById('kpiHarmonyScore').textContent = `${m.harmony}`;
    document.getElementById('kpiHarmonyBar').style.width = `${m.harmony}%`;
    const efEl = document.getElementById('kpiEfRunway');
    if (efEl) {
      efEl.textContent = tr('kpi.efRunway', { months: (m.efRunwayMonths || 0).toFixed(1) });
    }
  }

  function renderPillars(m) {
    const { primary, secondary, tertiary } = m.ratios;
    document.getElementById('ribbonPrimary').style.width = `${primary}%`;
    document.getElementById('ribbonSecondary').style.width = `${secondary}%`;
    document.getElementById('ribbonTertiary').style.width = `${tertiary}%`;
    document.getElementById('totalPctIndicator').textContent = tr('formula.totalPctCheck', {
      pct: primary + secondary + tertiary,
    });

    const syncSlider = (sId, iId, val) => {
      const s = document.getElementById(sId);
      const inp = document.getElementById(iId);
      if (document.activeElement !== s) s.value = val;
      if (document.activeElement !== inp) inp.value = val;
    };
    syncSlider('sliderPrimary', 'inputPctPrimary', primary);
    syncSlider('sliderSecondary', 'inputPctSecondary', secondary);
    syncSlider('sliderTertiary', 'inputPctTertiary', tertiary);

    const currentKey = `${primary}-${secondary}-${tertiary}`;
    document.querySelectorAll('.preset-btn[data-preset]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.preset === currentKey);
    });

    [
      { key: 'primary', cap: 'Primary' },
      { key: 'secondary', cap: 'Secondary' },
      { key: 'tertiary', cap: 'Tertiary' },
    ].forEach(({ key, cap }) => {
      const target = m.targetsUsd[key];
      const planned = m.plannedUsd[key];
      const actual = m.actualUsd[key];
      const used = Math.max(planned, actual);
      const diff = target - used;
      const ratio = target > 0 ? (used / target) * 100 : used > 0 ? 150 : 0;

      const cardEl = document.getElementById(`pillarCard${cap}`);
      const badgeEl = document.getElementById(`pillarBadge${cap}`);
      const remLabelEl = document.getElementById(`${key}RemLabel`);

      document.getElementById(`${key}Target`).textContent = fmt(target);
      document.getElementById(`${key}Actual`).textContent = `${fmt(planned, { compact: true })} / ${fmt(actual, { compact: true })}`;
      document.getElementById(`${key}Progress`).style.width = `${Math.min(100, ratio)}%`;

      cardEl.classList.remove('is-over', 'is-caution');
      if (diff < -0.005) {
        cardEl.classList.add('is-over');
        badgeEl.textContent = tr('formula.pillarOver');
        remLabelEl.textContent = tr('formula.pillarOver');
        document.getElementById(`${key}Remaining`).textContent = `−${fmt(Math.abs(diff))}`;
      } else if (key !== 'tertiary' && ratio >= 88 && target > 0) {
        cardEl.classList.add('is-caution');
        badgeEl.textContent = tr('formula.pillarCaution');
        remLabelEl.textContent = tr('formula.leftInPillar');
        document.getElementById(`${key}Remaining`).textContent = fmt(diff);
      } else {
        badgeEl.textContent = tr('formula.pillarSafe');
        remLabelEl.textContent = tr('formula.leftInPillar');
        document.getElementById(`${key}Remaining`).textContent = fmt(diff);
      }
    });
  }

  function renderDonutChart(m) {
    const svgGroup = document.getElementById('donutSegments');
    const legendEl = document.getElementById('donutLegend');
    const centerLabel = document.getElementById('donutCenterLabel');
    const centerPct = document.getElementById('donutCenterPct');

    const radius = 76;
    const circumference = 2 * Math.PI * radius;
    const totalBase = Math.max(m.totalIncomeUsd, m.totalPlannedUsd, 1);
    const surplusUsd = Math.max(0, m.remainingUsd);
    const deficitUsd = Math.max(0, -m.remainingUsd);

    const segments = [
      { label: tr('tiers.primary.name'), value: m.plannedUsd.primary, color: 'var(--tier-primary)', drawArc: true },
      { label: tr('tiers.secondary.name'), value: m.plannedUsd.secondary, color: 'var(--tier-secondary)', drawArc: true },
      { label: tr('tiers.tertiary.name'), value: m.plannedUsd.tertiary, color: 'var(--tier-tertiary)', drawArc: true },
    ];
    if (surplusUsd > 0.01) {
      segments.push({ label: tr('chart.unallocated'), value: surplusUsd, color: 'var(--tier-surplus)', drawArc: true });
    } else if (deficitUsd > 0.01) {
      // Deficit is overrun beyond income; show in legend without overlapping >360deg arcs over Primary
      segments.push({ label: tr('chart.deficitLegend'), value: deficitUsd, color: 'var(--danger-accent)', drawArc: false });
    }

    svgGroup.innerHTML = '';
    let cumulative = 0;
    segments.forEach((seg) => {
      if (!seg.drawArc || seg.value <= 0) return;
      const segLen = Math.max(0, (seg.value / totalBase) * circumference);
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('class', 'donut-seg');
      circle.setAttribute('cx', '100');
      circle.setAttribute('cy', '100');
      circle.setAttribute('r', String(radius));
      circle.setAttribute('stroke', seg.color);
      circle.setAttribute('stroke-dasharray', `${Math.max(0, segLen - 1.5)} ${circumference}`);
      circle.setAttribute('stroke-dashoffset', String(-cumulative));
      svgGroup.appendChild(circle);
      cumulative += segLen;
    });

    if (m.remainingUsd < -0.005) {
      centerLabel.textContent = tr('chart.deficitCenter');
      centerPct.textContent = m.totalIncomeUsd > 0 ? `${m.plannedPct.toFixed(0)}%` : '100+%';
      centerPct.classList.add('is-deficit');
    } else {
      centerLabel.textContent = tr('chart.spentCenter');
      centerPct.textContent = `${Math.min(999, m.plannedPct).toFixed(0)}%`;
      centerPct.classList.remove('is-deficit');
    }

    legendEl.innerHTML = segments
      .map((seg) => {
        const denom = m.totalIncomeUsd > 0 ? m.totalIncomeUsd : m.totalPlannedUsd;
        const pct = denom > 0 ? ((seg.value / denom) * 100).toFixed(1) : '0.0';
        return `<li class="legend-item"><span class="legend-left"><span class="legend-dot" style="background:${seg.color}"></span><span>${escapeHtml(seg.label)}</span></span><span class="legend-val mono-num">${pct}%</span></li>`;
      })
      .join('');
  }
  async function refreshConverterLiveRates(force = true) {
    try {
      const res = await Currency.fetchLiveRates(force);
      renderConverter();
      renderRateStatus();
      return { ok: Boolean(res && res.ok) };
    } catch (e) {
      renderConverter();
      renderRateStatus();
      return { ok: false };
    }
  }

  function renderConverter() {
    const amount = Number(state.converter.amount) || 0;
    const { from, to } = state.converter;
    const rate = Currency.getLiveRate(from, to);
    const converted = Currency.convertLive(amount, from, to);

    document.getElementById('convResultValue').textContent = fmtLocal(converted, to);
    const statusSuffix =
      Currency.liveSource === 'live'
        ? ` · ${tr('converter.sourceLive')}`
        : Currency.liveSource === 'cached'
        ? ` · ${tr('converter.sourceCached')}`
        : ` · ${tr('converter.sourceStatic')}`;
    document.getElementById('convRateLine').textContent =
      tr('converter.rateLine', {
        from,
        to,
        rate: Currency.formatRate(rate),
      }) + statusSuffix;

    const base = state.currency;
    document.getElementById('quickRatesTitle').textContent = tr('converter.quickRates', { base });
    const featured = ['USD', 'EUR', 'IDR', 'CZK', 'GBP', 'SGD'].filter((c) => c !== base).slice(0, 4);
    document.getElementById('quickRatesChips').innerHTML = featured
      .map(
        (code) =>
          `<button type="button" class="rate-chip" data-quick-to="${code}"><strong>${code}</strong><span>${Currency.formatRate(Currency.getLiveRate(base, code))}</span></button>`
      )
      .join('');
  }

  function renderSmartInsights(m) {
    const list = Analytics.generateSmartInsights(state, m, makeAnalyticsHelpers());
    document.getElementById('smartInsightsGrid').innerHTML = list
      .map(
        (ins, idx) => `
        <article class="smart-insight-item sev-${ins.severity}">
          <div class="smart-insight-top">
            <span class="insight-tag">${escapeHtml(ins.tag)}</span>
            <span class="insight-index mono-num">0${idx + 1}</span>
          </div>
          <p class="smart-insight-text">${escapeHtml(ins.text)}</p>
        </article>
      `
      )
      .join('');
  }

  /* ------------------------------------------------------------------------
     Feature 2.3: Multi-Month Cashflow Trend Chart (6 or 12 Months)
     ------------------------------------------------------------------------ */
  function renderTrendChart() {
    const range = Number(state.trendRange) === 12 ? 12 : 6;
    document.querySelectorAll('[data-trend-range]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.trendRange) === range);
    });

    const data = Analytics.computeMonthlyTrends(state, range, uiLocale());
    if (!data.some((d) => d.ym === selectedTrendMonth)) {
      selectedTrendMonth = state.month;
    }

    const maxUsd = Math.max(
      100,
      ...data.map((d) => Math.max(d.incomeUsd, d.actualSpendUsd, d.netSavingsUsd))
    );

    const svgW = range === 12 ? 960 : 760;
    const svgH = 230;
    const padL = 74;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;
    const step = plotW / data.length;
    const barW = Math.max(7, Math.min(18, step * 0.22));
    const gap = 3;

    // Horizontal grid lines (0%, 50%, 100%)
    const gridLines = [0, 0.5, 1]
      .map((frac) => {
        const y = padT + plotH * (1 - frac);
        const valLabel = fmt(maxUsd * frac, { compact: true, decimals: 0 });
        return `
          <line class="trend-grid-line" x1="${padL}" y1="${y}" x2="${svgW - padR}" y2="${y}" />
          <text class="trend-axis-label" x="${padL - 8}" y="${y + 3}" text-anchor="end">${escapeHtml(valLabel)}</text>
        `;
      })
      .join('');

    const groupsHtml = data
      .map((d, idx) => {
        const cx = padL + idx * step + step / 2;
        const hInc = (d.incomeUsd / maxUsd) * plotH;
        const hAct = (d.actualSpendUsd / maxUsd) * plotH;
        const hSav = (d.netSavingsUsd / maxUsd) * plotH;

        const x1 = cx - barW * 1.5 - gap;
        const x2 = cx - barW * 0.5;
        const x3 = cx + barW * 0.5 + gap;
        const isSel = d.ym === selectedTrendMonth;
        const actualColor = d.actualSpendUsd > d.incomeUsd && d.incomeUsd > 0 ? 'var(--danger-accent)' : 'var(--tier-secondary)';

        return `
          <g class="trend-month-group ${isSel ? 'is-active' : ''}" data-trend-ym="${escapeHtml(d.ym)}">
            <rect class="trend-hover-bg" x="${padL + idx * step + 3}" y="${padT - 6}" width="${step - 6}" height="${plotH + 34}" rx="8" />
            <rect x="${x1}" y="${padT + plotH - hInc}" width="${barW}" height="${Math.max(2, hInc)}" rx="3" fill="var(--tier-primary)" />
            <rect x="${x2}" y="${padT + plotH - hAct}" width="${barW}" height="${Math.max(2, hAct)}" rx="3" fill="${actualColor}" />
            <rect x="${x3}" y="${padT + plotH - hSav}" width="${barW}" height="${Math.max(2, hSav)}" rx="3" fill="var(--tier-tertiary)" />
            <text class="trend-month-label" x="${cx}" y="${svgH - 12}" text-anchor="middle">${escapeHtml(d.shortLabel)}</text>
          </g>
        `;
      })
      .join('');

    document.getElementById('trendChartWrap').innerHTML = `
      <svg class="trend-svg" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="${escapeHtml(tr('trend.title'))}">
        ${gridLines}
        ${groupsHtml}
      </svg>
    `;

    const sel = data.find((d) => d.ym === selectedTrendMonth) || data[data.length - 1];
    document.getElementById('trendSummaryBar').innerHTML = `
      <strong class="mono-num no-privacy-blur">${escapeHtml(sel.ym)}</strong>
      <div class="trend-summary-metrics mono-num">
        <span>${escapeHtml(tr('trend.legendIncome'))}: <strong>${escapeHtml(fmt(sel.incomeUsd))}</strong></span>
        <span>${escapeHtml(tr('trend.legendActual'))}: <strong>${escapeHtml(fmt(sel.actualSpendUsd))}</strong></span>
        <span>${escapeHtml(tr('trend.legendSavings'))}: <strong>${escapeHtml(fmt(sel.netSavingsUsd))}</strong></span>
        <span class="pill-mono">${escapeHtml(tr('trend.savingsRate'))}: ${sel.savingsRate.toFixed(1)}%</span>
      </div>
    `;
  }

  function renderPlannedVsActual(m) {
    const variance = m.totalPlannedUsd - m.totalActualUsd;
    document.getElementById('pvaSummaryStrip').innerHTML = `
      <div class="pva-sum-box">
        <span>${escapeHtml(tr('pva.totalPlanned'))}</span>
        <strong class="mono-num">${escapeHtml(fmt(m.totalPlannedUsd))}</strong>
      </div>
      <div class="pva-sum-box">
        <span>${escapeHtml(tr('pva.totalActual'))}</span>
        <strong class="mono-num">${escapeHtml(fmt(m.totalActualUsd))}</strong>
      </div>
      <div class="pva-sum-box">
        <span>${escapeHtml(tr('pva.variance'))}</span>
        <strong class="mono-num ${variance < 0 ? 'text-danger' : ''}">${escapeHtml(fmt(variance))}</strong>
      </div>
    `;

    document.getElementById('pvaCategoryGrid').innerHTML = m.categoryComparison
      .map((row) => {
        const isOver = row.remaining < -0.005;
        const pct = row.budget > 0 ? Math.round((row.actual / row.budget) * 100) : row.actual > 0 ? 100 : 0;
        return `
          <article class="pva-item ${isOver ? 'is-over' : ''}">
            <div class="pva-item-head">
              <div class="pva-cat-left">
                <span class="cat-icon-box" aria-hidden="true">${CATEGORY_ICONS[row.category] || CATEGORY_ICONS.other}</span>
                <div>
                  <div class="pva-cat-name">${escapeHtml(tr(`categories.${row.category}`))}</div>
                  <span class="item-cat-sub">${escapeHtml(tr(`tiers.${row.tier}.badge`))}</span>
                </div>
              </div>
              <span class="pva-pct-pill">${pct}%</span>
            </div>
            <div class="pva-bar-track"><div class="pva-bar-fill" style="width:${Math.min(100, pct)}%"></div></div>
            <div class="pva-metrics">
              <div><span>${escapeHtml(tr('pva.budgetLabel'))}</span><strong class="mono-num">${escapeHtml(fmt(row.budget))}</strong></div>
              <div><span>${escapeHtml(tr('pva.actualLabel'))}</span><strong class="mono-num">${escapeHtml(fmt(row.actual))}</strong></div>
              <div><span>${escapeHtml(isOver ? tr('pva.overLabel') : tr('pva.remainingLabel'))}</span><strong class="mono-num ${isOver ? 'text-danger' : ''}">${escapeHtml(isOver ? `−${fmt(Math.abs(row.remaining))}` : fmt(row.remaining))}</strong></div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function getFilteredExpenses(m) {
    const query = uiFilters.search.trim().toLowerCase();
    return (m.expenses || []).filter((item) => {
      if (uiFilters.tier !== 'all' && item.tier !== uiFilters.tier) return false;
      if (uiFilters.paid === 'paid' && !item.paid) return false;
      if (uiFilters.paid === 'unpaid' && item.paid) return false;
      if (query) {
        const hay = `${getItemTitle(item)} ${tr(`categories.${item.category}`)} ${tr(`tiers.${item.tier}.name`)}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }

  function renderExpenseTable(m) {
    const tbody = document.getElementById('expenseTableBody');
    const items = getFilteredExpenses(m);
    const sym = Currency.currencies[state.currency].symbol;

    if (items.length === 0) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="8">${renderEmptyState(tr('expenses.emptyState'), 'no-income')}</td></tr>`;
      updateTableSummaryFooter([], m);
      return;
    }

    const p1Label = escapeHtml(getPartnerLabel('partner1'));
    const p2Label = escapeHtml(getPartnerLabel('partner2'));
    const jointLabel = escapeHtml(tr('payers.joint'));
    const lblTier = escapeHtml(tr('expenses.colTier'));
    const lblPayer = escapeHtml(tr('expenses.colPayer'));
    const lblPct = escapeHtml(tr('expenses.colPct'));
    const lblAmt = escapeHtml(tr('expenses.colAmount'));
    const lblAct = escapeHtml(tr('expenses.colActual'));
    const sharedCatHint = escapeHtml(tr('expenses.sharedCategoryHint'));

    // Count how many budget rows share the same category so shared categories compare against combined category budget
    const catRowCounts = {};
    (m.expenses || []).forEach((it) => {
      catRowCounts[it.category] = (catRowCounts[it.category] || 0) + 1;
    });

    tbody.innerHTML = items
      .map((item) => {
        const title = escapeHtml(getItemTitle(item));
        const safeId = escapeHtml(item.id);
        const syncBadge =
          item.sourceType === 'bill'
            ? `<span class="sync-source-pill">${escapeHtml(tr('common.syncedBill'))}</span>`
            : item.sourceType === 'debt'
            ? `<span class="sync-source-pill">${escapeHtml(tr('common.syncedDebt'))}</span>`
            : '';
        const pctOfIncome = m.totalIncomeUsd > 0 ? (item.amountUsd / m.totalIncomeUsd) * 100 : 0;
        const localAmount = Currency.roundForInput(Currency.fromUsd(item.amountUsd, state.currency), state.currency);
        const catActualUsd = m.actualByCategory[item.category] || 0;
        const catBudgetUsd = (m.plannedByCategory && m.plannedByCategory[item.category]) || item.amountUsd;
        const isSharedCat = (catRowCounts[item.category] || 0) > 1;
        const isOverActual = catActualUsd > (isSharedCat ? catBudgetUsd : item.amountUsd) + 0.01;

        return `
          <tr data-id="${safeId}" class="${item.paid ? 'is-paid' : ''}">
            <td class="col-check">
              <button type="button" class="paid-checkbox ${item.paid ? 'checked' : ''}" data-action="toggle-paid" aria-label="${escapeHtml(item.paid ? tr('expenses.markUnpaid') : tr('expenses.markPaid'))}">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5" /></svg>
              </button>
            </td>
            <td class="td-item">
              <div class="item-cell">
                <span class="cat-icon-box" aria-hidden="true">${CATEGORY_ICONS[item.category] || CATEGORY_ICONS.other}</span>
                <div class="item-text-wrap">
                  <span class="item-title-text">${title}${syncBadge}</span>
                  <span class="item-cat-sub">${escapeHtml(tr(`categories.${item.category}`))}</span>
                </div>
              </div>
            </td>
            <td class="td-tier" data-label="${lblTier}"><span class="tier-badge tier-${escapeHtml(item.tier)}">${escapeHtml(tr(`tiers.${item.tier}.badge`))}</span></td>
            <td class="td-payer" data-label="${lblPayer}">
              <select class="payer-select" data-action="change-payer">
                <option value="joint" ${item.payer === 'joint' ? 'selected' : ''}>${jointLabel}</option>
                <option value="partner1" ${item.payer === 'partner1' ? 'selected' : ''}>${p1Label}</option>
                <option value="partner2" ${item.payer === 'partner2' ? 'selected' : ''}>${p2Label}</option>
              </select>
            </td>
            <td class="align-right td-pct" data-label="${lblPct}">
              <div class="inline-pct-wrap">
                <input type="number" class="inline-pct-input mono-num" data-action="edit-pct" min="0" max="200" step="0.1" value="${pctOfIncome.toFixed(1)}" />
                <span class="pct-symbol">%</span>
              </div>
            </td>
            <td class="align-right td-amount" data-label="${lblAmt}">
              <div class="inline-amt-wrap">
                <span class="inline-amt-prefix">${escapeHtml(sym)}</span>
                <input type="number" class="inline-amt-input mono-num" data-action="edit-amount" min="0" step="any" value="${localAmount}" />
              </div>
            </td>
            <td class="align-right mono-num td-actual" data-label="${lblAct}">
              <div class="td-actual-stack">
                <strong class="${isOverActual ? 'text-danger' : ''}">${escapeHtml(fmt(catActualUsd))}</strong>
                ${isSharedCat ? `<span class="item-cat-sub no-privacy-blur">${sharedCatHint}</span>` : ''}
              </div>
            </td>
            <td class="col-actions">
              <button type="button" class="delete-btn" data-action="delete-item" aria-label="${escapeHtml(tr('expenses.deleteItem'))}">${DELETE_ICON}</button>
            </td>
          </tr>
        `;
      })
      .join('');

    updateTableSummaryFooter(items, m);
  }

  function updateTableSummaryFooter(items, m) {
    const subtotalUsd = items.reduce((s, it) => s + (Number(it.amountUsd) || 0), 0);
    const subPct = m.totalIncomeUsd > 0 ? (subtotalUsd / m.totalIncomeUsd) * 100 : 0;
    let actualSub = 0;
    if (uiFilters.tier !== 'all' && m.actualByTierAndCategory) {
      const seenTierCats = new Set(items.map((i) => `${i.tier}:${i.category}`));
      seenTierCats.forEach((tc) => (actualSub += m.actualByTierAndCategory[tc] || 0));
    } else {
      const seenCats = new Set(items.map((i) => i.category));
      seenCats.forEach((cat) => (actualSub += m.actualByCategory[cat] || 0));
    }

    document.getElementById('expenseSummaryLabel').textContent = tr('expenses.summaryRow', { count: items.length });
    document.getElementById('expenseSummaryPct').textContent = `${subPct.toFixed(1)}%`;
    document.getElementById('expenseSummaryAmount').textContent = fmt(subtotalUsd);
    document.getElementById('expenseSummaryActual').textContent = fmt(actualSub);
  }

  /* ------------------------------------------------------------------------
     Tab 2: Transactions (With FX-Locked Display & Edit Button)
     ------------------------------------------------------------------------ */
  function renderTransactionsTab(m) {
    const list = m.monthTransactions.slice().sort((a, b) => (b.dateTime || '').localeCompare(a.dateTime || ''));
    const currentYm = getCurrentYearMonth();
    let daysDivisor = 30;
    if (state.month === currentYm) {
      daysDivisor = Math.max(1, new Date().getDate());
    } else {
      const [yr, mo] = String(state.month || currentYm).split('-').map(Number);
      daysDivisor = Math.max(1, Analytics.daysInMonth(yr || new Date().getFullYear(), (mo || 1) - 1));
    }

    document.getElementById('txKpiCount').textContent = String(list.length);
    document.getElementById('txKpiSpent').textContent = fmt(m.totalActualUsd);
    document.getElementById('txKpiAvg').textContent = fmt(safeDiv(m.totalActualUsd, daysDivisor, 0));
    document.getElementById('txKpiPending').textContent = String(m.pendingTxApprovals);

    const q = txFilters.search.trim().toLowerCase();
    const filtered = list.filter((tx) => {
      if (txFilters.method !== 'all' && tx.method !== txFilters.method) return false;
      if (txFilters.payer !== 'all' && tx.payer !== txFilters.payer) return false;
      if (q) {
        const hay = `${tx.title} ${tx.notes || ''} ${tr(`categories.${tx.category}`)} ${tr(`transactions.methods.${tx.method}`)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const container = document.getElementById('txLedgerList');
    if (filtered.length === 0) {
      container.innerHTML = renderEmptyState(tr('transactions.emptyState'), 'no-income');
      return;
    }

    container.innerHTML = filtered
      .map((tx) => {
        const dtDisplay = formatDateTime(tx.dateTime);
        const isPending = tx.approvalStatus === 'pending';
        const statusChip =
          tx.approvalStatus === 'pending'
            ? `<span class="status-chip chip-pending">${escapeHtml(tr('transactions.pendingBadge'))}</span>`
            : tx.approvalStatus === 'approved'
            ? `<span class="status-chip chip-approved">${escapeHtml(tr('transactions.approvedBadge'))}</span>`
            : `<span class="status-chip">${escapeHtml(tr('transactions.standardBadge'))}</span>`;

        const fxDisp = Analytics.getTxDisplayAmount(tx, state.currency, Currency);
        const amountFormatted = fmtLocal(fxDisp.amount, state.currency);
        const fxChip =
          tx.originalCurrency && tx.originalCurrency !== state.currency
            ? `<span class="fx-lock-chip">${escapeHtml(tr('transactions.fxBadge', { orig: fmtLocal(fxDisp.origAmount, fxDisp.origCurrency) }))}</span>`
            : '';

        const commentsHtml = (tx.comments || [])
          .map(
            (c) =>
              `<div class="tx-comment-bubble"><strong>${escapeHtml(getPartnerLabel(c.author))}:</strong>${escapeHtml(c.text)}</div>`
          )
          .join('');

        const safeTxId = escapeHtml(tx.id);
        return `
          <article class="tx-card ${isPending ? 'is-pending' : ''}" data-tx-id="${safeTxId}">
            <div class="tx-main-row">
              <div class="tx-left">
                <span class="cat-icon-box" aria-hidden="true">${CATEGORY_ICONS[tx.category] || CATEGORY_ICONS.other}</span>
                <div>
                  <div class="tx-title">${escapeHtml(tx.title)}</div>
                  <div class="tx-meta">
                    <span class="mono-num no-privacy-blur">${escapeHtml(dtDisplay)}</span>
                    <span>·</span>
                    <span>${escapeHtml(tr(`categories.${tx.category}`))}</span>
                    <span>·</span>
                    <span>${escapeHtml(tr(`transactions.methods.${tx.method}`))}</span>
                    <span>·</span>
                    <span>${escapeHtml(getPartnerLabel(tx.payer))}</span>
                  </div>
                  ${tx.notes ? `<div class="tx-notes">${escapeHtml(tx.notes)}</div>` : ''}
                </div>
              </div>
              <div class="tx-right">
                ${fxChip}
                <span class="tier-badge tier-${escapeHtml(tx.tier)}">${escapeHtml(tr(`tiers.${tx.tier}.badge`))}</span>
                ${statusChip}
                ${isPending ? `<button type="button" class="btn-primary btn-sm-h" data-tx-action="approve">${escapeHtml(tr('transactions.approveBtn'))}</button>` : ''}
                <strong class="tx-amount mono-num">${escapeHtml(amountFormatted)}</strong>
                <div class="card-icon-actions">
                  <button type="button" class="edit-btn" data-tx-action="edit" title="${escapeHtml(tr('common.edit'))}" aria-label="${escapeHtml(tr('common.edit'))}">${EDIT_ICON}</button>
                  <button type="button" class="delete-btn" data-tx-action="delete" aria-label="${escapeHtml(tr('expenses.deleteItem'))}">${DELETE_ICON}</button>
                </div>
              </div>
            </div>
            <div class="tx-comments-bar">
              ${commentsHtml ? `<div class="tx-comment-list">${commentsHtml}</div>` : ''}
              <form class="tx-comment-form" data-tx-comment-form="${safeTxId}">
                <input type="text" class="tx-comment-input" maxlength="140" placeholder="${escapeHtml(tr('transactions.addCommentPlaceholder'))}" />
                <button type="submit" class="btn-ghost btn-sm">${escapeHtml(tr('transactions.postComment'))}</button>
              </form>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function formatDateTime(dtStr) {
    if (!dtStr) return '—';
    try {
      return new Date(dtStr).toLocaleString(uiLocale(), { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return dtStr.replace('T', ' ');
    }
  }

  /* ------------------------------------------------------------------------
     Tab 3: Recurring Bills (With Edit & Sync Badge) + Financial Calendar
     ------------------------------------------------------------------------ */
  function renderBillsAndCalendarTab() {
    const bills = state.recurringBills || [];
    const currentYm = getCurrentYearMonth();
    const todayDay = new Date().getDate();
    const isFutureMonth = state.month > currentYm;
    const isPastMonth = state.month < currentYm;
    const [activeYr, activeMo] = String(state.month || currentYm).split('-').map(Number);
    const activeYear = activeYr || new Date().getFullYear();
    const activeMonthIdx = (activeMo || 1) - 1;
    let monthlyTotal = 0;
    let dueSoonCount = 0;
    let paidCount = 0;
    let dueBillsCount = 0;

    bills.forEach((b) => {
      monthlyTotal = roundUsd(monthlyTotal + monthlyEquivalentUsd(b));
      const dueDays = Analytics.getBillDueDaysInMonth(b, activeYear, activeMonthIdx);
      const isDueThisMonth = dueDays.length > 0;
      const isPaid = Analytics.isBillPaidInMonth(b, state.month);
      if (isDueThisMonth) dueBillsCount += 1;
      if (isPaid) {
        paidCount += 1;
      } else if (isDueThisMonth && !isFutureMonth && !isPastMonth) {
        if (dueDays.some((d) => d - todayDay >= 0 && d - todayDay <= 7)) {
          dueSoonCount += 1;
        }
      }
    });

    document.getElementById('billKpiTotal').textContent = fmt(monthlyTotal);
    document.getElementById('billKpiDueSoon').textContent = String(dueSoonCount);
    document.getElementById('billKpiPaid').textContent = `${paidCount} / ${dueBillsCount || bills.length}`;

    const billsGrid = document.getElementById('recurringBillsGrid');
    if (bills.length === 0) {
      billsGrid.innerHTML = renderEmptyState(tr('recurring.subtitle'), 'no-income');
      renderCalendar();
      return;
    }

    billsGrid.innerHTML = bills
      .slice()
      .sort((a, b) => (Number(a.dueDay) || 1) - (Number(b.dueDay) || 1))
      .map((bill) => {
        const isPaid = Analytics.isBillPaidInMonth(bill, state.month);
        const dueDays = Analytics.getBillDueDaysInMonth(bill, activeYear, activeMonthIdx);
        const isDueThisMonth = dueDays.length > 0;
        const nextDueDay = dueDays.find((d) => d >= todayDay) ?? dueDays[dueDays.length - 1] ?? (Number(bill.dueDay) || 1);
        const diff = nextDueDay - todayDay;
        let stateClass = '';
        let badgeHtml = `<span class="status-chip">${escapeHtml(tr('recurring.statusUpcoming'))}</span>`;
        if (isPaid) {
          stateClass = 'is-paid';
          badgeHtml = `<span class="status-chip chip-approved">${escapeHtml(tr('recurring.statusPaid'))}</span>`;
        } else if (!isDueThisMonth) {
          stateClass = '';
          badgeHtml = `<span class="status-chip">${escapeHtml(tr('recurring.statusNotDueMonth'))}</span>`;
        } else if (isFutureMonth) {
          stateClass = '';
          badgeHtml = `<span class="status-chip">${escapeHtml(tr('recurring.statusUpcoming'))}</span>`;
        } else if (isPastMonth || diff < 0) {
          stateClass = 'is-overdue';
          badgeHtml = `<span class="status-chip chip-overdue">${escapeHtml(tr('recurring.statusOverdue'))}</span>`;
        } else if (diff <= 7) {
          stateClass = 'is-due-soon';
          badgeHtml = `<span class="status-chip chip-pending">${escapeHtml(tr('recurring.statusDueSoon'))}</span>`;
        }

        const freqKey =
          bill.freq === 'quarterly'
            ? 'recurring.freqQuarterly'
            : bill.freq === 'yearly'
            ? 'recurring.freqYearly'
            : bill.freq === 'weekly'
            ? 'recurring.freqWeekly'
            : 'recurring.freqMonthly';

        return `
          <article class="bill-card ${stateClass}" data-bill-id="${escapeHtml(bill.id)}">
            <div class="bill-top">
              <div class="pva-cat-left">
                <span class="cat-icon-box" aria-hidden="true">${CATEGORY_ICONS[bill.category] || CATEGORY_ICONS.other}</span>
                <div>
                  <div class="pva-cat-name">${escapeHtml(bill.name)}${bill.syncToBudget ? `<span class="sync-source-pill">${escapeHtml(tr('recurring.syncedBadge'))}</span>` : ''}</div>
                  <div class="item-cat-sub">${escapeHtml(tr('recurring.dueDay', { day: bill.dueDay }))} · ${escapeHtml(tr(freqKey))}</div>
                </div>
              </div>
              ${badgeHtml}
            </div>
            <div class="bill-amount-row">
              <strong class="bill-amount mono-num">${escapeHtml(fmt(bill.amountUsd))}</strong>
              <span class="item-cat-sub">${escapeHtml(getPartnerLabel(bill.payer))}</span>
            </div>
            <div class="bill-foot">
              <button type="button" class="${isPaid ? 'btn-ghost btn-sm' : 'btn-primary btn-sm-h'}" data-bill-action="toggle-pay">
                ${escapeHtml(isPaid ? tr('recurring.undoPaidBtn') : tr('recurring.markPaidBtn'))}
              </button>
              <div class="card-icon-actions">
                <button type="button" class="edit-btn" data-bill-action="edit" title="${escapeHtml(tr('common.edit'))}" aria-label="${escapeHtml(tr('common.edit'))}">${EDIT_ICON}</button>
                <button type="button" class="delete-btn" data-bill-action="delete" aria-label="${escapeHtml(tr('expenses.deleteItem'))}">${DELETE_ICON}</button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    renderCalendar();
  }

  function renderCalendar() {
    const monthDate = new Date(calYear, calMonthIdx, 1);
    document.getElementById('calMonthTitle').textContent = monthDate.toLocaleDateString(uiLocale(), { month: 'long', year: 'numeric' });
    const dayNames = tr('calendar.dayNames');
    document.getElementById('calWeekdays').innerHTML = (Array.isArray(dayNames) ? dayNames : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
      .map((d) => `<div>${escapeHtml(d)}</div>`)
      .join('');

    const eventsByDate = Analytics.buildCalendarEvents(state, calYear, calMonthIdx, makeAnalyticsHelpers());
    const totalDays = Analytics.daysInMonth(calYear, calMonthIdx);
    const firstWeekday = (new Date(calYear, calMonthIdx, 1).getDay() + 6) % 7;
    const today = new Date();
    const todayKey = Analytics.dateKey(today.getFullYear(), today.getMonth(), today.getDate());

    let cellsHtml = '';
    for (let i = 0; i < firstWeekday; i++) cellsHtml += '<div class="cal-cell is-empty"></div>';

    for (let day = 1; day <= totalDays; day++) {
      const dk = Analytics.dateKey(calYear, calMonthIdx, day);
      const types = Array.from(new Set((eventsByDate[dk] || []).map((e) => e.type)));
      const dotsHtml = types.map((tp) => `<i class="cal-dot dot-${tp}"></i>`).join('');
      const cls = ['cal-cell', dk === todayKey ? 'is-today' : '', dk === calSelectedDate ? 'is-selected' : ''].filter(Boolean).join(' ');
      cellsHtml += `<button type="button" class="${cls}" data-cal-date="${dk}"><span class="cal-day-num">${day}</span><span class="cal-dots-row">${dotsHtml}</span></button>`;
    }
    document.getElementById('calGrid').innerHTML = cellsHtml;

    const selEvts = eventsByDate[calSelectedDate] || [];
    let prettyDate = calSelectedDate;
    try {
      const [y, mo, d] = calSelectedDate.split('-').map(Number);
      prettyDate = new Date(y, mo - 1, d).toLocaleDateString(uiLocale(), { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    } catch (e) {
      // ignore
    }
    document.getElementById('calSelectedTitle').textContent = tr('calendar.selectedDayTitle', { date: prettyDate });

    const listEl = document.getElementById('calDayEvents');
    listEl.innerHTML =
      selEvts.length === 0
        ? `<p class="item-cat-sub">${escapeHtml(tr('calendar.emptyDay'))}</p>`
        : selEvts
            .map(
              (ev) => `
          <div class="cal-event-item">
            <div class="cal-event-left">
              <i class="cal-dot dot-${ev.type}" style="margin-top:5px;"></i>
              <div>
                <div class="cal-event-title">${escapeHtml(ev.title)}</div>
                <div class="cal-event-meta">${escapeHtml(ev.meta || '')}</div>
              </div>
            </div>
            <strong class="mono-num">${escapeHtml(fmt(ev.amountUsd))}</strong>
          </div>
        `
            )
            .join('');
  }

  /* ------------------------------------------------------------------------
     Tab 4: Savings Goals & Debt Management (With Edit Buttons)
     ------------------------------------------------------------------------ */
  function renderGoalsAndDebtTab() {
    const goals = state.savingsGoals || [];
    document.getElementById('goalKpiSaved').textContent = fmt(goals.reduce((s, g) => s + (Number(g.savedUsd) || 0), 0));
    document.getElementById('goalKpiTarget').textContent = fmt(goals.reduce((s, g) => s + (Number(g.targetUsd) || 0), 0));
    document.getElementById('goalKpiMonthly').textContent = fmt(goals.reduce((s, g) => s + (Number(g.monthlyContributionUsd) || 0), 0));

    const goalsGrid = document.getElementById('savingsGoalsGrid');
    if (goals.length === 0) {
      goalsGrid.innerHTML = renderEmptyState(tr('goals.subtitle'), 'no-income');
    } else {
      goalsGrid.innerHTML = goals
      .map((g) => {
        const saved = Math.max(0, Number(g.savedUsd) || 0);
        const target = Math.max(1, Number(g.targetUsd) || 1);
        const rem = Math.max(0, target - saved);
        const pct = Math.min(100, Math.round((saved / target) * 100));
        const monthly = Math.max(0, Number(g.monthlyContributionUsd) || 0);
        const etaMonths = rem <= 0.01 ? 0 : monthly > 0 ? Math.ceil(rem / monthly) : null;
        const etaText =
          rem <= 0.01 ? tr('goals.goalReached') : etaMonths ? tr('goals.etaLabel', { months: etaMonths }) : `${tr('goals.remainingLabel')}: ${fmt(rem)}`;

        return `
          <article class="goal-card" data-goal-id="${escapeHtml(g.id)}">
            <div class="goal-head">
              <div>
                <span class="pill-mono">${escapeHtml(tr(`goals.types.${g.type || 'personal'}`))}</span>
                <h3 class="pva-cat-name" style="margin-top:6px;">${escapeHtml(g.name)}</h3>
              </div>
              <strong class="mono-num">${pct}%</strong>
            </div>
            <div class="goal-amounts">
              <strong class="goal-saved mono-num">${escapeHtml(fmt(saved))}</strong>
              <span class="goal-target mono-num">/ ${escapeHtml(fmt(target))}</span>
            </div>
            <div class="pva-bar-track"><div class="pva-bar-fill" style="width:${pct}%"></div></div>
            <div class="goal-meta-grid">
              <span>${escapeHtml(tr('goals.deadlineLabel'))}: <strong class="mono-num no-privacy-blur">${escapeHtml(g.deadline || '—')}</strong></span>
              <span>${escapeHtml(fmt(monthly))}${escapeHtml(tr('goals.perMonthSuffix'))}</span>
            </div>
            <div class="item-cat-sub">${escapeHtml(etaText)}</div>
            <div class="goal-foot">
              <button type="button" class="btn-primary btn-sm-h" data-goal-action="contribute">${escapeHtml(tr('goals.contributeBtn'))}</button>
              <div class="card-icon-actions">
                <button type="button" class="edit-btn" data-goal-action="edit" title="${escapeHtml(tr('common.edit'))}" aria-label="${escapeHtml(tr('common.edit'))}">${EDIT_ICON}</button>
                <button type="button" class="delete-btn" data-goal-action="delete" aria-label="${escapeHtml(tr('expenses.deleteItem'))}">${DELETE_ICON}</button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
    }

    const debts = state.debts || [];
    const totalOrig = debts.reduce((s, d) => s + Math.max(Number(d.originalUsd) || 0, Number(d.balanceUsd) || 0), 0);
    const totalBal = debts.reduce((s, d) => s + Math.max(0, Number(d.balanceUsd) || 0), 0);
    const totalInst = debts.filter((d) => Number(d.balanceUsd) > 0.01).reduce((s, d) => s + Math.max(0, Number(d.monthlyInstallmentUsd) || 0), 0);
    const weightedApr = totalBal > 0 ? debts.reduce((s, d) => s + (Number(d.balanceUsd) || 0) * (Number(d.apr) || 0), 0) / totalBal : 0;
    const overallPaidPct = totalOrig > 0 ? Math.round(((totalOrig - totalBal) / totalOrig) * 100) : 100;

    document.getElementById('debtKpiOutstanding').textContent = fmt(totalBal);
    document.getElementById('debtKpiMonthly').textContent = fmt(totalInst);
    document.getElementById('debtKpiApr').textContent = `${weightedApr.toFixed(1)}%`;
    document.getElementById('debtKpiProgress').textContent = `${overallPaidPct}%`;

    const extraUsd = Math.max(0, Number(state.debtExtraMonthlyUsd) || 0);
    const snow = Analytics.simulateDebtStrategy(debts, extraUsd, 'snowball');
    const aval = Analytics.simulateDebtStrategy(debts, extraUsd, 'avalanche');

    document.getElementById('snowballMonths').textContent = formatMonthsHuman(snow.months);
    document.getElementById('snowballInterest').textContent = fmt(snow.totalInterestUsd);
    document.getElementById('snowballOrder').innerHTML = snow.order.map((o, i) => `<span class="order-pill">#${i + 1} ${escapeHtml(o.name)}</span>`).join('');

    document.getElementById('avalancheMonths').textContent = formatMonthsHuman(aval.months);
    document.getElementById('avalancheInterest').textContent = fmt(aval.totalInterestUsd);
    document.getElementById('avalancheOrder').innerHTML = aval.order.map((o, i) => `<span class="order-pill">#${i + 1} ${escapeHtml(o.name)} (${o.apr}%)</span>`).join('');

    const interestDiff = snow.totalInterestUsd - aval.totalInterestUsd;
    document.getElementById('debtInterestComparison').textContent =
      interestDiff > 1 ? tr('debt.interestSaved', { amount: fmt(interestDiff) }) : tr('debt.interestSame');

    document.getElementById('strategyCardSnowball').classList.toggle('active', state.debtStrategy === 'snowball');
    document.getElementById('strategyCardAvalanche').classList.toggle('active', state.debtStrategy === 'avalanche');

    const debtsGrid = document.getElementById('debtsListGrid');
    if (debts.length === 0) {
      debtsGrid.innerHTML = renderEmptyState(tr('debt.emptyState'), 'healthy');
      return;
    }

    debtsGrid.innerHTML = debts
      .map((d) => {
        const orig = Math.max(Number(d.originalUsd) || 1, Number(d.balanceUsd) || 0);
        const bal = Math.max(0, Number(d.balanceUsd) || 0);
        const paidPct = Math.min(100, Math.round(((orig - bal) / orig) * 100));
        const remMonths = Analytics.estimateSingleDebtMonths(bal, d.monthlyInstallmentUsd, d.apr);
        const isPaidOff = bal <= 0.01;

        const remLabel = isPaidOff
          ? tr('debt.paidOffBadge')
          : remMonths >= 600
          ? tr('debt.neverPaidOff')
          : tr('debt.remainingPeriod', { n: remMonths });

        return `
          <article class="debt-card" data-debt-id="${escapeHtml(d.id)}">
            <div class="goal-head">
              <div>
                <h3 class="pva-cat-name">${escapeHtml(d.name)}${d.syncToBudget ? `<span class="sync-source-pill">${escapeHtml(tr('recurring.syncedBadge'))}</span>` : ''}</h3>
                <div class="item-cat-sub">${escapeHtml(tr('debt.dueLabel', { day: d.dueDay }))} · ${escapeHtml(remLabel)}</div>
              </div>
              <strong class="mono-num">${paidPct}%</strong>
            </div>
            <div class="pva-bar-track"><div class="pva-bar-fill" style="width:${paidPct}%"></div></div>
            <div class="debt-stats-row">
              <div><span class="stat-label">${escapeHtml(tr('debt.kpiOutstanding'))}</span><strong class="mono-num">${escapeHtml(fmt(bal))}</strong></div>
              <div><span class="stat-label">${escapeHtml(tr('debt.installmentLabel'))}</span><strong class="mono-num">${escapeHtml(fmt(d.monthlyInstallmentUsd))}</strong></div>
              <div><span class="stat-label">${escapeHtml(tr('debt.aprLabel'))}</span><strong class="mono-num">${Number(d.apr).toFixed(1)}%</strong></div>
            </div>
            <div class="goal-foot">
              <button type="button" class="${isPaidOff ? 'btn-ghost btn-sm' : 'btn-primary btn-sm-h'}" data-debt-action="pay" ${isPaidOff ? 'disabled' : ''}>
                ${escapeHtml(isPaidOff ? tr('debt.paidOffBadge') : tr('debt.recordPaymentBtn'))}
              </button>
              <div class="card-icon-actions">
                <button type="button" class="edit-btn" data-debt-action="edit" title="${escapeHtml(tr('common.edit'))}" aria-label="${escapeHtml(tr('common.edit'))}">${EDIT_ICON}</button>
                <button type="button" class="delete-btn" data-debt-action="delete" aria-label="${escapeHtml(tr('expenses.deleteItem'))}">${DELETE_ICON}</button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  /* ------------------------------------------------------------------------
     Tab 5: Fair Split Calculator + Shared Couple Hub
     ------------------------------------------------------------------------ */
  function renderFairSplit(m) {
    const mode = state.fairSplitMode === 'equal' ? 'equal' : 'proportional';
    document.querySelectorAll('[data-split-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.splitMode === mode);
    });

    const fs = Analytics.computeFairSplit(state, m, mode);
    const p1Name = getPartnerLabel('partner1');
    const p2Name = getPartnerLabel('partner2');
    const p1DispPct = Math.round(fs.p1SharePct);
    const p2DispPct = 100 - p1DispPct;

    document.getElementById('fairSplitOverview').innerHTML = `
      <div class="split-box">
        <span class="split-box-title">${escapeHtml(tr('fairSplit.totalShared'))}</span>
        <strong class="split-big-val mono-num">${escapeHtml(fmt(fs.totalHouseholdSpendUsd))}</strong>
        <div class="split-sub-row"><span>${escapeHtml(tr('fairSplit.paidFromJoint'))}</span><strong class="mono-num">${escapeHtml(fmt(fs.jointPaidUsd))}</strong></div>
      </div>
      <div class="split-box">
        <span class="split-box-title">${escapeHtml(tr('fairSplit.paidOutOfPocket'))}</span>
        <strong class="split-big-val mono-num">${escapeHtml(fmt(fs.outOfPocketTotalUsd))}</strong>
        <div class="split-sub-row"><span>${escapeHtml(p1Name)} / ${escapeHtml(p2Name)}</span><strong class="mono-num">${p1DispPct}% / ${p2DispPct}%</strong></div>
      </div>
      <div class="split-box">
        <span class="split-box-title"><span>${escapeHtml(p1Name)}</span><span class="pill-mono">${p1DispPct}%</span></span>
        <strong class="split-big-val mono-num">${escapeHtml(fmt(fs.p1OutOfPocketUsd))}</strong>
        <div class="split-sub-row"><span>${escapeHtml(tr('fairSplit.fairShare', { pct: p1DispPct }))}</span><strong class="mono-num">${escapeHtml(fmt(fs.p1FairShareUsd))}</strong></div>
      </div>
      <div class="split-box">
        <span class="split-box-title"><span>${escapeHtml(p2Name)}</span><span class="pill-mono">${p2DispPct}%</span></span>
        <strong class="split-big-val mono-num">${escapeHtml(fmt(fs.p2OutOfPocketUsd))}</strong>
        <div class="split-sub-row"><span>${escapeHtml(tr('fairSplit.fairShare', { pct: p2DispPct }))}</span><strong class="mono-num">${escapeHtml(fmt(fs.p2FairShareUsd))}</strong></div>
      </div>
    `;

    const settleEl = document.getElementById('fairSplitSettlement');
    if (fs.transferFrom && fs.transferTo && fs.transferAmountUsd > 0.5) {
      settleEl.classList.remove('is-balanced');
      settleEl.innerHTML = `
        <p>${escapeHtml(tr('fairSplit.transferPrompt', { from: getPartnerLabel(fs.transferFrom), to: getPartnerLabel(fs.transferTo), amount: fmt(fs.transferAmountUsd) }))}</p>
        <button type="button" class="btn-settle-inv" id="btnSettleFairSplit" data-from="${escapeHtml(fs.transferFrom)}" data-to="${escapeHtml(fs.transferTo)}" data-usd="${escapeHtml(fs.transferAmountUsd)}">
          ${escapeHtml(tr('fairSplit.settleBtn'))}
        </button>
      `;
    } else {
      settleEl.classList.add('is-balanced');
      settleEl.innerHTML = `<p>${escapeHtml(tr('fairSplit.allFair'))}</p>`;
    }
  }

  function renderCoupleTab(m) {
    renderFairSplit(m);
    const approvals = state.approvals || [];
    const flaggedTx = (state.transactions || []).filter((tx) => tx.approvalStatus === 'pending');

    const itemsHtml = [];
    flaggedTx.forEach((tx) => {
      itemsHtml.push(`
        <article class="approval-card is-pending" data-flagged-tx="${escapeHtml(tx.id)}">
          <div class="approval-head">
            <div>
              <div class="pva-cat-name">${escapeHtml(tx.title)}</div>
              <div class="item-cat-sub">${escapeHtml(tr('couple.proposedBy', { partner: getPartnerLabel(tx.payer) }))} · ${escapeHtml(tr(`categories.${tx.category}`))}</div>
            </div>
            <strong class="mono-num">${escapeHtml(fmt(tx.amountUsd))}</strong>
          </div>
          ${tx.notes ? `<p class="approval-reason">${escapeHtml(tx.notes)}</p>` : ''}
          <div class="approval-actions">
            <span class="status-chip chip-pending">${escapeHtml(tr('couple.statusPending'))}</span>
            <button type="button" class="btn-primary btn-sm-h" data-appr-action="approve-tx">${escapeHtml(tr('couple.btnApprove'))}</button>
          </div>
        </article>
      `);
    });

    approvals.forEach((a) => {
      const isPending = a.status === 'pending';
      const badgeCls = a.status === 'approved' ? 'chip-approved' : a.status === 'declined' ? 'chip-overdue' : 'chip-pending';
      const statusText = a.status === 'approved' ? tr('couple.statusApproved') : a.status === 'declined' ? tr('couple.statusDeclined') : tr('couple.statusPending');
      itemsHtml.push(`
        <article class="approval-card ${isPending ? 'is-pending' : ''}" data-appr-id="${escapeHtml(a.id)}">
          <div class="approval-head">
            <div>
              <div class="pva-cat-name">${escapeHtml(a.title)}</div>
              <div class="item-cat-sub">${escapeHtml(tr('couple.proposedBy', { partner: getPartnerLabel(a.proposer) }))} · ${escapeHtml(tr(`tiers.${a.tier}.badge`))}</div>
            </div>
            <strong class="mono-num">${escapeHtml(fmt(a.amountUsd))}</strong>
          </div>
          ${a.reason ? `<p class="approval-reason">${escapeHtml(a.reason)}</p>` : ''}
          <div class="approval-actions">
            <span class="status-chip ${badgeCls}">${escapeHtml(statusText)}</span>
            ${
              isPending
                ? `<button type="button" class="btn-primary btn-sm-h" data-appr-action="approve">${escapeHtml(tr('couple.btnApprove'))}</button>
                   <button type="button" class="btn-ghost btn-sm" data-appr-action="decline">${escapeHtml(tr('couple.btnDecline'))}</button>`
                : ''
            }
            <button type="button" class="delete-btn" data-appr-action="delete" aria-label="${escapeHtml(tr('expenses.deleteItem'))}">${DELETE_ICON}</button>
          </div>
        </article>
      `);
    });

    document.getElementById('approvalsList').innerHTML =
      itemsHtml.length > 0 ? itemsHtml.join('') : renderEmptyState(tr('couple.approvalsEmpty'), 'healthy');

    document.getElementById('commitmentsList').innerHTML = (state.commitments || [])
      .map(
        (c) => `
        <li class="commitment-item" data-com-id="${escapeHtml(c.id)}">
          <span>${escapeHtml(c.text)}</span>
          <button type="button" class="delete-btn" data-com-action="delete" aria-label="${escapeHtml(tr('expenses.deleteItem'))}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </li>
      `
      )
      .join('');

    const reviewArea = document.getElementById('monthlyReviewTextarea');
    if (document.activeElement !== reviewArea) {
      reviewArea.value = (state.reviews && state.reviews[state.month]) || '';
    }
  }

  /* ------------------------------------------------------------------------
     Render Orchestrators
     ------------------------------------------------------------------------ */
  function renderLiveAnalytics() {
    const m = Analytics.computeMetrics(state);
    renderNavBadges(m);
    renderAlertBanner(m);
    renderIncomeAndKpis(m);
    renderPillars(m);
    renderDonutChart(m);
    renderSmartInsights(m);
    renderTrendChart();
    renderPlannedVsActual(m);
    updateTableSummaryFooter(getFilteredExpenses(m), m);
    renderFairSplit(m);
    updateModalPreview(m);
  }

  function renderAll() {
    ensureActiveSnapshot();
    applyTheme();
    applyStaticTranslations();
    document.getElementById('budgetMonthInput').value = state.month;
    const m = Analytics.computeMetrics(state);
    syncIncomeInputsFromState(m);
    renderNavBadges(m);
    renderAlertBanner(m);
    renderIncomeAndKpis(m);
    renderPillars(m);
    renderDonutChart(m);
    renderConverter();
    renderSmartInsights(m);
    renderTrendChart();
    renderPlannedVsActual(m);
    renderExpenseTable(m);
    renderTransactionsTab(m);
    renderBillsAndCalendarTab();
    renderGoalsAndDebtTab();
    renderCoupleTab(m);
    updateModalPreview(m);
  }

  /* ------------------------------------------------------------------------
     Modal Openers (Add & Edit Modes)
     ------------------------------------------------------------------------ */
  function switchTab(tabId) {
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      const isAct = btn.dataset.tab === tabId;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tabId}`);
    });
  }

  function openModalById(id) {
    document.getElementById(id)?.classList.remove('hidden');
  }

  function closeModalById(id) {
    document.getElementById(id)?.classList.add('hidden');
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop').forEach((m) => {
      if (m.id !== 'onboardingModal') m.classList.add('hidden');
    });
    closeConverterDrawer();
    closeMoreMenu();
  }

  function openConverterDrawer() {
    closeMoreMenu();
    document.getElementById('converterBackdrop')?.classList.remove('hidden');
    document.getElementById('converterDrawer')?.classList.remove('hidden');
    renderConverter();
  }

  function closeConverterDrawer() {
    document.getElementById('converterBackdrop')?.classList.add('hidden');
    document.getElementById('converterDrawer')?.classList.add('hidden');
  }

  function closeMoreMenu() {
    document.getElementById('moreMenuDropdown')?.classList.add('hidden');
    document.getElementById('btnMoreMenu')?.setAttribute('aria-expanded', 'false');
  }

  /* ------------------------------------------------------------------------
     Interactive 4-Step Onboarding Wizard Controller
     ------------------------------------------------------------------------ */
  function openOnboarding(startStep = 1, isExistingUser = false) {
    closeAllModals();
    onboardingOpenedForExistingUser = Boolean(isExistingUser);
    onboardingPrevLang = state.lang;
    onboardingPrevCurrency = state.currency;
    const curSnap = Analytics.getMonthBudget(state, state.month);
    onbDraft = {
      step: startStep,
      lang: state.lang || 'en',
      currency: state.currency || 'USD',
      p1Name: state.partner1Name || '',
      p1Payday: state.paydays?.partner1 || 25,
      p1IncomeLocal: '',
      p2Name: state.partner2Name || '',
      p2Payday: state.paydays?.partner2 || 28,
      p2IncomeLocal: '',
      preset: `${curSnap.ratios.primary}-${curSnap.ratios.secondary}-${curSnap.ratios.tertiary}`,
      mode: 'template',
    };
    if (!['50-30-20', '55-25-20', '45-25-30'].includes(onbDraft.preset)) {
      onbDraft.preset = '50-30-20';
    }
    populateCurrencyDropdowns();
    document.getElementById('onbCurrencySelect').value = onbDraft.currency;
    document.getElementById('onbP1Name').value = onbDraft.p1Name;
    document.getElementById('onbP1Payday').value = onbDraft.p1Payday;
    document.getElementById('onbP1Income').value = onbDraft.p1IncomeLocal;
    document.getElementById('onbP2Name').value = onbDraft.p2Name;
    document.getElementById('onbP2Payday').value = onbDraft.p2Payday;
    document.getElementById('onbP2Income').value = onbDraft.p2IncomeLocal;

    renderOnboardingStep();
    openModalById('onboardingModal');
  }

  function updateOnbLivePreviews() {
    const cur = onbDraft.currency || state.currency;
    const p1Inc = Math.max(0, Number(onbDraft.p1IncomeLocal) || 0);
    const p2Inc = Math.max(0, Number(onbDraft.p2IncomeLocal) || 0);
    const totalLocal = p1Inc + p2Inc;
    const p1Pct = totalLocal > 0 ? Math.round((p1Inc / totalLocal) * 100) : 50;
    const p2Pct = 100 - p1Pct;

    const p1Lbl = onbDraft.p1Name.trim() || tr('income.partner1Placeholder');
    const p2Lbl = onbDraft.p2Name.trim() || tr('income.partner2Placeholder');

    document.getElementById('lblOnbP1Income').textContent = tr('onboarding.incomeField', { currency: cur });
    document.getElementById('lblOnbP2Income').textContent = tr('onboarding.incomeField', { currency: cur });
    document.getElementById('onbP1Name').placeholder = tr('income.partner1Placeholder');
    document.getElementById('onbP2Name').placeholder = tr('income.partner2Placeholder');

    document.getElementById('onbFairSplitRatio').textContent = `${p1Lbl} ${p1Pct}% / ${p2Lbl} ${p2Pct}%`;
    document.getElementById('onbSplitBarP1').style.width = `${p1Pct}%`;
    document.getElementById('onbSplitBarP2').style.width = `${p2Pct}%`;
    document.getElementById('onbFairSplitTotal').textContent = tr('onboarding.fairSplitTotal', {
      amount: fmtLocal(totalLocal, cur),
    });

    // Live nominal caps on Step 3 preset cards
    ['50-30-20', '55-25-20', '45-25-30'].forEach((presetKey) => {
      const el = document.getElementById(`onbCaps-${presetKey}`);
      if (!el) return;
      if (totalLocal <= 0) {
        el.textContent = tr('onboarding.noIncomeCapHint');
      } else {
        const [p, s, tVal] = presetKey.split('-').map(Number);
        el.textContent = `${tr('tiers.primary.name')} ${fmtLocal((totalLocal * p) / 100, cur)} · ${tr('tiers.secondary.name')} ${fmtLocal((totalLocal * s) / 100, cur)} · ${tr('tiers.tertiary.name')} ${fmtLocal((totalLocal * tVal) / 100, cur)}`;
      }
    });
  }

  function renderOnboardingStep() {
    const step = onbDraft.step;
    document.getElementById('onbStepCounter').textContent = tr('onboarding.stepCounter', { step });

    document.querySelectorAll('.onb-seg').forEach((seg) => {
      const n = Number(seg.dataset.seg);
      seg.classList.toggle('done', n < step);
      seg.classList.toggle('active', n === step);
    });

    const moods = { 1: 'healthy', 2: 'caution', 3: 'healthy', 4: 'healthy' };
    document.getElementById('onboardingMascotSlot').innerHTML = renderBearMascotSvg(moods[step] || 'healthy');
    document.getElementById('onbMascotSpeech').textContent = tr(`onboarding.step${step}Greet`);
    document.getElementById('onbStepTitle').textContent = tr(`onboarding.step${step}Title`);
    document.getElementById('onbStepSub').textContent = tr(`onboarding.step${step}Sub`);

    [1, 2, 3, 4].forEach((n) => {
      document.getElementById(`onbStep${n}`).classList.toggle('hidden', n !== step);
    });

    document.querySelectorAll('[data-onb-lang]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.onbLang === onbDraft.lang);
    });
    document.querySelectorAll('[data-onb-preset]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.onbPreset === onbDraft.preset);
    });
    document.querySelectorAll('[data-onb-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.onbMode === onbDraft.mode);
    });

    const backBtn = document.getElementById('btnOnbBack');
    const nextBtn = document.getElementById('btnOnbNext');
    const skipBtn = document.getElementById('btnSkipOnboarding');
    if (skipBtn) {
      skipBtn.textContent = onboardingOpenedForExistingUser ? tr('onboarding.cancel') : tr('onboarding.skip');
    }
    backBtn.style.visibility = step === 1 ? 'hidden' : 'visible';
    nextBtn.textContent = step === 4 ? tr('onboarding.finish') : tr('onboarding.next');

    updateOnbLivePreviews();
  }

  function skipOnboarding() {
    // Existing users cancelling re-run setup must NEVER lose their saved household data!
    if (onboardingOpenedForExistingUser) {
      if (onboardingPrevLang) state.lang = onboardingPrevLang;
      if (onboardingPrevCurrency) state.currency = onboardingPrevCurrency;
      onboardingOpenedForExistingUser = false;
      closeModalById('onboardingModal');
      populateCurrencyDropdowns();
      renderAll();
      return;
    }

    const keepLang = onbDraft.lang || state.lang;
    const keepCurrency = onbDraft.currency || state.currency;
    const keepTheme = state.theme;
    state = normalizeState(createDefaultState(), true);
    state.lang = keepLang;
    state.currency = keepCurrency;
    state.theme = keepTheme;
    state.onboardingCompleted = true;
    syncCalendarToStateMonth();
    saveState();
    closeModalById('onboardingModal');
    populateCurrencyDropdowns();
    renderAll();
  }

  function finishOnboarding() {
    if (onboardingOpenedForExistingUser) {
      if (!window.confirm(tr('onboarding.confirmOverwrite'))) return;
    }

    const [pRatio, sRatio, tRatio] = onbDraft.preset.split('-').map(Number);
    const cur = onbDraft.currency || state.currency;
    const keepTheme = state.theme;
    const keepPrivacy = state.privacyMode;
    const keepPartner = state.activePartner;
    const p1Usd = roundUsd(Currency.toUsd(Math.max(0, Number(onbDraft.p1IncomeLocal) || 0), cur));
    const p2Usd = roundUsd(Currency.toUsd(Math.max(0, Number(onbDraft.p2IncomeLocal) || 0), cur));
    const ym = getCurrentYearMonth();

    if (onbDraft.mode === 'demo') {
      state = normalizeState(createDefaultState(), true);
      state.lang = onbDraft.lang;
      state.currency = cur;
      state.theme = keepTheme;
      state.privacyMode = keepPrivacy;
      state.activePartner = keepPartner;
      if (onbDraft.p1Name.trim()) state.partner1Name = onbDraft.p1Name.trim();
      if (onbDraft.p2Name.trim()) state.partner2Name = onbDraft.p2Name.trim();
      state.paydays = {
        partner1: Math.max(1, Math.min(28, Number(onbDraft.p1Payday) || 25)),
        partner2: Math.max(1, Math.min(28, Number(onbDraft.p2Payday) || 28)),
      };
      const snap = state.monthlyBudgets[state.month];
      if (snap) {
        snap.ratios = { primary: pRatio, secondary: sRatio, tertiary: tRatio };
        if (p1Usd > 0 || p2Usd > 0) {
          snap.incomeUsd = { partner1: p1Usd, partner2: p2Usd, extra: 0 };
        }
      }
    } else {
      const isBlank = onbDraft.mode === 'blank';
      const starterExpenses = isBlank
        ? []
        : createBaseExpenses().map((e) => ({
            ...e,
            amountUsd: 0,
            paid: false,
            sourceType: undefined,
            sourceId: undefined,
          }));

      state = normalizeState(
        {
          lang: onbDraft.lang,
          currency: cur,
          theme: keepTheme,
          privacyMode: keepPrivacy,
          activePartner: keepPartner,
          month: ym,
          partner1Name: onbDraft.p1Name.trim() || null,
          partner2Name: onbDraft.p2Name.trim() || null,
          paydays: {
            partner1: Math.max(1, Math.min(28, Number(onbDraft.p1Payday) || 25)),
            partner2: Math.max(1, Math.min(28, Number(onbDraft.p2Payday) || 28)),
          },
          monthlyBudgets: {
            [ym]: {
              incomeUsd: { partner1: p1Usd, partner2: p2Usd, extra: 0 },
              ratios: { primary: pRatio, secondary: sRatio, tertiary: tRatio },
              expenses: starterExpenses,
            },
          },
          transactions: [],
          recurringBills: [],
          savingsGoals: [],
          debts: [],
          approvals: [],
          commitments: [],
          reviews: {},
          onboardingCompleted: true,
        },
        true
      );
    }

    onboardingOpenedForExistingUser = false;
    state.onboardingCompleted = true;
    syncCalendarToStateMonth();
    saveState();
    closeModalById('onboardingModal');
    populateCurrencyDropdowns();
    renderAll();
    showToast(tr('toasts.onboardingDone'));
  }

  function updateTxFxHint() {
    const cur = document.getElementById('txCurrencyInput').value || state.currency;
    document.getElementById('lblTxAmount').textContent = tr('transactions.amountLabel', { currency: cur });
    const existingTx = editing.tx ? state.transactions.find((x) => x.id === editing.tx) : null;
    const rate =
      existingTx && existingTx.originalCurrency === cur && Number(existingTx.fxRateAtTime) > 0
        ? Number(existingTx.fxRateAtTime)
        : Currency.getRate('USD', cur);
    document.getElementById('txFxLockHint').textContent = tr('transactions.fxLockedHint', {
      rate: Currency.formatRate(rate),
      currency: cur,
    });
  }

  function openTxModal(editTxId = null) {
    editing.tx = editTxId;
    document.getElementById('addTxForm').reset();
    if (editTxId) {
      const tx = state.transactions.find((x) => x.id === editTxId);
      if (!tx) return;
      document.getElementById('txModalTitle').textContent = tr('transactions.editModalTitle');
      document.getElementById('btnSaveTx').textContent = tr('common.saveChanges');
      document.getElementById('txTitleInput').value = tx.title;
      document.getElementById('txDateTimeInput').value = tx.dateTime || getNowDateTimeLocal();
      const origCur = tx.originalCurrency || state.currency;
      document.getElementById('txCurrencyInput').value = origCur;
      document.getElementById('txAmountInput').value = Currency.roundForInput(tx.originalAmount ?? Currency.fromUsd(tx.amountUsd, origCur), origCur);
      document.getElementById('txCategoryInput').value = tx.category;
      document.getElementById('txTierInput').value = tx.tier;
      document.getElementById('txMethodInput').value = tx.method;
      document.getElementById('txPayerInput').value = tx.payer;
      document.getElementById('txNotesInput').value = tx.notes || '';
    } else {
      document.getElementById('txModalTitle').textContent = tr('transactions.modalTitle');
      document.getElementById('btnSaveTx').textContent = tr('transactions.saveBtn');
      document.getElementById('txDateTimeInput').value = getDateTimeForActiveMonth();
      document.getElementById('txCurrencyInput').value = state.currency;
      document.getElementById('txPayerInput').value = state.activePartner || 'partner1';
    }
    updateTxFxHint();
    openModalById('addTxModal');
    setTimeout(() => document.getElementById('txTitleInput').focus(), 40);
  }

  function openBillModal(editBillId = null) {
    editing.bill = editBillId;
    document.getElementById('addBillForm').reset();
    if (editBillId) {
      const b = state.recurringBills.find((x) => x.id === editBillId);
      if (!b) return;
      document.getElementById('billModalTitle').textContent = tr('recurring.editModalTitle');
      document.getElementById('btnSaveBill').textContent = tr('common.saveChanges');
      document.getElementById('billNameInput').value = b.name;
      document.getElementById('billCategoryInput').value = b.category;
      document.getElementById('billTierInput').value = b.tier || 'primary';
      document.getElementById('billAmountInput').value = Currency.roundForInput(Currency.fromUsd(b.amountUsd, state.currency), state.currency);
      document.getElementById('billDueDayInput').value = b.dueDay;
      document.getElementById('billFreqInput').value = b.freq;
      document.getElementById('billPayerInput').value = b.payer;
      document.getElementById('billSyncBudgetInput').checked = Boolean(b.syncToBudget);
    } else {
      document.getElementById('billModalTitle').textContent = tr('recurring.modalTitle');
      document.getElementById('btnSaveBill').textContent = tr('recurring.saveBtn');
      document.getElementById('billSyncBudgetInput').checked = true;
    }
    openModalById('addBillModal');
    setTimeout(() => document.getElementById('billNameInput').focus(), 40);
  }

  function openGoalModal(editGoalId = null) {
    editing.goal = editGoalId;
    document.getElementById('addGoalForm').reset();
    if (editGoalId) {
      const g = state.savingsGoals.find((x) => x.id === editGoalId);
      if (!g) return;
      document.getElementById('goalModalTitle').textContent = tr('goals.editModalTitle');
      document.getElementById('btnSaveGoal').textContent = tr('common.saveChanges');
      document.getElementById('goalNameInput').value = g.name;
      document.getElementById('goalTypeInput').value = g.type || 'personal';
      document.getElementById('goalTargetInput').value = Currency.roundForInput(Currency.fromUsd(g.targetUsd, state.currency), state.currency);
      document.getElementById('goalSavedInput').value = Currency.roundForInput(Currency.fromUsd(g.savedUsd, state.currency), state.currency);
      document.getElementById('goalMonthlyInput').value = Currency.roundForInput(Currency.fromUsd(g.monthlyContributionUsd, state.currency), state.currency);
      document.getElementById('goalDeadlineInput').value = g.deadline || '';
    } else {
      document.getElementById('goalModalTitle').textContent = tr('goals.modalTitle');
      document.getElementById('btnSaveGoal').textContent = tr('goals.saveBtn');
      const nextYr = new Date();
      nextYr.setFullYear(nextYr.getFullYear() + 1);
      document.getElementById('goalDeadlineInput').value = getLocalDateStamp(nextYr);
    }
    openModalById('addGoalModal');
    setTimeout(() => document.getElementById('goalNameInput').focus(), 40);
  }

  function openDebtModal(editDebtId = null) {
    editing.debt = editDebtId;
    document.getElementById('addDebtForm').reset();
    if (editDebtId) {
      const d = state.debts.find((x) => x.id === editDebtId);
      if (!d) return;
      document.getElementById('debtModalTitle').textContent = tr('debt.editModalTitle');
      document.getElementById('btnSaveDebt').textContent = tr('common.saveChanges');
      document.getElementById('debtNameInput').value = d.name;
      document.getElementById('debtOriginalInput').value = Currency.roundForInput(Currency.fromUsd(d.originalUsd, state.currency), state.currency);
      document.getElementById('debtBalanceInput').value = Currency.roundForInput(Currency.fromUsd(d.balanceUsd, state.currency), state.currency);
      document.getElementById('debtInstallmentInput').value = Currency.roundForInput(Currency.fromUsd(d.monthlyInstallmentUsd, state.currency), state.currency);
      document.getElementById('debtAprInput').value = d.apr;
      document.getElementById('debtDueDayInput').value = d.dueDay;
      document.getElementById('debtSyncBudgetInput').checked = Boolean(d.syncToBudget);
    } else {
      document.getElementById('debtModalTitle').textContent = tr('debt.modalTitle');
      document.getElementById('btnSaveDebt').textContent = tr('debt.saveBtn');
      document.getElementById('debtSyncBudgetInput').checked = true;
    }
    openModalById('addDebtModal');
    setTimeout(() => document.getElementById('debtNameInput').focus(), 40);
  }

  function populateSyncFormFromConfig() {
    const cfg = Sync.getConfig();
    const provEl = document.getElementById('syncProviderInput');
    const epEl = document.getElementById('syncEndpointInput');
    const keyEl = document.getElementById('syncApiKeyInput');
    const roomEl = document.getElementById('syncRoomInput');
    const autoEl = document.getElementById('syncAutoInput');
    const passEl = document.getElementById('syncPassphraseInput');
    if (provEl) provEl.value = cfg.provider || 'supabase';
    if (epEl) epEl.value = cfg.endpointUrl || '';
    if (keyEl) keyEl.value = cfg.apiKey || '';
    if (roomEl) roomEl.value = cfg.roomCode || '';
    if (autoEl) autoEl.checked = Boolean(cfg.autoSync);
    if (passEl) passEl.value = Sync.getPassphrase();
  }

  function openSyncModal() {
    populateSyncFormFromConfig();
    const pinEl = document.getElementById('pinSetupInput');
    if (pinEl) pinEl.value = '';
    updateSyncStatusUi();
    renderPinUi();
    openModalById('syncBackupModal');
  }

  /* ------------------------------------------------------------------------
     v4.0 PRO Controllers: Contribute Modal, Cloud Conflict, PIN Lock, Command Palette
     ------------------------------------------------------------------------ */
  function openContributeGoalModal(goalId) {
    const goal = (state.savingsGoals || []).find((g) => g.id === goalId);
    if (!goal) return;
    contributingGoalId = goalId;
    document.getElementById('addContributeForm').reset();
    document.getElementById('lblContribAmount').textContent = tr('contributeModal.amountLabel', { currency: state.currency });
    document.getElementById('contribGoalMeta').textContent = `${goal.name} · ${fmt(goal.savedUsd)} / ${fmt(goal.targetUsd)}`;

    const remUsd = Math.max(0, roundUsd((Number(goal.targetUsd) || 0) - (Number(goal.savedUsd) || 0)));
    const defaultUsd = goal.monthlyContributionUsd > 0 ? goal.monthlyContributionUsd : Math.min(100, remUsd || 100);
    document.getElementById('contribAmountInput').value = Currency.roundForInput(
      Currency.fromUsd(defaultUsd, state.currency),
      state.currency
    );

    const setChipActive = (activeId) => {
      ['btnChipMonthly', 'btnChip25', 'btnChipComplete'].forEach((id) => {
        document.getElementById(id)?.classList.toggle('active', id === activeId);
      });
    };
    setChipActive('btnChipMonthly');

    openModalById('contributeGoalModal');
    setTimeout(() => document.getElementById('contribAmountInput').focus(), 40);
  }

  function saveSyncFormInputs() {
    Sync.saveConfig({
      provider: document.getElementById('syncProviderInput').value,
      endpointUrl: document.getElementById('syncEndpointInput').value.trim(),
      apiKey: document.getElementById('syncApiKeyInput').value.trim(),
      roomCode: document.getElementById('syncRoomInput').value.trim(),
      autoSync: document.getElementById('syncAutoInput').checked,
    });
    const passVal = document.getElementById('syncPassphraseInput')?.value.trim() || '';
    Sync.setPassphrase(passVal);
  }

  function openSyncConflictModal(remoteUpdatedAt) {
    let timeText = remoteUpdatedAt || tr('conflictModal.justNow');
    if (remoteUpdatedAt) {
      try {
        const dt = new Date(remoteUpdatedAt);
        if (!Number.isNaN(dt.getTime())) {
          timeText = dt.toLocaleString(uiLocale(), {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          });
        }
      } catch (e) {
        // keep raw
      }
    }
    document.getElementById('conflictDesc').textContent = tr('conflictModal.subtitle', { time: timeText });
    openModalById('syncConflictModal');
  }

  async function executeCloudPush(force = false, saveForm = true) {
    if (inFlight.push) return;
    inFlight.push = true;
    const btnPush = document.getElementById('btnPushCloud');
    const btnForce = document.getElementById('btnConflictForcePush');
    if (btnPush) btnPush.disabled = true;
    if (btnForce) btnForce.disabled = true;

    try {
      if (saveForm) saveSyncFormInputs();
      updateSyncStatusUi('syncing');
      const res = await Sync.pushToCloud(state, { force });
      updateSyncStatusUi();
      if (res.conflict) {
        openSyncConflictModal(res.remoteUpdatedAt);
      } else if (res.ok) {
        closeModalById('syncConflictModal');
        renderBackupReminder();
        showToast(
          res.encrypted
            ? tr('toasts.syncEncryptedPushOk', { room: Sync.getConfig().roomCode })
            : tr('toasts.syncPushOk', { room: Sync.getConfig().roomCode })
        );
      } else {
        showToast(tr('toasts.syncFailed', { error: res.error }));
      }
    } finally {
      inFlight.push = false;
      if (btnPush) btnPush.disabled = false;
      if (btnForce) btnForce.disabled = false;
    }
  }

  async function executeCloudPull(saveForm = true) {
    if (inFlight.pull) return;
    inFlight.pull = true;
    const btnPull = document.getElementById('btnPullCloud');
    const btnConfPull = document.getElementById('btnConflictPull');
    if (btnPull) btnPull.disabled = true;
    if (btnConfPull) btnConfPull.disabled = true;

    try {
      if (saveForm) saveSyncFormInputs();
      updateSyncStatusUi('syncing');
      const res = await Sync.pullFromCloud();
      updateSyncStatusUi();
      if (res.ok && res.state) {
        state = normalizeState(res.state, true);
        state.onboardingCompleted = true;
        onboardingOpenedForExistingUser = false;
        syncCalendarToStateMonth();
        saveState(true);
        populateCurrencyDropdowns();
        closeModalById('syncConflictModal');
        closeModalById('onboardingModal');
        renderAll();
        showToast(tr('toasts.syncPullOk', { room: Sync.getConfig().roomCode }));
      } else if (res.error === 'PASSPHRASE_REQUIRED') {
        showToast(tr('toasts.syncPassphraseNeeded'), { duration: 4500 });
      } else if (res.error === 'INVALID_PASSPHRASE') {
        showToast(tr('toasts.syncInvalidPassphrase'), { duration: 4500 });
      } else {
        showToast(tr('toasts.syncFailed', { error: res.error }));
      }
    } finally {
      inFlight.pull = false;
      if (btnPull) btnPull.disabled = false;
      if (btnConfPull) btnConfPull.disabled = false;
    }
  }

  // 4-Digit PIN Lock Overlay Controller (with inert background & print lock)
  function setBackgroundInert(locked) {
    document.body.classList.toggle('is-pin-locked', locked);
    document.querySelectorAll('header.topbar, nav.subnav, main.main-content, footer.footer, #fabAddTx').forEach((el) => {
      el.inert = locked;
      if (locked) el.setAttribute('aria-hidden', 'true');
      else el.removeAttribute('aria-hidden');
    });
  }

  function renderPinDots(isError = false) {
    const dotsWrap = document.getElementById('pinDots');
    if (!dotsWrap) return;
    dotsWrap.classList.toggle('is-error', isError);
    dotsWrap.querySelectorAll('.pin-dot').forEach((dot, idx) => {
      dot.classList.toggle('filled', idx < pinEntry.length);
    });
  }

  function openPinLock() {
    if (!Sync.hasPin()) return;
    closeAllModals();
    clearTimeout(pinErrorTimer);
    pinErrorTimer = null;
    pinEntry = '';
    const errEl = document.getElementById('pinErrorText');
    if (errEl) errEl.textContent = '';
    renderPinDots(false);
    setBackgroundInert(true);
    const overlay = document.getElementById('pinLockOverlay');
    overlay?.classList.remove('hidden');
    const firstKey = overlay?.querySelector('[data-pin-key="1"]');
    if (firstKey) setTimeout(() => firstKey.focus(), 30);
  }

  function closePinLock() {
    clearTimeout(pinErrorTimer);
    pinErrorTimer = null;
    pinEntry = '';
    setBackgroundInert(false);
    document.getElementById('pinLockOverlay')?.classList.add('hidden');
  }

  async function handlePinKey(key) {
    clearTimeout(pinErrorTimer);
    pinErrorTimer = null;
    const errEl = document.getElementById('pinErrorText');
    if (key === 'clear') {
      pinEntry = '';
      if (errEl) errEl.textContent = '';
      renderPinDots(false);
      return;
    }
    if (key === 'back') {
      pinEntry = pinEntry.slice(0, -1);
      if (errEl) errEl.textContent = '';
      renderPinDots(false);
      return;
    }
    if (!/^\d$/.test(String(key)) || pinEntry.length >= 4) return;
    pinEntry += String(key);
    if (errEl) errEl.textContent = '';
    renderPinDots(false);

    if (pinEntry.length === 4) {
      const attempt = pinEntry;
      const ok = await Sync.verifyPin(attempt);
      if (ok) {
        closePinLock();
      } else {
        renderPinDots(true);
        if (errEl) errEl.textContent = tr('pinLock.wrongPin');
        pinErrorTimer = setTimeout(() => {
          pinErrorTimer = null;
          pinEntry = '';
          renderPinDots(false);
        }, 420);
      }
    }
  }

  // Quick Command Palette (Ctrl+K / Cmd+K)
  function getCommandItems() {
    const items = [
      { id: 'act-log-tx', cat: 'ACTION', label: tr('cmd.actLogTx'), run: () => openTxModal(null) },
      { id: 'go-overview', cat: 'TAB', label: tr('cmd.goOverview'), run: () => switchTab('overview') },
      { id: 'go-tx', cat: 'TAB', label: tr('cmd.goTransactions'), run: () => switchTab('transactions') },
      { id: 'go-bills', cat: 'TAB', label: tr('cmd.goBills'), run: () => switchTab('bills') },
      { id: 'go-goals', cat: 'TAB', label: tr('cmd.goGoals'), run: () => switchTab('goals') },
      { id: 'go-couple', cat: 'TAB', label: tr('cmd.goCouple'), run: () => switchTab('couple') },
      { id: 'act-conv', cat: 'TOOL', label: tr('cmd.actConverter'), run: () => openConverterDrawer() },
      {
        id: 'act-privacy',
        cat: 'VIEW',
        label: tr('cmd.actPrivacy'),
        run: () => {
          state.privacyMode = !state.privacyMode;
          saveState();
          applyPrivacyMode();
          showToast(state.privacyMode ? tr('toasts.privacyEnabled') : tr('toasts.privacyDisabled'));
        },
      },
      {
        id: 'act-theme',
        cat: 'VIEW',
        label: tr('cmd.actTheme'),
        run: () => {
          state.theme = state.theme === 'dark' ? 'light' : 'dark';
          saveState();
          applyTheme();
          applyStaticTranslations();
        },
      },
      {
        id: 'act-partner',
        cat: 'COUPLE',
        label: tr('cmd.actPartner'),
        run: () => {
          state.activePartner = state.activePartner === 'partner1' ? 'partner2' : 'partner1';
          saveState();
          renderActivePartnerUi();
          showToast(tr('toasts.partnerSwitched', { partner: getPartnerLabel(state.activePartner) }));
        },
      },
      { id: 'act-sync', cat: 'DATA', label: tr('cmd.actSync'), run: () => openSyncModal() },
      { id: 'act-csv', cat: 'EXPORT', label: tr('cmd.actExportCsv'), run: () => exportCsv() },
      {
        id: 'act-ics',
        cat: 'EXPORT',
        label: tr('cmd.actExportIcs'),
        run: () => {
          Sync.downloadIcsCalendar(state, makeAnalyticsHelpers());
          showToast(tr('toasts.icsExported'));
        },
      },
      { id: 'act-onb', cat: 'SETUP', label: tr('cmd.actOnboarding'), run: () => openOnboarding(1, true) },
    ];
    if (Sync.hasPin()) {
      items.splice(11, 0, { id: 'act-lock', cat: 'SECURITY', label: tr('cmd.actLockApp'), run: () => openPinLock() });
    }
    return items;
  }

  function openCmdPalette() {
    closeMoreMenu();
    const input = document.getElementById('cmdSearchInput');
    if (input) input.value = '';
    cmdActiveIdx = 0;
    renderCmdPaletteList('');
    openModalById('cmdPaletteModal');
    setTimeout(() => input?.focus(), 30);
  }

  function closeCmdPalette() {
    closeModalById('cmdPaletteModal');
  }

  function renderCmdPaletteList(query = '') {
    const q = String(query || '').trim().toLowerCase();
    const all = getCommandItems();
    cmdFilteredItems = q ? all.filter((item) => `${item.label} ${item.cat}`.toLowerCase().includes(q)) : all;
    if (cmdActiveIdx >= cmdFilteredItems.length) cmdActiveIdx = 0;

    const listEl = document.getElementById('cmdList');
    if (!listEl) return;
    if (cmdFilteredItems.length === 0) {
      listEl.innerHTML = `<div class="cmd-empty">${escapeHtml(tr('cmd.empty'))}</div>`;
      return;
    }
    listEl.innerHTML = cmdFilteredItems
      .map(
        (item, idx) => `
        <button type="button" class="cmd-item ${idx === cmdActiveIdx ? 'is-active' : ''}" role="option" aria-selected="${idx === cmdActiveIdx}" data-cmd-idx="${idx}">
          <span>${escapeHtml(item.label)}</span>
          <span class="cmd-item-cat">${escapeHtml(item.cat)}</span>
        </button>
      `
      )
      .join('');
  }

  function executeCmdAt(idx) {
    const item = cmdFilteredItems[idx];
    if (!item) return;
    closeCmdPalette();
    item.run();
  }

  function setModalMode(mode) {
    modalInputMode = mode;
    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.inputMode === mode);
    });
    document.getElementById('groupModalNominal').classList.toggle('hidden', mode !== 'nominal');
    document.getElementById('groupModalPercent').classList.toggle('hidden', mode !== 'percent');
    updateModalPreview(Analytics.computeMetrics(state));
  }

  function updateModalPreview(m) {
    const amtUsd = Currency.toUsd(Number(document.getElementById('newExpenseAmount').value) || 0, state.currency);
    const pctInput = Number(document.getElementById('newExpensePercent').value) || 0;
    const equivPct = m.totalIncomeUsd > 0 ? (amtUsd / m.totalIncomeUsd) * 100 : 0;
    document.getElementById('modalPctHelper').textContent = tr('modal.computedPctPreview', { pct: equivPct.toFixed(1) });
    document.getElementById('modalNominalHelper').textContent = tr('modal.computedPreview', {
      amount: fmt(m.totalIncomeUsd * (pctInput / 100)),
    });
  }

  function setPillarRatio(changedTier, newVal) {
    const snap = ensureActiveSnapshot();
    const clamped = Math.max(0, Math.min(100, Math.round(Number(newVal) || 0)));
    const ratios = { ...snap.ratios, [changedTier]: clamped };
    const others =
      changedTier === 'primary'
        ? ['secondary', 'tertiary']
        : changedTier === 'secondary'
        ? ['tertiary', 'primary']
        : ['secondary', 'primary'];

    const remaining = 100 - clamped;
    const otherSum = ratios[others[0]] + ratios[others[1]];
    if (otherSum === 0) {
      ratios[others[0]] = Math.floor(remaining / 2);
      ratios[others[1]] = remaining - ratios[others[0]];
    } else {
      const firstNew = Math.max(0, Math.min(remaining, Math.round((ratios[others[0]] / otherSum) * remaining)));
      ratios[others[0]] = firstNew;
      ratios[others[1]] = remaining - firstNew;
    }
    snap.ratios = ratios;
    saveState();
    renderLiveAnalytics();
  }

  /* ------------------------------------------------------------------------
     CSV Export (Hardened Against Excel/Sheets Formula Injection)
     ------------------------------------------------------------------------ */
  function sanitizeCsvCell(val) {
    let str = String(val ?? '');
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportCsv() {
    const m = Analytics.computeMetrics(state);
    const toLocal = (usd) => Currency.roundForInput(Currency.fromUsd(usd, state.currency), state.currency);
    const rows = [
      ['BERUANG — Complete Household Finance Report'],
      ['Period', state.month, 'Currency', state.currency],
      ['Total Monthly Income', toLocal(m.totalIncomeUsd)],
      ['Total Planned Budget', toLocal(m.totalPlannedUsd)],
      ['Total Actual Spending', toLocal(m.totalActualUsd)],
      [],
      ['[MONTHLY BUDGET PLAN]'],
      ['Item', 'Category', 'Tier', 'Payer', '% of Income', `Planned (${state.currency})`, `Category Actual (${state.currency})`, 'Paid'],
    ];
    const emittedActualCats = new Set();
    m.expenses.forEach((item) => {
      const pct = m.totalIncomeUsd > 0 ? (safeDiv(item.amountUsd, m.totalIncomeUsd, 0) * 100).toFixed(2) : '0.00';
      // Emit category actual only on the first row per category so SUM() in Excel/Sheets never double-counts
      let catActualCell = '';
      if (!emittedActualCats.has(item.category)) {
        emittedActualCats.add(item.category);
        catActualCell = toLocal(m.actualByCategory[item.category] || 0);
      }
      rows.push([
        getItemTitle(item),
        tr(`categories.${item.category}`),
        tr(`tiers.${item.tier}.name`),
        getPartnerLabel(item.payer),
        `${pct}%`,
        toLocal(item.amountUsd),
        catActualCell,
        item.paid ? 'Yes' : 'No',
      ]);
    });
    rows.push(
      [],
      ['[DAILY TRANSACTIONS (FX LOCKED)]'],
      ['Date & Time', 'Type', 'Transaction', 'Category', 'Tier', 'Method', 'Paid By', 'Original Amount', 'Original Currency', 'FX Rate (vs USD)', `Converted (${state.currency})`, 'Notes']
    );
    m.monthTransactions.forEach((tx) => {
      rows.push([
        tx.dateTime,
        tx.isSettlement ? 'Settlement' : 'Expense',
        tx.title,
        tr(`categories.${tx.category}`),
        tr(`tiers.${tx.tier}.name`),
        tr(`transactions.methods.${tx.method}`),
        getPartnerLabel(tx.payer),
        tx.originalAmount,
        tx.originalCurrency,
        tx.fxRateAtTime,
        toLocal(tx.amountUsd),
        tx.notes || '',
      ]);
    });

    const csvString =
      '\uFEFF' +
      rows.map((r) => r.map((c) => sanitizeCsvCell(c)).join(',')).join('\n');

    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BERUANG-Full-Report-${state.month}-${state.currency}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(tr('toasts.exportedCsv'));
  }

  /* ------------------------------------------------------------------------
     Event Bindings
     ------------------------------------------------------------------------ */
  function bindEvents() {
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.lang = btn.dataset.lang;
        saveState();
        renderAll();
      });
    });

    // Active Partner Switcher
    document.getElementById('btnActivePartner').addEventListener('click', () => {
      state.activePartner = state.activePartner === 'partner1' ? 'partner2' : 'partner1';
      saveState();
      renderActivePartnerUi();
      showToast(tr('toasts.partnerSwitched', { partner: getPartnerLabel(state.activePartner) }));
    });

    // Privacy Mode (Blur Nominal)
    document.getElementById('btnPrivacyToggle').addEventListener('click', () => {
      state.privacyMode = !state.privacyMode;
      saveState();
      applyPrivacyMode();
      showToast(state.privacyMode ? tr('toasts.privacyEnabled') : tr('toasts.privacyDisabled'));
    });

    // More Menu Dropdown (⋮)
    document.getElementById('btnMoreMenu').addEventListener('click', (e) => {
      e.stopPropagation();
      const dd = document.getElementById('moreMenuDropdown');
      const willOpen = dd.classList.contains('hidden');
      dd.classList.toggle('hidden', !willOpen);
      document.getElementById('btnMoreMenu').setAttribute('aria-expanded', String(willOpen));
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#moreMenuWrap')) closeMoreMenu();
    });
    document.getElementById('btnOpenCmdPalette').addEventListener('click', openCmdPalette);
    document.getElementById('btnLockAppMenu').addEventListener('click', () => {
      closeMoreMenu();
      openPinLock();
    });

    // 30-Day Local Backup Reminder Banner
    document.getElementById('btnReminderBackup').addEventListener('click', () => {
      Sync.downloadJsonBackup(state);
      renderBackupReminder();
      showToast(tr('toasts.jsonExported'));
    });
    document.getElementById('btnReminderSnooze').addEventListener('click', () => {
      Sync.snoozeBackupReminder();
      renderBackupReminder();
    });

    // Compound Expected Return %/yr Input
    document.getElementById('expectedReturnInput').addEventListener('input', (e) => {
      state.expectedReturnPct = clampNum(e.target.value, 0, 30);
      saveState();
      renderLiveAnalytics();
    });
    document.getElementById('expectedReturnInput').addEventListener('change', (e) => {
      const clamped = clampNum(e.target.value, 0, 30);
      state.expectedReturnPct = clamped;
      e.target.value = clamped;
      saveState();
      renderLiveAnalytics();
    });

    // Converter Slide-Over Drawer
    document.getElementById('btnOpenConverter').addEventListener('click', openConverterDrawer);
    document.getElementById('btnOpenConverterFromOverview').addEventListener('click', openConverterDrawer);
    document.getElementById('btnCloseConverter').addEventListener('click', closeConverterDrawer);
    document.getElementById('converterBackdrop').addEventListener('click', closeConverterDrawer);

    // Collapsible Overview Sections (Persisted)
    document.querySelectorAll('[data-collapse-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.collapseToggle;
        state.collapsedSections = state.collapsedSections || {};
        state.collapsedSections[key] = !state.collapsedSections[key];
        saveState();
        applyCollapsedSections();
      });
    });

    // Floating Action Button (+) -> Quick Record Transaction
    document.getElementById('fabAddTx').addEventListener('click', () => openTxModal(null));

    // Interactive Onboarding Wizard Listeners
    document.getElementById('btnSkipOnboarding').addEventListener('click', skipOnboarding);
    document.getElementById('btnOnbBack').addEventListener('click', () => {
      if (onbDraft.step > 1) {
        onbDraft.step -= 1;
        renderOnboardingStep();
      }
    });
    document.getElementById('btnOnbNext').addEventListener('click', () => {
      if (onbDraft.step < 4) {
        onbDraft.step += 1;
        renderOnboardingStep();
      } else {
        finishOnboarding();
      }
    });

    document.querySelectorAll('[data-onb-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onbDraft.lang = btn.dataset.onbLang;
        state.lang = onbDraft.lang;
        applyStaticTranslations();
        renderOnboardingStep();
      });
    });

    document.getElementById('onbCurrencySelect').addEventListener('change', (e) => {
      onbDraft.currency = e.target.value;
      state.currency = onbDraft.currency;
      document.getElementById('currencySelect').value = state.currency;
      updateOnbLivePreviews();
    });

    document.getElementById('btnOnbOpenSync').addEventListener('click', () => {
      openSyncModal();
    });

    ['onbP1Name', 'onbP1Payday', 'onbP1Income', 'onbP2Name', 'onbP2Payday', 'onbP2Income'].forEach((id) => {
      document.getElementById(id).addEventListener('input', () => {
        onbDraft.p1Name = document.getElementById('onbP1Name').value;
        onbDraft.p1Payday = document.getElementById('onbP1Payday').value;
        onbDraft.p1IncomeLocal = document.getElementById('onbP1Income').value;
        onbDraft.p2Name = document.getElementById('onbP2Name').value;
        onbDraft.p2Payday = document.getElementById('onbP2Payday').value;
        onbDraft.p2IncomeLocal = document.getElementById('onbP2Income').value;
        updateOnbLivePreviews();
      });
    });

    document.querySelectorAll('[data-onb-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onbDraft.preset = btn.dataset.onbPreset;
        renderOnboardingStep();
      });
    });

    document.querySelectorAll('[data-onb-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onbDraft.mode = btn.dataset.onbMode;
        renderOnboardingStep();
      });
    });

    document.getElementById('currencySelect').addEventListener('change', (e) => {
      state.currency = e.target.value;
      saveState();
      renderAll();
    });

    document.getElementById('btnThemeToggle').addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      saveState();
      applyTheme();
      applyStaticTranslations();
    });

    document.getElementById('btnRefreshRates').addEventListener('click', async () => {
      const btn = document.getElementById('btnRefreshRates');
      btn.classList.add('spinning');
      try {
        const res = await refreshConverterLiveRates(true);
        renderRateStatus();
        showToast(res.ok ? tr('toasts.ratesUpdated') : tr('toasts.ratesFailed'));
      } finally {
        btn.classList.remove('spinning');
      }
    });

    // PWA Install Button
    document.getElementById('btnInstallPwa').addEventListener('click', async () => {
      await Sync.triggerPwaInstall();
    });

    // Sync & Backup Modal Controls
    document.getElementById('btnOpenSyncModal').addEventListener('click', openSyncModal);
    document.getElementById('btnExportJson').addEventListener('click', () => {
      Sync.downloadJsonBackup(state);
      renderBackupReminder();
      showToast(tr('toasts.jsonExported'));
    });
    document.getElementById('btnImportJson').addEventListener('click', () => {
      document.getElementById('jsonFileInput').value = '';
      document.getElementById('jsonFileInput').click();
    });
    document.getElementById('jsonFileInput').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = Sync.parseBackupJson(String(reader.result || ''));
          if (!window.confirm(tr('toasts.confirmImport', { file: file.name }))) return;
          state = normalizeState(parsed, true);
          state.onboardingCompleted = true;
          syncCalendarToStateMonth();
          saveState();
          populateCurrencyDropdowns();
          closeModalById('syncBackupModal');
          closeModalById('onboardingModal');
          renderAll();
          showToast(tr('toasts.jsonImported'));
        } catch (err) {
          showToast(tr('toasts.jsonInvalid'));
        }
      };
      reader.readAsText(file);
    });

    document.getElementById('btnGenerateRoom').addEventListener('click', () => {
      document.getElementById('syncRoomInput').value = Sync.generateRoomCode();
    });

    document.getElementById('cloudSyncForm').addEventListener('submit', (e) => {
      e.preventDefault();
      saveSyncFormInputs();
      updateSyncStatusUi();
      renderBackupReminder();
      showToast(tr('toasts.syncSaved'));
    });

    document.getElementById('btnPushCloud').addEventListener('click', () => executeCloudPush(false, true));
    document.getElementById('btnPullCloud').addEventListener('click', () => executeCloudPull(true));
    document.getElementById('btnConflictPull').addEventListener('click', () => executeCloudPull(false));
    document.getElementById('btnConflictForcePush').addEventListener('click', () => executeCloudPush(true, false));

    // 4-Digit App Lock (Local PIN) Setup & Keypad
    document.getElementById('pinSetupForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const inp = document.getElementById('pinSetupInput');
      const val = String(inp.value || '').trim();
      if (!/^\d{4}$/.test(val)) {
        showToast(tr('toasts.pinInvalidFormat'));
        inp.focus();
        return;
      }
      await Sync.setPin(val);
      inp.value = '';
      renderPinUi();
      showToast(tr('toasts.pinSet'));
    });

    document.getElementById('btnDisablePin').addEventListener('click', () => {
      Sync.clearPin();
      renderPinUi();
      showToast(tr('toasts.pinCleared'));
    });

    document.getElementById('btnLockNowFromModal').addEventListener('click', () => {
      closeModalById('syncBackupModal');
      openPinLock();
    });

    document.querySelectorAll('[data-pin-key]').forEach((btn) => {
      btn.addEventListener('click', () => handlePinKey(btn.dataset.pinKey));
    });

    // Quick Command Palette Events
    document.getElementById('cmdSearchInput').addEventListener('input', (e) => {
      cmdActiveIdx = 0;
      renderCmdPaletteList(e.target.value);
    });
    document.getElementById('cmdSearchInput').addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (cmdFilteredItems.length > 0) {
          cmdActiveIdx = (cmdActiveIdx + 1) % cmdFilteredItems.length;
          renderCmdPaletteList(e.target.value);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (cmdFilteredItems.length > 0) {
          cmdActiveIdx = (cmdActiveIdx - 1 + cmdFilteredItems.length) % cmdFilteredItems.length;
          renderCmdPaletteList(e.target.value);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeCmdAt(cmdActiveIdx);
      }
    });
    document.getElementById('cmdList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cmd-idx]');
      if (!btn) return;
      executeCmdAt(Number(btn.dataset.cmdIdx));
    });

    // Export, Print, Reset / Onboarding Choice Modal
    document.getElementById('btnExportCsv').addEventListener('click', () => {
      closeMoreMenu();
      exportCsv();
    });
    document.getElementById('btnPrint').addEventListener('click', () => {
      closeMoreMenu();
      window.print();
    });
    document.getElementById('btnResetDemo').addEventListener('click', () => {
      closeMoreMenu();
      openModalById('resetOptionsModal');
    });
    document.getElementById('btnConfirmReloadDemo').addEventListener('click', () => {
      if (!window.confirm(tr('toasts.confirmReset'))) return;
      const keep = {
        lang: state.lang,
        currency: state.currency,
        theme: state.theme,
        privacyMode: state.privacyMode,
        activePartner: state.activePartner,
      };
      state = normalizeState({ ...createDefaultState(), ...keep, onboardingCompleted: true }, true);
      syncCalendarToStateMonth();
      saveState();
      populateCurrencyDropdowns();
      closeModalById('resetOptionsModal');
      renderAll();
      showToast(tr('toasts.resetDone'));
    });
    document.getElementById('btnRerunOnboarding').addEventListener('click', () => {
      closeModalById('resetOptionsModal');
      openOnboarding(1, true);
    });

    // Monthly Snapshot Switcher + Copy from Last Month (with 5s Undo safety)
    document.getElementById('budgetMonthInput').addEventListener('change', (e) => {
      const nextYm = e.target.value || getCurrentYearMonth();
      state.month = nextYm;
      ensureActiveSnapshot();
      syncCalendarToStateMonth();
      saveState();
      renderAll();
    });

    document.getElementById('btnCopyLastMonth').addEventListener('click', () => {
      const prevYm = Analytics.getPrevMonthStr(state.month, 1);
      const prevSnap = state.monthlyBudgets && state.monthlyBudgets[prevYm];
      if (!prevSnap) {
        showToast(tr('toasts.noLastMonth', { prev: prevYm }));
        return;
      }
      const targetMonth = state.month;
      const previousCurrentSnap = state.monthlyBudgets[targetMonth]
        ? JSON.parse(JSON.stringify(state.monthlyBudgets[targetMonth]))
        : null;
      state.monthlyBudgets[targetMonth] = {
        incomeUsd: { ...prevSnap.incomeUsd },
        ratios: { ...prevSnap.ratios },
        expenses: (prevSnap.expenses || []).map((e) => ({ ...e, paid: false })),
      };
      saveState();
      renderAll();
      showToast(tr('toasts.copiedLastMonth', { prev: prevYm, curr: targetMonth }), {
        onUndo: () => {
          if (previousCurrentSnap) {
            state.monthlyBudgets[targetMonth] = previousCurrentSnap;
          } else {
            delete state.monthlyBudgets[targetMonth];
          }
          saveState();
          renderAll();
          showToast(tr('common.restored', { name: targetMonth }));
        },
      });
    });

    // Sync Bills & Debts into Budget Plan
    document.getElementById('btnSyncBillsDebts').addEventListener('click', () => {
      syncBillsAndDebtsIntoActiveMonth(true);
      renderAll();
    });

    // Partner Names & Paydays (lightweight live update on input, full re-render on change)
    document.getElementById('partner1Name').addEventListener('input', (e) => {
      state.partner1Name = e.target.value.trim() || null;
      renderActivePartnerUi();
    });
    document.getElementById('partner1Name').addEventListener('change', (e) => {
      state.partner1Name = e.target.value.trim() || null;
      saveState();
      populateDynamicSelects();
      renderAll();
    });
    document.getElementById('partner2Name').addEventListener('input', (e) => {
      state.partner2Name = e.target.value.trim() || null;
      renderActivePartnerUi();
    });
    document.getElementById('partner2Name').addEventListener('change', (e) => {
      state.partner2Name = e.target.value.trim() || null;
      saveState();
      populateDynamicSelects();
      renderAll();
    });
    document.getElementById('partner1Payday').addEventListener('change', (e) => {
      const clamped = Math.round(clampNum(e.target.value || 25, 1, 28));
      state.paydays.partner1 = clamped;
      e.target.value = clamped;
      saveState();
      renderCalendar();
    });
    document.getElementById('partner2Payday').addEventListener('change', (e) => {
      const clamped = Math.round(clampNum(e.target.value || 28, 1, 28));
      state.paydays.partner2 = clamped;
      e.target.value = clamped;
      saveState();
      renderCalendar();
    });

    // Active Month Snapshot Income Inputs
    [
      ['partner1Income', 'partner1'],
      ['partner2Income', 'partner2'],
      ['extraIncome', 'extra'],
    ].forEach(([elId, key]) => {
      document.getElementById(elId).addEventListener('input', (e) => {
        const snap = ensureActiveSnapshot();
        snap.incomeUsd[key] = Currency.toUsd(Math.max(0, Number(e.target.value) || 0), state.currency);
        saveState();
        const m = Analytics.computeMetrics(state);
        renderLiveAnalytics();
        syncRowPercentages(m);
      });
    });

    // 50/30/20 Presets & Sliders (Scoped to Active Month Snapshot!)
    document.querySelectorAll('.preset-btn[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const snap = ensureActiveSnapshot();
        const [p, s, tVal] = btn.dataset.preset.split('-').map(Number);
        snap.ratios = { primary: p, secondary: s, tertiary: tVal };
        saveState();
        renderLiveAnalytics();
      });
    });

    [
      ['sliderPrimary', 'inputPctPrimary', 'primary'],
      ['sliderSecondary', 'inputPctSecondary', 'secondary'],
      ['sliderTertiary', 'inputPctTertiary', 'tertiary'],
    ].forEach(([sId, iId, tier]) => {
      document.getElementById(sId).addEventListener('input', (e) => setPillarRatio(tier, e.target.value));
      document.getElementById(iId).addEventListener('input', (e) => setPillarRatio(tier, e.target.value));
    });

    // Trend Chart Range & Click Selection
    document.querySelectorAll('[data-trend-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.trendRange = Number(btn.dataset.trendRange) || 6;
        saveState();
        renderTrendChart();
      });
    });
    document.getElementById('trendChartWrap').addEventListener('click', (e) => {
      const grp = e.target.closest('[data-trend-ym]');
      if (!grp) return;
      selectedTrendMonth = grp.dataset.trendYm;
      renderTrendChart();
    });

    // Live Currency Converter
    document.getElementById('convAmount').addEventListener('input', (e) => {
      state.converter.amount = Math.max(0, Number(e.target.value) || 0);
      saveState();
      renderConverter();
    });
    document.getElementById('convFrom').addEventListener('change', (e) => {
      state.converter.from = e.target.value;
      saveState();
      renderConverter();
    });
    document.getElementById('convTo').addEventListener('change', (e) => {
      state.converter.to = e.target.value;
      saveState();
      renderConverter();
    });
    document.getElementById('btnSwapConv').addEventListener('click', () => {
      [state.converter.from, state.converter.to] = [state.converter.to, state.converter.from];
      document.getElementById('convFrom').value = state.converter.from;
      document.getElementById('convTo').value = state.converter.to;
      saveState();
      renderConverter();
    });
    document.getElementById('quickRatesChips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-quick-to]');
      if (!chip) return;
      state.converter.from = state.currency;
      state.converter.to = chip.dataset.quickTo;
      document.getElementById('convFrom').value = state.converter.from;
      document.getElementById('convTo').value = state.converter.to;
      saveState();
      renderConverter();
    });

    // Budget Table Filters & Inline Edit
    document.querySelectorAll('.filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        uiFilters.tier = tab.dataset.tierFilter;
        document.querySelectorAll('.filter-tab').forEach((el) => el.classList.toggle('active', el === tab));
        renderExpenseTable(Analytics.computeMetrics(state));
      });
    });
    document.querySelectorAll('.mini-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        uiFilters.paid = pill.dataset.paidFilter;
        document.querySelectorAll('.mini-pill').forEach((el) => el.classList.toggle('active', el === pill));
        renderExpenseTable(Analytics.computeMetrics(state));
      });
    });
    document.getElementById('expenseSearch').addEventListener('input', (e) => {
      uiFilters.search = e.target.value;
      renderExpenseTable(Analytics.computeMetrics(state));
    });

    const tbody = document.getElementById('expenseTableBody');
    tbody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const snap = ensureActiveSnapshot();
      const idx = snap.expenses.findIndex((x) => x.id === btn.closest('tr[data-id]')?.dataset.id);
      if (idx === -1) return;

      if (btn.dataset.action === 'toggle-paid') {
        snap.expenses[idx].paid = !snap.expenses[idx].paid;
        saveState();
        renderAll();
      } else if (btn.dataset.action === 'delete-item') {
        const removed = snap.expenses[idx];
        const name = getItemTitle(removed);
        const monthKey = state.month;
        snap.expenses.splice(idx, 1);
        saveState();
        renderAll();
        showToast(tr('toasts.itemDeleted', { name }), {
          onUndo: () => {
            const targetSnap = state.monthlyBudgets[monthKey];
            if (!targetSnap) return;
            targetSnap.expenses.splice(Math.min(idx, targetSnap.expenses.length), 0, removed);
            saveState();
            renderAll();
            showToast(tr('common.restored', { name }));
          },
        });
      }
    });

    tbody.addEventListener('change', (e) => {
      const sel = e.target.closest('[data-action="change-payer"]');
      if (!sel) return;
      const snap = ensureActiveSnapshot();
      const item = snap.expenses.find((x) => x.id === sel.closest('tr[data-id]')?.dataset.id);
      if (item) {
        item.payer = sel.value;
        saveState();
      }
    });

    tbody.addEventListener('input', (e) => {
      const action = e.target.dataset.action;
      if (action !== 'edit-amount' && action !== 'edit-pct') return;
      const trEl = e.target.closest('tr[data-id]');
      const snap = ensureActiveSnapshot();
      const item = snap.expenses.find((x) => x.id === trEl?.dataset.id);
      if (!item) return;

      const mBefore = Analytics.computeMetrics(state);
      if (action === 'edit-amount') {
        item.amountUsd = Currency.toUsd(Math.max(0, Number(e.target.value) || 0), state.currency);
        const pctEl = trEl.querySelector('[data-action="edit-pct"]');
        if (pctEl && mBefore.totalIncomeUsd > 0) pctEl.value = ((item.amountUsd / mBefore.totalIncomeUsd) * 100).toFixed(1);
      } else {
        item.amountUsd = mBefore.totalIncomeUsd * (Math.max(0, Number(e.target.value) || 0) / 100);
        const amtEl = trEl.querySelector('[data-action="edit-amount"]');
        if (amtEl) amtEl.value = Currency.roundForInput(Currency.fromUsd(item.amountUsd, state.currency), state.currency);
      }
      saveState();
      const mAfter = Analytics.computeMetrics(state);
      renderLiveAnalytics();
      // Live-update over-budget highlight on all rows sharing this category
      const sameCatCount = mAfter.expenses.filter((x) => x.category === item.category).length;
      const catActual = mAfter.actualByCategory[item.category] || 0;
      const catBudget = (mAfter.plannedByCategory && mAfter.plannedByCategory[item.category]) || item.amountUsd;
      document.querySelectorAll('#expenseTableBody tr[data-id]').forEach((row) => {
        const rowItem = mAfter.expenses.find((x) => x.id === row.dataset.id);
        if (!rowItem || rowItem.category !== item.category) return;
        const actualStrong = row.querySelector('.td-actual strong');
        if (actualStrong) {
          const limit = sameCatCount > 1 ? catBudget : rowItem.amountUsd;
          actualStrong.classList.toggle('text-danger', catActual > limit + 0.01);
        }
      });
    });

    // Transaction Ledger Actions (Approve, Edit, Delete, Comments)
    document.getElementById('txSearch').addEventListener('input', (e) => {
      txFilters.search = e.target.value;
      renderTransactionsTab(Analytics.computeMetrics(state));
    });
    document.getElementById('txMethodFilter').addEventListener('change', (e) => {
      txFilters.method = e.target.value;
      renderTransactionsTab(Analytics.computeMetrics(state));
    });
    document.getElementById('txPayerFilter').addEventListener('change', (e) => {
      txFilters.payer = e.target.value;
      renderTransactionsTab(Analytics.computeMetrics(state));
    });

    document.getElementById('txLedgerList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tx-action]');
      if (!btn) return;
      const txId = btn.closest('[data-tx-id]')?.dataset.txId;
      const idx = state.transactions.findIndex((tItem) => tItem.id === txId);
      if (idx === -1) return;

      if (btn.dataset.txAction === 'approve') {
        state.transactions[idx].approvalStatus = 'approved';
        saveState();
        renderAll();
        showToast(tr('toasts.approvalUpdated'));
      } else if (btn.dataset.txAction === 'edit') {
        openTxModal(txId);
      } else if (btn.dataset.txAction === 'delete') {
        const removed = state.transactions[idx];
        const name = removed.title;
        state.transactions.splice(idx, 1);
        saveState();
        renderAll();
        showToast(tr('toasts.txDeleted'), {
          onUndo: () => {
            state.transactions.splice(Math.min(idx, state.transactions.length), 0, removed);
            saveState();
            renderAll();
            showToast(tr('common.restored', { name }));
          },
        });
      }
    });

    document.getElementById('txLedgerList').addEventListener('submit', (e) => {
      const form = e.target.closest('[data-tx-comment-form]');
      if (!form) return;
      e.preventDefault();
      const input = form.querySelector('.tx-comment-input');
      const text = input.value.trim();
      if (!text) return;
      const tx = state.transactions.find((x) => x.id === form.dataset.txCommentForm);
      if (!tx) return;
      tx.comments = tx.comments || [];
      tx.comments.push({ id: `c_${Date.now()}`, author: state.activePartner || 'partner1', text });
      saveState();
      renderTransactionsTab(Analytics.computeMetrics(state));
    });

    // Recurring Bills Actions (Pay & Log, Edit, Delete)
    document.getElementById('recurringBillsGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-bill-action]');
      if (!btn) return;
      const billId = btn.closest('[data-bill-id]')?.dataset.billId;
      const idx = state.recurringBills.findIndex((b) => b.id === billId);
      if (idx === -1) return;
      const bill = state.recurringBills[idx];

      if (btn.dataset.billAction === 'toggle-pay') {
        bill.paidMonths = bill.paidMonths && typeof bill.paidMonths === 'object' ? bill.paidMonths : {};
        bill.paidTxIds = bill.paidTxIds && typeof bill.paidTxIds === 'object' ? bill.paidTxIds : {};
        const targetMonth = state.month;
        const wasPaid = Analytics.isBillPaidInMonth(bill, targetMonth);

        if (wasPaid) {
          delete bill.paidMonths[targetMonth];
          const remainingMonths = Object.keys(bill.paidMonths).filter((k) => bill.paidMonths[k]).sort();
          bill.lastPaidMonth = remainingMonths.length > 0 ? remainingMonths[remainingMonths.length - 1] : '';

          // Remove the auto-logged bill transaction so re-paying never creates duplicate expenses
          const linkedTxId = bill.paidTxIds[targetMonth];
          let removedTx = null;
          let removedTxIdx = -1;
          if (linkedTxId) {
            removedTxIdx = state.transactions.findIndex((tItem) => tItem.id === linkedTxId);
            if (removedTxIdx !== -1) {
              removedTx = state.transactions.splice(removedTxIdx, 1)[0];
            }
            delete bill.paidTxIds[targetMonth];
          }

          if (bill.syncToBudget) syncBillsAndDebtsIntoActiveMonth(false, true);
          saveState();
          renderAll();
          showToast(tr('toasts.billUnpaid', { name: bill.name }), {
            onUndo: () => {
              bill.paidMonths[targetMonth] = true;
              const allMonths = Object.keys(bill.paidMonths).filter((k) => bill.paidMonths[k]).sort();
              bill.lastPaidMonth = allMonths[allMonths.length - 1] || targetMonth;
              if (removedTx) {
                state.transactions.splice(Math.min(removedTxIdx, state.transactions.length), 0, removedTx);
                bill.paidTxIds[targetMonth] = removedTx.id;
              }
              if (bill.syncToBudget) syncBillsAndDebtsIntoActiveMonth(false, true);
              saveState();
              renderAll();
              showToast(tr('common.restored', { name: bill.name }));
            },
          });
        } else {
          bill.paidMonths[targetMonth] = true;
          const allMonths = Object.keys(bill.paidMonths).filter((k) => bill.paidMonths[k]).sort();
          bill.lastPaidMonth = allMonths[allMonths.length - 1] || targetMonth;
          const rateNow = Currency.getRate('USD', state.currency);
          const origAmt = Currency.roundForInput(Currency.fromUsd(bill.amountUsd, state.currency), state.currency);
          const newTxId = `tx_bill_${Date.now()}`;
          bill.paidTxIds[targetMonth] = newTxId;
          state.transactions.unshift({
            id: newTxId,
            dateTime: getDateTimeForActiveMonth(bill.dueDay),
            title: bill.name,
            category: bill.category,
            tier: bill.tier,
            amountUsd: roundUsd(bill.amountUsd),
            originalAmount: origAmt,
            originalCurrency: state.currency,
            fxRateAtTime: Math.max(1e-6, rateNow),
            method: 'transfer',
            payer: bill.payer,
            notes: tr('recurring.dueDay', { day: bill.dueDay }),
            approvalStatus: 'approved',
            comments: [],
          });
          if (bill.syncToBudget) syncBillsAndDebtsIntoActiveMonth(false, true);
          saveState();
          renderAll();
          showToast(tr('toasts.billPaid', { name: bill.name }));
        }
      } else if (btn.dataset.billAction === 'edit') {
        openBillModal(billId);
      } else if (btn.dataset.billAction === 'delete') {
        const removed = state.recurringBills[idx];
        const name = removed.name;
        state.recurringBills.splice(idx, 1);
        syncBillsAndDebtsIntoActiveMonth(false, true);
        saveState();
        renderAll();
        showToast(tr('toasts.billDeleted', { name }), {
          onUndo: () => {
            state.recurringBills.splice(Math.min(idx, state.recurringBills.length), 0, removed);
            syncBillsAndDebtsIntoActiveMonth(false, true);
            saveState();
            renderAll();
            showToast(tr('common.restored', { name }));
          },
        });
      }
    });

    // Calendar Controls
    document.getElementById('btnCalPrev').addEventListener('click', () => {
      calMonthIdx -= 1;
      if (calMonthIdx < 0) {
        calMonthIdx = 11;
        calYear -= 1;
      }
      calSelectedDate = Analytics.dateKey(calYear, calMonthIdx, 1);
      renderCalendar();
    });
    document.getElementById('btnCalNext').addEventListener('click', () => {
      calMonthIdx += 1;
      if (calMonthIdx > 11) {
        calMonthIdx = 0;
        calYear += 1;
      }
      calSelectedDate = Analytics.dateKey(calYear, calMonthIdx, 1);
      renderCalendar();
    });
    document.getElementById('btnCalToday').addEventListener('click', () => {
      const now = new Date();
      calYear = now.getFullYear();
      calMonthIdx = now.getMonth();
      calSelectedDate = Analytics.dateKey(calYear, calMonthIdx, now.getDate());
      renderCalendar();
    });
    document.getElementById('btnExportIcs').addEventListener('click', () => {
      const calYm = `${calYear}-${String(calMonthIdx + 1).padStart(2, '0')}`;
      Sync.downloadIcsCalendar(state, makeAnalyticsHelpers(), calYm);
      showToast(tr('toasts.icsExported'));
    });
    document.getElementById('calGrid').addEventListener('click', (e) => {
      const cell = e.target.closest('[data-cal-date]');
      if (!cell) return;
      calSelectedDate = cell.dataset.calDate;
      renderCalendar();
    });

    // Savings Goals Actions (Contribute, Edit, Delete)
    document.getElementById('savingsGoalsGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-goal-action]');
      if (!btn) return;
      const goalId = btn.closest('[data-goal-id]')?.dataset.goalId;
      const idx = state.savingsGoals.findIndex((g) => g.id === goalId);
      if (idx === -1) return;
      const goal = state.savingsGoals[idx];

      if (btn.dataset.goalAction === 'contribute') {
        openContributeGoalModal(goalId);
      } else if (btn.dataset.goalAction === 'edit') {
        openGoalModal(goalId);
      } else if (btn.dataset.goalAction === 'delete') {
        const removed = state.savingsGoals[idx];
        const name = removed.name;
        state.savingsGoals.splice(idx, 1);
        saveState();
        renderAll();
        showToast(tr('toasts.goalDeleted', { name }), {
          onUndo: () => {
            state.savingsGoals.splice(Math.min(idx, state.savingsGoals.length), 0, removed);
            saveState();
            renderAll();
            showToast(tr('common.restored', { name }));
          },
        });
      }
    });

    // Contribute Savings Modal Quick Chips & Submit
    const applyContribChip = (chipId) => {
      const goal = (state.savingsGoals || []).find((g) => g.id === contributingGoalId);
      if (!goal) return;
      const remUsd = Math.max(0, roundUsd((Number(goal.targetUsd) || 0) - (Number(goal.savedUsd) || 0)));
      let targetUsd = Number(goal.monthlyContributionUsd) || 100;
      if (chipId === 'btnChip25') targetUsd = remUsd > 0 ? roundUsd(remUsd * 0.25) : targetUsd;
      else if (chipId === 'btnChipComplete') targetUsd = remUsd > 0 ? remUsd : targetUsd;
      document.getElementById('contribAmountInput').value = Currency.roundForInput(
        Currency.fromUsd(Math.max(0.01, targetUsd), state.currency),
        state.currency
      );
      ['btnChipMonthly', 'btnChip25', 'btnChipComplete'].forEach((id) => {
        document.getElementById(id)?.classList.toggle('active', id === chipId);
      });
    };
    ['btnChipMonthly', 'btnChip25', 'btnChipComplete'].forEach((chipId) => {
      document.getElementById(chipId).addEventListener('click', () => applyContribChip(chipId));
    });

    document.getElementById('addContributeForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (inFlight.submit) return;
      const goal = (state.savingsGoals || []).find((g) => g.id === contributingGoalId);
      if (!goal) return;
      const num = clampNum(document.getElementById('contribAmountInput').value, 0, 1e12);
      if (num <= 0) return;

      inFlight.submit = true;
      try {
        const rateNow = Math.max(1e-6, Currency.getRate('USD', state.currency));
        const addUsd = roundUsd(safeDiv(num, rateNow, 0));
        goal.savedUsd = roundUsd((Number(goal.savedUsd) || 0) + addUsd);
        state.transactions.unshift({
          id: `tx_goal_${Date.now()}`,
          dateTime: getDateTimeForActiveMonth(goal.contributionDay || 5),
          title: goal.name,
          category: goal.type === 'travel' ? 'travel' : 'savings',
          tier: 'tertiary',
          amountUsd: addUsd,
          originalAmount: num,
          originalCurrency: state.currency,
          fxRateAtTime: rateNow,
          method: 'transfer',
          payer: 'joint',
          notes: tr(`goals.types.${goal.type || 'personal'}`),
          approvalStatus: 'approved',
          comments: [],
        });
        contributingGoalId = null;
        saveState();
        closeModalById('contributeGoalModal');
        renderAll();
        showToast(tr('toasts.goalContributed', { amount: fmt(addUsd), name: goal.name }));
      } finally {
        setTimeout(() => {
          inFlight.submit = false;
        }, 250);
      }
    });

    // Debt Strategy & Debt Card Actions (Pay, Edit, Delete)
    document.querySelectorAll('.strategy-box').forEach((box) => {
      box.addEventListener('click', () => {
        state.debtStrategy = box.dataset.strategy;
        saveState();
        renderGoalsAndDebtTab();
      });
    });

    document.getElementById('debtExtraInput').addEventListener('input', (e) => {
      state.debtExtraMonthlyUsd = Currency.toUsd(Math.max(0, Number(e.target.value) || 0), state.currency);
      saveState();
      renderGoalsAndDebtTab();
      renderSmartInsights(Analytics.computeMetrics(state));
    });

    document.getElementById('debtsListGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-debt-action]');
      if (!btn) return;
      const debtId = btn.closest('[data-debt-id]')?.dataset.debtId;
      const idx = state.debts.findIndex((d) => d.id === debtId);
      if (idx === -1) return;
      const debt = state.debts[idx];

      if (btn.dataset.debtAction === 'pay') {
        const payUsd = roundUsd(Math.min(Number(debt.balanceUsd) || 0, Number(debt.monthlyInstallmentUsd) || 0));
        if (payUsd <= 0) return;
        debt.balanceUsd = roundUsd(Math.max(0, (Number(debt.balanceUsd) || 0) - payUsd));
        const rateNow = Math.max(1e-6, Currency.getRate('USD', state.currency));
        state.transactions.unshift({
          id: `tx_debt_${Date.now()}`,
          dateTime: getDateTimeForActiveMonth(debt.dueDay || 15),
          title: debt.name,
          category: 'other',
          tier: 'primary',
          amountUsd: payUsd,
          originalAmount: Currency.roundForInput(payUsd * rateNow, state.currency),
          originalCurrency: state.currency,
          fxRateAtTime: rateNow,
          method: 'transfer',
          payer: 'joint',
          notes: tr('debt.installmentLabel'),
          approvalStatus: 'approved',
          comments: [],
        });
        if (debt.syncToBudget && debt.balanceUsd <= 0.01) {
          syncBillsAndDebtsIntoActiveMonth(false, true);
        }
        saveState();
        renderAll();
        showToast(tr('toasts.debtPaid', { name: debt.name }));
      } else if (btn.dataset.debtAction === 'edit') {
        openDebtModal(debtId);
      } else if (btn.dataset.debtAction === 'delete') {
        const removed = state.debts[idx];
        const name = removed.name;
        state.debts.splice(idx, 1);
        syncBillsAndDebtsIntoActiveMonth(false, true);
        saveState();
        renderAll();
        showToast(tr('toasts.debtDeleted', { name }), {
          onUndo: () => {
            state.debts.splice(Math.min(idx, state.debts.length), 0, removed);
            syncBillsAndDebtsIntoActiveMonth(false, true);
            saveState();
            renderAll();
            showToast(tr('common.restored', { name }));
          },
        });
      }
    });

    // Fair Split Mode Toggle & Settle Transfer
    document.querySelectorAll('[data-split-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.fairSplitMode = btn.dataset.splitMode;
        saveState();
        renderFairSplit(Analytics.computeMetrics(state));
      });
    });

    document.getElementById('fairSplitSettlement').addEventListener('click', (e) => {
      const btn = e.target.closest('#btnSettleFairSplit');
      if (!btn) return;
      const from = btn.dataset.from;
      const to = btn.dataset.to;
      const usd = Number(btn.dataset.usd) || 0;
      if (usd <= 0.01) return;
      const rateNow = Math.max(1e-6, Currency.getRate('USD', state.currency));
      state.transactions.unshift({
        id: `tx_settle_${Date.now()}`,
        dateTime: getDateTimeForActiveMonth(new Date().getDate()),
        title: tr('fairSplit.settlementTitle', { from: getPartnerLabel(from), to: getPartnerLabel(to) }),
        category: 'other',
        tier: 'primary',
        amountUsd: roundUsd(usd),
        originalAmount: Currency.roundForInput(usd * rateNow, state.currency),
        originalCurrency: state.currency,
        fxRateAtTime: rateNow,
        method: 'transfer',
        payer: from,
        isSettlement: true,
        settlementFrom: from,
        settlementTo: to,
        notes: tr('fairSplit.title'),
        approvalStatus: 'approved',
        comments: [],
      });
      saveState();
      renderAll();
      showToast(tr('toasts.fairSplitSettled'));
    });

    // Couple Hub: Threshold, Approvals, Commitments, Monthly Review
    document.getElementById('approvalThresholdInput').addEventListener('input', (e) => {
      state.approvalThresholdUsd = Currency.toUsd(Math.max(0, Number(e.target.value) || 0), state.currency);
      saveState();
    });

    document.getElementById('approvalsList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-appr-action]');
      if (!btn) return;
      const act = btn.dataset.apprAction;
      if (act === 'approve-tx') {
        const tx = state.transactions.find((x) => x.id === btn.closest('[data-flagged-tx]')?.dataset.flaggedTx);
        if (tx) {
          tx.approvalStatus = 'approved';
          saveState();
          renderAll();
          showToast(tr('toasts.approvalUpdated'));
        }
        return;
      }
      const idx = state.approvals.findIndex((a) => a.id === btn.closest('[data-appr-id]')?.dataset.apprId);
      if (idx === -1) return;
      if (act === 'approve') {
        state.approvals[idx].status = 'approved';
        saveState();
        renderAll();
        showToast(tr('toasts.approvalUpdated'));
      } else if (act === 'decline') {
        state.approvals[idx].status = 'declined';
        saveState();
        renderAll();
        showToast(tr('toasts.approvalUpdated'));
      } else if (act === 'delete') {
        const removed = state.approvals[idx];
        const name = removed.title;
        state.approvals.splice(idx, 1);
        saveState();
        renderAll();
        showToast(tr('toasts.approvalDeleted', { name }), {
          onUndo: () => {
            state.approvals.splice(Math.min(idx, state.approvals.length), 0, removed);
            saveState();
            renderAll();
            showToast(tr('common.restored', { name }));
          },
        });
      }
    });

    document.getElementById('commitmentForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('newCommitmentInput');
      const text = inp.value.trim();
      if (!text) return;
      state.commitments.unshift({ id: `com_${Date.now()}`, text });
      inp.value = '';
      saveState();
      renderCoupleTab(Analytics.computeMetrics(state));
    });

    document.getElementById('commitmentsList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-com-action="delete"]');
      if (!btn) return;
      const id = btn.closest('[data-com-id]')?.dataset.comId;
      const idx = state.commitments.findIndex((c) => c.id === id);
      if (idx === -1) return;
      const removed = state.commitments[idx];
      state.commitments.splice(idx, 1);
      saveState();
      renderCoupleTab(Analytics.computeMetrics(state));
      showToast(tr('toasts.commitmentDeleted'), {
        onUndo: () => {
          state.commitments.splice(Math.min(idx, state.commitments.length), 0, removed);
          saveState();
          renderCoupleTab(Analytics.computeMetrics(state));
          showToast(tr('common.restored', { name: removed.text.slice(0, 32) }));
        },
      });
    });

    document.getElementById('btnSaveReview').addEventListener('click', () => {
      state.reviews = state.reviews || {};
      state.reviews[state.month] = document.getElementById('monthlyReviewTextarea').value;
      saveState();
      showToast(tr('toasts.reviewSaved'));
    });

    // Global Modal Triggers & Closers
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModalById(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop && backdrop.id !== 'onboardingModal') backdrop.classList.add('hidden');
      });
    });
    document.addEventListener('keydown', (e) => {
      const pinOverlay = document.getElementById('pinLockOverlay');
      if (pinOverlay && !pinOverlay.classList.contains('hidden')) {
        if ((e.ctrlKey || e.metaKey) && ['p', 'k', 's'].includes(e.key.toLowerCase())) {
          e.preventDefault();
          return;
        }
        if (/^\d$/.test(e.key)) {
          e.preventDefault();
          handlePinKey(e.key);
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          handlePinKey('back');
        } else if (e.key === 'Escape') {
          e.preventDefault();
          handlePinKey('clear');
        }
        return;
      }

      const conflictModal = document.getElementById('syncConflictModal');
      const cmdModal = document.getElementById('cmdPaletteModal');
      const onbModal = document.getElementById('onboardingModal');
      const syncModal = document.getElementById('syncBackupModal');
      const isConflictOpen = conflictModal && !conflictModal.classList.contains('hidden');
      const isCmdOpen = cmdModal && !cmdModal.classList.contains('hidden');
      const isOnbOpen = onbModal && !onbModal.classList.contains('hidden');
      const isSyncOpen = syncModal && !syncModal.classList.contains('hidden');

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOnbOpen || isConflictOpen) return;
        if (isCmdOpen) closeCmdPalette();
        else openCmdPalette();
        return;
      }

      if (e.key === 'Escape') {
        if (isConflictOpen) {
          closeModalById('syncConflictModal');
        } else if (isCmdOpen) {
          closeCmdPalette();
        } else if (isSyncOpen) {
          closeModalById('syncBackupModal');
        } else if (isOnbOpen) {
          skipOnboarding();
        } else {
          closeAllModals();
        }
      } else if (e.key === 'Enter' && isOnbOpen && !isSyncOpen && !isCmdOpen && !isConflictOpen) {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag !== 'button' && tag !== 'textarea' && tag !== 'select') {
          e.preventDefault();
          if (onbDraft.step < 4) {
            onbDraft.step += 1;
            renderOnboardingStep();
          } else {
            finishOnboarding();
          }
        }
      }
    });

    document.getElementById('btnOpenAddModal').addEventListener('click', () => {
      document.getElementById('addExpenseForm').reset();
      setModalMode('nominal');
      openModalById('addExpenseModal');
      setTimeout(() => document.getElementById('newExpenseName').focus(), 40);
    });
    document.getElementById('btnOpenTxModal').addEventListener('click', () => openTxModal(null));
    document.getElementById('btnQuickLogFromPva').addEventListener('click', () => openTxModal(null));
    document.getElementById('btnOpenBillModal').addEventListener('click', () => openBillModal(null));
    document.getElementById('btnOpenGoalModal').addEventListener('click', () => openGoalModal(null));
    document.getElementById('btnOpenDebtModal').addEventListener('click', () => openDebtModal(null));
    document.getElementById('btnOpenApprovalModal').addEventListener('click', () => {
      document.getElementById('addApprovalForm').reset();
      document.getElementById('approvalProposerInput').value = state.activePartner || 'partner1';
      openModalById('addApprovalModal');
      setTimeout(() => document.getElementById('approvalItemInput').focus(), 40);
    });

    document.getElementById('txCurrencyInput').addEventListener('change', updateTxFxHint);

    // Modal 1 Submit: Add Budget Item
    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => setModalMode(btn.dataset.inputMode));
    });
    document.getElementById('newExpenseAmount').addEventListener('input', () => updateModalPreview(Analytics.computeMetrics(state)));
    document.getElementById('newExpensePercent').addEventListener('input', () => updateModalPreview(Analytics.computeMetrics(state)));

    document.getElementById('addExpenseForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('newExpenseName').value.trim();
      if (!name) return;
      const snap = ensureActiveSnapshot();
      const m = Analytics.computeMetrics(state);
      const amountUsd =
        modalInputMode === 'percent'
          ? m.totalIncomeUsd * (Math.max(0, Number(document.getElementById('newExpensePercent').value) || 0) / 100)
          : Currency.toUsd(Math.max(0, Number(document.getElementById('newExpenseAmount').value) || 0), state.currency);

      snap.expenses.unshift({
        id: `exp_${Date.now()}`,
        defaultKey: null,
        customName: name,
        tier: document.getElementById('newExpenseTier').value,
        category: document.getElementById('newExpenseCategory').value,
        amountUsd,
        payer: document.getElementById('newExpensePayer').value,
        paid: false,
      });
      saveState();
      closeModalById('addExpenseModal');
      renderAll();
      showToast(tr('toasts.itemAdded', { name }));
    });

    // Modal 2 Submit: Record or Edit Transaction (With Historical FX Lock & Double-Submit Guard)
    document.getElementById('addTxForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (inFlight.submit) return;
      const title = document.getElementById('txTitleInput').value.trim();
      if (!title) return;
      const origCurrency = document.getElementById('txCurrencyInput').value || state.currency;
      const origAmount = clampNum(document.getElementById('txAmountInput').value, 0, 1e12);
      if (origAmount <= 0) return;

      inFlight.submit = true;
      const btnSave = document.getElementById('btnSaveTx');
      if (btnSave) btnSave.disabled = true;

      try {
        const existingTx = editing.tx ? state.transactions.find((x) => x.id === editing.tx) : null;

        // Preserve locked FX rate if editing in same originalCurrency, else lock live rate
        const fxRateAtTime =
          existingTx && existingTx.originalCurrency === origCurrency && Number(existingTx.fxRateAtTime) > 0
            ? Math.max(1e-6, safeNum(existingTx.fxRateAtTime, 1))
            : Math.max(1e-6, Currency.getRate('USD', origCurrency));
        const amountUsd = roundUsd(safeDiv(origAmount, fxRateAtTime, 0));

        if (existingTx) {
          const prevAmountUsd = Number(existingTx.amountUsd) || 0;
          existingTx.title = title;
          existingTx.dateTime = document.getElementById('txDateTimeInput').value || existingTx.dateTime;
          existingTx.category = document.getElementById('txCategoryInput').value;
          existingTx.tier = document.getElementById('txTierInput').value;
          existingTx.method = document.getElementById('txMethodInput').value;
          existingTx.payer = document.getElementById('txPayerInput').value;
          existingTx.notes = document.getElementById('txNotesInput').value.trim();
          existingTx.originalAmount = origAmount;
          existingTx.originalCurrency = origCurrency;
          existingTx.fxRateAtTime = fxRateAtTime;
          existingTx.amountUsd = amountUsd;
          if (existingTx.isSettlement) {
            if (existingTx.payer === 'partner1' || existingTx.payer === 'partner2') {
              existingTx.settlementFrom = existingTx.payer;
              existingTx.settlementTo = existingTx.payer === 'partner1' ? 'partner2' : 'partner1';
            }
          } else {
            const exceedsThreshold = state.approvalThresholdUsd > 0 && amountUsd >= state.approvalThresholdUsd;
            if (existingTx.approvalStatus !== 'approved') {
              existingTx.approvalStatus = exceedsThreshold ? 'pending' : 'standard';
            } else if (exceedsThreshold && amountUsd > prevAmountUsd + 0.01) {
              existingTx.approvalStatus = 'pending';
            }
          }
          showToast(tr('toasts.txUpdated', { name: title }));
        } else {
          const needsApproval = state.approvalThresholdUsd > 0 && amountUsd >= state.approvalThresholdUsd;
          state.transactions.unshift({
            id: `tx_${Date.now()}`,
            dateTime: document.getElementById('txDateTimeInput').value || getDateTimeForActiveMonth(),
            title,
            category: document.getElementById('txCategoryInput').value,
            tier: document.getElementById('txTierInput').value,
            amountUsd,
            originalAmount: origAmount,
            originalCurrency: origCurrency,
            fxRateAtTime,
            method: document.getElementById('txMethodInput').value,
            payer: document.getElementById('txPayerInput').value,
            notes: document.getElementById('txNotesInput').value.trim(),
            approvalStatus: needsApproval ? 'pending' : 'standard',
            comments: [],
          });
          showToast(tr('toasts.txAdded', { name: title }));
        }

        editing.tx = null;
        saveState();
        closeModalById('addTxModal');
        renderAll();
      } finally {
        setTimeout(() => {
          inFlight.submit = false;
          if (btnSave) btnSave.disabled = false;
        }, 250);
      }
    });

    // Modal 3 Submit: Add or Edit Recurring Bill (With Auto-Sync)
    document.getElementById('addBillForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('billNameInput').value.trim();
      if (!name) return;
      const data = {
        name,
        category: document.getElementById('billCategoryInput').value,
        tier: document.getElementById('billTierInput').value,
        amountUsd: Currency.toUsd(Math.max(0, Number(document.getElementById('billAmountInput').value) || 0), state.currency),
        dueDay: Math.max(1, Math.min(28, Number(document.getElementById('billDueDayInput').value) || 1)),
        freq: document.getElementById('billFreqInput').value,
        payer: document.getElementById('billPayerInput').value,
        syncToBudget: document.getElementById('billSyncBudgetInput').checked,
      };

      if (editing.bill) {
        const b = state.recurringBills.find((x) => x.id === editing.bill);
        if (b) Object.assign(b, data);
        showToast(tr('toasts.billUpdated', { name }));
      } else {
        state.recurringBills.push({
          id: `bill_${Date.now()}`,
          ...data,
          startMonth: state.month,
          lastPaidMonth: '',
          paidMonths: {},
          paidTxIds: {},
        });
        showToast(tr('toasts.billAdded', { name }));
      }

      editing.bill = null;
      syncBillsAndDebtsIntoActiveMonth(false, true);
      saveState();
      closeModalById('addBillModal');
      renderAll();
    });

    // Modal 4 Submit: Add or Edit Savings Goal
    document.getElementById('addGoalForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('goalNameInput').value.trim();
      if (!name) return;
      const data = {
        name,
        type: document.getElementById('goalTypeInput').value,
        targetUsd: roundUsd(Currency.toUsd(Math.max(0.01, Number(document.getElementById('goalTargetInput').value) || 1), state.currency)),
        savedUsd: roundUsd(Currency.toUsd(Math.max(0, Number(document.getElementById('goalSavedInput').value) || 0), state.currency)),
        monthlyContributionUsd: roundUsd(Currency.toUsd(Math.max(0, Number(document.getElementById('goalMonthlyInput').value) || 0), state.currency)),
        deadline: document.getElementById('goalDeadlineInput').value,
      };

      if (editing.goal) {
        const g = state.savingsGoals.find((x) => x.id === editing.goal);
        if (g) Object.assign(g, data);
        showToast(tr('toasts.goalUpdated', { name }));
      } else {
        state.savingsGoals.push({ id: `goal_${Date.now()}`, ...data, contributionDay: 5 });
        showToast(tr('toasts.goalAdded', { name }));
      }

      editing.goal = null;
      saveState();
      closeModalById('addGoalModal');
      renderAll();
    });

    // Modal 5 Submit: Add or Edit Debt / Loan (With Auto-Sync)
    document.getElementById('addDebtForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('debtNameInput').value.trim();
      if (!name) return;
      const origUsd = roundUsd(Currency.toUsd(Math.max(0.01, Number(document.getElementById('debtOriginalInput').value) || 1), state.currency));
      const balUsd = roundUsd(Currency.toUsd(Math.max(0, Number(document.getElementById('debtBalanceInput').value) || 0), state.currency));
      const data = {
        name,
        originalUsd: Math.max(origUsd, balUsd),
        balanceUsd: balUsd,
        monthlyInstallmentUsd: roundUsd(Currency.toUsd(Math.max(0.01, Number(document.getElementById('debtInstallmentInput').value) || 1), state.currency)),
        apr: clampNum(document.getElementById('debtAprInput').value, 0, 100),
        dueDay: Math.max(1, Math.min(28, Number(document.getElementById('debtDueDayInput').value) || 15)),
        syncToBudget: document.getElementById('debtSyncBudgetInput').checked,
      };

      if (editing.debt) {
        const d = state.debts.find((x) => x.id === editing.debt);
        if (d) Object.assign(d, data);
        showToast(tr('toasts.debtUpdated', { name }));
      } else {
        state.debts.push({ id: `debt_${Date.now()}`, ...data });
        showToast(tr('toasts.debtAdded', { name }));
      }

      editing.debt = null;
      syncBillsAndDebtsIntoActiveMonth(false, true);
      saveState();
      closeModalById('addDebtModal');
      renderAll();
    });

    // Modal 6 Submit: Add Partner Approval Request
    document.getElementById('addApprovalForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('approvalItemInput').value.trim();
      if (!title) return;
      state.approvals.unshift({
        id: `appr_${Date.now()}`,
        title,
        amountUsd: roundUsd(Currency.toUsd(Math.max(0.01, Number(document.getElementById('approvalAmountInput').value) || 1), state.currency)),
        tier: document.getElementById('approvalTierInput').value,
        proposer: document.getElementById('approvalProposerInput').value,
        reason: document.getElementById('approvalReasonInput').value.trim(),
        status: 'pending',
        createdAt: getLocalDateStamp(),
      });
      saveState();
      closeModalById('addApprovalModal');
      renderAll();
      showToast(tr('toasts.approvalCreated', { name: title }));
    });
  }

  function syncRowPercentages(m) {
    document.querySelectorAll('#expenseTableBody tr[data-id]').forEach((row) => {
      const item = m.expenses.find((x) => x.id === row.dataset.id);
      if (!item) return;
      const pctEl = row.querySelector('[data-action="edit-pct"]');
      if (pctEl && document.activeElement !== pctEl) {
        pctEl.value = (m.totalIncomeUsd > 0 ? (item.amountUsd / m.totalIncomeUsd) * 100 : 0).toFixed(1);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap + Cross-Tab Live Sync + PWA Registration
     ------------------------------------------------------------------------ */
  async function init() {
    // Warm up live FX cache strictly for the optional Live Currency Converter (never touches static app rates)
    Currency.initFromCache();
    ensureActiveSnapshot();
    populateCurrencyDropdowns();
    populateDynamicSelects();
    populateSyncFormFromConfig();
    bindEvents();

    // Handle PWA deep-link hashes (#transactions, #bills, etc.) both on initial load and hashchange
    const applyHashTab = () => {
      const hashTab = (location.hash || '').replace('#', '');
      if (['overview', 'transactions', 'bills', 'goals', 'couple'].includes(hashTab)) {
        switchTab(hashTab);
      }
    };
    applyHashTab();
    window.addEventListener('hashchange', applyHashTab);

    renderAll();

    // Activate 4-Digit App Lock immediately if user configured a local PIN
    if (Sync.hasPin()) {
      openPinLock();
    }

    // Auto-launch Interactive Onboarding ONLY for genuinely fresh users (empty localStorage)
    if (isFreshUserWithoutStorage && state.onboardingCompleted !== true) {
      openOnboarding(1, false);
    }

    // Cross-tab instant sync
    Sync.initCrossTabSync((externalState) => {
      state = normalizeState(externalState, true);
      syncCalendarToStateMonth();
      populateCurrencyDropdowns();
      renderAll();
    });

    // PWA Service Worker & Install Button
    Sync.initPwa((canInstall) => {
      document.getElementById('btnInstallPwa').classList.toggle('hidden', !canInstall);
    });

    // Fetch live market FX rates in background exclusively for Live Currency Converter Drawer
    await refreshConverterLiveRates(false);
  }

  document.addEventListener('DOMContentLoaded', init);

  // Safe Real-Time Auto-Pull: strictly requires autoSync enabled, prior synced baseline, newer remote & no local edits
  (function setupRealtimeAutoPull() {
    let isPulling = false;
    async function silentPull() {
      const cfg = Sync.getConfig();
      if (
        isPulling ||
        inFlight.push ||
        inFlight.pull ||
        Sync.hasPendingPush() ||
        !Sync.isConfigured() ||
        !cfg.autoSync ||
        !cfg.lastSyncedAt
      ) {
        return;
      }
      // Never interrupt active typing, open modals, or PIN lock screen
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const pinOverlay = document.getElementById('pinLockOverlay');
      if (pinOverlay && !pinOverlay.classList.contains('hidden')) return;
      const anyModalOpen = Array.from(document.querySelectorAll('.modal-backdrop')).some(
        (m) => !m.classList.contains('hidden')
      );
      if (anyModalOpen) return;

      isPulling = true;
      try {
        // Lightweight metadata check first — avoid pulling stale/unchanged snapshots
        const remoteUpdatedAt = await Sync.fetchRemoteMetadata();
        if (!remoteUpdatedAt) return;
        const lastSyncedAt = Sync.getConfig().lastSyncedAt;
        if (!lastSyncedAt) return;
        const remoteMs = Date.parse(remoteUpdatedAt);
        const localMs = Date.parse(lastSyncedAt);
        if (Number.isFinite(remoteMs) && Number.isFinite(localMs) && remoteMs <= localMs + 1000) {
          return;
        }
        // Re-check pending local edits before fetching payload
        if (inFlight.push || Sync.hasPendingPush()) return;

        // Do not advance lastSyncedAt until we verify no concurrent local edit happened and actually apply state
        const res = await Sync.pullFromCloud({ commitSyncStamp: false });
        if (res && res.ok && res.state && !inFlight.push && !Sync.hasPendingPush()) {
          Sync.markSyncedAt(res.updatedAt);
          const nextState = normalizeState(res.state, true);
          if (JSON.stringify(nextState) !== JSON.stringify(state)) {
            state = nextState;
            state.onboardingCompleted = true;
            syncCalendarToStateMonth();
            saveState(true);
            populateCurrencyDropdowns();
            renderAll();
          }
        }
      } catch (e) {
        // Ignore transient network errors
      } finally {
        isPulling = false;
      }
    }

    setTimeout(silentPull, 2500);
    setInterval(silentPull, 15000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') silentPull();
    });
  })();
})();
