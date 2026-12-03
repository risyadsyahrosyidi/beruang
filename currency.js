/* ==========================================================================
   BERUANG v4.0 PRO — Precision Math Guards & Multi-Currency FX Engine
   Base internal currency: USD
   Includes safeNum, roundCents, clampNum, anti-NaN & anti-negative-zero guards
   ========================================================================== */

(function () {
  window.BERUANG = window.BERUANG || {};

  /* ------------------------------------------------------------------------
     Precision Math & Defensive Guards
     ------------------------------------------------------------------------ */
  const MAX_SAFE_FINANCE = 1e12;

  function safeNum(val, fallback = 0) {
    if (val === null || val === undefined || val === '') return fallback;
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function roundCents(n) {
    const val = safeNum(n, 0);
    const rounded = Math.round((val + Number.EPSILON) * 100) / 100;
    return Math.abs(rounded) < 0.0001 ? 0 : rounded;
  }

  // High-precision internal USD rounding (6 decimals) so 0-decimal currencies like IDR/CZK/KRW
  // never drift by ±Rp 80 or ±1 Kč on round-trips, reloads, or syncs.
  function roundUsd(n) {
    const val = safeNum(n, 0);
    const rounded = Math.round((val + Number.EPSILON) * 1e6) / 1e6;
    return Math.abs(rounded) < 1e-6 ? 0 : rounded;
  }

  function clampNum(val, min = -MAX_SAFE_FINANCE, max = MAX_SAFE_FINANCE) {
    const n = safeNum(val, min);
    return Math.min(max, Math.max(min, n));
  }

  function safeDiv(numerator, denominator, fallback = 0) {
    const num = safeNum(numerator, 0);
    const den = safeNum(denominator, 0);
    if (Math.abs(den) < 1e-9) return fallback;
    const res = num / den;
    return Number.isFinite(res) ? res : fallback;
  }

  window.BERUANG.MathUtils = {
    safeNum,
    roundCents,
    roundUsd,
    clampNum,
    safeDiv,
    MAX_SAFE_FINANCE,
  };

  /* ------------------------------------------------------------------------
     Multi-Currency Registry & Live FX Rates
     ------------------------------------------------------------------------ */
  const CURRENCIES = {
    USD: { code: 'USD', symbol: '$', name: 'US Dollar', decimals: 2, locale: 'en-US' },
    EUR: { code: 'EUR', symbol: '€', name: 'Euro', decimals: 2, locale: 'de-DE' },
    IDR: { code: 'IDR', symbol: 'Rp', name: 'Indonesian Rupiah', decimals: 0, locale: 'id-ID' },
    CZK: { code: 'CZK', symbol: 'Kč', name: 'Czech Koruna', decimals: 0, locale: 'cs-CZ' },
    GBP: { code: 'GBP', symbol: '£', name: 'British Pound', decimals: 2, locale: 'en-GB' },
    SGD: { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', decimals: 2, locale: 'en-SG' },
    JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', decimals: 0, locale: 'ja-JP' },
    AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', decimals: 2, locale: 'en-AU' },
    CHF: { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', decimals: 2, locale: 'de-CH' },
    CAD: { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', decimals: 2, locale: 'en-CA' },
    MYR: { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', decimals: 2, locale: 'ms-MY' },
    KRW: { code: 'KRW', symbol: '₩', name: 'South Korean Won', decimals: 0, locale: 'ko-KR' },
  };

  // Permanently static reference rates used for all household budget/transaction storage & display.
  // Never overwritten by live FX fetches so user-entered amounts never drift over time or across devices.
  const FIXED_REFERENCE_RATES = Object.freeze({
    USD: 1.0,
    EUR: 0.92,
    IDR: 16250,
    CZK: 23.45,
    GBP: 0.79,
    SGD: 1.34,
    JPY: 152.0,
    AUD: 1.53,
    CHF: 0.88,
    CAD: 1.39,
    MYR: 4.42,
    KRW: 1390,
  });

  const CACHE_KEY = 'beruang_fx_cache_v1';
  const CACHE_TTL_MS = 1000 * 60 * 30;

  const CurrencyEngine = {
    currencies: CURRENCIES,
    // Static immutable rates for dashboard, budgets, bills, goals, debts, and transactions
    rates: FIXED_REFERENCE_RATES,
    // Dedicated live market rates strictly for the optional Live Currency Converter Drawer
    liveRates: { ...FIXED_REFERENCE_RATES },
    liveSource: 'fallback',
    liveUpdatedAt: null,

    get source() {
      return this.liveSource;
    },
    get updatedAt() {
      return this.liveUpdatedAt;
    },

    initFromCache() {
      try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (!raw) {
          this.liveRates = { ...FIXED_REFERENCE_RATES };
          this.liveUpdatedAt = null;
          this.liveSource = 'fallback';
          return false;
        }
        const parsed = JSON.parse(raw);
        if (parsed && parsed.rates && safeNum(parsed.rates.USD, 0) === 1) {
          const clean = { ...FIXED_REFERENCE_RATES };
          Object.keys(CURRENCIES).forEach((code) => {
            const r = safeNum(parsed.rates[code], 0);
            if (r > 0) clean[code] = r;
          });
          this.liveRates = clean;
          this.liveUpdatedAt = parsed.updatedAt || null;
          const age = Date.now() - safeNum(parsed.timestamp, 0);
          // Always label loaded cache honestly as 'cached' (never pretend stale cache is static fallback)
          this.liveSource = 'cached';
          return age >= 0 && age < CACHE_TTL_MS;
        }
      } catch (e) {
        // Ignore storage read errors
      }
      this.liveRates = { ...FIXED_REFERENCE_RATES };
      this.liveUpdatedAt = null;
      this.liveSource = 'fallback';
      return false;
    },

    async fetchLiveRates(force = false) {
      if (!force) {
        const freshCache = this.initFromCache();
        if (freshCache) return { ok: true, source: this.liveSource };
      }

      const endpoints = [
        {
          url: 'https://open.er-api.com/v6/latest/USD',
          extract: (data) => (data && data.result === 'success' && data.rates ? data.rates : null),
        },
        {
          url: 'https://api.frankfurter.app/latest?from=USD',
          extract: (data) => (data && data.rates ? { USD: 1, ...data.rates } : null),
        },
      ];

      for (const ep of endpoints) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        try {
          const res = await fetch(ep.url, { signal: controller.signal });
          if (!res.ok) continue;
          const data = await res.json();
          const extracted = ep.extract(data);
          if (extracted) {
            const filtered = {};
            Object.keys(CURRENCIES).forEach((code) => {
              const r = safeNum(extracted[code], 0);
              filtered[code] = r > 0 ? r : FIXED_REFERENCE_RATES[code];
            });
            // Update ONLY liveRates (never mutate static Currency.rates!)
            this.liveRates = filtered;
            this.liveSource = 'live';
            this.liveUpdatedAt = new Date().toISOString();
            try {
              localStorage.setItem(
                CACHE_KEY,
                JSON.stringify({
                  rates: this.liveRates,
                  updatedAt: this.liveUpdatedAt,
                  timestamp: Date.now(),
                })
              );
            } catch (e) {
              // Ignore cache write errors
            }
            return { ok: true, source: 'live' };
          }
        } catch (err) {
          // Try next endpoint
        } finally {
          clearTimeout(timer);
        }
      }

      this.initFromCache();
      return { ok: false, source: this.liveSource };
    },

    convert(amount, fromCode, toCode) {
      const val = clampNum(amount, -MAX_SAFE_FINANCE, MAX_SAFE_FINANCE);
      if (fromCode === toCode) return val;
      const fromRate = Math.max(1e-9, safeNum(this.rates[fromCode], FIXED_REFERENCE_RATES[fromCode] || 1));
      const toRate = Math.max(1e-9, safeNum(this.rates[toCode], FIXED_REFERENCE_RATES[toCode] || 1));
      const res = safeDiv(val, fromRate, 0) * toRate;
      return clampNum(res, -MAX_SAFE_FINANCE, MAX_SAFE_FINANCE);
    },

    convertLive(amount, fromCode, toCode) {
      const val = clampNum(amount, -MAX_SAFE_FINANCE, MAX_SAFE_FINANCE);
      if (fromCode === toCode) return val;
      const fromRate = Math.max(1e-9, safeNum(this.liveRates[fromCode], FIXED_REFERENCE_RATES[fromCode] || 1));
      const toRate = Math.max(1e-9, safeNum(this.liveRates[toCode], FIXED_REFERENCE_RATES[toCode] || 1));
      const res = safeDiv(val, fromRate, 0) * toRate;
      return clampNum(res, -MAX_SAFE_FINANCE, MAX_SAFE_FINANCE);
    },

    fromUsd(usdAmount, targetCode) {
      return this.convert(usdAmount, 'USD', targetCode);
    },

    toUsd(localAmount, sourceCode) {
      return this.convert(localAmount, sourceCode, 'USD');
    },

    getRate(fromCode, toCode) {
      const r = this.convert(1, fromCode, toCode);
      return r > 0 ? r : 1;
    },

    getLiveRate(fromCode, toCode) {
      const r = this.convertLive(1, fromCode, toCode);
      return r > 0 ? r : 1;
    },

    roundForInput(amount, currencyCode) {
      const meta = CURRENCIES[currencyCode] || CURRENCIES.USD;
      const factor = Math.pow(10, meta.decimals);
      const val = safeNum(amount, 0);
      const rounded = Math.round((val + Number.EPSILON) * factor) / factor;
      return Math.abs(rounded) < 1e-6 ? 0 : rounded;
    },

    format(amount, currencyCode, uiLocale = 'en-US', opts = {}) {
      const meta = CURRENCIES[currencyCode] || CURRENCIES.USD;
      const decimals = opts.decimals !== undefined ? opts.decimals : meta.decimals;
      const factor = Math.pow(10, decimals);
      const raw = clampNum(amount, -MAX_SAFE_FINANCE, MAX_SAFE_FINANCE);
      const rounded = Math.round((raw + Number.EPSILON) * factor) / factor;
      const normalized = Math.abs(rounded) < 1e-6 ? 0 : rounded;
      const isNegative = normalized < 0;
      const absVal = Math.abs(normalized);

      if (opts.compact && absVal >= 1000000) {
        try {
          const compactNum = new Intl.NumberFormat(uiLocale, {
            notation: 'compact',
            maximumFractionDigits: 1,
          }).format(absVal);
          const formatted =
            currencyCode === 'CZK'
              ? `${compactNum} ${meta.symbol}`
              : currencyCode === 'IDR' || currencyCode === 'CHF' || currencyCode === 'MYR'
              ? `${meta.symbol} ${compactNum}`
              : `${meta.symbol}${compactNum}`;
          return isNegative ? `−${formatted}` : formatted;
        } catch (e) {
          // fall through
        }
      }

      const formattedNumber = new Intl.NumberFormat(meta.locale || uiLocale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }).format(absVal);

      let result;
      if (currencyCode === 'CZK') {
        result = `${formattedNumber} ${meta.symbol}`;
      } else if (currencyCode === 'IDR' || currencyCode === 'CHF' || currencyCode === 'MYR') {
        result = `${meta.symbol} ${formattedNumber}`;
      } else {
        result = `${meta.symbol}${formattedNumber}`;
      }

      return isNegative ? `−${result}` : result;
    },

    formatRate(rate) {
      const r = safeNum(rate, 0);
      if (r <= 0) return '—';
      if (r >= 100) return r.toLocaleString('en-US', { maximumFractionDigits: 2 });
      if (r >= 1) return r.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
      return r.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 });
    },
  };

  window.BERUANG.Currency = CurrencyEngine;
})();
