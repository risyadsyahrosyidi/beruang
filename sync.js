/* ==========================================================================
   BERUANG v4.0 PRO — Security Hardening, Cloud Sync, Encryption, PIN Lock,
   Strict JSON Sanitizer, 30-Day Backup Reminder, ICS Exporter & PWA Manager
   ========================================================================== */

(function () {
  window.BERUANG = window.BERUANG || {};

  const SYNC_CONFIG_KEY = 'beruang_cloud_sync_cfg_v1';
  const PIN_STORAGE_KEY = 'beruang_pin_lock_v1';
  const BACKUP_META_KEY = 'beruang_backup_meta_v1';
  const PASSPHRASE_SESSION_KEY = 'beruang_sync_passphrase_session';
  const CHANNEL_NAME = 'beruang_live_sync_channel';
  const THIRTY_DAYS_MS = 1000 * 60 * 60 * 24 * 30;
  const SEVEN_DAYS_MS = 1000 * 60 * 60 * 24 * 7;

  const defaultConfig = {
    provider: 'supabase',
    endpointUrl: '',
    apiKey: '',
    roomCode: '',
    autoSync: false,
    lastSyncedAt: null,
  };

  let syncConfig = loadConfig();
  let broadcastChannel = null;
  let deferredInstallPrompt = null;
  let syncDebounceTimer = null;
  let autoPushInFlight = false;
  let autoPushQueued = false;
  let queuedPushArgs = null;

  function getLocalDateStamp(date = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function loadConfig() {
    try {
      const raw = localStorage.getItem(SYNC_CONFIG_KEY);
      if (raw) return { ...defaultConfig, ...JSON.parse(raw) };
    } catch (e) {
      // ignore
    }
    return { ...defaultConfig };
  }

  function saveConfig(patch) {
    const targetChanged =
      (patch.roomCode !== undefined && patch.roomCode !== syncConfig.roomCode) ||
      (patch.endpointUrl !== undefined && patch.endpointUrl !== syncConfig.endpointUrl) ||
      (patch.provider !== undefined && patch.provider !== syncConfig.provider);
    syncConfig = {
      ...syncConfig,
      ...patch,
      ...(targetChanged && patch.lastSyncedAt === undefined ? { lastSyncedAt: null } : {}),
    };
    try {
      localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(syncConfig));
    } catch (e) {
      // ignore
    }
    return syncConfig;
  }

  function markSyncedAt(isoStamp) {
    if (!isoStamp) return syncConfig;
    return saveConfig({ lastSyncedAt: isoStamp });
  }

  function getPassphrase() {
    try {
      const fromSession = sessionStorage.getItem(PASSPHRASE_SESSION_KEY);
      if (fromSession) return fromSession;
      // Seamless one-time migration from legacy localStorage to sessionStorage
      const legacy = localStorage.getItem(PASSPHRASE_SESSION_KEY);
      if (legacy) {
        sessionStorage.setItem(PASSPHRASE_SESSION_KEY, legacy);
        localStorage.removeItem(PASSPHRASE_SESSION_KEY);
        return legacy;
      }
      return '';
    } catch (e) {
      return '';
    }
  }

  function setPassphrase(pass) {
    try {
      const clean = String(pass || '');
      if (clean) sessionStorage.setItem(PASSPHRASE_SESSION_KEY, clean);
      else sessionStorage.removeItem(PASSPHRASE_SESSION_KEY);
      localStorage.removeItem(PASSPHRASE_SESSION_KEY);
    } catch (e) {
      // ignore
    }
  }

  function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    const rand = new Uint8Array(6);
    if (window.crypto && crypto.getRandomValues) {
      crypto.getRandomValues(rand);
      for (let i = 0; i < 6; i++) suffix += chars[rand[i] % chars.length];
    } else {
      for (let i = 0; i < 6; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    return `BERUANG-${suffix}`;
  }

  function isConfigured() {
    if (!syncConfig.endpointUrl || !syncConfig.roomCode) return false;
    if (syncConfig.provider === 'supabase' && !syncConfig.apiKey) return false;
    return true;
  }

  /* ------------------------------------------------------------------------
     1. Web Crypto Helpers: SHA-256 (PIN Lock) & AES-GCM + PBKDF2 (E2E Sync)
     ------------------------------------------------------------------------ */
  function bytesToBase64(bytes) {
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // Fallback pure-JS SHA-256 if crypto.subtle unavailable (e.g. non-secure file:// context)
  function sha256FallbackHex(ascii) {
    const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
    const maxWord = Math.pow(2, 32);
    let result = '';
    const words = [];
    const asciiBitLength = ascii.length * 8;
    const hash = [];
    const k = [];
    let primeCounter = 0;
    const isComposite = {};

    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }

    ascii += '\x80';
    while ((ascii.length % 64) - 56) ascii += '\x00';
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;

    for (let j = 0; j < words.length; ) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15];
        const w2 = w[i - 2];
        const a = hash[0];
        const e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] =
            i < 16
              ? w[i]
              : (w[i - 16] +
                  (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                  w[i - 7] +
                  (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash.unshift((temp1 + temp2) | 0);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }

    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  async function sha256Hex(text) {
    if (window.crypto && crypto.subtle) {
      const enc = new TextEncoder().encode(text);
      const buf = await crypto.subtle.digest('SHA-256', enc);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    return sha256FallbackHex(text);
  }

  async function deriveAesKey(passphrase, saltBytes, iterations = 120000) {
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: saltBytes, iterations, hash: 'SHA-256' },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptPayload(stateObj, passphrase) {
    if (!window.crypto || !crypto.subtle) {
      throw new Error('Web Crypto API requires HTTPS or localhost.');
    }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const iterations = 120000;
    const key = await deriveAesKey(passphrase, salt, iterations);
    const plainBytes = new TextEncoder().encode(JSON.stringify(stateObj));
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plainBytes);
    return {
      __beruang_encrypted: true,
      alg: 'AES-GCM',
      kdf: 'PBKDF2-SHA256',
      iter: iterations,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ct: bytesToBase64(new Uint8Array(cipherBuf)),
    };
  }

  async function decryptPayload(envelope, passphrase) {
    if (!passphrase) {
      throw new Error('PASSPHRASE_REQUIRED');
    }
    if (!window.crypto || !crypto.subtle) {
      throw new Error('Web Crypto API requires HTTPS or localhost.');
    }
    if (
      !envelope ||
      typeof envelope.salt !== 'string' ||
      typeof envelope.iv !== 'string' ||
      typeof envelope.ct !== 'string'
    ) {
      throw new Error('INVALID_PASSPHRASE');
    }
    const rawIter = Math.round(Number(envelope.iter) || 120000);
    const iter = Math.min(600000, Math.max(10000, Number.isFinite(rawIter) ? rawIter : 120000));
    try {
      const salt = base64ToBytes(envelope.salt);
      const iv = base64ToBytes(envelope.iv);
      const ct = base64ToBytes(envelope.ct);
      const key = await deriveAesKey(passphrase, salt, iter);
      const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
      return JSON.parse(new TextDecoder().decode(plainBuf));
    } catch (e) {
      throw new Error('INVALID_PASSPHRASE');
    }
  }

  /* ------------------------------------------------------------------------
     2. Optional 4-Digit App Lock (PIN — Salted SHA-256 Hash)
     ------------------------------------------------------------------------ */
  function hasPin() {
    try {
      const raw = localStorage.getItem(PIN_STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && parsed.hash && parsed.salt);
    } catch (e) {
      return false;
    }
  }

  async function setPin(pin4) {
    if (!/^\d{4}$/.test(String(pin4))) throw new Error('PIN must be 4 digits.');
    const salt = generateRoomCode();
    const hash = await sha256Hex(`${salt}:${pin4}:BERUANG_PIN_V4`);
    localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify({ salt, hash, updatedAt: new Date().toISOString() }));
    return true;
  }

  async function verifyPin(pin4) {
    try {
      const raw = localStorage.getItem(PIN_STORAGE_KEY);
      if (!raw) return true;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.salt || !parsed.hash) return true;
      const hash = await sha256Hex(`${parsed.salt}:${pin4}:BERUANG_PIN_V4`);
      return hash === parsed.hash;
    } catch (e) {
      return false;
    }
  }

  function clearPin() {
    try {
      localStorage.removeItem(PIN_STORAGE_KEY);
    } catch (e) {
      // ignore
    }
  }

  /* ------------------------------------------------------------------------
     3. Strict JSON Sanitizer & Backup/Restore + 30-Day Local Backup Tracker
     ------------------------------------------------------------------------ */
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  function sanitizeDeep(val, depth = 0) {
    if (depth > 10) return null;
    if (val === null || val === undefined) return val;
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    if (typeof val === 'boolean') return val;
    if (typeof val === 'string') return val.slice(0, 4000);
    if (Array.isArray(val)) return val.slice(0, 20000).map((item) => sanitizeDeep(item, depth + 1));
    if (typeof val === 'object') {
      const clean = {};
      Object.keys(val).forEach((k) => {
        if (FORBIDDEN_KEYS.has(k)) return;
        clean[k] = sanitizeDeep(val[k], depth + 1);
      });
      return clean;
    }
    return null;
  }

  function buildBackupPayload(state) {
    return {
      app: 'BERUANG',
      schemaVersion: 4,
      exportedAt: new Date().toISOString(),
      state: sanitizeDeep(state),
    };
  }

  function markBackedUp() {
    try {
      const prev = getBackupMeta();
      localStorage.setItem(
        BACKUP_META_KEY,
        JSON.stringify({ ...prev, lastBackupAt: Date.now(), snoozedUntil: 0 })
      );
    } catch (e) {
      // ignore
    }
  }

  function getBackupMeta() {
    try {
      const raw = localStorage.getItem(BACKUP_META_KEY);
      if (raw) return JSON.parse(raw);
      const init = { firstSeenAt: Date.now(), lastBackupAt: 0, snoozedUntil: 0 };
      localStorage.setItem(BACKUP_META_KEY, JSON.stringify(init));
      return init;
    } catch (e) {
      return { firstSeenAt: Date.now(), lastBackupAt: 0, snoozedUntil: 0 };
    }
  }

  function snoozeBackupReminder() {
    try {
      const prev = getBackupMeta();
      localStorage.setItem(BACKUP_META_KEY, JSON.stringify({ ...prev, snoozedUntil: Date.now() + SEVEN_DAYS_MS }));
    } catch (e) {
      // ignore
    }
  }

  function shouldShowBackupReminder() {
    if (isConfigured()) return false; // Cloud synced users don't need local-only reminder
    const meta = getBackupMeta();
    const now = Date.now();
    if (meta.snoozedUntil && now < meta.snoozedUntil) return false;
    const referenceTime = meta.lastBackupAt || meta.firstSeenAt || now;
    return now - referenceTime >= THIRTY_DAYS_MS;
  }

  function downloadJsonBackup(state) {
    const payload = buildBackupPayload(state);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = getLocalDateStamp();
    a.href = url;
    a.download = `BERUANG-Backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    markBackedUp();
  }

  function parseBackupJson(rawText) {
    if (typeof rawText !== 'string' || rawText.length > 10 * 1024 * 1024) {
      throw new Error('Backup file is empty or too large.');
    }
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Invalid JSON structure.');
    }
    if (parsed.app && parsed.app !== 'BERUANG') {
      throw new Error('File is not a BERUANG backup.');
    }
    const candidate = parsed.app === 'BERUANG' && parsed.state ? parsed.state : parsed;
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      throw new Error('Missing household state.');
    }
    const looksValid =
      (candidate.monthlyBudgets && typeof candidate.monthlyBudgets === 'object') ||
      (candidate.incomeUsd && typeof candidate.incomeUsd === 'object') ||
      Array.isArray(candidate.expenses) ||
      Array.isArray(candidate.transactions);
    if (!looksValid) {
      throw new Error('File does not contain valid BERUANG household data.');
    }
    return sanitizeDeep(candidate);
  }

  /* ------------------------------------------------------------------------
     4. Cloud Sync with Conflict Detection & Optional AES-GCM Encryption
     ------------------------------------------------------------------------ */
  function normalizeBaseUrl(url) {
    return String(url || '').trim().replace(/\/+$/, '');
  }

  async function fetchRemoteMetadata() {
    const base = normalizeBaseUrl(syncConfig.endpointUrl);
    const room = encodeURIComponent(syncConfig.roomCode.trim());

    if (syncConfig.provider === 'firebase') {
      const authQuery = syncConfig.apiKey ? `?auth=${encodeURIComponent(syncConfig.apiKey.trim())}` : '';
      const url = `${base}/beruang_rooms/${room}/updated_at.json${authQuery}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Firebase HTTP ${res.status}`);
      const val = await res.json();
      return typeof val === 'string' ? val : null;
    } else {
      const url = `${base}/rest/v1/beruang_rooms?room_code=eq.${room}&select=updated_at`;
      const res = await fetch(url, {
        headers: {
          apikey: syncConfig.apiKey.trim(),
          Authorization: `Bearer ${syncConfig.apiKey.trim()}`,
        },
      });
      if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
      const rows = await res.json();
      return Array.isArray(rows) && rows[0]?.updated_at ? rows[0].updated_at : null;
    }
  }

  async function pushToCloud(state, opts = {}) {
    if (!isConfigured()) {
      return { ok: false, error: 'Cloud sync is not configured.' };
    }

    const force = Boolean(opts.force);
    const passphrase = opts.passphrase !== undefined ? opts.passphrase : getPassphrase();
    const base = normalizeBaseUrl(syncConfig.endpointUrl);
    const room = encodeURIComponent(syncConfig.roomCode.trim());

    try {
      // Conflict detection before overwriting remote cloud room (including First Push on a new device)
      if (!force) {
        const remoteUpdatedAt = await fetchRemoteMetadata();
        if (remoteUpdatedAt) {
          if (!syncConfig.lastSyncedAt) {
            return { ok: false, conflict: true, remoteUpdatedAt };
          }
          const remoteMs = Date.parse(remoteUpdatedAt);
          const localSyncMs = Date.parse(syncConfig.lastSyncedAt);
          if (Number.isFinite(remoteMs) && Number.isFinite(localSyncMs) && remoteMs > localSyncMs + 1000) {
            return { ok: false, conflict: true, remoteUpdatedAt };
          }
        }
      }

      const nowIso = new Date().toISOString();
      const sanitized = sanitizeDeep({ ...state, updatedAt: nowIso });
      const finalPayload = passphrase ? await encryptPayload(sanitized, passphrase) : sanitized;

      if (syncConfig.provider === 'firebase') {
        const authQuery = syncConfig.apiKey ? `?auth=${encodeURIComponent(syncConfig.apiKey.trim())}` : '';
        const url = `${base}/beruang_rooms/${room}.json${authQuery}`;
        const res = await fetch(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            room_code: syncConfig.roomCode.trim(),
            updated_at: nowIso,
            payload: finalPayload,
          }),
        });
        if (!res.ok) throw new Error(`Firebase HTTP ${res.status}`);
      } else {
        const url = `${base}/rest/v1/beruang_rooms?on_conflict=room_code`;
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: syncConfig.apiKey.trim(),
            Authorization: `Bearer ${syncConfig.apiKey.trim()}`,
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify({
            room_code: syncConfig.roomCode.trim(),
            updated_at: nowIso,
            payload: finalPayload,
          }),
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          throw new Error(`Supabase HTTP ${res.status}${errText ? `: ${errText.slice(0, 90)}` : ''}`);
        }
      }

      saveConfig({ lastSyncedAt: nowIso });
      markBackedUp();
      return { ok: true, syncedAt: nowIso, encrypted: Boolean(passphrase) };
    } catch (err) {
      return { ok: false, error: err.message || 'Network error' };
    }
  }

  async function pullFromCloud(opts = {}) {
    if (!isConfigured()) {
      return { ok: false, error: 'Cloud sync is not configured.' };
    }

    const passphrase = opts.passphrase !== undefined ? opts.passphrase : getPassphrase();
    const base = normalizeBaseUrl(syncConfig.endpointUrl);
    const room = encodeURIComponent(syncConfig.roomCode.trim());

    try {
      let remoteRecord = null;
      if (syncConfig.provider === 'firebase') {
        const authQuery = syncConfig.apiKey ? `?auth=${encodeURIComponent(syncConfig.apiKey.trim())}` : '';
        const url = `${base}/beruang_rooms/${room}.json${authQuery}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Firebase HTTP ${res.status}`);
        remoteRecord = await res.json();
      } else {
        const url = `${base}/rest/v1/beruang_rooms?room_code=eq.${room}&select=room_code,updated_at,payload`;
        const res = await fetch(url, {
          headers: {
            apikey: syncConfig.apiKey.trim(),
            Authorization: `Bearer ${syncConfig.apiKey.trim()}`,
          },
        });
        if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
        const rows = await res.json();
        remoteRecord = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
      }

      if (!remoteRecord || !remoteRecord.payload) {
        return { ok: false, empty: true, error: 'No cloud backup found for this room code yet.' };
      }

      let rawPayload = remoteRecord.payload;
      let wasEncrypted = false;
      if (rawPayload && rawPayload.__beruang_encrypted === true) {
        wasEncrypted = true;
        rawPayload = await decryptPayload(rawPayload, passphrase);
      }

      const cleanState = sanitizeDeep(rawPayload);
      const syncStamp = remoteRecord.updated_at || new Date().toISOString();
      if (opts.commitSyncStamp !== false) {
        saveConfig({ lastSyncedAt: syncStamp });
      }
      return { ok: true, state: cleanState, updatedAt: syncStamp, encrypted: wasEncrypted };
    } catch (err) {
      return { ok: false, error: err.message || 'Network error' };
    }
  }

  function hasPendingPush() {
    return syncDebounceTimer !== null || autoPushInFlight || autoPushQueued;
  }

  function runQueuedAutoPush(getStateFn, onStatus) {
    autoPushInFlight = true;
    (async () => {
      try {
        if (onStatus) onStatus('syncing');
        const res = await pushToCloud(getStateFn());
        if (onStatus) onStatus(res.ok ? 'synced' : res.conflict ? 'conflict' : 'error', res);
      } finally {
        autoPushInFlight = false;
        if (autoPushQueued && queuedPushArgs) {
          const next = queuedPushArgs;
          autoPushQueued = false;
          queuedPushArgs = null;
          if (syncConfig.autoSync && isConfigured()) {
            scheduleAutoPush(next.getStateFn, next.onStatus);
          }
        }
      }
    })();
  }

  function scheduleAutoPush(getStateFn, onStatus) {
    if (!syncConfig.autoSync || !isConfigured()) return;
    if (autoPushInFlight) {
      autoPushQueued = true;
      queuedPushArgs = { getStateFn, onStatus };
      return;
    }
    clearTimeout(syncDebounceTimer);
    syncDebounceTimer = setTimeout(() => {
      syncDebounceTimer = null;
      if (!syncConfig.autoSync || !isConfigured()) return;
      runQueuedAutoPush(getStateFn, onStatus);
    }, 2000);
  }

  /* ------------------------------------------------------------------------
     5. RFC 5545 .ics Calendar Exporter (With H-1 VALARM Reminders)
     ------------------------------------------------------------------------ */
  function escapeIcsText(str) {
    return String(str ?? '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\n/g, '\\n');
  }

  function downloadIcsCalendar(state, helpers, targetYm) {
    const exportYm = /^\d{4}-\d{2}$/.test(String(targetYm || '')) ? targetYm : state.month || '2026-12';
    const [yr, mo] = String(exportYm).split('-').map(Number);
    const year = yr || new Date().getFullYear();
    const monthIdx = (mo || 1) - 1;
    const pad = (n) => String(n).padStart(2, '0');
    const dtStamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const maxDay = new Date(year, monthIdx + 1, 0).getDate();

    const makeEvent = (uid, day, summary, description, freq = 'MONTHLY') => {
      const clamped = Math.max(1, Math.min(maxDay, Number(day) || 1));
      const dtStart = `${year}${pad(monthIdx + 1)}${pad(clamped)}`;
      const safeUid = String(uid || 'evt').replace(/[^a-zA-Z0-9._-]/g, '_');
      const rrule = freq === 'WEEKLY' ? 'FREQ=WEEKLY' : freq === 'YEARLY' ? 'FREQ=YEARLY' : freq === 'QUARTERLY' ? 'FREQ=MONTHLY;INTERVAL=3' : 'FREQ=MONTHLY';
      return [
        'BEGIN:VEVENT',
        `UID:${safeUid}@beruang.app`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART;VALUE=DATE:${dtStart}`,
        `RRULE:${rrule}`,
        `SUMMARY:${escapeIcsText(summary)}`,
        `DESCRIPTION:${escapeIcsText(description)}`,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeIcsText(summary)}`,
        'TRIGGER:-P1D',
        'END:VALARM',
        'END:VEVENT',
      ].join('\r\n');
    };

    const vevents = [];
    const snap = window.BERUANG.Analytics.getMonthBudget(state, exportYm);

    if ((snap.incomeUsd?.partner1 || 0) > 0) {
      vevents.push(
        makeEvent(
          'payday-p1',
          state.paydays?.partner1 || 25,
          `[BERUANG] ${helpers.tr('calendar.paydayEvent', { partner: helpers.getPartnerLabel('partner1') })}`,
          helpers.fmt(snap.incomeUsd.partner1)
        )
      );
    }
    if ((snap.incomeUsd?.partner2 || 0) > 0) {
      vevents.push(
        makeEvent(
          'payday-p2',
          state.paydays?.partner2 || 28,
          `[BERUANG] ${helpers.tr('calendar.paydayEvent', { partner: helpers.getPartnerLabel('partner2') })}`,
          helpers.fmt(snap.incomeUsd.partner2)
        )
      );
    }

    (state.recurringBills || []).forEach((bill) => {
      const billName = helpers.getBillName ? helpers.getBillName(bill) : bill.name;
      vevents.push(
        makeEvent(
          `bill-${bill.id}`,
          bill.dueDay || 1,
          `[BERUANG] ${helpers.tr('calendar.billEvent', { name: billName })}`,
          `${helpers.fmt(bill.amountUsd)} · ${helpers.getPartnerLabel(bill.payer)}`,
          String(bill.freq || 'monthly').toUpperCase()
        )
      );
    });

    (state.debts || []).forEach((debt) => {
      if ((Number(debt.balanceUsd) || 0) <= 0.01) return;
      vevents.push(
        makeEvent(
          `debt-${debt.id}`,
          debt.dueDay || 15,
          `[BERUANG] ${helpers.tr('calendar.debtEvent', { name: debt.name })}`,
          `${helpers.fmt(debt.monthlyInstallmentUsd)} · ${debt.apr}% APR`
        )
      );
    });

    (state.savingsGoals || []).forEach((goal, idx) => {
      if ((Number(goal.monthlyContributionUsd) || 0) <= 0) return;
      const goalName = helpers.getGoalName ? helpers.getGoalName(goal) : goal.name;
      vevents.push(
        makeEvent(
          `goal-${goal.id}`,
          goal.contributionDay || Math.min(28, 3 + idx * 2),
          `[BERUANG] ${helpers.tr('calendar.savingsEvent', { name: goalName })}`,
          helpers.fmt(goal.monthlyContributionUsd)
        )
      );
    });

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//BERUANG//Household Finance OS v4.0 PRO//EN',
      'CALSCALE:GREGORIAN',
      'X-WR-CALNAME:BERUANG Household Finance',
      ...vevents,
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BERUANG-Calendar-${exportYm}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  /* ------------------------------------------------------------------------
     6. Cross-Tab Sync & PWA Registration
     ------------------------------------------------------------------------ */
  function initCrossTabSync(onExternalUpdate) {
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
        broadcastChannel.onmessage = (evt) => {
          if (evt.data && evt.data.type === 'STATE_UPDATED' && evt.data.state) {
            onExternalUpdate(evt.data.state);
          }
        };
      } catch (e) {
        // ignore
      }
    }
  }

  function notifyOtherTabs(state) {
    if (broadcastChannel) {
      try {
        broadcastChannel.postMessage({ type: 'STATE_UPDATED', state });
      } catch (e) {
        // ignore
      }
    }
  }

  function initPwa(onInstallAvailable) {
    if (
      'serviceWorker' in navigator &&
      (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')
    ) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (onInstallAvailable) onInstallAvailable(true);
    });
    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      if (onInstallAvailable) onInstallAvailable(false);
    });
  }

  async function triggerPwaInstall() {
    if (!deferredInstallPrompt) return false;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    return outcome === 'accepted';
  }

  window.BERUANG.Sync = {
    getConfig: () => ({ ...syncConfig }),
    saveConfig,
    markSyncedAt,
    getLocalDateStamp,
    isConfigured,
    getPassphrase,
    setPassphrase,
    generateRoomCode,
    hasPin,
    setPin,
    verifyPin,
    clearPin,
    sanitizeDeep,
    downloadJsonBackup,
    parseBackupJson,
    markBackedUp,
    snoozeBackupReminder,
    shouldShowBackupReminder,
    fetchRemoteMetadata,
    hasPendingPush,
    pushToCloud,
    pullFromCloud,
    scheduleAutoPush,
    downloadIcsCalendar,
    initCrossTabSync,
    notifyOtherTabs,
    initPwa,
    triggerPwaInstall,
  };
})();
