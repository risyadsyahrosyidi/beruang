/* ==========================================================================
   BERUANG v4.0 PRO — Financial Intelligence & Analytics Engine
   Upgrades: Precision Math Guards, Compound 5Y Savings Projection,
   Emergency Fund Runway, Cross-Month Bill Accuracy, Non-Settlement Calendar,
   Monthly Snapshots, Historical FX Lock, Multi-Month Trends, Fair Split,
   Debt Snowball/Avalanche, and Proactive Burn Rate Insights
   ========================================================================== */

(function () {
  window.BERUANG = window.BERUANG || {};

  function M() {
    return (
      window.BERUANG.MathUtils || {
        safeNum: (v, f = 0) => (Number.isFinite(Number(v)) ? Number(v) : f),
        roundCents: (n) => Math.round(((Number(n) || 0) + Number.EPSILON) * 100) / 100,
        roundUsd: (n) => Math.round(((Number(n) || 0) + Number.EPSILON) * 1e6) / 1e6,
        clampNum: (v, min, max) => Math.min(max, Math.max(min, Number(v) || 0)),
        safeDiv: (a, b, f = 0) => (Math.abs(Number(b) || 0) < 1e-9 ? f : (Number(a) || 0) / Number(b)),
      }
    );
  }

  function getCurrentYearMonth() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }

  function getPrevMonthStr(ym, offset = 1) {
    const parts = String(ym || getCurrentYearMonth()).split('-').map(Number);
    const y = M().clampNum(parts[0] || new Date().getFullYear(), 1970, 2200);
    const mo = M().clampNum(parts[1] || 1, 1, 12);
    const d = new Date(y, mo - 1 - offset, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function daysInMonth(year, monthIndexZeroBased) {
    const y = M().clampNum(year, 1970, 2200);
    const m = M().clampNum(monthIndexZeroBased, 0, 11);
    return new Date(y, m + 1, 0).getDate();
  }

  function clampDay(year, monthIndexZeroBased, day) {
    const maxD = daysInMonth(year, monthIndexZeroBased);
    return Math.max(1, Math.min(maxD, Math.round(M().safeNum(day, 1))));
  }

  function dateKey(year, monthIndexZeroBased, day) {
    return `${year}-${String(monthIndexZeroBased + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  /* ------------------------------------------------------------------------
     Cross-Month Recurring Bill Helpers (Multi-Month Paid History & Frequencies)
     ------------------------------------------------------------------------ */
  function isBillPaidInMonth(bill, ym) {
    if (!bill || !ym) return false;
    if (bill.paidMonths && typeof bill.paidMonths === 'object') {
      if (Object.prototype.hasOwnProperty.call(bill.paidMonths, ym)) {
        return Boolean(bill.paidMonths[ym]);
      }
    }
    return bill.lastPaidMonth === ym;
  }

  function isBillDueInMonth(bill, year, monthIndexZeroBased) {
    if (!bill) return false;
    const freq = String(bill.freq || 'monthly').toLowerCase();
    if (freq === 'monthly' || freq === 'weekly') return true;

    const anchorStr = /^\d{4}-\d{2}$/.test(String(bill.startMonth || ''))
      ? bill.startMonth
      : /^\d{4}-\d{2}$/.test(String(bill.lastPaidMonth || ''))
      ? bill.lastPaidMonth
      : null;

    let anchorY = year;
    let anchorM = 0; // default Jan for quarterly/yearly if unanchored
    if (anchorStr) {
      const [ay, am] = anchorStr.split('-').map(Number);
      if (ay && am) {
        anchorY = ay;
        anchorM = am - 1;
      }
    }

    if (freq === 'quarterly') {
      const diff = (year * 12 + monthIndexZeroBased) - (anchorY * 12 + anchorM);
      return ((diff % 3) + 3) % 3 === 0;
    }
    if (freq === 'yearly') {
      return monthIndexZeroBased === anchorM;
    }
    return true;
  }

  function getBillDueDaysInMonth(bill, year, monthIndexZeroBased) {
    if (!isBillDueInMonth(bill, year, monthIndexZeroBased)) return [];
    const maxD = daysInMonth(year, monthIndexZeroBased);
    const baseDay = clampDay(year, monthIndexZeroBased, bill.dueDay || 1);
    const freq = String(bill.freq || 'monthly').toLowerCase();
    if (freq === 'weekly') {
      const startDay = ((baseDay - 1) % 7) + 1;
      const days = [];
      for (let d = startDay; d <= maxD; d += 7) {
        days.push(d);
      }
      return days;
    }
    return [baseDay];
  }

  /* ------------------------------------------------------------------------
     Compound Interest Future Value (Monthly Contributions over N Months)
     ------------------------------------------------------------------------ */
  function computeCompoundFutureValue(monthlyContributionUsd, annualReturnPct, months = 60) {
    const { safeNum, roundCents, clampNum } = M();
    const pmt = clampNum(monthlyContributionUsd, 0, 1e9);
    const apr = clampNum(annualReturnPct, 0, 30);
    const n = Math.max(1, Math.round(safeNum(months, 60)));
    if (pmt <= 0) return 0;
    const r = apr / 100 / 12;
    if (r <= 1e-9) return roundCents(pmt * n);
    const fv = pmt * ((Math.pow(1 + r, n) - 1) / r);
    return roundCents(clampNum(fv, 0, 1e12));
  }

  /* ------------------------------------------------------------------------
     Monthly Snapshot Accessor
     ------------------------------------------------------------------------ */
  function getMonthBudget(state, ym) {
    const targetMonth = ym || state.month;
    if (state.monthlyBudgets && state.monthlyBudgets[targetMonth]) {
      return state.monthlyBudgets[targetMonth];
    }
    return {
      incomeUsd: state.incomeUsd || { partner1: 0, partner2: 0, extra: 0 },
      ratios: state.ratios || { primary: 50, secondary: 30, tertiary: 20 },
      expenses: state.expenses || [],
    };
  }

  /* ------------------------------------------------------------------------
     Historical FX-Locked Transaction Display Value
     ------------------------------------------------------------------------ */
  function getTxDisplayAmount(tx, activeCurrency, Currency) {
    const { safeNum, clampNum } = M();
    if (
      tx &&
      tx.originalCurrency &&
      Number.isFinite(Number(tx.originalAmount)) &&
      tx.originalCurrency === activeCurrency
    ) {
      return {
        amount: clampNum(tx.originalAmount, 0, 1e12),
        isExactLocked: true,
        origCurrency: tx.originalCurrency,
        origAmount: clampNum(tx.originalAmount, 0, 1e12),
        fxRateAtTime: Math.max(1e-6, safeNum(tx.fxRateAtTime, 1)),
      };
    }
    return {
      amount: Currency.fromUsd(clampNum(tx?.amountUsd, 0, 1e12), activeCurrency),
      isExactLocked: false,
      origCurrency: tx?.originalCurrency || 'USD',
      origAmount: clampNum(tx?.originalAmount ?? tx?.amountUsd ?? 0, 0, 1e12),
      fxRateAtTime: Math.max(1e-6, safeNum(tx?.fxRateAtTime, 1)),
    };
  }

  /* ------------------------------------------------------------------------
     1. Core Monthly Metrics + Compound 5Y + Emergency Fund Runway
     ------------------------------------------------------------------------ */
  function computeMetrics(state) {
    const { safeNum, roundCents, roundUsd, clampNum, safeDiv } = M();
    const activeMonth = state.month || getCurrentYearMonth();
    const prevMonth = getPrevMonthStr(activeMonth, 1);
    const snap = getMonthBudget(state, activeMonth);

    const inc1 = clampNum(snap.incomeUsd?.partner1, 0, 1e11);
    const inc2 = clampNum(snap.incomeUsd?.partner2, 0, 1e11);
    const incExtra = clampNum(snap.incomeUsd?.extra, 0, 1e11);
    const totalIncomeUsd = roundUsd(inc1 + inc2 + incExtra);

    const ratios = {
      primary: clampNum(snap.ratios?.primary, 0, 100),
      secondary: clampNum(snap.ratios?.secondary, 0, 100),
      tertiary: clampNum(snap.ratios?.tertiary, 0, 100),
    };
    const targetsUsd = {
      primary: roundUsd(totalIncomeUsd * (ratios.primary / 100)),
      secondary: roundUsd(totalIncomeUsd * (ratios.secondary / 100)),
      tertiary: roundUsd(totalIncomeUsd * (ratios.tertiary / 100)),
    };

    const expenses = Array.isArray(snap.expenses) ? snap.expenses : [];
    const plannedUsd = { primary: 0, secondary: 0, tertiary: 0 };
    const plannedByCategory = {};
    let paidCount = 0;

    expenses.forEach((item) => {
      const amt = clampNum(item.amountUsd, 0, 1e11);
      if (plannedUsd[item.tier] !== undefined) plannedUsd[item.tier] = roundUsd(plannedUsd[item.tier] + amt);
      plannedByCategory[item.category] = roundUsd((plannedByCategory[item.category] || 0) + amt);
      if (item.paid) paidCount += 1;
    });

    const actualUsd = { primary: 0, secondary: 0, tertiary: 0 };
    const actualByCategory = {};
    const actualByTierAndCategory = {};
    const prevByCategory = {};
    const monthTransactions = [];
    let pendingTxApprovals = 0;
    let pendingTxApprovalsAll = 0;

    (state.transactions || []).forEach((tx) => {
      if (!tx || typeof tx !== 'object') return;
      const amt = clampNum(tx.amountUsd, 0, 1e11);
      const txYm = String(tx.dateTime || '').slice(0, 7);
      if (tx.approvalStatus === 'pending') pendingTxApprovalsAll += 1;
      if (txYm === activeMonth) {
        monthTransactions.push(tx);
        if (!tx.isSettlement) {
          if (actualUsd[tx.tier] !== undefined) actualUsd[tx.tier] = roundUsd(actualUsd[tx.tier] + amt);
          actualByCategory[tx.category] = roundUsd((actualByCategory[tx.category] || 0) + amt);
          const tcKey = `${tx.tier}:${tx.category}`;
          actualByTierAndCategory[tcKey] = roundUsd((actualByTierAndCategory[tcKey] || 0) + amt);
        }
        if (tx.approvalStatus === 'pending') pendingTxApprovals += 1;
      } else if (txYm === prevMonth && !tx.isSettlement) {
        prevByCategory[tx.category] = roundUsd((prevByCategory[tx.category] || 0) + amt);
      }
    });

    const totalPlannedUsd = roundUsd(plannedUsd.primary + plannedUsd.secondary + plannedUsd.tertiary);
    const totalActualUsd = roundUsd(actualUsd.primary + actualUsd.secondary + actualUsd.tertiary);

    const effectiveCommittedUsd = Math.max(totalPlannedUsd, totalActualUsd);
    const remainingUsd = roundUsd(totalIncomeUsd - totalPlannedUsd);
    const actualRemainingUsd = roundUsd(totalIncomeUsd - totalActualUsd);

    const spentPct =
      totalIncomeUsd > 0
        ? clampNum(safeDiv(effectiveCommittedUsd, totalIncomeUsd, 0) * 100, 0, 999)
        : effectiveCommittedUsd > 0
        ? 999
        : 0;
    const plannedPct = clampNum(safeDiv(totalPlannedUsd, totalIncomeUsd, 0) * 100, 0, 999);
    const actualPct = clampNum(safeDiv(totalActualUsd, totalIncomeUsd, 0) * 100, 0, 999);

    const allCats = Array.from(new Set([...Object.keys(plannedByCategory), ...Object.keys(actualByCategory)]));
    const categoryComparison = allCats
      .map((cat) => {
        const budget = plannedByCategory[cat] || 0;
        const actual = actualByCategory[cat] || 0;
        const prev = prevByCategory[cat] || 0;
        const remaining = roundUsd(budget - actual);
        const pctUsed = budget > 0 ? clampNum(safeDiv(actual, budget, 0) * 100, 0, 999) : actual > 0 ? 150 : 0;
        const matchingItem = expenses.find((e) => e.category === cat);
        const matchingTx = monthTransactions.find((x) => x.category === cat);
        const tier = matchingItem ? matchingItem.tier : matchingTx ? matchingTx.tier : 'primary';
        return { category: cat, tier, budget, actual, prev, remaining, pctUsed };
      })
      .sort((a, b) => b.budget + b.actual - (a.budget + a.actual));

    // Compound Interest 5-Year Savings Projection (strictly bounded by Income - Consumption; zero on deficit/no-income)
    const expectedReturnPct = clampNum(state.expectedReturnPct ?? 6, 0, 30);
    const goalMonthlyTotalUsd = roundUsd(
      (state.savingsGoals || []).reduce((sum, g) => sum + clampNum(g.monthlyContributionUsd, 0, 1e10), 0)
    );
    const plannedConsumptionUsd = roundUsd(plannedUsd.primary + plannedUsd.secondary);
    const actualConsumptionUsd = roundUsd(actualUsd.primary + actualUsd.secondary);
    const effectiveConsumptionUsd = Math.max(plannedConsumptionUsd, actualConsumptionUsd);
    const maxSaveableFromIncomeUsd = roundUsd(Math.max(0, totalIncomeUsd - effectiveConsumptionUsd));
    const monthlySavingsBaseUsd = Math.max(plannedUsd.tertiary, actualUsd.tertiary);
    const rawWealthBuildUsd = roundUsd(Math.max(0, monthlySavingsBaseUsd + Math.max(0, remainingUsd)));
    const monthlyWealthBuildUsd =
      totalIncomeUsd <= 0
        ? 0
        : roundUsd(Math.min(maxSaveableFromIncomeUsd, Math.max(0, rawWealthBuildUsd)));
    const annualSavingsUsd = roundUsd(monthlyWealthBuildUsd * 12);
    const fiveYearSavingsUsd = computeCompoundFutureValue(monthlyWealthBuildUsd, expectedReturnPct, 60);

    // Emergency Fund Runway (Months of Essential Primary Coverage)
    const totalEmergencyFundUsd = roundUsd(
      (state.savingsGoals || [])
        .filter((g) => g.type === 'emergency')
        .reduce((sum, g) => sum + clampNum(g.savedUsd, 0, 1e11), 0)
    );
    const avgPrimaryMonthlySpendUsd = roundUsd(
      Math.max(plannedUsd.primary, actualUsd.primary, targetsUsd.primary > 0 && plannedUsd.primary === 0 ? targetsUsd.primary : 0)
    );
    const efRunwayMonths =
      avgPrimaryMonthlySpendUsd > 0
        ? clampNum(roundCents(safeDiv(totalEmergencyFundUsd, avgPrimaryMonthlySpendUsd, 0)), 0, 999)
        : 0;

    // Health warning status
    const worstRemainingUsd = Math.min(remainingUsd, actualRemainingUsd);
    let healthLevel = 'healthy';
    if (totalIncomeUsd <= 0) {
      healthLevel = effectiveCommittedUsd > 0 ? 'deficit' : 'no-income';
    } else if (worstRemainingUsd < -0.005) {
      healthLevel = 'deficit';
    } else if (spentPct >= 94) {
      healthLevel = 'danger';
    } else if (spentPct >= 85) {
      healthLevel = 'caution';
    }

    const overPillars = [];
    ['primary', 'secondary', 'tertiary'].forEach((tier) => {
      const usedTier = Math.max(plannedUsd[tier], actualUsd[tier]);
      if (totalIncomeUsd > 0 && usedTier > targetsUsd[tier] + 0.01) {
        overPillars.push({ tier, overUsd: roundUsd(usedTier - targetsUsd[tier]) });
      }
    });

    let harmony = 100;
    if (totalIncomeUsd <= 0) {
      harmony = 0;
    } else {
      if (worstRemainingUsd < 0) {
        harmony -= Math.min(55, safeDiv(Math.abs(worstRemainingUsd), totalIncomeUsd, 0) * 180 + 25);
      } else if (spentPct > 94) {
        harmony -= 15;
      }
      ['primary', 'secondary'].forEach((tier) => {
        const usedTier = Math.max(plannedUsd[tier], actualUsd[tier]);
        if (usedTier > targetsUsd[tier]) {
          const overRatio = safeDiv(usedTier - targetsUsd[tier], totalIncomeUsd, 0);
          harmony -= Math.min(25, overRatio * 120);
        }
      });
      if (monthlySavingsBaseUsd < targetsUsd.tertiary * 0.65) {
        harmony -= 10;
      }
    }
    harmony = Math.max(0, Math.min(100, Math.round(safeNum(harmony, 0))));

    const pendingProposals = (state.approvals || []).filter((a) => a.status === 'pending').length;

    return {
      activeMonth,
      hasOwnSnapshot: Boolean(state.monthlyBudgets && state.monthlyBudgets[activeMonth]),
      inc1,
      inc2,
      incExtra,
      totalIncomeUsd,
      ratios,
      targetsUsd,
      expenses,
      spentUsd: plannedUsd,
      plannedUsd,
      actualUsd,
      totalExpensesUsd: totalPlannedUsd,
      totalPlannedUsd,
      totalActualUsd,
      effectiveCommittedUsd,
      remainingUsd,
      actualRemainingUsd,
      worstRemainingUsd,
      spentPct,
      plannedPct,
      actualPct,
      paidCount,
      totalItems: expenses.length,
      monthTransactions,
      categoryComparison,
      plannedByCategory,
      actualByCategory,
      actualByTierAndCategory,
      prevByCategory,
      annualSavingsUsd,
      fiveYearSavingsUsd,
      expectedReturnPct,
      totalEmergencyFundUsd,
      avgPrimaryMonthlySpendUsd,
      efRunwayMonths,
      goalMonthlyTotalUsd,
      healthLevel,
      overPillars,
      harmony,
      pendingApprovalsTotal: pendingProposals + pendingTxApprovalsAll,
      pendingTxApprovals,
      pendingTxApprovalsAll,
      pendingProposals,
    };
  }

  /* ------------------------------------------------------------------------
     2. Multi-Month Cashflow Trend (6 or 12 Months)
     ------------------------------------------------------------------------ */
  function computeMonthlyTrends(state, monthsCount = 6, locale = 'en-US') {
    const { clampNum, roundUsd, safeDiv } = M();
    const result = [];
    const baseYm = state.month || getCurrentYearMonth();
    const count = monthsCount === 12 ? 12 : 6;

    for (let i = count - 1; i >= 0; i--) {
      const ym = getPrevMonthStr(baseYm, i);
      const snap = state.monthlyBudgets && state.monthlyBudgets[ym];
      const incUsd = snap
        ? roundUsd(
            clampNum(snap.incomeUsd?.partner1, 0, 1e11) +
              clampNum(snap.incomeUsd?.partner2, 0, 1e11) +
              clampNum(snap.incomeUsd?.extra, 0, 1e11)
          )
        : 0;

      let consumptionUsd = 0;
      let tertiaryActualUsd = 0;
      (state.transactions || []).forEach((tx) => {
        if (tx.isSettlement || !String(tx.dateTime || '').startsWith(ym)) return;
        const amt = clampNum(tx.amountUsd, 0, 1e11);
        if (tx.tier === 'tertiary') tertiaryActualUsd = roundUsd(tertiaryActualUsd + amt);
        else consumptionUsd = roundUsd(consumptionUsd + amt);
      });

      if (consumptionUsd === 0 && tertiaryActualUsd === 0 && snap && snap.historicalActual) {
        consumptionUsd = clampNum(snap.historicalActual.spendUsd, 0, 1e11);
        tertiaryActualUsd = clampNum(snap.historicalActual.savingsUsd, 0, 1e11);
      }

      const netSavingsUsd =
        incUsd > 0 ? roundUsd(Math.max(0, incUsd - consumptionUsd)) : roundUsd(Math.max(0, tertiaryActualUsd));
      const savingsRate = clampNum(safeDiv(netSavingsUsd, incUsd, 0) * 100, 0, 100);

      const [y, mo] = ym.split('-').map(Number);
      const shortLabel = new Date(y, (mo || 1) - 1, 1).toLocaleDateString(locale, { month: 'short' });

      result.push({
        ym,
        shortLabel,
        year: y,
        incomeUsd: incUsd,
        actualSpendUsd: consumptionUsd,
        netSavingsUsd,
        savingsRate,
        isActive: ym === baseYm,
      });
    }

    return result;
  }

  /* ------------------------------------------------------------------------
     3. Fair Split Calculator (Proportional by Income or 50/50)
     ------------------------------------------------------------------------ */
  function computeFairSplit(state, m, mode = 'proportional') {
    const { clampNum, roundCents, roundUsd, safeDiv } = M();
    const partnerSum = roundUsd(m.inc1 + m.inc2);
    const p1SharePct =
      mode === 'equal' || partnerSum <= 0
        ? 50
        : roundCents(clampNum(safeDiv(m.inc1, partnerSum, 0.5) * 100, 0, 100));
    const p2SharePct = roundCents(100 - p1SharePct);

    let jointPaidUsd = 0;
    let p1OutOfPocketUsd = 0;
    let p2OutOfPocketUsd = 0;
    let p1SettlementCreditUsd = 0;
    let p2SettlementCreditUsd = 0;

    (m.monthTransactions || []).forEach((tx) => {
      const amt = clampNum(tx.amountUsd, 0, 1e11);
      if (tx.isSettlement) {
        if (tx.settlementFrom === 'partner1') p1SettlementCreditUsd = roundUsd(p1SettlementCreditUsd + amt);
        else if (tx.settlementFrom === 'partner2') p2SettlementCreditUsd = roundUsd(p2SettlementCreditUsd + amt);
        return;
      }
      if (tx.payer === 'partner1') p1OutOfPocketUsd = roundUsd(p1OutOfPocketUsd + amt);
      else if (tx.payer === 'partner2') p2OutOfPocketUsd = roundUsd(p2OutOfPocketUsd + amt);
      else jointPaidUsd = roundUsd(jointPaidUsd + amt);
    });

    const outOfPocketTotalUsd = roundUsd(p1OutOfPocketUsd + p2OutOfPocketUsd);
    const totalHouseholdSpendUsd = roundUsd(jointPaidUsd + outOfPocketTotalUsd);

    const p1FairShareUsd = roundUsd(outOfPocketTotalUsd * (p1SharePct / 100));
    const p2FairShareUsd = roundUsd(outOfPocketTotalUsd * (p2SharePct / 100));

    const p1EffectivePaid = roundUsd(p1OutOfPocketUsd + p1SettlementCreditUsd - p2SettlementCreditUsd);
    const p2EffectivePaid = roundUsd(p2OutOfPocketUsd + p2SettlementCreditUsd - p1SettlementCreditUsd);

    const p1DiffUsd = roundUsd(p1EffectivePaid - p1FairShareUsd);
    const p2DiffUsd = roundUsd(p2EffectivePaid - p2FairShareUsd);

    let transferFrom = null;
    let transferTo = null;
    let transferAmountUsd = 0;

    if (p1DiffUsd > 0.5) {
      transferFrom = 'partner2';
      transferTo = 'partner1';
      transferAmountUsd = p1DiffUsd;
    } else if (p2DiffUsd > 0.5) {
      transferFrom = 'partner1';
      transferTo = 'partner2';
      transferAmountUsd = p2DiffUsd;
    }

    return {
      mode,
      p1SharePct,
      p2SharePct,
      jointPaidUsd,
      p1OutOfPocketUsd: p1EffectivePaid,
      p2OutOfPocketUsd: p2EffectivePaid,
      outOfPocketTotalUsd,
      totalHouseholdSpendUsd,
      p1FairShareUsd,
      p2FairShareUsd,
      p1DiffUsd,
      p2DiffUsd,
      transferFrom,
      transferTo,
      transferAmountUsd,
    };
  }

  /* ------------------------------------------------------------------------
     4. Debt Snowball vs Debt Avalanche Payoff Simulator (Clamped Anti-Inf)
     ------------------------------------------------------------------------ */
  function estimateSingleDebtMonths(balanceUsd, monthlyUsd, apr) {
    const { clampNum } = M();
    let bal = clampNum(balanceUsd, 0, 1e11);
    const pmt = clampNum(monthlyUsd, 0, 1e10);
    const r = clampNum(apr, 0, 100) / 100 / 12;
    if (bal <= 0.01) return 0;
    if (pmt <= 0) return 600;
    let months = 0;
    while (bal > 0.01 && months < 600) {
      const interest = bal * r;
      if (pmt <= interest && r > 0) return 600;
      bal = bal + interest - pmt;
      months += 1;
    }
    return months;
  }

  function simulateDebtStrategy(debts, extraMonthlyUsd, mode) {
    const { clampNum, roundCents } = M();
    const active = (debts || [])
      .filter((d) => clampNum(d.balanceUsd, 0, 1e11) > 0.01)
      .map((d) => ({
        id: d.id,
        name: d.name,
        balance: clampNum(d.balanceUsd, 0, 1e11),
        minPayment: Math.max(0.01, clampNum(d.monthlyInstallmentUsd, 0.01, 1e10)),
        apr: clampNum(d.apr, 0, 100),
      }));

    if (active.length === 0) return { months: 0, totalInterestUsd: 0, order: [] };

    const comparator =
      mode === 'avalanche'
        ? (a, b) => b.apr - a.apr || a.balance - b.balance
        : (a, b) => a.balance - b.balance || b.apr - a.apr;

    const order = active
      .slice()
      .sort(comparator)
      .map((d) => ({ id: d.id, name: d.name, apr: d.apr, balance: d.balance }));

    const working = active.slice().sort(comparator).map((d) => ({ ...d }));
    const totalBudget =
      working.reduce((s, d) => s + d.minPayment, 0) + clampNum(extraMonthlyUsd, 0, 1e10);

    let months = 0;
    let totalInterestUsd = 0;

    while (working.some((d) => d.balance > 0.01) && months < 600) {
      months += 1;
      let pool = totalBudget;

      working.forEach((d) => {
        if (d.balance <= 0.01) return;
        const interest = d.balance * (d.apr / 100 / 12);
        d.balance = Math.min(1e12, d.balance + interest);
        totalInterestUsd = Math.min(1e12, totalInterestUsd + interest);
      });

      working.forEach((d) => {
        if (d.balance <= 0.01) return;
        const pay = Math.min(d.balance, d.minPayment, pool);
        d.balance -= pay;
        pool -= pay;
      });

      if (pool > 0.01) {
        const sortedOpen = working.filter((d) => d.balance > 0.01).sort(comparator);
        for (const target of sortedOpen) {
          if (pool <= 0.01) break;
          const extraPay = Math.min(target.balance, pool);
          target.balance -= extraPay;
          pool -= extraPay;
        }
      }
    }

    return { months, totalInterestUsd: roundCents(totalInterestUsd), order };
  }

  /* ------------------------------------------------------------------------
     5. Household Financial Calendar (Excludes Settlement Transfers from Expenses)
     ------------------------------------------------------------------------ */
  function buildCalendarEvents(state, year, monthIndex, helpers) {
    const eventsByDate = {};
    const pushEvent = (day, evt) => {
      const d = clampDay(year, monthIndex, day);
      const key = dateKey(year, monthIndex, d);
      if (!eventsByDate[key]) eventsByDate[key] = [];
      eventsByDate[key].push(evt);
    };

    const ym = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
    const snap = getMonthBudget(state, ym);

    if ((snap.incomeUsd?.partner1 || 0) > 0) {
      pushEvent(state.paydays?.partner1 || 25, {
        type: 'income',
        title: helpers.tr('calendar.paydayEvent', { partner: helpers.getPartnerLabel('partner1') }),
        amountUsd: snap.incomeUsd.partner1,
        meta: helpers.tr('calendar.legendIncome'),
      });
    }
    if ((snap.incomeUsd?.partner2 || 0) > 0) {
      pushEvent(state.paydays?.partner2 || 28, {
        type: 'income',
        title: helpers.tr('calendar.paydayEvent', { partner: helpers.getPartnerLabel('partner2') }),
        amountUsd: snap.incomeUsd.partner2,
        meta: helpers.tr('calendar.legendIncome'),
      });
    }

    (state.recurringBills || []).forEach((bill) => {
      const dueDays = getBillDueDaysInMonth(bill, year, monthIndex);
      if (dueDays.length === 0) return;
      const isPaidThisMonth = isBillPaidInMonth(bill, ym);
      dueDays.forEach((dueDay) => {
        pushEvent(dueDay, {
          type: 'due',
          title: helpers.tr('calendar.billEvent', { name: helpers.getBillName(bill) }),
          amountUsd: bill.amountUsd,
          meta: isPaidThisMonth ? helpers.tr('recurring.statusPaid') : helpers.tr('calendar.legendDue'),
          paid: isPaidThisMonth,
        });
      });
    });

    (state.savingsGoals || []).forEach((goal, idx) => {
      if ((Number(goal.monthlyContributionUsd) || 0) <= 0) return;
      pushEvent(goal.contributionDay || Math.min(28, 3 + idx * 2), {
        type: 'savings',
        title: helpers.tr('calendar.savingsEvent', { name: helpers.getGoalName(goal) }),
        amountUsd: goal.monthlyContributionUsd,
        meta: helpers.tr('calendar.legendSavings'),
      });
    });

    (state.debts || []).forEach((debt) => {
      if ((Number(debt.balanceUsd) || 0) <= 0.01) return;
      pushEvent(debt.dueDay || 15, {
        type: 'due',
        title: helpers.tr('calendar.debtEvent', { name: debt.name }),
        amountUsd: debt.monthlyInstallmentUsd,
        meta: `${debt.apr}% ${helpers.tr('debt.aprLabel')}`,
      });
    });

    (state.transactions || []).forEach((tx) => {
      // Do not show internal Fair Split settlements as shopping expense dots
      if (tx.isSettlement) return;
      if (!tx.dateTime || !tx.dateTime.startsWith(ym)) return;
      const dayPart = Number(tx.dateTime.slice(8, 10)) || 1;
      pushEvent(dayPart, {
        type: tx.tier === 'tertiary' ? 'savings' : 'expense',
        title: tx.title,
        amountUsd: tx.amountUsd,
        meta: `${helpers.tr(`categories.${tx.category}`)} · ${helpers.getPartnerLabel(tx.payer)}`,
      });
    });

    return eventsByDate;
  }

  /* ------------------------------------------------------------------------
     6. Proactive Smart Insights (Burn Rate + Runway + Current-Month Bills Only)
     ------------------------------------------------------------------------ */
  function generateSmartInsights(state, m, helpers) {
    const { safeDiv, roundCents } = M();
    const insights = [];
    const { tr, fmt } = helpers;
    const currentYm = getCurrentYearMonth();

    // 1. Proactive Burn Rate Alert (active current month only)
    const variableCats = new Set(['groceries', 'dining', 'entertainment', 'home', 'transport', 'gifts', 'other']);
    const [yr, mo] = String(state.month || currentYm).split('-').map(Number);
    const totalDays = daysInMonth(yr, (mo || 1) - 1);
    const now = new Date();

    if (state.month === currentYm) {
      let maxTxDay = now.getDate();
      m.monthTransactions.forEach((tx) => {
        if (tx.isSettlement) return;
        const d = Number(String(tx.dateTime || '').slice(8, 10)) || 1;
        if (d > maxTxDay) maxTxDay = d;
      });
      const effectiveDay = Math.min(totalDays, Math.max(1, maxTxDay));
      const monthPct = Math.round(safeDiv(effectiveDay, totalDays, 0) * 100);
      const daysLeft = Math.max(1, totalDays - effectiveDay);

      if (monthPct <= 75) {
        let worstBurn = null;
        m.categoryComparison.forEach((row) => {
          if (!variableCats.has(row.category) || row.budget <= 10 || row.actual <= 0) return;
          const usedPct = safeDiv(row.actual, row.budget, 0) * 100;
          const paceGap = usedPct - monthPct;
          if (usedPct >= 65 && paceGap >= 25 && (!worstBurn || paceGap > worstBurn.paceGap)) {
            worstBurn = { ...row, usedPct: Math.round(usedPct), paceGap };
          }
        });

        if (worstBurn) {
          const safeDailyUsd = roundCents(safeDiv(Math.max(0, worstBurn.remaining), daysLeft, 0));
          insights.push({
            severity: worstBurn.usedPct >= 90 ? 'alert' : 'warn',
            tag: 'BURN RATE',
            text: tr('smartInsights.burnRate', {
              day: effectiveDay,
              monthPct,
              category: tr(`categories.${worstBurn.category}`),
              pct: worstBurn.usedPct,
              daily: fmt(safeDailyUsd),
            }),
          });
        }
      }
    }

    // 2. Emergency Fund Runway Insight
    if (m.avgPrimaryMonthlySpendUsd > 0) {
      const runwayStr = m.efRunwayMonths.toFixed(1);
      if (m.efRunwayMonths < 3) {
        insights.push({
          severity: 'warn',
          tag: 'RUNWAY',
          text: tr('smartInsights.runwayLow', { months: runwayStr, saved: fmt(m.totalEmergencyFundUsd) }),
        });
      } else {
        insights.push({
          severity: 'good',
          tag: 'RUNWAY',
          text: tr('smartInsights.runwayHealthy', { months: runwayStr, saved: fmt(m.totalEmergencyFundUsd) }),
        });
      }
    }

    // 3. Month-over-Month category trend
    let biggestInc = null;
    let biggestDec = null;
    m.categoryComparison.forEach((row) => {
      if (row.prev > 15 && row.actual > 0) {
        const diffPct = safeDiv(row.actual - row.prev, row.prev, 0) * 100;
        if (diffPct >= 8 && (!biggestInc || diffPct > biggestInc.rawPct)) {
          biggestInc = { ...row, rawPct: diffPct, pct: Math.round(diffPct) };
        }
        if (diffPct <= -10 && (!biggestDec || Math.abs(diffPct) > biggestDec.rawPct)) {
          biggestDec = { ...row, rawPct: Math.abs(diffPct), pct: Math.round(Math.abs(diffPct)) };
        }
      }
    });

    if (biggestInc) {
      insights.push({
        severity: 'warn',
        tag: 'TREND',
        text: tr('smartInsights.momIncrease', {
          category: tr(`categories.${biggestInc.category}`),
          pct: biggestInc.pct,
          prev: fmt(biggestInc.prev),
          curr: fmt(biggestInc.actual),
        }),
      });
    } else if (biggestDec) {
      insights.push({
        severity: 'good',
        tag: 'TREND',
        text: tr('smartInsights.momDecrease', {
          category: tr(`categories.${biggestDec.category}`),
          pct: biggestDec.pct,
        }),
      });
    }

    // 4. Secondary / Primary budget overruns
    const secUsed = Math.max(m.plannedUsd.secondary, m.actualUsd.secondary);
    if (m.totalIncomeUsd > 0 && secUsed > m.targetsUsd.secondary + 0.5) {
      insights.push({
        severity: 'alert',
        tag: 'BUDGET',
        text: tr('smartInsights.lifestyleOver', { amount: fmt(secUsed - m.targetsUsd.secondary) }),
      });
    }

    const priUsed = Math.max(m.plannedUsd.primary, m.actualUsd.primary);
    if (m.totalIncomeUsd > 0 && priUsed > m.targetsUsd.primary + 0.5) {
      insights.push({
        severity: 'alert',
        tag: 'BUDGET',
        text: tr('smartInsights.primaryOver', {
          amount: fmt(priUsed - m.targetsUsd.primary),
          pct: m.ratios.primary,
        }),
      });
    }

    // 5. Savings rate vs Tertiary target (reflects actual logged savings when transactions exist, never inflated by deficit)
    if (m.totalIncomeUsd > 0) {
      const hasRealTx = (m.monthTransactions || []).some((tx) => !tx.isSettlement);
      const maxSaveable = Math.max(0, m.totalIncomeUsd - Math.max(m.plannedUsd.primary + m.plannedUsd.secondary, m.actualUsd.primary + m.actualUsd.secondary));
      const actualSavingsUsd =
        m.worstRemainingUsd < -0.005
          ? 0
          : Math.min(maxSaveable, hasRealTx ? m.actualUsd.tertiary : m.plannedUsd.tertiary);
      const savingsRate = safeDiv(actualSavingsUsd, m.totalIncomeUsd, 0) * 100;
      const targetRate = m.ratios.tertiary;
      if (savingsRate + 0.5 < targetRate) {
        insights.push({
          severity: 'warn',
          tag: 'SAVINGS',
          text: tr('smartInsights.savingsBelow', {
            actual: savingsRate.toFixed(1),
            target: targetRate,
            gap: fmt(Math.max(0, m.targetsUsd.tertiary - actualSavingsUsd)),
          }),
        });
      } else {
        insights.push({
          severity: 'good',
          tag: 'SAVINGS',
          text: tr('smartInsights.savingsStrong', {
            actual: savingsRate.toFixed(1),
            target: targetRate,
          }),
        });
      }
    }

    // 6. Upcoming bills due within 7 days (STRICTLY current month & respecting bill frequency!)
    if (state.month === currentYm) {
      const todayDay = now.getDate();
      const upcomingBills = (state.recurringBills || []).filter((b) => {
        if (isBillPaidInMonth(b, state.month)) return false;
        const dueDays = getBillDueDaysInMonth(b, yr, (mo || 1) - 1);
        return dueDays.some((d) => {
          const diff = d - todayDay;
          return diff >= 0 && diff <= 7;
        });
      });
      if (upcomingBills.length > 0) {
        insights.push({
          severity: 'warn',
          tag: 'BILLS',
          text: tr('smartInsights.billsUpcoming', {
            count: upcomingBills.length,
            amount: fmt(upcomingBills.reduce((s, b) => s + (Number(b.amountUsd) || 0), 0)),
          }),
        });
      }
    }

    // 7. Debt Avalanche vs Snowball savings
    const activeDebts = (state.debts || []).filter((d) => Number(d.balanceUsd) > 0.01);
    if (activeDebts.length >= 2) {
      const extra = Number(state.debtExtraMonthlyUsd) || 0;
      const saved =
        simulateDebtStrategy(activeDebts, extra, 'snowball').totalInterestUsd -
        simulateDebtStrategy(activeDebts, extra, 'avalanche').totalInterestUsd;
      if (saved > 5) {
        insights.push({
          severity: 'info',
          tag: 'DEBT',
          text: tr('smartInsights.debtStrategyTip', { amount: fmt(saved) }),
        });
      }
    }

    if (insights.length === 0) {
      insights.push({ severity: 'good', tag: 'HEALTH', text: tr('smartInsights.allBalanced') });
    }

    return insights.slice(0, 6);
  }

  window.BERUANG.Analytics = {
    getCurrentYearMonth,
    getPrevMonthStr,
    daysInMonth,
    clampDay,
    dateKey,
    isBillPaidInMonth,
    isBillDueInMonth,
    getBillDueDaysInMonth,
    computeCompoundFutureValue,
    getMonthBudget,
    getTxDisplayAmount,
    computeMetrics,
    computeMonthlyTrends,
    computeFairSplit,
    estimateSingleDebtMonths,
    simulateDebtStrategy,
    buildCalendarEvents,
    generateSmartInsights,
  };
})();
