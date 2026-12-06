/* ==========================================================================
   Unity Cluster — Dual Persistence & Sync Layer
   Supports standalone static mode (localStorage + BroadcastChannel) and
   live multi-device LAN mode (server.js REST API + SSE).
   ========================================================================== */

(function (global) {
  'use strict';

  const Gatehouse = (global.Gatehouse = global.Gatehouse || {});

  const STORAGE_KEY_PASSES = 'belgrave_gatehouse_passes_v2';
  const STORAGE_KEY_SETTINGS = 'unity_cluster_settings_v4';
  const SESSION_KEY_ADMIN = 'unity_cluster_admin_session_v4';
  const CHANNEL_NAME = 'unity_cluster_sync_v4';

  const DEFAULT_ADMINS = [
    { name: 'Mr. Akpama', username: 'akpama', password: 'Akpama@1928' },
    { name: 'Mr. Jones', username: 'jones', password: 'Jones@1928' },
  ];

  const DEFAULT_SETTINGS = {
    communityName: 'Unity Cluster',
    gateOfficer: 'Main Gatehouse',
    admins: DEFAULT_ADMINS.map((a) => ({ ...a })),
  };

  const broadcast =
    typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          admins:
            Array.isArray(parsed.admins) && parsed.admins.length > 0
              ? parsed.admins
              : DEFAULT_ADMINS.map((a) => ({ ...a })),
        };
      }
    } catch {
      // ignore
    }
    return {
      ...DEFAULT_SETTINGS,
      admins: DEFAULT_ADMINS.map((a) => ({ ...a })),
    };
  }

  async function saveSettings(mode, settings, accountUpdate = null) {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore
    }

    if (mode === 'server') {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          communityName: settings.communityName,
          gateOfficer: settings.gateOfficer,
          accountUpdate,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not update settings');
      }
    }
  }

  function loadAuthSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY_ADMIN) || sessionStorage.getItem(SESSION_KEY_ADMIN);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && parsed.username && parsed.name) {
        return { name: parsed.name, username: parsed.username };
      }
    } catch {
      // ignore
    }
    return null;
  }

  function saveAuthSession(adminObj, emitBroadcast = true) {
    try {
      if (adminObj) {
        localStorage.setItem(SESSION_KEY_ADMIN, JSON.stringify(adminObj));
        sessionStorage.removeItem(SESSION_KEY_ADMIN);
      } else {
        localStorage.removeItem(SESSION_KEY_ADMIN);
        sessionStorage.removeItem(SESSION_KEY_ADMIN);
      }
      if (emitBroadcast && broadcast) {
        broadcast.postMessage({ type: 'AUTH_UPDATED' });
      }
    } catch {
      // ignore
    }
  }

  const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

  function pruneOldPasses(passes) {
    if (!Array.isArray(passes)) return [];
    const cutoff = Date.now() - TWENTY_FOUR_HOURS_MS;
    return passes.filter((p) => {
      const t = p && p.createdAt ? new Date(p.createdAt).getTime() : NaN;
      return !Number.isNaN(t) && t > cutoff;
    });
  }

  function loadLocalPasses() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PASSES);
      const parsed = raw ? JSON.parse(raw) : [];
      const list = Array.isArray(parsed) ? parsed : [];
      const fresh = pruneOldPasses(list);
      if (fresh.length !== list.length) {
        saveLocalPasses(fresh, false);
      }
      return fresh;
    } catch {
      return [];
    }
  }

  function saveLocalPasses(passes, emitBroadcast = true) {
    try {
      const fresh = pruneOldPasses(passes);
      localStorage.setItem(STORAGE_KEY_PASSES, JSON.stringify(fresh));
      if (emitBroadcast && broadcast) {
        broadcast.postMessage({ type: 'PASSES_UPDATED' });
      }
    } catch {
      // ignore
    }
  }

  async function detectServerMode() {
    const isHttp = global.location.protocol === 'http:' || global.location.protocol === 'https:';
    if (!isHttp) return null;
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (res.ok) {
        const info = await res.json();
        if (info && info.ok) return info;
      }
    } catch {
      // ignore
    }
    return null;
  }

  function subscribeExternalUpdates(onPassesChanged, onSettingsChanged, onAuthChanged) {
    if (broadcast) {
      broadcast.onmessage = (event) => {
        if (event.data && event.data.type === 'PASSES_UPDATED') {
          onPassesChanged();
        }
        if (event.data && event.data.type === 'AUTH_UPDATED' && typeof onAuthChanged === 'function') {
          onAuthChanged();
        }
      };
    }

    global.addEventListener('storage', (event) => {
      if (event.key === STORAGE_KEY_PASSES) onPassesChanged();
      if (event.key === STORAGE_KEY_SETTINGS) onSettingsChanged();
      if (event.key === SESSION_KEY_ADMIN && typeof onAuthChanged === 'function') onAuthChanged();
    });
  }

  Gatehouse.store = {
    DEFAULT_ADMINS,
    DEFAULT_SETTINGS,
    pruneOldPasses,
    loadSettings,
    saveSettings,
    loadAuthSession,
    saveAuthSession,
    loadLocalPasses,
    saveLocalPasses,
    detectServerMode,
    subscribeExternalUpdates,
  };
})(window);
