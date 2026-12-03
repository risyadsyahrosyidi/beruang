/* ==========================================================================
   BERUANG v4.0.4 PRO — DOM Events, Bootstrap & Safe Real-Time Auto-Pull
   Wires all interactive DOM controls, keyboard shortcuts, form submissions,
   PWA & cross-tab sync bootstrap, and background cloud auto-pull.
   ========================================================================== */

(function () {
  'use strict';

  const { Currency, Analytics, Sync, MathUtils } = window.BERUANG;
  const { safeNum, roundCents, roundUsd, clampNum, safeDiv } = MathUtils;
  const App = window.BERUANG.App;
  const {
    getCurrentYearMonth,
    getLocalDateStamp,
    getDateTimeForActiveMonth,
    createDefaultState,
    normalizeState,
    ensureActiveSnapshot,
    syncCalendarToStateMonth,
    saveState,
    tr,
    fmt,
    getPartnerLabel,
    getItemTitle,
    showToast,
    makeAnalyticsHelpers,
    syncBillsAndDebtsIntoActiveMonth,
    populateCurrencyDropdowns,
    populateDynamicSelects,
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
  } = App;

  /* ------------------------------------------------------------------------
     Event Bindings
     ------------------------------------------------------------------------ */
  function bindEvents() {
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        App.state.lang = btn.dataset.lang;
        saveState();
        renderAll();
      });
    });

    // Active Partner Switcher
    document.getElementById('btnActivePartner').addEventListener('click', () => {
      App.state.activePartner = App.state.activePartner === 'partner1' ? 'partner2' : 'partner1';
      saveState();
      renderActivePartnerUi();
      showToast(tr('toasts.partnerSwitched', { partner: getPartnerLabel(App.state.activePartner) }));
    });

    // Privacy Mode (Blur Nominal + Tap-to-Peek on Touch Devices)
    document.getElementById('btnPrivacyToggle').addEventListener('click', () => {
      App.state.privacyMode = !App.state.privacyMode;
      saveState();
      applyPrivacyMode();
      showToast(App.state.privacyMode ? tr('toasts.privacyEnabled') : tr('toasts.privacyDisabled'));
    });

    const privacySelectors =
      '.mono-num:not(.no-privacy-blur):not(.month-picker):not(.cal-day-num):not(.insight-index):not(.onb-step-counter):not(.payday-num), .kpi-value:not(.no-privacy-blur), .tx-amount, .income-total-value, .kpi-mini-val, .bill-amount, .goal-saved, .goal-target, .split-big-val, .conv-result-val, .stat-val';
    document.addEventListener('click', (e) => {
      if (!document.body.classList.contains('privacy-mode')) return;
      const target = e.target.closest(privacySelectors);
      if (!target || target.closest('button, a, input, select, textarea')) return;
      const peekOn = target.classList.toggle('is-peeked');
      clearTimeout(target._peekTimer);
      if (peekOn) {
        target._peekTimer = setTimeout(() => target.classList.remove('is-peeked'), 3500);
      }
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
      Sync.downloadJsonBackup(App.state);
      renderBackupReminder();
      showToast(tr('toasts.jsonExported'));
    });
    document.getElementById('btnReminderSnooze').addEventListener('click', () => {
      Sync.snoozeBackupReminder();
      renderBackupReminder();
    });

    // Compound Expected Return %/yr Input
    document.getElementById('expectedReturnInput').addEventListener('input', (e) => {
      App.state.expectedReturnPct = clampNum(e.target.value, 0, 30);
      saveState();
      renderLiveAnalytics();
    });
    document.getElementById('expectedReturnInput').addEventListener('change', (e) => {
      const clamped = clampNum(e.target.value, 0, 30);
      App.state.expectedReturnPct = clamped;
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
        App.state.collapsedSections = App.state.collapsedSections || {};
        App.state.collapsedSections[key] = !App.state.collapsedSections[key];
        saveState();
        applyCollapsedSections();
      });
    });

    // Floating Action Button (+) -> Quick Record Transaction
    document.getElementById('fabAddTx').addEventListener('click', () => openTxModal(null));

    // Interactive Onboarding Wizard Listeners
    document.getElementById('btnSkipOnboarding').addEventListener('click', skipOnboarding);
    document.getElementById('btnOnbBack').addEventListener('click', () => {
      if (App.onbDraft.step > 1) {
        App.onbDraft.step -= 1;
        renderOnboardingStep();
      }
    });
    document.getElementById('btnOnbNext').addEventListener('click', () => {
      if (App.onbDraft.step < 4) {
        App.onbDraft.step += 1;
        renderOnboardingStep();
      } else {
        finishOnboarding();
      }
    });

    document.querySelectorAll('[data-onb-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        App.onbDraft.lang = btn.dataset.onbLang;
        App.state.lang = App.onbDraft.lang;
        applyStaticTranslations();
        renderOnboardingStep();
      });
    });

    document.getElementById('onbCurrencySelect').addEventListener('change', (e) => {
      App.onbDraft.currency = e.target.value;
      App.state.currency = App.onbDraft.currency;
      document.getElementById('currencySelect').value = App.state.currency;
      updateOnbLivePreviews();
    });

    document.getElementById('btnOnbOpenSync').addEventListener('click', () => {
      openSyncModal();
    });

    ['onbP1Name', 'onbP1Payday', 'onbP1Income', 'onbP2Name', 'onbP2Payday', 'onbP2Income'].forEach((id) => {
      document.getElementById(id).addEventListener('input', () => {
        App.onbDraft.p1Name = document.getElementById('onbP1Name').value;
        App.onbDraft.p1Payday = document.getElementById('onbP1Payday').value;
        App.onbDraft.p1IncomeLocal = document.getElementById('onbP1Income').value;
        App.onbDraft.p2Name = document.getElementById('onbP2Name').value;
        App.onbDraft.p2Payday = document.getElementById('onbP2Payday').value;
        App.onbDraft.p2IncomeLocal = document.getElementById('onbP2Income').value;
        updateOnbLivePreviews();
      });
    });

    document.querySelectorAll('[data-onb-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        App.onbDraft.preset = btn.dataset.onbPreset;
        renderOnboardingStep();
      });
    });

    document.querySelectorAll('[data-onb-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        App.onbDraft.mode = btn.dataset.onbMode;
        renderOnboardingStep();
      });
    });

    document.getElementById('currencySelect').addEventListener('change', (e) => {
      App.state.currency = e.target.value;
      saveState();
      renderAll();
    });

    document.getElementById('btnThemeToggle').addEventListener('click', () => {
      App.state.theme = App.state.theme === 'dark' ? 'light' : 'dark';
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
      Sync.downloadJsonBackup(App.state);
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
          App.state = normalizeState(parsed, true);
          App.state.onboardingCompleted = true;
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
      App.cmdActiveIdx = 0;
      renderCmdPaletteList(e.target.value);
    });
    document.getElementById('cmdSearchInput').addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (App.cmdFilteredItems.length > 0) {
          App.cmdActiveIdx = (App.cmdActiveIdx + 1) % App.cmdFilteredItems.length;
          renderCmdPaletteList(e.target.value);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (App.cmdFilteredItems.length > 0) {
          App.cmdActiveIdx = (App.cmdActiveIdx - 1 + App.cmdFilteredItems.length) % App.cmdFilteredItems.length;
          renderCmdPaletteList(e.target.value);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeCmdAt(App.cmdActiveIdx);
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
        lang: App.state.lang,
        currency: App.state.currency,
        theme: App.state.theme,
        privacyMode: App.state.privacyMode,
        activePartner: App.state.activePartner,
      };
      App.state = normalizeState({ ...createDefaultState(), ...keep, onboardingCompleted: true }, true);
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
      App.state.month = nextYm;
      ensureActiveSnapshot();
      syncCalendarToStateMonth();
      saveState();
      renderAll();
    });

    document.getElementById('btnCopyLastMonth').addEventListener('click', () => {
      const prevYm = Analytics.getPrevMonthStr(App.state.month, 1);
      const prevSnap = App.state.monthlyBudgets && App.state.monthlyBudgets[prevYm];
      if (!prevSnap) {
        showToast(tr('toasts.noLastMonth', { prev: prevYm }));
        return;
      }
      const targetMonth = App.state.month;
      const previousCurrentSnap = App.state.monthlyBudgets[targetMonth]
        ? JSON.parse(JSON.stringify(App.state.monthlyBudgets[targetMonth]))
        : null;
      App.state.monthlyBudgets[targetMonth] = {
        incomeUsd: { ...prevSnap.incomeUsd },
        ratios: { ...prevSnap.ratios },
        expenses: (prevSnap.expenses || []).map((e) => ({ ...e, paid: false })),
      };
      saveState();
      renderAll();
      showToast(tr('toasts.copiedLastMonth', { prev: prevYm, curr: targetMonth }), {
        onUndo: () => {
          if (previousCurrentSnap) {
            App.state.monthlyBudgets[targetMonth] = previousCurrentSnap;
          } else {
            delete App.state.monthlyBudgets[targetMonth];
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
      App.state.partner1Name = e.target.value.trim() || null;
      renderActivePartnerUi();
    });
    document.getElementById('partner1Name').addEventListener('change', (e) => {
      App.state.partner1Name = e.target.value.trim() || null;
      saveState();
      populateDynamicSelects();
      renderAll();
    });
    document.getElementById('partner2Name').addEventListener('input', (e) => {
      App.state.partner2Name = e.target.value.trim() || null;
      renderActivePartnerUi();
    });
    document.getElementById('partner2Name').addEventListener('change', (e) => {
      App.state.partner2Name = e.target.value.trim() || null;
      saveState();
      populateDynamicSelects();
      renderAll();
    });
    document.getElementById('partner1Payday').addEventListener('change', (e) => {
      const clamped = Math.round(clampNum(e.target.value || 25, 1, 28));
      App.state.paydays.partner1 = clamped;
      e.target.value = clamped;
      saveState();
      renderCalendar();
    });
    document.getElementById('partner2Payday').addEventListener('change', (e) => {
      const clamped = Math.round(clampNum(e.target.value || 28, 1, 28));
      App.state.paydays.partner2 = clamped;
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
        snap.incomeUsd[key] = Currency.toUsd(Math.max(0, Number(e.target.value) || 0), App.state.currency);
        saveState();
        const m = Analytics.computeMetrics(App.state);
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
        App.state.trendRange = Number(btn.dataset.trendRange) || 6;
        saveState();
        renderTrendChart();
      });
    });
    document.getElementById('trendChartWrap').addEventListener('click', (e) => {
      const grp = e.target.closest('[data-trend-ym]');
      if (!grp) return;
      App.selectedTrendMonth = grp.dataset.trendYm;
      renderTrendChart();
    });

    // Live Currency Converter
    document.getElementById('convAmount').addEventListener('input', (e) => {
      App.state.converter.amount = Math.max(0, Number(e.target.value) || 0);
      saveState();
      renderConverter();
    });
    document.getElementById('convFrom').addEventListener('change', (e) => {
      App.state.converter.from = e.target.value;
      saveState();
      renderConverter();
    });
    document.getElementById('convTo').addEventListener('change', (e) => {
      App.state.converter.to = e.target.value;
      saveState();
      renderConverter();
    });
    document.getElementById('btnSwapConv').addEventListener('click', () => {
      [App.state.converter.from, App.state.converter.to] = [App.state.converter.to, App.state.converter.from];
      document.getElementById('convFrom').value = App.state.converter.from;
      document.getElementById('convTo').value = App.state.converter.to;
      saveState();
      renderConverter();
    });
    document.getElementById('quickRatesChips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-quick-to]');
      if (!chip) return;
      App.state.converter.from = App.state.currency;
      App.state.converter.to = chip.dataset.quickTo;
      document.getElementById('convFrom').value = App.state.converter.from;
      document.getElementById('convTo').value = App.state.converter.to;
      saveState();
      renderConverter();
    });

    // Budget Table Filters & Inline Edit
    document.querySelectorAll('.filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        App.uiFilters.tier = tab.dataset.tierFilter;
        document.querySelectorAll('.filter-tab').forEach((el) => el.classList.toggle('active', el === tab));
        renderExpenseTable(Analytics.computeMetrics(App.state));
      });
    });
    document.querySelectorAll('.mini-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        App.uiFilters.paid = pill.dataset.paidFilter;
        document.querySelectorAll('.mini-pill').forEach((el) => el.classList.toggle('active', el === pill));
        renderExpenseTable(Analytics.computeMetrics(App.state));
      });
    });
    document.getElementById('expenseSearch').addEventListener('input', (e) => {
      App.uiFilters.search = e.target.value;
      renderExpenseTable(Analytics.computeMetrics(App.state));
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
        const monthKey = App.state.month;
        snap.expenses.splice(idx, 1);
        saveState();
        renderAll();
        showToast(tr('toasts.itemDeleted', { name }), {
          onUndo: () => {
            const targetSnap = App.state.monthlyBudgets[monthKey];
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

      const mBefore = Analytics.computeMetrics(App.state);
      if (action === 'edit-amount') {
        item.amountUsd = Currency.toUsd(Math.max(0, Number(e.target.value) || 0), App.state.currency);
        const pctEl = trEl.querySelector('[data-action="edit-pct"]');
        if (pctEl && mBefore.totalIncomeUsd > 0) pctEl.value = ((item.amountUsd / mBefore.totalIncomeUsd) * 100).toFixed(1);
      } else {
        item.amountUsd = mBefore.totalIncomeUsd * (Math.max(0, Number(e.target.value) || 0) / 100);
        const amtEl = trEl.querySelector('[data-action="edit-amount"]');
        if (amtEl) amtEl.value = Currency.roundForInput(Currency.fromUsd(item.amountUsd, App.state.currency), App.state.currency);
      }
      saveState();
      const mAfter = Analytics.computeMetrics(App.state);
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
      App.txFilters.search = e.target.value;
      renderTransactionsTab(Analytics.computeMetrics(App.state));
    });
    document.getElementById('txMethodFilter').addEventListener('change', (e) => {
      App.txFilters.method = e.target.value;
      renderTransactionsTab(Analytics.computeMetrics(App.state));
    });
    document.getElementById('txPayerFilter').addEventListener('change', (e) => {
      App.txFilters.payer = e.target.value;
      renderTransactionsTab(Analytics.computeMetrics(App.state));
    });

    document.getElementById('txLedgerList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tx-action]');
      if (!btn) return;
      const txId = btn.closest('[data-tx-id]')?.dataset.txId;
      const idx = App.state.transactions.findIndex((tItem) => tItem.id === txId);
      if (idx === -1) return;

      if (btn.dataset.txAction === 'approve') {
        App.state.transactions[idx].approvalStatus = 'approved';
        saveState();
        renderAll();
        showToast(tr('toasts.approvalUpdated'));
      } else if (btn.dataset.txAction === 'edit') {
        openTxModal(txId);
      } else if (btn.dataset.txAction === 'delete') {
        const removed = App.state.transactions[idx];
        const name = removed.title;
        App.state.transactions.splice(idx, 1);
        saveState();
        renderAll();
        showToast(tr('toasts.txDeleted'), {
          onUndo: () => {
            App.state.transactions.splice(Math.min(idx, App.state.transactions.length), 0, removed);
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
      const tx = App.state.transactions.find((x) => x.id === form.dataset.txCommentForm);
      if (!tx) return;
      tx.comments = tx.comments || [];
      tx.comments.push({ id: `c_${Date.now()}`, author: App.state.activePartner || 'partner1', text });
      saveState();
      renderTransactionsTab(Analytics.computeMetrics(App.state));
    });

    // Recurring Bills Actions (Pay & Log, Edit, Delete)
    document.getElementById('recurringBillsGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-bill-action]');
      if (!btn) return;
      const billId = btn.closest('[data-bill-id]')?.dataset.billId;
      const idx = App.state.recurringBills.findIndex((b) => b.id === billId);
      if (idx === -1) return;
      const bill = App.state.recurringBills[idx];

      if (btn.dataset.billAction === 'toggle-pay') {
        bill.paidMonths = bill.paidMonths && typeof bill.paidMonths === 'object' ? bill.paidMonths : {};
        bill.paidTxIds = bill.paidTxIds && typeof bill.paidTxIds === 'object' ? bill.paidTxIds : {};
        const targetMonth = App.state.month;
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
            removedTxIdx = App.state.transactions.findIndex((tItem) => tItem.id === linkedTxId);
            if (removedTxIdx !== -1) {
              removedTx = App.state.transactions.splice(removedTxIdx, 1)[0];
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
                App.state.transactions.splice(Math.min(removedTxIdx, App.state.transactions.length), 0, removedTx);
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
          const rateNow = Currency.getRate('USD', App.state.currency);
          const origAmt = Currency.roundForInput(Currency.fromUsd(bill.amountUsd, App.state.currency), App.state.currency);
          const newTxId = `tx_bill_${Date.now()}`;
          bill.paidTxIds[targetMonth] = newTxId;
          App.state.transactions.unshift({
            id: newTxId,
            dateTime: getDateTimeForActiveMonth(bill.dueDay),
            title: bill.name,
            category: bill.category,
            tier: bill.tier,
            amountUsd: roundUsd(bill.amountUsd),
            originalAmount: origAmt,
            originalCurrency: App.state.currency,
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
        const removed = App.state.recurringBills[idx];
        const name = removed.name;
        App.state.recurringBills.splice(idx, 1);
        syncBillsAndDebtsIntoActiveMonth(false, true);
        saveState();
        renderAll();
        showToast(tr('toasts.billDeleted', { name }), {
          onUndo: () => {
            App.state.recurringBills.splice(Math.min(idx, App.state.recurringBills.length), 0, removed);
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
      App.calMonthIdx -= 1;
      if (App.calMonthIdx < 0) {
        App.calMonthIdx = 11;
        App.calYear -= 1;
      }
      App.calSelectedDate = Analytics.dateKey(App.calYear, App.calMonthIdx, 1);
      renderCalendar();
    });
    document.getElementById('btnCalNext').addEventListener('click', () => {
      App.calMonthIdx += 1;
      if (App.calMonthIdx > 11) {
        App.calMonthIdx = 0;
        App.calYear += 1;
      }
      App.calSelectedDate = Analytics.dateKey(App.calYear, App.calMonthIdx, 1);
      renderCalendar();
    });
    document.getElementById('btnCalToday').addEventListener('click', () => {
      const now = new Date();
      App.calYear = now.getFullYear();
      App.calMonthIdx = now.getMonth();
      App.calSelectedDate = Analytics.dateKey(App.calYear, App.calMonthIdx, now.getDate());
      renderCalendar();
    });
    document.getElementById('btnExportIcs').addEventListener('click', () => {
      const calYm = `${App.calYear}-${String(App.calMonthIdx + 1).padStart(2, '0')}`;
      Sync.downloadIcsCalendar(App.state, makeAnalyticsHelpers(), calYm);
      showToast(tr('toasts.icsExported'));
    });
    document.getElementById('calGrid').addEventListener('click', (e) => {
      const cell = e.target.closest('[data-cal-date]');
      if (!cell) return;
      App.calSelectedDate = cell.dataset.calDate;
      renderCalendar();
    });

    // Savings Goals Actions (Contribute, Edit, Delete)
    document.getElementById('savingsGoalsGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-goal-action]');
      if (!btn) return;
      const goalId = btn.closest('[data-goal-id]')?.dataset.goalId;
      const idx = App.state.savingsGoals.findIndex((g) => g.id === goalId);
      if (idx === -1) return;
      const goal = App.state.savingsGoals[idx];

      if (btn.dataset.goalAction === 'contribute') {
        openContributeGoalModal(goalId);
      } else if (btn.dataset.goalAction === 'edit') {
        openGoalModal(goalId);
      } else if (btn.dataset.goalAction === 'delete') {
        const removed = App.state.savingsGoals[idx];
        const name = removed.name;
        App.state.savingsGoals.splice(idx, 1);
        saveState();
        renderAll();
        showToast(tr('toasts.goalDeleted', { name }), {
          onUndo: () => {
            App.state.savingsGoals.splice(Math.min(idx, App.state.savingsGoals.length), 0, removed);
            saveState();
            renderAll();
            showToast(tr('common.restored', { name }));
          },
        });
      }
    });

    // Contribute Savings Modal Quick Chips & Submit
    const applyContribChip = (chipId) => {
      const goal = (App.state.savingsGoals || []).find((g) => g.id === App.contributingGoalId);
      if (!goal) return;
      const remUsd = Math.max(0, roundUsd((Number(goal.targetUsd) || 0) - (Number(goal.savedUsd) || 0)));
      let targetUsd = Number(goal.monthlyContributionUsd) || 100;
      if (chipId === 'btnChip25') targetUsd = remUsd > 0 ? roundUsd(remUsd * 0.25) : targetUsd;
      else if (chipId === 'btnChipComplete') targetUsd = remUsd > 0 ? remUsd : targetUsd;
      document.getElementById('contribAmountInput').value = Currency.roundForInput(
        Currency.fromUsd(Math.max(0.01, targetUsd), App.state.currency),
        App.state.currency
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
      if (App.inFlight.submit) return;
      const goal = (App.state.savingsGoals || []).find((g) => g.id === App.contributingGoalId);
      if (!goal) return;
      const num = clampNum(document.getElementById('contribAmountInput').value, 0, 1e12);
      if (num <= 0) return;

      App.inFlight.submit = true;
      try {
        const rateNow = Math.max(1e-6, Currency.getRate('USD', App.state.currency));
        const addUsd = roundUsd(safeDiv(num, rateNow, 0));
        goal.savedUsd = roundUsd((Number(goal.savedUsd) || 0) + addUsd);
        App.state.transactions.unshift({
          id: `tx_goal_${Date.now()}`,
          dateTime: getDateTimeForActiveMonth(goal.contributionDay || 5),
          title: goal.name,
          category: goal.type === 'travel' ? 'travel' : 'savings',
          tier: 'tertiary',
          amountUsd: addUsd,
          originalAmount: num,
          originalCurrency: App.state.currency,
          fxRateAtTime: rateNow,
          method: 'transfer',
          payer: 'joint',
          notes: tr(`goals.types.${goal.type || 'personal'}`),
          approvalStatus: 'approved',
          comments: [],
        });
        App.contributingGoalId = null;
        saveState();
        closeModalById('contributeGoalModal');
        renderAll();
        showToast(tr('toasts.goalContributed', { amount: fmt(addUsd), name: goal.name }));
      } finally {
        setTimeout(() => {
          App.inFlight.submit = false;
        }, 250);
      }
    });

    // Debt Strategy & Debt Card Actions (Pay, Edit, Delete)
    document.querySelectorAll('.strategy-box').forEach((box) => {
      box.addEventListener('click', () => {
        App.state.debtStrategy = box.dataset.strategy;
        saveState();
        renderGoalsAndDebtTab();
      });
    });

    document.getElementById('debtExtraInput').addEventListener('input', (e) => {
      App.state.debtExtraMonthlyUsd = Currency.toUsd(Math.max(0, Number(e.target.value) || 0), App.state.currency);
      saveState();
      renderGoalsAndDebtTab();
      renderSmartInsights(Analytics.computeMetrics(App.state));
    });

    document.getElementById('debtsListGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-debt-action]');
      if (!btn) return;
      const debtId = btn.closest('[data-debt-id]')?.dataset.debtId;
      const idx = App.state.debts.findIndex((d) => d.id === debtId);
      if (idx === -1) return;
      const debt = App.state.debts[idx];

      if (btn.dataset.debtAction === 'pay') {
        const payUsd = roundUsd(Math.min(Number(debt.balanceUsd) || 0, Number(debt.monthlyInstallmentUsd) || 0));
        if (payUsd <= 0) return;
        debt.balanceUsd = roundUsd(Math.max(0, (Number(debt.balanceUsd) || 0) - payUsd));
        const rateNow = Math.max(1e-6, Currency.getRate('USD', App.state.currency));
        App.state.transactions.unshift({
          id: `tx_debt_${Date.now()}`,
          dateTime: getDateTimeForActiveMonth(debt.dueDay || 15),
          title: debt.name,
          category: 'other',
          tier: 'primary',
          amountUsd: payUsd,
          originalAmount: Currency.roundForInput(payUsd * rateNow, App.state.currency),
          originalCurrency: App.state.currency,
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
        const removed = App.state.debts[idx];
        const name = removed.name;
        App.state.debts.splice(idx, 1);
        syncBillsAndDebtsIntoActiveMonth(false, true);
        saveState();
        renderAll();
        showToast(tr('toasts.debtDeleted', { name }), {
          onUndo: () => {
            App.state.debts.splice(Math.min(idx, App.state.debts.length), 0, removed);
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
        App.state.fairSplitMode = btn.dataset.splitMode;
        saveState();
        renderFairSplit(Analytics.computeMetrics(App.state));
      });
    });

    document.getElementById('fairSplitSettlement').addEventListener('click', (e) => {
      const btn = e.target.closest('#btnSettleFairSplit');
      if (!btn) return;
      const from = btn.dataset.from;
      const to = btn.dataset.to;
      const usd = Number(btn.dataset.usd) || 0;
      if (usd <= 0.01) return;
      const rateNow = Math.max(1e-6, Currency.getRate('USD', App.state.currency));
      App.state.transactions.unshift({
        id: `tx_settle_${Date.now()}`,
        dateTime: getDateTimeForActiveMonth(new Date().getDate()),
        title: tr('fairSplit.settlementTitle', { from: getPartnerLabel(from), to: getPartnerLabel(to) }),
        category: 'other',
        tier: 'primary',
        amountUsd: roundUsd(usd),
        originalAmount: Currency.roundForInput(usd * rateNow, App.state.currency),
        originalCurrency: App.state.currency,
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
      App.state.approvalThresholdUsd = Currency.toUsd(Math.max(0, Number(e.target.value) || 0), App.state.currency);
      saveState();
    });

    document.getElementById('approvalsList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-appr-action]');
      if (!btn) return;
      const act = btn.dataset.apprAction;
      if (act === 'approve-tx') {
        const tx = App.state.transactions.find((x) => x.id === btn.closest('[data-flagged-tx]')?.dataset.flaggedTx);
        if (tx) {
          tx.approvalStatus = 'approved';
          saveState();
          renderAll();
          showToast(tr('toasts.approvalUpdated'));
        }
        return;
      }
      const idx = App.state.approvals.findIndex((a) => a.id === btn.closest('[data-appr-id]')?.dataset.apprId);
      if (idx === -1) return;
      if (act === 'approve') {
        App.state.approvals[idx].status = 'approved';
        saveState();
        renderAll();
        showToast(tr('toasts.approvalUpdated'));
      } else if (act === 'decline') {
        App.state.approvals[idx].status = 'declined';
        saveState();
        renderAll();
        showToast(tr('toasts.approvalUpdated'));
      } else if (act === 'delete') {
        const removed = App.state.approvals[idx];
        const name = removed.title;
        App.state.approvals.splice(idx, 1);
        saveState();
        renderAll();
        showToast(tr('toasts.approvalDeleted', { name }), {
          onUndo: () => {
            App.state.approvals.splice(Math.min(idx, App.state.approvals.length), 0, removed);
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
      App.state.commitments.unshift({ id: `com_${Date.now()}`, text });
      inp.value = '';
      saveState();
      renderCoupleTab(Analytics.computeMetrics(App.state));
    });

    document.getElementById('commitmentsList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-com-action="delete"]');
      if (!btn) return;
      const id = btn.closest('[data-com-id]')?.dataset.comId;
      const idx = App.state.commitments.findIndex((c) => c.id === id);
      if (idx === -1) return;
      const removed = App.state.commitments[idx];
      App.state.commitments.splice(idx, 1);
      saveState();
      renderCoupleTab(Analytics.computeMetrics(App.state));
      showToast(tr('toasts.commitmentDeleted'), {
        onUndo: () => {
          App.state.commitments.splice(Math.min(idx, App.state.commitments.length), 0, removed);
          saveState();
          renderCoupleTab(Analytics.computeMetrics(App.state));
          showToast(tr('common.restored', { name: removed.text.slice(0, 32) }));
        },
      });
    });

    document.getElementById('btnSaveReview').addEventListener('click', () => {
      App.state.reviews = App.state.reviews || {};
      App.state.reviews[App.state.month] = document.getElementById('monthlyReviewTextarea').value;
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
          if (App.onbDraft.step < 4) {
            App.onbDraft.step += 1;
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
      document.getElementById('approvalProposerInput').value = App.state.activePartner || 'partner1';
      openModalById('addApprovalModal');
      setTimeout(() => document.getElementById('approvalItemInput').focus(), 40);
    });

    document.getElementById('txCurrencyInput').addEventListener('change', updateTxFxHint);

    // Modal 1 Submit: Add Budget Item
    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => setModalMode(btn.dataset.inputMode));
    });
    document.getElementById('newExpenseAmount').addEventListener('input', () => updateModalPreview(Analytics.computeMetrics(App.state)));
    document.getElementById('newExpensePercent').addEventListener('input', () => updateModalPreview(Analytics.computeMetrics(App.state)));

    document.getElementById('addExpenseForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('newExpenseName').value.trim();
      if (!name) return;
      const snap = ensureActiveSnapshot();
      const m = Analytics.computeMetrics(App.state);
      const amountUsd =
        App.modalInputMode === 'percent'
          ? m.totalIncomeUsd * (Math.max(0, Number(document.getElementById('newExpensePercent').value) || 0) / 100)
          : Currency.toUsd(Math.max(0, Number(document.getElementById('newExpenseAmount').value) || 0), App.state.currency);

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
      if (App.inFlight.submit) return;
      const title = document.getElementById('txTitleInput').value.trim();
      if (!title) return;
      const origCurrency = document.getElementById('txCurrencyInput').value || App.state.currency;
      const origAmount = clampNum(document.getElementById('txAmountInput').value, 0, 1e12);
      if (origAmount <= 0) return;

      App.inFlight.submit = true;
      const btnSave = document.getElementById('btnSaveTx');
      if (btnSave) btnSave.disabled = true;

      try {
        const existingTx = App.editing.tx ? App.state.transactions.find((x) => x.id === App.editing.tx) : null;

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
            const exceedsThreshold = App.state.approvalThresholdUsd > 0 && amountUsd >= App.state.approvalThresholdUsd;
            if (existingTx.approvalStatus !== 'approved') {
              existingTx.approvalStatus = exceedsThreshold ? 'pending' : 'standard';
            } else if (exceedsThreshold && amountUsd > prevAmountUsd + 0.01) {
              existingTx.approvalStatus = 'pending';
            }
          }
          showToast(tr('toasts.txUpdated', { name: title }));
        } else {
          const needsApproval = App.state.approvalThresholdUsd > 0 && amountUsd >= App.state.approvalThresholdUsd;
          App.state.transactions.unshift({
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

        App.editing.tx = null;
        saveState();
        closeModalById('addTxModal');
        renderAll();
      } finally {
        setTimeout(() => {
          App.inFlight.submit = false;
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
        amountUsd: Currency.toUsd(Math.max(0, Number(document.getElementById('billAmountInput').value) || 0), App.state.currency),
        dueDay: Math.max(1, Math.min(28, Number(document.getElementById('billDueDayInput').value) || 1)),
        freq: document.getElementById('billFreqInput').value,
        payer: document.getElementById('billPayerInput').value,
        syncToBudget: document.getElementById('billSyncBudgetInput').checked,
      };

      if (App.editing.bill) {
        const b = App.state.recurringBills.find((x) => x.id === App.editing.bill);
        if (b) Object.assign(b, data);
        showToast(tr('toasts.billUpdated', { name }));
      } else {
        App.state.recurringBills.push({
          id: `bill_${Date.now()}`,
          ...data,
          startMonth: App.state.month,
          lastPaidMonth: '',
          paidMonths: {},
          paidTxIds: {},
        });
        showToast(tr('toasts.billAdded', { name }));
      }

      App.editing.bill = null;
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
        targetUsd: roundUsd(Currency.toUsd(Math.max(0.01, Number(document.getElementById('goalTargetInput').value) || 1), App.state.currency)),
        savedUsd: roundUsd(Currency.toUsd(Math.max(0, Number(document.getElementById('goalSavedInput').value) || 0), App.state.currency)),
        monthlyContributionUsd: roundUsd(Currency.toUsd(Math.max(0, Number(document.getElementById('goalMonthlyInput').value) || 0), App.state.currency)),
        deadline: document.getElementById('goalDeadlineInput').value,
      };

      if (App.editing.goal) {
        const g = App.state.savingsGoals.find((x) => x.id === App.editing.goal);
        if (g) Object.assign(g, data);
        showToast(tr('toasts.goalUpdated', { name }));
      } else {
        App.state.savingsGoals.push({ id: `goal_${Date.now()}`, ...data, contributionDay: 5 });
        showToast(tr('toasts.goalAdded', { name }));
      }

      App.editing.goal = null;
      saveState();
      closeModalById('addGoalModal');
      renderAll();
    });

    // Modal 5 Submit: Add or Edit Debt / Loan (With Auto-Sync)
    document.getElementById('addDebtForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('debtNameInput').value.trim();
      if (!name) return;
      const origUsd = roundUsd(Currency.toUsd(Math.max(0.01, Number(document.getElementById('debtOriginalInput').value) || 1), App.state.currency));
      const balUsd = roundUsd(Currency.toUsd(Math.max(0, Number(document.getElementById('debtBalanceInput').value) || 0), App.state.currency));
      const data = {
        name,
        originalUsd: Math.max(origUsd, balUsd),
        balanceUsd: balUsd,
        monthlyInstallmentUsd: roundUsd(Currency.toUsd(Math.max(0.01, Number(document.getElementById('debtInstallmentInput').value) || 1), App.state.currency)),
        apr: clampNum(document.getElementById('debtAprInput').value, 0, 100),
        dueDay: Math.max(1, Math.min(28, Number(document.getElementById('debtDueDayInput').value) || 15)),
        syncToBudget: document.getElementById('debtSyncBudgetInput').checked,
      };

      if (App.editing.debt) {
        const d = App.state.debts.find((x) => x.id === App.editing.debt);
        if (d) Object.assign(d, data);
        showToast(tr('toasts.debtUpdated', { name }));
      } else {
        App.state.debts.push({ id: `debt_${Date.now()}`, ...data });
        showToast(tr('toasts.debtAdded', { name }));
      }

      App.editing.debt = null;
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
      App.state.approvals.unshift({
        id: `appr_${Date.now()}`,
        title,
        amountUsd: roundUsd(Currency.toUsd(Math.max(0.01, Number(document.getElementById('approvalAmountInput').value) || 1), App.state.currency)),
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
    document.body.dataset.activeTab = 'overview';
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
    if (App.isFreshUserWithoutStorage && App.state.onboardingCompleted !== true) {
      openOnboarding(1, false);
    }

    // Cross-tab instant sync
    Sync.initCrossTabSync((externalState) => {
      App.state = normalizeState(externalState, true);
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
        App.inFlight.push ||
        App.inFlight.pull ||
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
        if (App.inFlight.push || Sync.hasPendingPush()) return;

        // Do not advance lastSyncedAt until we verify no concurrent local edit happened and actually apply state
        const res = await Sync.pullFromCloud({ commitSyncStamp: false });
        if (res && res.ok && res.state && !App.inFlight.push && !Sync.hasPendingPush()) {
          Sync.markSyncedAt(res.updatedAt);
          const nextState = normalizeState(res.state, true);
          if (JSON.stringify(nextState) !== JSON.stringify(App.state)) {
            App.state = nextState;
            App.state.onboardingCompleted = true;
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
