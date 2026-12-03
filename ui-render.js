/* ==========================================================================
   BERUANG v4.0.4 PRO — UI Rendering & Dashboard Visualizers
   Handles theme/privacy states, static i18n hydration, and all 5 tab views:
   Overview & Strategy, Transactions, Bills & Calendar, Goals & Debt, Couple.
   ========================================================================== */

(function () {
  'use strict';

  const { I18N, Currency, Analytics, Sync, MathUtils } = window.BERUANG;
  const { safeNum, roundCents, roundUsd, clampNum, safeDiv } = MathUtils;
  const App = window.BERUANG.App;
  const {
    CATEGORY_ICONS,
    EDIT_ICON,
    DELETE_ICON,
    renderBearMascotSvg,
    renderEmptyState,
    getCurrentYearMonth,
    ensureActiveSnapshot,
    tr,
    uiLocale,
    fmt,
    fmtLocal,
    escapeHtml,
    getPartnerLabel,
    getItemTitle,
    formatMonthsHuman,
    makeAnalyticsHelpers,
    monthlyEquivalentUsd,
    populateDynamicSelects,
  } = App;

  let lastRenderedMood = null;

  /* ------------------------------------------------------------------------
     Theme, i18n, Rate Status & Cloud Sync Pill
     ------------------------------------------------------------------------ */
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', App.state.theme);
    document.getElementById('iconSun').classList.toggle('hidden', App.state.theme !== 'dark');
    document.getElementById('iconMoon').classList.toggle('hidden', App.state.theme === 'dark');
  }

  function applyPrivacyMode() {
    const on = Boolean(App.state.privacyMode);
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
    if (lbl) lbl.textContent = getPartnerLabel(App.state.activePartner || 'partner1');
    const btn = document.getElementById('btnActivePartner');
    if (btn) btn.title = tr('header.activePartnerTooltip');
  }

  function applyCollapsedSections() {
    const collapsed = App.state.collapsedSections || {};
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
    document.documentElement.lang = App.state.lang;
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === App.state.lang);
    });
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const translated = tr(el.getAttribute('data-i18n'));
      if (typeof translated === 'string') el.textContent = translated;
    });

    const c = App.state.currency;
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
    document.getElementById('monthlyReviewHeading').textContent = tr('couple.reviewTitle', { month: App.state.month });

    const txCur = document.getElementById('txCurrencyInput')?.value || c;
    document.getElementById('lblTxAmount').textContent = tr('transactions.amountLabel', { currency: txCur });

    document.getElementById('btnRefreshRates').title = tr('header.refreshRates');
    document.getElementById('btnOpenConverter').title = tr('header.openConverter');
    document.getElementById('btnMoreMenu').title = tr('header.moreMenu');
    document.getElementById('fabAddTx').title = tr('common.fabAddTx');
    document.getElementById('fabAddTx').setAttribute('aria-label', tr('common.fabAddTx'));
    document.getElementById('btnSwapConv').title = tr('converter.swap');
    document.getElementById('btnThemeToggle').title =
      App.state.theme === 'dark' ? tr('header.themeLight') : tr('header.themeDark');

    const p1 = document.getElementById('partner1Name');
    const p2 = document.getElementById('partner2Name');
    if (document.activeElement !== p1) p1.value = getPartnerLabel('partner1');
    if (document.activeElement !== p2) p2.value = getPartnerLabel('partner2');
    document.getElementById('partner1Payday').value = App.state.paydays.partner1 || 25;
    document.getElementById('partner2Payday').value = App.state.paydays.partner2 || 28;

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
    const [yr, mo] = String(App.state.month || getCurrentYearMonth()).split('-').map(Number);
    const unpaidBills = (App.state.recurringBills || []).filter(
      (b) => Analytics.isBillDueInMonth(b, yr || new Date().getFullYear(), (mo || 1) - 1) && !Analytics.isBillPaidInMonth(b, App.state.month)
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
    const sym = Currency.currencies[App.state.currency].symbol;
    document.querySelectorAll('[data-currency-symbol]').forEach((el) => (el.textContent = sym));
    document.getElementById('activeCurrencyBadge').textContent = App.state.currency;

    const pairs = [
      ['partner1Income', m.inc1],
      ['partner2Income', m.inc2],
      ['extraIncome', m.incExtra],
      ['debtExtraInput', App.state.debtExtraMonthlyUsd],
      ['approvalThresholdInput', App.state.approvalThresholdUsd],
    ];
    pairs.forEach(([id, usdVal]) => {
      const el = document.getElementById(id);
      if (el && document.activeElement !== el) {
        el.value = Currency.roundForInput(Currency.fromUsd(usdVal, App.state.currency), App.state.currency);
      }
    });

    const retInp = document.getElementById('expectedReturnInput');
    if (retInp && document.activeElement !== retInp) {
      retInp.value = clampNum(App.state.expectedReturnPct ?? 6, 0, 30);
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
    const amount = Number(App.state.converter.amount) || 0;
    const { from, to } = App.state.converter;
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

    const base = App.state.currency;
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
    const list = Analytics.generateSmartInsights(App.state, m, makeAnalyticsHelpers());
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
    const range = Number(App.state.trendRange) === 12 ? 12 : 6;
    document.querySelectorAll('[data-trend-range]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.trendRange) === range);
    });

    const data = Analytics.computeMonthlyTrends(App.state, range, uiLocale());
    if (!data.some((d) => d.ym === App.selectedTrendMonth)) {
      App.selectedTrendMonth = App.state.month;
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
        const isSel = d.ym === App.selectedTrendMonth;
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

    const sel = data.find((d) => d.ym === App.selectedTrendMonth) || data[data.length - 1];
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
    const query = App.uiFilters.search.trim().toLowerCase();
    return (m.expenses || []).filter((item) => {
      if (App.uiFilters.tier !== 'all' && item.tier !== App.uiFilters.tier) return false;
      if (App.uiFilters.paid === 'paid' && !item.paid) return false;
      if (App.uiFilters.paid === 'unpaid' && item.paid) return false;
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
    const sym = Currency.currencies[App.state.currency].symbol;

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
        const localAmount = Currency.roundForInput(Currency.fromUsd(item.amountUsd, App.state.currency), App.state.currency);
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
    if (App.uiFilters.tier !== 'all' && m.actualByTierAndCategory) {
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
    if (App.state.month === currentYm) {
      daysDivisor = Math.max(1, new Date().getDate());
    } else {
      const [yr, mo] = String(App.state.month || currentYm).split('-').map(Number);
      daysDivisor = Math.max(1, Analytics.daysInMonth(yr || new Date().getFullYear(), (mo || 1) - 1));
    }

    document.getElementById('txKpiCount').textContent = String(list.length);
    document.getElementById('txKpiSpent').textContent = fmt(m.totalActualUsd);
    document.getElementById('txKpiAvg').textContent = fmt(safeDiv(m.totalActualUsd, daysDivisor, 0));
    document.getElementById('txKpiPending').textContent = String(m.pendingTxApprovals);

    const q = App.txFilters.search.trim().toLowerCase();
    const filtered = list.filter((tx) => {
      if (App.txFilters.method !== 'all' && tx.method !== App.txFilters.method) return false;
      if (App.txFilters.payer !== 'all' && tx.payer !== App.txFilters.payer) return false;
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

        const fxDisp = Analytics.getTxDisplayAmount(tx, App.state.currency, Currency);
        const amountFormatted = fmtLocal(fxDisp.amount, App.state.currency);
        const fxChip =
          tx.originalCurrency && tx.originalCurrency !== App.state.currency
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
    const bills = App.state.recurringBills || [];
    const currentYm = getCurrentYearMonth();
    const todayDay = new Date().getDate();
    const isFutureMonth = App.state.month > currentYm;
    const isPastMonth = App.state.month < currentYm;
    const [activeYr, activeMo] = String(App.state.month || currentYm).split('-').map(Number);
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
      const isPaid = Analytics.isBillPaidInMonth(b, App.state.month);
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
        const isPaid = Analytics.isBillPaidInMonth(bill, App.state.month);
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
    const monthDate = new Date(App.calYear, App.calMonthIdx, 1);
    document.getElementById('calMonthTitle').textContent = monthDate.toLocaleDateString(uiLocale(), { month: 'long', year: 'numeric' });
    const dayNames = tr('calendar.dayNames');
    document.getElementById('calWeekdays').innerHTML = (Array.isArray(dayNames) ? dayNames : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
      .map((d) => `<div>${escapeHtml(d)}</div>`)
      .join('');

    const eventsByDate = Analytics.buildCalendarEvents(App.state, App.calYear, App.calMonthIdx, makeAnalyticsHelpers());
    const totalDays = Analytics.daysInMonth(App.calYear, App.calMonthIdx);
    const firstWeekday = (new Date(App.calYear, App.calMonthIdx, 1).getDay() + 6) % 7;
    const today = new Date();
    const todayKey = Analytics.dateKey(today.getFullYear(), today.getMonth(), today.getDate());

    let cellsHtml = '';
    for (let i = 0; i < firstWeekday; i++) cellsHtml += '<div class="cal-cell is-empty"></div>';

    for (let day = 1; day <= totalDays; day++) {
      const dk = Analytics.dateKey(App.calYear, App.calMonthIdx, day);
      const types = Array.from(new Set((eventsByDate[dk] || []).map((e) => e.type)));
      const dotsHtml = types.map((tp) => `<i class="cal-dot dot-${tp}"></i>`).join('');
      const cls = ['cal-cell', dk === todayKey ? 'is-today' : '', dk === App.calSelectedDate ? 'is-selected' : ''].filter(Boolean).join(' ');
      cellsHtml += `<button type="button" class="${cls}" data-cal-date="${dk}"><span class="cal-day-num">${day}</span><span class="cal-dots-row">${dotsHtml}</span></button>`;
    }
    document.getElementById('calGrid').innerHTML = cellsHtml;

    const selEvts = eventsByDate[App.calSelectedDate] || [];
    let prettyDate = App.calSelectedDate;
    try {
      const [y, mo, d] = App.calSelectedDate.split('-').map(Number);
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
    const goals = App.state.savingsGoals || [];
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

    const debts = App.state.debts || [];
    const totalOrig = debts.reduce((s, d) => s + Math.max(Number(d.originalUsd) || 0, Number(d.balanceUsd) || 0), 0);
    const totalBal = debts.reduce((s, d) => s + Math.max(0, Number(d.balanceUsd) || 0), 0);
    const totalInst = debts.filter((d) => Number(d.balanceUsd) > 0.01).reduce((s, d) => s + Math.max(0, Number(d.monthlyInstallmentUsd) || 0), 0);
    const weightedApr = totalBal > 0 ? debts.reduce((s, d) => s + (Number(d.balanceUsd) || 0) * (Number(d.apr) || 0), 0) / totalBal : 0;
    const overallPaidPct = totalOrig > 0 ? Math.round(((totalOrig - totalBal) / totalOrig) * 100) : 100;

    document.getElementById('debtKpiOutstanding').textContent = fmt(totalBal);
    document.getElementById('debtKpiMonthly').textContent = fmt(totalInst);
    document.getElementById('debtKpiApr').textContent = `${weightedApr.toFixed(1)}%`;
    document.getElementById('debtKpiProgress').textContent = `${overallPaidPct}%`;

    const extraUsd = Math.max(0, Number(App.state.debtExtraMonthlyUsd) || 0);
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

    document.getElementById('strategyCardSnowball').classList.toggle('active', App.state.debtStrategy === 'snowball');
    document.getElementById('strategyCardAvalanche').classList.toggle('active', App.state.debtStrategy === 'avalanche');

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
    const mode = App.state.fairSplitMode === 'equal' ? 'equal' : 'proportional';
    document.querySelectorAll('[data-split-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.splitMode === mode);
    });

    const fs = Analytics.computeFairSplit(App.state, m, mode);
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
    const approvals = App.state.approvals || [];
    const flaggedTx = (App.state.transactions || []).filter((tx) => tx.approvalStatus === 'pending');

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

    document.getElementById('commitmentsList').innerHTML = (App.state.commitments || [])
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
      reviewArea.value = (App.state.reviews && App.state.reviews[App.state.month]) || '';
    }
  }

  /* ------------------------------------------------------------------------
     Render Orchestrators
     ------------------------------------------------------------------------ */
  function renderLiveAnalytics() {
    const m = Analytics.computeMetrics(App.state);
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
    App.updateModalPreview(m);
  }

  function renderAll() {
    ensureActiveSnapshot();
    applyTheme();
    applyStaticTranslations();
    document.getElementById('budgetMonthInput').value = App.state.month;
    const m = Analytics.computeMetrics(App.state);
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
    App.updateModalPreview(m);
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

  Object.assign(App, {
    applyTheme,
    applyPrivacyMode,
    renderActivePartnerUi,
    applyCollapsedSections,
    updateSyncStatusUi,
    renderPinUi,
    renderBackupReminder,
    applyStaticTranslations,
    renderRateStatus,
    refreshConverterLiveRates,
    renderConverter,
    renderSmartInsights,
    renderTrendChart,
    renderExpenseTable,
    renderTransactionsTab,
    renderCalendar,
    renderGoalsAndDebtTab,
    renderFairSplit,
    renderCoupleTab,
    renderLiveAnalytics,
    renderAll,
    syncRowPercentages,
  });
})();
