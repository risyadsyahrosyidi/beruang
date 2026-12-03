/* ==========================================================================
   BERUANG v4.0.4 PRO — Modals, Onboarding, Cloud Sync, PIN Lock & Exports
   Manages tab/modal navigation, 4-step Onboarding Wizard, Add/Edit modals,
   Cloud Sync push/pull/conflict resolution, 4-digit PIN lock, Ctrl+K Command
   Palette, pillar ratio balancing, and formula-safe CSV export.
   ========================================================================== */

(function () {
  'use strict';

  const { Currency, Analytics, Sync, MathUtils } = window.BERUANG;
  const { safeNum, roundCents, roundUsd, clampNum, safeDiv } = MathUtils;
  const App = window.BERUANG.App;
  const {
    renderBearMascotSvg,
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
    showToast,
    makeAnalyticsHelpers,
    populateCurrencyDropdowns,
    applyTheme,
    applyPrivacyMode,
    renderActivePartnerUi,
    updateSyncStatusUi,
    renderPinUi,
    renderBackupReminder,
    applyStaticTranslations,
    renderConverter,
    renderLiveAnalytics,
    renderAll,
  } = App;

  let pinErrorTimer = null;
  let pinEntry = '';
  let onboardingOpenedForExistingUser = false;
  let onboardingPrevLang = null;
  let onboardingPrevCurrency = null;

  /* ------------------------------------------------------------------------
     Modal Openers (Add & Edit Modes)
     ------------------------------------------------------------------------ */
  function switchTab(tabId) {
    document.body.dataset.activeTab = tabId;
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
    onboardingPrevLang = App.state.lang;
    onboardingPrevCurrency = App.state.currency;
    const curSnap = Analytics.getMonthBudget(App.state, App.state.month);
    App.onbDraft = {
      step: startStep,
      lang: App.state.lang || 'en',
      currency: App.state.currency || 'USD',
      p1Name: App.state.partner1Name || '',
      p1Payday: App.state.paydays?.partner1 || 25,
      p1IncomeLocal: '',
      p2Name: App.state.partner2Name || '',
      p2Payday: App.state.paydays?.partner2 || 28,
      p2IncomeLocal: '',
      preset: `${curSnap.ratios.primary}-${curSnap.ratios.secondary}-${curSnap.ratios.tertiary}`,
      mode: 'template',
    };
    if (!['50-30-20', '55-25-20', '45-25-30'].includes(App.onbDraft.preset)) {
      App.onbDraft.preset = '50-30-20';
    }
    populateCurrencyDropdowns();
    document.getElementById('onbCurrencySelect').value = App.onbDraft.currency;
    document.getElementById('onbP1Name').value = App.onbDraft.p1Name;
    document.getElementById('onbP1Payday').value = App.onbDraft.p1Payday;
    document.getElementById('onbP1Income').value = App.onbDraft.p1IncomeLocal;
    document.getElementById('onbP2Name').value = App.onbDraft.p2Name;
    document.getElementById('onbP2Payday').value = App.onbDraft.p2Payday;
    document.getElementById('onbP2Income').value = App.onbDraft.p2IncomeLocal;

    renderOnboardingStep();
    openModalById('onboardingModal');
  }

  function updateOnbLivePreviews() {
    const cur = App.onbDraft.currency || App.state.currency;
    const p1Inc = Math.max(0, Number(App.onbDraft.p1IncomeLocal) || 0);
    const p2Inc = Math.max(0, Number(App.onbDraft.p2IncomeLocal) || 0);
    const totalLocal = p1Inc + p2Inc;
    const p1Pct = totalLocal > 0 ? Math.round((p1Inc / totalLocal) * 100) : 50;
    const p2Pct = 100 - p1Pct;

    const p1Lbl = App.onbDraft.p1Name.trim() || tr('income.partner1Placeholder');
    const p2Lbl = App.onbDraft.p2Name.trim() || tr('income.partner2Placeholder');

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
    const step = App.onbDraft.step;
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
      btn.classList.toggle('active', btn.dataset.onbLang === App.onbDraft.lang);
    });
    document.querySelectorAll('[data-onb-preset]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.onbPreset === App.onbDraft.preset);
    });
    document.querySelectorAll('[data-onb-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.onbMode === App.onbDraft.mode);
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
      if (onboardingPrevLang) App.state.lang = onboardingPrevLang;
      if (onboardingPrevCurrency) App.state.currency = onboardingPrevCurrency;
      onboardingOpenedForExistingUser = false;
      closeModalById('onboardingModal');
      populateCurrencyDropdowns();
      renderAll();
      return;
    }

    const keepLang = App.onbDraft.lang || App.state.lang;
    const keepCurrency = App.onbDraft.currency || App.state.currency;
    const keepTheme = App.state.theme;
    App.state = normalizeState(createDefaultState(), true);
    App.state.lang = keepLang;
    App.state.currency = keepCurrency;
    App.state.theme = keepTheme;
    App.state.onboardingCompleted = true;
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

    const [pRatio, sRatio, tRatio] = App.onbDraft.preset.split('-').map(Number);
    const cur = App.onbDraft.currency || App.state.currency;
    const keepTheme = App.state.theme;
    const keepPrivacy = App.state.privacyMode;
    const keepPartner = App.state.activePartner;
    const p1Usd = roundUsd(Currency.toUsd(Math.max(0, Number(App.onbDraft.p1IncomeLocal) || 0), cur));
    const p2Usd = roundUsd(Currency.toUsd(Math.max(0, Number(App.onbDraft.p2IncomeLocal) || 0), cur));
    const ym = getCurrentYearMonth();

    if (App.onbDraft.mode === 'demo') {
      App.state = normalizeState(createDefaultState(), true);
      App.state.lang = App.onbDraft.lang;
      App.state.currency = cur;
      App.state.theme = keepTheme;
      App.state.privacyMode = keepPrivacy;
      App.state.activePartner = keepPartner;
      if (App.onbDraft.p1Name.trim()) App.state.partner1Name = App.onbDraft.p1Name.trim();
      if (App.onbDraft.p2Name.trim()) App.state.partner2Name = App.onbDraft.p2Name.trim();
      App.state.paydays = {
        partner1: Math.max(1, Math.min(28, Number(App.onbDraft.p1Payday) || 25)),
        partner2: Math.max(1, Math.min(28, Number(App.onbDraft.p2Payday) || 28)),
      };
      const snap = App.state.monthlyBudgets[App.state.month];
      if (snap) {
        snap.ratios = { primary: pRatio, secondary: sRatio, tertiary: tRatio };
        if (p1Usd > 0 || p2Usd > 0) {
          snap.incomeUsd = { partner1: p1Usd, partner2: p2Usd, extra: 0 };
        }
      }
    } else {
      const isBlank = App.onbDraft.mode === 'blank';
      const starterExpenses = isBlank
        ? []
        : createBaseExpenses().map((e) => ({
            ...e,
            amountUsd: 0,
            paid: false,
            sourceType: undefined,
            sourceId: undefined,
          }));

      App.state = normalizeState(
        {
          lang: App.onbDraft.lang,
          currency: cur,
          theme: keepTheme,
          privacyMode: keepPrivacy,
          activePartner: keepPartner,
          month: ym,
          partner1Name: App.onbDraft.p1Name.trim() || null,
          partner2Name: App.onbDraft.p2Name.trim() || null,
          paydays: {
            partner1: Math.max(1, Math.min(28, Number(App.onbDraft.p1Payday) || 25)),
            partner2: Math.max(1, Math.min(28, Number(App.onbDraft.p2Payday) || 28)),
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
    App.state.onboardingCompleted = true;
    syncCalendarToStateMonth();
    saveState();
    closeModalById('onboardingModal');
    populateCurrencyDropdowns();
    renderAll();
    showToast(tr('toasts.onboardingDone'));
  }

  function updateTxFxHint() {
    const cur = document.getElementById('txCurrencyInput').value || App.state.currency;
    document.getElementById('lblTxAmount').textContent = tr('transactions.amountLabel', { currency: cur });
    const existingTx = App.editing.tx ? App.state.transactions.find((x) => x.id === App.editing.tx) : null;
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
    App.editing.tx = editTxId;
    document.getElementById('addTxForm').reset();
    if (editTxId) {
      const tx = App.state.transactions.find((x) => x.id === editTxId);
      if (!tx) return;
      document.getElementById('txModalTitle').textContent = tr('transactions.editModalTitle');
      document.getElementById('btnSaveTx').textContent = tr('common.saveChanges');
      document.getElementById('txTitleInput').value = tx.title;
      document.getElementById('txDateTimeInput').value = tx.dateTime || getNowDateTimeLocal();
      const origCur = tx.originalCurrency || App.state.currency;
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
      document.getElementById('txCurrencyInput').value = App.state.currency;
      document.getElementById('txPayerInput').value = App.state.activePartner || 'partner1';
    }
    updateTxFxHint();
    openModalById('addTxModal');
    setTimeout(() => document.getElementById('txTitleInput').focus(), 40);
  }

  function openBillModal(editBillId = null) {
    App.editing.bill = editBillId;
    document.getElementById('addBillForm').reset();
    if (editBillId) {
      const b = App.state.recurringBills.find((x) => x.id === editBillId);
      if (!b) return;
      document.getElementById('billModalTitle').textContent = tr('recurring.editModalTitle');
      document.getElementById('btnSaveBill').textContent = tr('common.saveChanges');
      document.getElementById('billNameInput').value = b.name;
      document.getElementById('billCategoryInput').value = b.category;
      document.getElementById('billTierInput').value = b.tier || 'primary';
      document.getElementById('billAmountInput').value = Currency.roundForInput(Currency.fromUsd(b.amountUsd, App.state.currency), App.state.currency);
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
    App.editing.goal = editGoalId;
    document.getElementById('addGoalForm').reset();
    if (editGoalId) {
      const g = App.state.savingsGoals.find((x) => x.id === editGoalId);
      if (!g) return;
      document.getElementById('goalModalTitle').textContent = tr('goals.editModalTitle');
      document.getElementById('btnSaveGoal').textContent = tr('common.saveChanges');
      document.getElementById('goalNameInput').value = g.name;
      document.getElementById('goalTypeInput').value = g.type || 'personal';
      document.getElementById('goalTargetInput').value = Currency.roundForInput(Currency.fromUsd(g.targetUsd, App.state.currency), App.state.currency);
      document.getElementById('goalSavedInput').value = Currency.roundForInput(Currency.fromUsd(g.savedUsd, App.state.currency), App.state.currency);
      document.getElementById('goalMonthlyInput').value = Currency.roundForInput(Currency.fromUsd(g.monthlyContributionUsd, App.state.currency), App.state.currency);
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
    App.editing.debt = editDebtId;
    document.getElementById('addDebtForm').reset();
    if (editDebtId) {
      const d = App.state.debts.find((x) => x.id === editDebtId);
      if (!d) return;
      document.getElementById('debtModalTitle').textContent = tr('debt.editModalTitle');
      document.getElementById('btnSaveDebt').textContent = tr('common.saveChanges');
      document.getElementById('debtNameInput').value = d.name;
      document.getElementById('debtOriginalInput').value = Currency.roundForInput(Currency.fromUsd(d.originalUsd, App.state.currency), App.state.currency);
      document.getElementById('debtBalanceInput').value = Currency.roundForInput(Currency.fromUsd(d.balanceUsd, App.state.currency), App.state.currency);
      document.getElementById('debtInstallmentInput').value = Currency.roundForInput(Currency.fromUsd(d.monthlyInstallmentUsd, App.state.currency), App.state.currency);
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
    const goal = (App.state.savingsGoals || []).find((g) => g.id === goalId);
    if (!goal) return;
    App.contributingGoalId = goalId;
    document.getElementById('addContributeForm').reset();
    document.getElementById('lblContribAmount').textContent = tr('contributeModal.amountLabel', { currency: App.state.currency });
    document.getElementById('contribGoalMeta').textContent = `${goal.name} · ${fmt(goal.savedUsd)} / ${fmt(goal.targetUsd)}`;

    const remUsd = Math.max(0, roundUsd((Number(goal.targetUsd) || 0) - (Number(goal.savedUsd) || 0)));
    const defaultUsd = goal.monthlyContributionUsd > 0 ? goal.monthlyContributionUsd : Math.min(100, remUsd || 100);
    document.getElementById('contribAmountInput').value = Currency.roundForInput(
      Currency.fromUsd(defaultUsd, App.state.currency),
      App.state.currency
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
    if (App.inFlight.push) return;
    App.inFlight.push = true;
    const btnPush = document.getElementById('btnPushCloud');
    const btnForce = document.getElementById('btnConflictForcePush');
    if (btnPush) btnPush.disabled = true;
    if (btnForce) btnForce.disabled = true;

    try {
      if (saveForm) saveSyncFormInputs();
      updateSyncStatusUi('syncing');
      const res = await Sync.pushToCloud(App.state, { force });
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
      App.inFlight.push = false;
      if (btnPush) btnPush.disabled = false;
      if (btnForce) btnForce.disabled = false;
    }
  }

  async function executeCloudPull(saveForm = true) {
    if (App.inFlight.pull) return;
    App.inFlight.pull = true;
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
        App.state = normalizeState(res.state, true);
        App.state.onboardingCompleted = true;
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
      App.inFlight.pull = false;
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
          App.state.privacyMode = !App.state.privacyMode;
          saveState();
          applyPrivacyMode();
          showToast(App.state.privacyMode ? tr('toasts.privacyEnabled') : tr('toasts.privacyDisabled'));
        },
      },
      {
        id: 'act-theme',
        cat: 'VIEW',
        label: tr('cmd.actTheme'),
        run: () => {
          App.state.theme = App.state.theme === 'dark' ? 'light' : 'dark';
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
          App.state.activePartner = App.state.activePartner === 'partner1' ? 'partner2' : 'partner1';
          saveState();
          renderActivePartnerUi();
          showToast(tr('toasts.partnerSwitched', { partner: getPartnerLabel(App.state.activePartner) }));
        },
      },
      { id: 'act-sync', cat: 'DATA', label: tr('cmd.actSync'), run: () => openSyncModal() },
      { id: 'act-csv', cat: 'EXPORT', label: tr('cmd.actExportCsv'), run: () => exportCsv() },
      {
        id: 'act-ics',
        cat: 'EXPORT',
        label: tr('cmd.actExportIcs'),
        run: () => {
          Sync.downloadIcsCalendar(App.state, makeAnalyticsHelpers());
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
    App.cmdActiveIdx = 0;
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
    App.cmdFilteredItems = q ? all.filter((item) => `${item.label} ${item.cat}`.toLowerCase().includes(q)) : all;
    if (App.cmdActiveIdx >= App.cmdFilteredItems.length) App.cmdActiveIdx = 0;

    const listEl = document.getElementById('cmdList');
    if (!listEl) return;
    if (App.cmdFilteredItems.length === 0) {
      listEl.innerHTML = `<div class="cmd-empty">${escapeHtml(tr('cmd.empty'))}</div>`;
      return;
    }
    listEl.innerHTML = App.cmdFilteredItems
      .map(
        (item, idx) => `
        <button type="button" class="cmd-item ${idx === App.cmdActiveIdx ? 'is-active' : ''}" role="option" aria-selected="${idx === App.cmdActiveIdx}" data-cmd-idx="${idx}">
          <span>${escapeHtml(item.label)}</span>
          <span class="cmd-item-cat">${escapeHtml(item.cat)}</span>
        </button>
      `
      )
      .join('');
  }

  function executeCmdAt(idx) {
    const item = App.cmdFilteredItems[idx];
    if (!item) return;
    closeCmdPalette();
    item.run();
  }

  function setModalMode(mode) {
    App.modalInputMode = mode;
    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.inputMode === mode);
    });
    document.getElementById('groupModalNominal').classList.toggle('hidden', mode !== 'nominal');
    document.getElementById('groupModalPercent').classList.toggle('hidden', mode !== 'percent');
    updateModalPreview(Analytics.computeMetrics(App.state));
  }

  function updateModalPreview(m) {
    const amtUsd = Currency.toUsd(Number(document.getElementById('newExpenseAmount').value) || 0, App.state.currency);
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
    const m = Analytics.computeMetrics(App.state);
    const toLocal = (usd) => Currency.roundForInput(Currency.fromUsd(usd, App.state.currency), App.state.currency);
    const rows = [
      ['BERUANG — Complete Household Finance Report'],
      ['Period', App.state.month, 'Currency', App.state.currency],
      ['Total Monthly Income', toLocal(m.totalIncomeUsd)],
      ['Total Planned Budget', toLocal(m.totalPlannedUsd)],
      ['Total Actual Spending', toLocal(m.totalActualUsd)],
      [],
      ['[MONTHLY BUDGET PLAN]'],
      ['Item', 'Category', 'Tier', 'Payer', '% of Income', `Planned (${App.state.currency})`, `Category Actual (${App.state.currency})`, 'Paid'],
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
      ['Date & Time', 'Type', 'Transaction', 'Category', 'Tier', 'Method', 'Paid By', 'Original Amount', 'Original Currency', 'FX Rate (vs USD)', `Converted (${App.state.currency})`, 'Notes']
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
    a.download = `BERUANG-Full-Report-${App.state.month}-${App.state.currency}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(tr('toasts.exportedCsv'));
  }

  Object.assign(App, {
    switchTab,
    openModalById,
    closeModalById,
    closeAllModals,
    openConverterDrawer,
    closeConverterDrawer,
    closeMoreMenu,
    openOnboarding,
    updateOnbLivePreviews,
    renderOnboardingStep,
    skipOnboarding,
    finishOnboarding,
    updateTxFxHint,
    openTxModal,
    openBillModal,
    openGoalModal,
    openDebtModal,
    populateSyncFormFromConfig,
    openSyncModal,
    openContributeGoalModal,
    saveSyncFormInputs,
    openSyncConflictModal,
    executeCloudPush,
    executeCloudPull,
    openPinLock,
    handlePinKey,
    openCmdPalette,
    closeCmdPalette,
    renderCmdPaletteList,
    executeCmdAt,
    setModalMode,
    updateModalPreview,
    setPillarRatio,
    exportCsv,
  });
})();
