/* ==========================================================================
   Unity Cluster — Main UI Controller
   Depends on: countries.js, audio.js, storage.js (via window.Gatehouse)
   ========================================================================== */

(function (global) {
  'use strict';

  const { countries, audio, store } = global.Gatehouse;
  const {
    LIST: COUNTRIES,
    cleanDigits,
    getCountryByIso,
    detectCountryFromPhone,
    formatInternationalPhone,
    extractLocalPhone,
  } = countries;

  const state = {
    passes: [],
    settings: store.loadSettings(),
    activeTab: 'gatemen',
    currentAdmin: null,
    activeTicketId: null,
    selectedCountryIso: 'NG',
    editCountryIso: 'NG',
    gatemenFilter: 'all',
    gatemenSearch: '',
    gatemenSort: 'newest',
    adminFilter: 'all',
    adminSearch: '',
    adminSort: 'newest',
    justAdmittedId: null,
    mode: 'local',
  };

  audio.setEnabledProvider(() => true);

  // =========================================================================
  // DOM References
  // =========================================================================

  const els = {
    communityTitle: document.getElementById('communityTitle'),
    footerCommunity: document.getElementById('footerCommunity'),
    ticketCommunityLabel: document.getElementById('ticketCommunityLabel'),

    portalTabsContainer: document.querySelector('.portal-tabs'),
    tabGatemen: document.getElementById('tabGatemen'),
    tabAdmin: document.getElementById('tabAdmin'),
    panelGatemen: document.getElementById('panelGatemen'),
    panelAdmin: document.getElementById('panelAdmin'),
    gatemenPendingBadge: document.getElementById('gatemenPendingBadge'),
    adminTabCaption: document.getElementById('adminTabCaption'),

    // Gatemen Section
    statPending: document.getElementById('statPending'),
    statAdmitted: document.getElementById('statAdmitted'),
    statTotal: document.getElementById('statTotal'),
    verifyNameInput: document.getElementById('verifyNameInput'),
    verifyCodeInput: document.getElementById('verifyCodeInput'),
    clearVerifyBtn: document.getElementById('clearVerifyBtn'),
    verifyResultBox: document.getElementById('verifyResultBox'),
    gatemenSearchInput: document.getElementById('gatemenSearchInput'),
    gatemenSortSelect: document.getElementById('gatemenSortSelect'),
    gatemenFilterPills: document.querySelectorAll('#gatemenFilterPills .filter-pill'),
    gatemenLedgerList: document.getElementById('gatemenLedgerList'),

    // Admin Auth
    adminLoginView: document.getElementById('adminLoginView'),
    adminLoginForm: document.getElementById('adminLoginForm'),
    adminUsernameInput: document.getElementById('adminUsernameInput'),
    adminPasswordInput: document.getElementById('adminPasswordInput'),
    adminLoginError: document.getElementById('adminLoginError'),
    adminWorkspaceView: document.getElementById('adminWorkspaceView'),
    signedInUsernameLabel: document.getElementById('signedInUsernameLabel'),
    adminLogoutBtn: document.getElementById('adminLogoutBtn'),
    settingsOpenBtn: document.getElementById('settingsOpenBtn'),

    // Admin Form & Ticket
    issuePassForm: document.getElementById('issuePassForm'),
    visitorName: document.getElementById('visitorName'),
    phoneInputGroup: document.getElementById('phoneInputGroup'),
    countryPicker: document.getElementById('countryPicker'),
    visitorPhone: document.getElementById('visitorPhone'),
    hostUnit: document.getElementById('hostUnit'),
    visitNote: document.getElementById('visitNote'),
    visitorNameError: document.getElementById('visitorNameError'),
    visitorPhoneError: document.getElementById('visitorPhoneError'),

    activeTicket: document.getElementById('activeTicket'),
    ticketSerial: document.getElementById('ticketSerial'),
    ticketEmptyState: document.getElementById('ticketEmptyState'),
    ticketPopulated: document.getElementById('ticketPopulated'),
    ticketCodeDigits: document.getElementById('ticketCodeDigits'),
    ticketVisitorName: document.getElementById('ticketVisitorName'),
    ticketPhoneFlag: document.getElementById('ticketPhoneFlag'),
    ticketVisitorPhone: document.getElementById('ticketVisitorPhone'),
    editTicketPhoneBtn: document.getElementById('editTicketPhoneBtn'),
    ticketPhoneEditor: document.getElementById('ticketPhoneEditor'),
    editCountryPicker: document.getElementById('editCountryPicker'),
    editPhoneInput: document.getElementById('editPhoneInput'),
    cancelEditPhoneBtn: document.getElementById('cancelEditPhoneBtn'),
    saveEditPhoneBtn: document.getElementById('saveEditPhoneBtn'),
    ticketHostUnit: document.getElementById('ticketHostUnit'),
    ticketUnitRow: document.getElementById('ticketUnitRow'),
    ticketStatusValue: document.getElementById('ticketStatusValue'),
    sendSmsBtn: document.getElementById('sendSmsBtn'),
    sendWhatsappBtn: document.getElementById('sendWhatsappBtn'),
    copyTicketMsgBtn: document.getElementById('copyTicketMsgBtn'),
    downloadTicketBtn: document.getElementById('downloadTicketBtn'),

    // Admin Archive
    adminActiveCount: document.getElementById('adminActiveCount'),
    adminTotalCount: document.getElementById('adminTotalCount'),
    adminSearchInput: document.getElementById('adminSearchInput'),
    adminSortSelect: document.getElementById('adminSortSelect'),
    adminFilterPills: document.querySelectorAll('#adminFilterPills .filter-pill'),
    adminDispatchList: document.getElementById('adminDispatchList'),

    seedDemoBtn: document.getElementById('seedDemoBtn'),
    exportLedgerBtn: document.getElementById('exportLedgerBtn'),
    importLedgerBtn: document.getElementById('importLedgerBtn'),
    importFileInput: document.getElementById('importFileInput'),

    // Settings Modal
    settingsModal: document.getElementById('settingsModal'),
    settingsForm: document.getElementById('settingsForm'),
    settingCommunityName: document.getElementById('settingCommunityName'),
    settingCommunityNameError: document.getElementById('settingCommunityNameError'),
    settingGateOfficer: document.getElementById('settingGateOfficer'),
    settingAdminUsername: document.getElementById('settingAdminUsername'),
    settingAdminUsernameError: document.getElementById('settingAdminUsernameError'),
    settingAdminPassword: document.getElementById('settingAdminPassword'),
    settingsCloseBtn: document.getElementById('settingsCloseBtn'),
    settingsCancelBtn: document.getElementById('settingsCancelBtn'),
    clearAllPassesBtn: document.getElementById('clearAllPassesBtn'),

    installGuideModal: document.getElementById('installGuideModal'),
    installGuideBody: document.getElementById('installGuideBody'),
    installGuideCloseBtn: document.getElementById('installGuideCloseBtn'),
    installGuideDoneBtn: document.getElementById('installGuideDoneBtn'),

    passDetailsModal: document.getElementById('passDetailsModal'),
    passDetailsSerial: document.getElementById('passDetailsSerial'),
    passDetailsBody: document.getElementById('passDetailsBody'),
    passDetailsCloseBtn: document.getElementById('passDetailsCloseBtn'),
    passDetailsDoneBtn: document.getElementById('passDetailsDoneBtn'),

    toastRegion: document.getElementById('toastRegion'),
  };

  // =========================================================================
  // Helpers
  // =========================================================================

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function generateId() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID();
    }
    return `pass_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function generateRandomSixDigitCode() {
    const activeCodes = new Set(
      state.passes.filter((p) => p.status === 'pending').map((p) => p.code)
    );
    const buf = new Uint32Array(1);
    for (let attempt = 0; attempt < 50; attempt++) {
      let num;
      if (global.crypto && global.crypto.getRandomValues) {
        global.crypto.getRandomValues(buf);
        num = 100000 + (buf[0] % 900000);
      } else {
        num = Math.floor(100000 + Math.random() * 900000);
      }
      const code = String(num);
      if (!activeCodes.has(code)) return code;
    }
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function formatCode(code) {
    const clean = cleanDigits(code);
    return clean.length === 6 ? `${clean.slice(0, 3)}-${clean.slice(3)}` : clean;
  }

  function normalizeName(str) {
    return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function namesMatch(passName, enteredName) {
    const a = normalizeName(passName);
    const b = normalizeName(enteredName);
    if (!a || !b) return false;
    if (a === b) return true;
    if (b.length >= 2) {
      return b.split(' ').every((token) => a.includes(token));
    }
    return false;
  }

  function formatDateTime(iso) {
    if (!iso) return '\u2014';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '\u2014';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function filterAndSortPasses(passes, { filter, search, sort }) {
    const query = normalizeName(search);
    const queryDigits = cleanDigits(search);

    const filtered = passes.filter((pass) => {
      const status = pass.status || 'pending';
      if (filter !== 'all' && status !== filter) return false;
      if (!query && !queryDigits) return true;

      const matchName = normalizeName(pass.visitorName).includes(query);
      const matchUnit = normalizeName(pass.hostUnit).includes(query);
      const matchIssuer = normalizeName(pass.issuedBy).includes(query);
      const matchCode = queryDigits ? pass.code.includes(queryDigits) : false;
      const matchPhone = queryDigits ? cleanDigits(pass.visitorPhone).includes(queryDigits) : false;
      return matchName || matchUnit || matchIssuer || matchCode || matchPhone;
    });

    const sorted = [...filtered];
    if (sort === 'oldest') {
      sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sort === 'name') {
      sorted.sort((a, b) => a.visitorName.localeCompare(b.visitorName));
    } else {
      sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return sorted;
  }

  function buildVisitorInviteMessage(pass) {
    const community = state.settings.communityName || store.DEFAULT_SETTINGS.communityName;
    const unitLine = pass.hostUnit ? `\nDestination: ${pass.hostUnit}` : '';
    return (
      `Hello ${pass.visitorName},\n` +
      `Your one-time visitor gate pass for ${community} is ready.\n\n` +
      `Gate Code: ${formatCode(pass.code)}` +
      `${unitLine}\n` +
      `Pass Type: Single Entry (One-Time Use)\n\n` +
      `Please present your name and this code to the Gatemen at the entrance.`
    );
  }

  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    els.toastRegion.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 240);
    }, 2800);
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    return new Promise((resolve) => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore
      }
      ta.remove();
      resolve();
    });
  }

  // =========================================================================
  // Persistence Operations
  // =========================================================================

  function setAuthSession(adminObj) {
    state.currentAdmin = adminObj ? { name: adminObj.name, username: adminObj.username } : null;
    store.saveAuthSession(state.currentAdmin);
    renderAdminAuthState();
  }

  let lastPassesSnapshot = '';
  let pollTimerId = null;
  let serverPersistent = false;

  function mergePasses(basePasses, incomingPasses) {
    const statusRank = { pending: 1, admitted: 2, revoked: 2 };
    const byId = new Map();
    (Array.isArray(basePasses) ? basePasses : []).forEach((p) => {
      if (p && p.id) byId.set(p.id, p);
    });
    (Array.isArray(incomingPasses) ? incomingPasses : []).forEach((remote) => {
      if (!remote || !remote.id) return;
      const local = byId.get(remote.id);
      if (!local) {
        byId.set(remote.id, remote);
        return;
      }
      const localRank = statusRank[local.status] || 1;
      const remoteRank = statusRank[remote.status] || 1;
      if (remoteRank > localRank) {
        byId.set(remote.id, remote);
      } else if (remoteRank === localRank && remote.visitorPhone !== local.visitorPhone) {
        byId.set(remote.id, remote);
      }
    });
    return Array.from(byId.values()).sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  }

  function applyIncomingPasses(nextPasses, notifyExternalAdmit = false) {
    const freshPasses = store.pruneOldPasses(nextPasses);
    const serialized = JSON.stringify(freshPasses);
    if (serialized === lastPassesSnapshot) return;

    if (notifyExternalAdmit && lastPassesSnapshot) {
      const prevById = new Map(state.passes.map((p) => [p.id, p]));
      freshPasses.forEach((p) => {
        const prev = prevById.get(p.id);
        if (
          prev &&
          prev.status === 'pending' &&
          p.status === 'admitted' &&
          p.id !== state.justAdmittedId
        ) {
          showToast(`Accepted: ${p.visitorName} (${formatCode(p.code)}) was admitted at the gate.`);
        }
      });
    }

    lastPassesSnapshot = serialized;
    state.passes = freshPasses;
    if (freshPasses.length === 0) {
      state.activeTicketId = null;
    }
    store.saveLocalPasses(freshPasses, false);
    renderAll();
  }

  async function initPersistence() {
    state.settings = store.loadSettings();
    state.currentAdmin = store.loadAuthSession();
    applySettingsToUI();
    renderAdminAuthState();

    const localPasses = store.loadLocalPasses();
    const serverInfo = await store.detectServerMode();
    if (serverInfo && serverInfo.ok) {
      serverPersistent = Boolean(serverInfo.persistent);
      state.mode = serverPersistent ? 'server' : 'local';
      await fetchServerSettings();
      await fetchServerPasses();

      if (!serverPersistent && localPasses.length > 0) {
        applyIncomingPasses(mergePasses(localPasses, state.passes), false);
      }

      if (serverInfo.sse) {
        connectServerEvents();
      }
      startLivePolling();
    } else {
      serverPersistent = false;
      state.mode = 'local';
      applyIncomingPasses(localPasses, false);
    }

    // Re-check 24-hour retention every 60s so expired entries empty automatically
    setInterval(() => {
      applyIncomingPasses(state.passes, false);
    }, 60000);
  }

  function startLivePolling() {
    if (pollTimerId) clearInterval(pollTimerId);
    pollTimerId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchServerPasses();
      }
    }, 2000);

    global.addEventListener('focus', fetchServerPasses);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        fetchServerPasses();
      }
    });
  }

  async function fetchServerSettings() {
    try {
      const res = await fetch('/api/settings', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.settings) {
          state.settings = { ...state.settings, ...data.settings };
          applySettingsToUI();
        }
      }
    } catch {
      // ignore
    }
  }

  async function fetchServerPasses() {
    try {
      const res = await fetch('/api/passes', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.passes)) {
          if (serverPersistent) {
            applyIncomingPasses(data.passes, true);
          } else if (data.passes.length > 0) {
            applyIncomingPasses(mergePasses(state.passes, data.passes), true);
          }
        }
      }
    } catch {
      // ignore
    }
  }

  function connectServerEvents() {
    if (typeof EventSource === 'undefined') return;
    const es = new EventSource('/api/events');
    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload && Array.isArray(payload.passes)) {
          applyIncomingPasses(payload.passes);
        }
      } catch {
        // ignore
      }
    };
  }

  async function createPassRecord(passInput) {
    const pass = {
      id: generateId(),
      serial: `UC-${String(Math.floor(1000 + Math.random() * 9000))}`,
      code: generateRandomSixDigitCode(),
      visitorName: passInput.visitorName.trim(),
      visitorPhone: passInput.visitorPhone.trim(),
      countryIso: passInput.countryIso || 'NG',
      dialCode: passInput.dialCode || '+234',
      hostUnit: passInput.hostUnit.trim(),
      visitNote: passInput.visitNote.trim(),
      issuedBy: state.currentAdmin ? state.currentAdmin.name : 'Admin',
      status: 'pending',
      createdAt: new Date().toISOString(),
      admittedAt: null,
      revokedAt: null,
      verifiedBy: null,
    };

    if (state.mode === 'server' || serverPersistent === false) {
      try {
        const res = await fetch('/api/passes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(pass),
        });
        if (res.ok) {
          const data = await res.json();
          if (state.mode === 'server') {
            applyIncomingPasses(data.passes, false);
          } else {
            applyIncomingPasses(mergePasses([pass, ...state.passes], data.passes), false);
          }
          return data.created || pass;
        }
      } catch {
        // Fall through to local save
      }
    }

    state.passes.unshift(pass);
    lastPassesSnapshot = JSON.stringify(state.passes);
    store.saveLocalPasses(state.passes);
    return pass;
  }

  function getPassStatus(pass) {
    return pass && pass.status ? String(pass.status).trim().toLowerCase() : 'pending';
  }

  async function patchPassRecord(id, patch) {
    const localIdx = state.passes.findIndex((p) => p.id === id);
    const localPass = localIdx !== -1 ? state.passes[localIdx] : null;

    if (state.mode === 'server' || serverPersistent === false) {
      try {
        const res = await fetch('/api/passes', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, patch, fallbackPass: localPass }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && Array.isArray(data.passes)) {
          if (state.mode === 'server') {
            applyIncomingPasses(data.passes, false);
          } else {
            const nextLocal = state.passes.map((p) => (p.id === id ? { ...p, ...patch } : p));
            applyIncomingPasses(mergePasses(nextLocal, data.passes), false);
          }
          store.saveLocalPasses(state.passes, true);
          return true;
        }
        if (res.status === 409) {
          state.justAdmittedId = null;
          if (Array.isArray(data.passes)) {
            applyIncomingPasses(
              state.mode === 'server' ? data.passes : mergePasses(state.passes, data.passes),
              false
            );
          }
          audio.playTick(240);
          showToast(data.error || 'Access already granted — repeated entry blocked.');
          return false;
        }
      } catch {
        // Fall through to local update if network request fails
      }
    }

    if (localIdx !== -1) {
      if (patch.status === 'admitted' && getPassStatus(state.passes[localIdx]) !== 'pending') {
        state.justAdmittedId = null;
        audio.playTick(240);
        showToast('Access already granted — repeated entry blocked.');
        renderAll();
        return false;
      }
      state.passes[localIdx] = { ...state.passes[localIdx], ...patch };
      lastPassesSnapshot = JSON.stringify(state.passes);
      store.saveLocalPasses(state.passes, true);
      renderAll();
      return true;
    }
    return false;
  }

  async function updatePassStatus(id, nextStatus) {
    const nowIso = new Date().toISOString();
    const patch = { status: nextStatus };

    if (nextStatus === 'admitted') {
      patch.admittedAt = nowIso;
      patch.verifiedBy = state.settings.gateOfficer || 'Gatemen Desk';
      if (state.currentAdmin && state.currentAdmin.username) {
        patch.admittedBy = state.currentAdmin.username;
      }
      state.justAdmittedId = id;
    } else if (nextStatus === 'revoked') {
      patch.revokedAt = nowIso;
    }

    const ok = await patchPassRecord(id, patch);
    if (!ok) return false;

    if (nextStatus === 'admitted') {
      audio.playStamp();
    } else if (nextStatus === 'revoked') {
      audio.playTick(300);
    }
    return true;
  }

  async function deletePassRecord(id) {
    if (state.mode === 'server') {
      try {
        const res = await fetch(`/api/passes?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
        if (res.ok) {
          const data = await res.json();
          applyIncomingPasses(data.passes, false);
          store.saveLocalPasses(state.passes, true);
          return;
        }
      } catch {
        // Fall through to local delete
      }
    }

    state.passes = state.passes.filter((p) => p.id !== id);
    if (state.activeTicketId === id) state.activeTicketId = null;
    lastPassesSnapshot = JSON.stringify(state.passes);
    store.saveLocalPasses(state.passes);
    renderAll();
  }

  async function replaceAllPasses(newPasses) {
    if (state.mode === 'server') {
      await fetch('/api/passes/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passes: newPasses }),
      });
      await fetchServerPasses();
      return;
    }

    state.passes = newPasses;
    lastPassesSnapshot = JSON.stringify(state.passes);
    store.saveLocalPasses(state.passes);
    renderAll();
  }

  store.subscribeExternalUpdates(
    () => {
      if (state.mode === 'local') {
        applyIncomingPasses(store.loadLocalPasses(), true);
      }
    },
    () => {
      state.settings = store.loadSettings();
      applySettingsToUI();
    },
    () => {
      state.currentAdmin = store.loadAuthSession();
      renderAdminAuthState();
    }
  );

  // =========================================================================
  // Tab Navigation
  // =========================================================================

  function switchTab(target, updateHash = true) {
    const isAdmin = target === 'admin';
    state.activeTab = isAdmin ? 'admin' : 'gatemen';

    els.portalTabsContainer.dataset.active = state.activeTab;
    els.tabGatemen.classList.toggle('is-active', !isAdmin);
    els.tabGatemen.setAttribute('aria-selected', String(!isAdmin));
    els.tabAdmin.classList.toggle('is-active', isAdmin);
    els.tabAdmin.setAttribute('aria-selected', String(isAdmin));

    if (isAdmin) {
      els.panelGatemen.classList.remove('is-active');
      els.panelGatemen.hidden = true;
      els.panelAdmin.hidden = false;
      requestAnimationFrame(() => els.panelAdmin.classList.add('is-active'));
      if (!state.currentAdmin) {
        setTimeout(() => els.adminUsernameInput.focus(), 60);
      }
    } else {
      els.panelAdmin.classList.remove('is-active');
      els.panelAdmin.hidden = true;
      els.panelGatemen.hidden = false;
      requestAnimationFrame(() => els.panelGatemen.classList.add('is-active'));
    }

    if (updateHash) {
      const nextHash = `#${state.activeTab}`;
      if (global.location.hash !== nextHash) {
        history.replaceState(null, '', nextHash);
      }
    }
  }

  function syncTabFromHash() {
    const hash = global.location.hash.replace('#', '').toLowerCase();
    switchTab(hash === 'admin' ? 'admin' : 'gatemen', false);
  }

  // =========================================================================
  // Country Flag Picker Controller
  // =========================================================================

  function createCountryPicker({ pickerEl, phoneInputEl, getIso, setIso }) {
    const label = pickerEl.dataset.pickerLabel || 'Select country dialing code';
    pickerEl.innerHTML = `
      <button
        type="button"
        class="country-picker-btn"
        aria-haspopup="listbox"
        aria-expanded="false"
        aria-label="${escapeHtml(label)}"
      >
        <span class="flag-slot"></span>
        <span class="dial-code mono">+234</span>
        <svg class="chevron-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>
      <div class="country-dropdown" hidden>
        <div class="country-search-wrap">
          <input
            type="search"
            placeholder="Search country or +code..."
            aria-label="Search country"
            autocomplete="off"
          />
        </div>
        <ul class="country-list" role="listbox" aria-label="Countries"></ul>
      </div>
    `;

    const btnEl = pickerEl.querySelector('.country-picker-btn');
    const flagEl = btnEl.querySelector('.flag-slot');
    const dialEl = btnEl.querySelector('.dial-code');
    const dropdownEl = pickerEl.querySelector('.country-dropdown');
    const searchEl = dropdownEl.querySelector('input[type="search"]');
    const listEl = dropdownEl.querySelector('.country-list');

    function renderSelected() {
      const country = getCountryByIso(getIso());
      flagEl.innerHTML = country.flag;
      dialEl.textContent = country.dial;
      if (phoneInputEl) phoneInputEl.placeholder = country.placeholder;
    }

    function renderList(filterText = '') {
      const q = filterText.trim().toLowerCase();
      const selectedIso = getIso();
      const matches = COUNTRIES.filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.dial.includes(q) ||
          c.iso.toLowerCase().includes(q)
      );

      if (matches.length === 0) {
        listEl.innerHTML =
          '<li style="padding:10px;font-size:0.82rem;color:var(--ink-muted);text-align:center;">No matching country</li>';
        return;
      }

      listEl.innerHTML = matches
        .map(
          (c) => `
          <li>
            <button
              type="button"
              class="country-option${c.iso === selectedIso ? ' is-selected' : ''}"
              role="option"
              aria-selected="${c.iso === selectedIso}"
              data-iso="${c.iso}"
            >
              <span class="country-option-left">
                <span class="flag-slot">${c.flag}</span>
                <span class="country-name">${escapeHtml(c.name)}</span>
              </span>
              <span class="country-dial">${escapeHtml(c.dial)}</span>
            </button>
          </li>`
        )
        .join('');
    }

    function openDropdown() {
      dropdownEl.hidden = false;
      btnEl.setAttribute('aria-expanded', 'true');
      searchEl.value = '';
      renderList('');
      setTimeout(() => searchEl.focus(), 20);
    }

    function closeDropdown() {
      dropdownEl.hidden = true;
      btnEl.setAttribute('aria-expanded', 'false');
    }

    btnEl.addEventListener('click', (event) => {
      event.stopPropagation();
      if (dropdownEl.hidden) openDropdown();
      else closeDropdown();
    });

    searchEl.addEventListener('input', () => renderList(searchEl.value));

    listEl.addEventListener('click', (event) => {
      const opt = event.target.closest('button[data-iso]');
      if (!opt) return;
      setIso(opt.dataset.iso);
      renderSelected();
      closeDropdown();
      if (phoneInputEl) phoneInputEl.focus();
      audio.playTick(580);
    });

    document.addEventListener('click', (event) => {
      if (!pickerEl.contains(event.target)) closeDropdown();
    });

    renderSelected();
    return { renderSelected, closeDropdown };
  }

  const mainCountryPicker = createCountryPicker({
    pickerEl: els.countryPicker,
    phoneInputEl: els.visitorPhone,
    getIso: () => state.selectedCountryIso,
    setIso: (iso) => {
      state.selectedCountryIso = iso;
    },
  });

  const editCountryPicker = createCountryPicker({
    pickerEl: els.editCountryPicker,
    phoneInputEl: els.editPhoneInput,
    getIso: () => state.editCountryIso,
    setIso: (iso) => {
      state.editCountryIso = iso;
    },
  });

  // =========================================================================
  // UI Rendering
  // =========================================================================

  function applySettingsToUI() {
    const name = state.settings.communityName || store.DEFAULT_SETTINGS.communityName;
    els.communityTitle.textContent = name;
    els.footerCommunity.textContent = name;
    els.ticketCommunityLabel.textContent = `${name.toUpperCase()} \u2022 ONE-TIME PASS`;
    document.title = `${name} \u2014 Gatehouse & Visitor Access`;

    if (state.currentAdmin) {
      els.signedInUsernameLabel.textContent = `${state.currentAdmin.name} (${state.currentAdmin.username})`;
    }
  }

  function renderAdminAuthState() {
    const authed = Boolean(state.currentAdmin);
    els.adminLoginView.hidden = authed;
    els.adminWorkspaceView.hidden = !authed;

    if (authed) {
      els.adminTabCaption.innerHTML = '<span>Issue One-Time Code</span>';
      els.signedInUsernameLabel.textContent = `${state.currentAdmin.name} (${state.currentAdmin.username})`;
    } else {
      els.adminTabCaption.innerHTML = `
        <svg class="tab-lock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
        <span>Sign In Required</span>
      `;
    }
  }

  function animateCodeDigits(codeStr) {
    const slots = els.ticketCodeDigits.querySelectorAll('.digit-slot');
    const digits = String(codeStr).padStart(6, '0').slice(0, 6).split('');

    slots.forEach((slot, index) => {
      const targetDigit = digits[index];
      let ticks = 0;
      const maxTicks = 5 + index * 2;
      const interval = setInterval(() => {
        ticks += 1;
        if (ticks < maxTicks) {
          slot.textContent = String(Math.floor(Math.random() * 10));
        } else {
          clearInterval(interval);
          slot.textContent = targetDigit;
          audio.playTick(540 + index * 55);
        }
        slot.classList.remove('is-rolling');
        void slot.offsetWidth;
        slot.classList.add('is-rolling');
      }, 36);
    });
  }

  function renderActiveTicket(pass, animateDigits = false) {
    els.ticketPhoneEditor.hidden = true;
    editCountryPicker.closeDropdown();

    if (!pass) {
      els.ticketEmptyState.hidden = false;
      els.ticketPopulated.hidden = true;
      els.ticketSerial.textContent = 'NO. \u2014';
      return;
    }

    const country = getCountryByIso(pass.countryIso || detectCountryFromPhone(pass.visitorPhone).iso);

    els.ticketEmptyState.hidden = true;
    els.ticketPopulated.hidden = false;
    els.ticketSerial.textContent = pass.serial || 'NO. 0001';
    els.ticketVisitorName.textContent = pass.visitorName;
    els.ticketPhoneFlag.innerHTML = country.flag;
    els.ticketVisitorPhone.textContent = pass.visitorPhone;
    els.editTicketPhoneBtn.hidden = pass.status !== 'pending';

    if (pass.hostUnit) {
      els.ticketUnitRow.hidden = false;
      els.ticketHostUnit.textContent = pass.hostUnit;
    } else {
      els.ticketUnitRow.hidden = true;
    }

    if (els.ticketStatusValue) {
      const timeSuffix =
        pass.status === 'admitted' && pass.admittedAt
          ? ` <span class="cell-sub">(${escapeHtml(formatDateTime(pass.admittedAt))})</span>`
          : '';
      els.ticketStatusValue.innerHTML = `${renderStatusBadge(pass)}${timeSuffix}`;
    }

    if (animateDigits) {
      els.activeTicket.classList.remove('is-minting');
      void els.activeTicket.offsetWidth;
      els.activeTicket.classList.add('is-minting');
      animateCodeDigits(pass.code);
    } else {
      const slots = els.ticketCodeDigits.querySelectorAll('.digit-slot');
      const digits = String(pass.code).padStart(6, '0').split('');
      slots.forEach((slot, i) => {
        slot.textContent = digits[i] || '0';
      });
    }

    const inviteMsg = buildVisitorInviteMessage(pass);
    const phoneDigits = cleanDigits(pass.visitorPhone);
    els.sendSmsBtn.href = `sms:${encodeURIComponent(pass.visitorPhone)}?body=${encodeURIComponent(inviteMsg)}`;
    els.sendWhatsappBtn.href = phoneDigits
      ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(inviteMsg)}`
      : `https://wa.me/?text=${encodeURIComponent(inviteMsg)}`;
  }

  function renderStatusBadge(pass, allowJustAdmittedAnim = false) {
    const status = pass.status || 'pending';
    const labelMap = {
      pending: 'Unused (1x)',
      admitted: 'Accepted',
      revoked: 'Revoked',
    };
    const justStamped =
      allowJustAdmittedAnim && status === 'admitted' && state.justAdmittedId === pass.id
        ? ' just-stamped'
        : '';
    return `<span class="status-stamp is-${status}${justStamped}">${labelMap[status] || status}</span>`;
  }

  function buildLedgerRowHtml(pass, idx, mode) {
    const status = pass.status || 'pending';
    const country = getCountryByIso(
      pass.countryIso || detectCountryFromPhone(pass.visitorPhone).iso
    );
    const subMeta = [pass.hostUnit, pass.visitNote].filter(Boolean).join(' \u2022 ');

    let actionHtml = '';
    if (mode === 'admin') {
      const toggleBtn =
        status === 'pending'
          ? `<button type="button" class="btn-outline btn-sm" data-action="revoke" data-id="${escapeHtml(pass.id)}">Revoke</button>`
          : `<button type="button" class="btn-outline btn-sm" data-action="delete" data-id="${escapeHtml(pass.id)}">Remove</button>`;
      actionHtml = `
        <button type="button" class="btn-outline btn-sm" data-action="view-ticket" data-id="${escapeHtml(pass.id)}">Pass</button>
        <button type="button" class="btn-ink btn-sm" data-action="copy-invite" data-id="${escapeHtml(pass.id)}">Copy</button>
        ${toggleBtn}
      `;
    } else if (status === 'pending') {
      actionHtml = `<button type="button" class="btn-green btn-sm" data-action="admit" data-id="${escapeHtml(pass.id)}">Confirm &amp; Admit</button>`;
    } else if (status === 'admitted') {
      actionHtml = `<span class="consumed-note mono">Accepted</span>`;
    } else {
      actionHtml = `<span class="muted-dash">\u2014</span>`;
    }

    const colClass = mode === 'admin' ? 'admin-cols' : 'gatemen-cols';

    return `
      <div class="ledger-row ${colClass} state-${status}" role="row" style="animation-delay: ${Math.min(idx * 22, 140)}ms">
        <div class="cell-code" role="cell" data-label="Code">
          <button
            type="button"
            class="code-chip code-chip-btn"
            data-action="view-details"
            data-id="${escapeHtml(pass.id)}"
            title="View code details"
            aria-label="View details for code ${escapeHtml(formatCode(pass.code))}"
          >${escapeHtml(formatCode(pass.code))}</button>
        </div>
        <div class="cell-visitor" role="cell" data-label="Visitor">
          <span class="visitor-title">${escapeHtml(pass.visitorName)}</span>
          ${subMeta ? `<span class="cell-sub">${escapeHtml(subMeta)}</span>` : ''}
        </div>
        <div class="cell-phone" role="cell" data-label="Telephone">
          <span class="row-phone-chip mono"><span class="flag-slot flag-sm">${country.flag}</span>${escapeHtml(pass.visitorPhone)}</span>
        </div>
        <div class="cell-issued" role="cell" data-label="Issued">
          <span>${escapeHtml(pass.issuedBy || 'Admin')}</span>
          <span class="cell-sub">${escapeHtml(formatDateTime(pass.createdAt))}${pass.admittedAt ? ` \u2022 Accepted ${escapeHtml(formatDateTime(pass.admittedAt))}${pass.admittedBy ? ` by ${escapeHtml(pass.admittedBy)}` : ''}` : ''}</span>
        </div>
        <div class="cell-status" role="cell" data-label="Status">
          ${renderStatusBadge(pass, mode === 'gatemen')}
        </div>
        <div class="cell-actions" role="cell">
          ${actionHtml}
        </div>
      </div>
    `;
  }

  function renderAdminList() {
    const activeCount = state.passes.filter((p) => p.status === 'pending').length;
    els.adminActiveCount.textContent = String(activeCount);
    els.adminTotalCount.textContent = String(state.passes.length);

    const visiblePasses = filterAndSortPasses(state.passes, {
      filter: state.adminFilter,
      search: state.adminSearch,
      sort: state.adminSort,
    });

    if (state.passes.length === 0) {
      els.adminDispatchList.innerHTML =
        '<div class="empty-ledger">No one-time gate codes have been issued yet. Enter a visitor\'s name and telephone above to mint the first code.</div>';
      return;
    }

    if (visiblePasses.length === 0) {
      els.adminDispatchList.innerHTML =
        '<div class="empty-ledger">No issued codes match the selected filter or search query.</div>';
      return;
    }

    els.adminDispatchList.innerHTML = visiblePasses
      .map((pass, idx) => buildLedgerRowHtml(pass, idx, 'admin'))
      .join('');
  }

  function renderGatemenStatsAndBadge() {
    const pending = state.passes.filter((p) => p.status === 'pending').length;
    const admitted = state.passes.filter((p) => p.status === 'admitted').length;

    els.statPending.textContent = String(pending);
    els.statAdmitted.textContent = String(admitted);
    els.statTotal.textContent = String(state.passes.length);

    const prevCount = els.gatemenPendingBadge.textContent;
    els.gatemenPendingBadge.textContent = String(pending);
    els.gatemenPendingBadge.classList.toggle('is-empty', pending === 0);
    if (prevCount !== String(pending)) {
      els.gatemenPendingBadge.classList.remove('is-bumped');
      void els.gatemenPendingBadge.offsetWidth;
      els.gatemenPendingBadge.classList.add('is-bumped');
    }
  }

  function renderVerifyResult() {
    const rawName = els.verifyNameInput.value.trim();
    const rawCode = cleanDigits(els.verifyCodeInput.value);

    if (!rawName && !rawCode) {
      els.verifyResultBox.innerHTML = `
        <div class="verify-idle">
          <span class="verify-icon" aria-hidden="true">&#9670;</span>
          <span>Enter a visitor name or 6-digit code above to verify against all Admin-issued one-time passes.</span>
        </div>`;
      return;
    }

    if (rawCode.length === 6) {
      const match = state.passes.find((p) => p.code === rawCode);
      if (!match) {
        els.verifyResultBox.innerHTML = `
          <div class="verify-banner is-invalid">
            <div>
              <p class="verify-banner-title">No Matching Gate Code Found</p>
              <p class="verify-banner-detail">Code <strong class="mono">${escapeHtml(formatCode(rawCode))}</strong> does not exist in the Admin registry.</p>
            </div>
          </div>`;
        return;
      }

      const hasName = rawName.length > 0;
      const isNameOk = hasName ? namesMatch(match.visitorName, rawName) : true;

      if (match.status !== 'pending') {
        const statusDesc =
          match.status === 'admitted'
            ? `This one-time code was ALREADY USED on ${formatDateTime(match.admittedAt)}${match.admittedBy ? ` by ${match.admittedBy}` : ''} and cannot be used again.`
            : 'This pass was revoked by the Admin.';
        els.verifyResultBox.innerHTML = `
          <div class="verify-banner is-invalid">
            <div>
              <p class="verify-banner-title">One-Time Code ${escapeHtml(formatCode(match.code))} Cannot Be Used</p>
              <p class="verify-banner-detail">Issued to <strong>${escapeHtml(match.visitorName)}</strong> (${escapeHtml(match.visitorPhone)}). ${escapeHtml(statusDesc)}</p>
            </div>
          </div>`;
        return;
      }

      if (hasName && isNameOk) {
        els.verifyResultBox.innerHTML = `
          <div class="verify-banner is-match">
            <div>
              <p class="verify-banner-title">Name &amp; One-Time Code Verified — Ready for Entry</p>
              <p class="verify-banner-detail">
                <strong>${escapeHtml(match.visitorName)}</strong> &bull; Code <strong class="mono">${escapeHtml(formatCode(match.code))}</strong> &bull; ${escapeHtml(match.visitorPhone)}
                ${match.hostUnit ? `&bull; Dest: ${escapeHtml(match.hostUnit)}` : ''}
              </p>
            </div>
            <button type="button" class="btn-green" data-action="admit-from-verify" data-id="${escapeHtml(match.id)}">
              Confirm &amp; Admit Visitor
            </button>
          </div>`;
        return;
      }

      if (hasName && !isNameOk) {
        els.verifyResultBox.innerHTML = `
          <div class="verify-banner is-partial">
            <div>
              <p class="verify-banner-title">Name Mismatch Warning</p>
              <p class="verify-banner-detail">
                Code <strong class="mono">${escapeHtml(formatCode(match.code))}</strong> is registered to <strong>${escapeHtml(match.visitorName)}</strong>, which differs from "<em>${escapeHtml(rawName)}</em>". Please verify before admitting.
              </p>
            </div>
            <button type="button" class="btn-outline" data-action="admit-from-verify" data-id="${escapeHtml(match.id)}">
              Admit Anyway
            </button>
          </div>`;
        return;
      }

      els.verifyResultBox.innerHTML = `
        <div class="verify-banner is-partial">
          <div>
            <p class="verify-banner-title">One-Time Code Located — Confirm Visitor Name</p>
            <p class="verify-banner-detail">
              Code <strong class="mono">${escapeHtml(formatCode(match.code))}</strong> belongs to <strong>${escapeHtml(match.visitorName)}</strong> (${escapeHtml(match.visitorPhone)}). Confirm the guest states this name.
            </p>
          </div>
          <button type="button" class="btn-green" data-action="admit-from-verify" data-id="${escapeHtml(match.id)}">
            Name Matches — Admit
          </button>
        </div>`;
      return;
    }

    const matches = state.passes.filter((p) => {
      const codeMatch = rawCode ? p.code.includes(rawCode) : true;
      const nameMatch = rawName ? normalizeName(p.visitorName).includes(normalizeName(rawName)) : true;
      return codeMatch && nameMatch;
    });

    if (matches.length === 0) {
      els.verifyResultBox.innerHTML = `
        <div class="verify-banner is-invalid">
          <div>
            <p class="verify-banner-title">No Matching Entries</p>
            <p class="verify-banner-detail">No visitor passes match your current input.</p>
          </div>
        </div>`;
      return;
    }

    const activeMatches = matches.filter((p) => p.status === 'pending');
    const previewList = (activeMatches.length > 0 ? activeMatches : matches).slice(0, 3);
    const itemsText = previewList
      .map(
        (p) =>
          `${p.visitorName} (${formatCode(p.code)} \u2014 ${p.status === 'pending' ? 'UNUSED' : p.status.toUpperCase()})`
      )
      .join(' | ');

    els.verifyResultBox.innerHTML = `
      <div class="verify-banner is-partial">
        <div>
          <p class="verify-banner-title">${matches.length} Possible Ledger Match${matches.length > 1 ? 'es' : ''}</p>
          <p class="verify-banner-detail">${escapeHtml(itemsText)}</p>
        </div>
      </div>`;
  }

  function renderGatemenLedger() {
    const filtered = filterAndSortPasses(state.passes, {
      filter: state.gatemenFilter,
      search: state.gatemenSearch,
      sort: state.gatemenSort,
    });

    if (state.passes.length === 0) {
      els.gatemenLedgerList.innerHTML =
        '<div class="empty-ledger">No gate codes have been issued by the Admins yet.</div>';
      return;
    }

    if (filtered.length === 0) {
      els.gatemenLedgerList.innerHTML =
        '<div class="empty-ledger">No gate codes match the selected filter or search query.</div>';
      return;
    }

    els.gatemenLedgerList.innerHTML = filtered
      .map((pass, idx) => buildLedgerRowHtml(pass, idx, 'gatemen'))
      .join('');

    state.justAdmittedId = null;
  }

  function renderAll() {
    const activeTicket =
      state.passes.find((p) => p.id === state.activeTicketId) || state.passes[0] || null;
    if (activeTicket && !state.activeTicketId) {
      state.activeTicketId = activeTicket.id;
    }
    renderActiveTicket(activeTicket, false);
    renderAdminList();
    renderGatemenStatsAndBadge();
    renderVerifyResult();
    renderGatemenLedger();
  }

  // =========================================================================
  // Downloadable Vintage Gate Pass Slip
  // =========================================================================

  function downloadPassSlip(pass) {
    const community = escapeHtml(state.settings.communityName || store.DEFAULT_SETTINGS.communityName);
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Gate Pass ${escapeHtml(formatCode(pass.code))} - ${escapeHtml(pass.visitorName)}</title>
<style>
  body { font-family: Georgia, serif; background: #f3ede1; color: #1e1915; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 20px; }
  .slip { max-width: 420px; width: 100%; background: #fcf9f2; border: 2px solid #b08234; padding: 28px; box-shadow: 0 12px 30px rgba(30,25,21,0.14); }
  .eyebrow { font-family: 'Courier New', monospace; font-size: 11px; letter-spacing: 0.16em; color: #855e1e; text-transform: uppercase; }
  h1 { margin: 6px 0 18px; font-size: 24px; border-bottom: 1px solid rgba(116,92,58,0.3); padding-bottom: 12px; }
  .code { text-align: center; background: #f2e8d5; border: 1px solid #b08234; padding: 16px; margin: 16px 0; font-family: 'Courier New', monospace; font-size: 32px; font-weight: bold; letter-spacing: 0.14em; }
  .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px dotted rgba(116,92,58,0.3); font-size: 14px; }
  .foot { margin-top: 18px; font-size: 12px; font-style: italic; color: #5c5044; text-align: center; }
</style>
</head>
<body>
  <div class="slip">
    <div class="eyebrow">${community} &bull; One-Time Gate Pass</div>
    <h1>Single-Entry Visitor Permit</h1>
    <div class="code">${escapeHtml(formatCode(pass.code))}</div>
    <div class="row"><span>Visitor Name</span><strong>${escapeHtml(pass.visitorName)}</strong></div>
    <div class="row"><span>Telephone</span><strong>${escapeHtml(pass.visitorPhone)}</strong></div>
    ${pass.hostUnit ? `<div class="row"><span>Destination</span><strong>${escapeHtml(pass.hostUnit)}</strong></div>` : ''}
    <div class="row"><span>Pass Usage</span><strong>One-Time Entry Only</strong></div>
    <p class="foot">Present your name and this 6-digit code to the Gatemen upon arrival.</p>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gate-pass-${pass.code}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Saved gate slip gate-pass-${pass.code}.html`);
  }

  // =========================================================================
  // Event Listeners
  // =========================================================================

  els.tabGatemen.addEventListener('click', () => switchTab('gatemen'));
  els.tabAdmin.addEventListener('click', () => switchTab('admin'));
  global.addEventListener('hashchange', syncTabFromHash);

  // Admin Login & Logout
  els.adminLoginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const enteredUser = els.adminUsernameInput.value.trim().toLowerCase();
    const enteredPass = els.adminPasswordInput.value;
    els.adminLoginError.textContent = '';

    let matchedAdmin = null;
    if (state.mode === 'server') {
      try {
        const res = await fetch('/api/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: enteredUser, password: enteredPass }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.ok && data.admin) matchedAdmin = data.admin;
        }
      } catch {
        matchedAdmin = null;
      }
    } else {
      const admins = Array.isArray(state.settings.admins)
        ? state.settings.admins
        : store.DEFAULT_ADMINS;
      const found = admins.find(
        (a) => a.username.toLowerCase() === enteredUser && a.password === enteredPass
      );
      if (found) matchedAdmin = { name: found.name, username: found.username };
    }

    if (matchedAdmin) {
      els.adminPasswordInput.value = '';
      setAuthSession(matchedAdmin);
      audio.playTick(700);
      showToast(`Welcome, ${matchedAdmin.name}. Admin Portal unlocked.`);
      if (els.visitorName) els.visitorName.focus();
    } else {
      els.adminLoginError.textContent = 'Invalid username or password. Please try again.';
      const card = els.adminLoginView.querySelector('.auth-card');
      card.classList.remove('is-shaking');
      void card.offsetWidth;
      card.classList.add('is-shaking');
      audio.playTick(240);
    }
  });

  els.adminLogoutBtn.addEventListener('click', () => {
    setAuthSession(null);
    els.adminPasswordInput.value = '';
    els.adminLoginError.textContent = '';
    showToast('Admin Portal locked.');
  });

  // Admin Issue One-Time Pass Form
  els.issuePassForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!state.currentAdmin) return;

    const nameVal = els.visitorName.value.trim();
    const rawPhoneVal = els.visitorPhone.value.trim();
    const selectedCountry = getCountryByIso(state.selectedCountryIso);
    const { formatted, localDigits } = formatInternationalPhone(selectedCountry, rawPhoneVal);
    let hasError = false;

    els.visitorNameError.textContent = '';
    els.visitorPhoneError.textContent = '';
    els.visitorName.classList.remove('is-invalid');
    els.phoneInputGroup.classList.remove('is-invalid');

    if (nameVal.length < 2) {
      els.visitorNameError.textContent = "Please enter the visitor's full name.";
      els.visitorName.classList.add('is-invalid');
      hasError = true;
    }

    if (localDigits.length < 6) {
      els.visitorPhoneError.textContent = 'Please enter a valid telephone number.';
      els.phoneInputGroup.classList.add('is-invalid');
      hasError = true;
    }

    if (hasError) return;

    const created = await createPassRecord({
      visitorName: nameVal,
      visitorPhone: formatted,
      countryIso: selectedCountry.iso,
      dialCode: selectedCountry.dial,
      hostUnit: els.hostUnit.value,
      visitNote: els.visitNote.value,
    });

    state.activeTicketId = created.id;
    renderAdminList();
    renderGatemenStatsAndBadge();
    renderVerifyResult();
    renderGatemenLedger();
    renderActiveTicket(created, true);

    els.issuePassForm.reset();
    mainCountryPicker.renderSelected();
    showToast(`One-time code ${formatCode(created.code)} minted for ${created.visitorName}`);
  });

  // Inline Change Telephone Number on Issued Ticket
  els.editTicketPhoneBtn.addEventListener('click', () => {
    const pass = state.passes.find((p) => p.id === state.activeTicketId);
    if (!pass || pass.status !== 'pending') return;
    const { country, local } = extractLocalPhone(pass);
    state.editCountryIso = country.iso;
    editCountryPicker.renderSelected();
    els.editPhoneInput.value = local;
    els.ticketPhoneEditor.hidden = false;
    els.editPhoneInput.focus();
  });

  els.cancelEditPhoneBtn.addEventListener('click', () => {
    els.ticketPhoneEditor.hidden = true;
    editCountryPicker.closeDropdown();
  });

  els.saveEditPhoneBtn.addEventListener('click', async () => {
    const pass = state.passes.find((p) => p.id === state.activeTicketId);
    if (!pass) return;
    const country = getCountryByIso(state.editCountryIso);
    const { formatted, localDigits } = formatInternationalPhone(country, els.editPhoneInput.value);
    if (localDigits.length < 6) {
      showToast('Please enter a valid telephone number.');
      els.editPhoneInput.focus();
      return;
    }
    await patchPassRecord(pass.id, {
      visitorPhone: formatted,
      countryIso: country.iso,
      dialCode: country.dial,
    });
    els.ticketPhoneEditor.hidden = true;
    showToast(`Updated telephone number to ${formatted}`);
  });

  els.copyTicketMsgBtn.addEventListener('click', () => {
    const pass = state.passes.find((p) => p.id === state.activeTicketId);
    if (!pass) return;
    copyTextToClipboard(buildVisitorInviteMessage(pass)).then(() => {
      showToast('Visitor pass message copied to clipboard.');
    });
  });

  els.downloadTicketBtn.addEventListener('click', () => {
    const pass = state.passes.find((p) => p.id === state.activeTicketId);
    if (!pass) return;
    downloadPassSlip(pass);
  });

  // Admin Archive Controls & Actions
  els.adminSearchInput.addEventListener('input', () => {
    state.adminSearch = els.adminSearchInput.value;
    renderAdminList();
  });

  els.adminSortSelect.addEventListener('change', () => {
    state.adminSort = els.adminSortSelect.value;
    renderAdminList();
  });

  els.adminFilterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      state.adminFilter = pill.dataset.filter || 'all';
      els.adminFilterPills.forEach((p) => p.classList.toggle('is-active', p === pill));
      renderAdminList();
    });
  });

  els.adminDispatchList.addEventListener('click', (event) => {
    if (!state.currentAdmin) return;
    const btn = event.target.closest('button[data-action]');
    if (!btn) return;
    const { action, id } = btn.dataset;
    const pass = state.passes.find((p) => p.id === id);
    if (!pass) return;

    if (action === 'view-details') {
      openPassDetailsModal(pass);
    } else if (action === 'view-ticket') {
      state.activeTicketId = pass.id;
      renderActiveTicket(pass, true);
      global.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (action === 'copy-invite') {
      copyTextToClipboard(buildVisitorInviteMessage(pass)).then(() => {
        showToast(`Copied invite for ${pass.visitorName}`);
      });
    } else if (action === 'revoke') {
      updatePassStatus(id, 'revoked');
      showToast(`One-time pass ${formatCode(pass.code)} revoked.`);
    } else if (action === 'delete') {
      deletePassRecord(id);
      showToast('Entry removed from ledger.');
    }
  });

  // Gatemen Checkpoint Verifier
  els.verifyNameInput.addEventListener('input', renderVerifyResult);
  els.verifyCodeInput.addEventListener('input', () => {
    const digits = cleanDigits(els.verifyCodeInput.value).slice(0, 6);
    els.verifyCodeInput.value = digits.length > 3 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : digits;
    renderVerifyResult();
  });

  els.clearVerifyBtn.addEventListener('click', () => {
    els.verifyNameInput.value = '';
    els.verifyCodeInput.value = '';
    renderVerifyResult();
    els.verifyNameInput.focus();
  });

  els.verifyResultBox.addEventListener('click', async (event) => {
    const btn = event.target.closest('button[data-action="admit-from-verify"]');
    if (!btn) return;
    const { id } = btn.dataset;
    const pass = state.passes.find((p) => p.id === id);
    if (!pass || getPassStatus(pass) !== 'pending') return;
    btn.disabled = true;
    try {
      const ok = await updatePassStatus(id, 'admitted');
      if (ok) {
        showToast(`Accepted ${pass.visitorName} \u2014 Code ${formatCode(pass.code)} tagged as Accepted`);
      }
    } finally {
      if (btn.isConnected) btn.disabled = false;
    }
  });

  // Gatemen Ledger Controls & Actions
  els.gatemenSearchInput.addEventListener('input', () => {
    state.gatemenSearch = els.gatemenSearchInput.value;
    renderGatemenLedger();
  });

  els.gatemenSortSelect.addEventListener('change', () => {
    state.gatemenSort = els.gatemenSortSelect.value;
    renderGatemenLedger();
  });

  els.gatemenFilterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      state.gatemenFilter = pill.dataset.filter || 'all';
      els.gatemenFilterPills.forEach((p) => p.classList.toggle('is-active', p === pill));
      renderGatemenLedger();
    });
  });

  els.gatemenLedgerList.addEventListener('click', async (event) => {
    const detailsBtn = event.target.closest('button[data-action="view-details"]');
    if (detailsBtn) {
      const pass = state.passes.find((p) => p.id === detailsBtn.dataset.id);
      if (pass) openPassDetailsModal(pass);
      return;
    }

    const btn = event.target.closest('button[data-action="admit"]');
    if (!btn) return;
    const { id } = btn.dataset;
    const pass = state.passes.find((p) => p.id === id);
    if (!pass || getPassStatus(pass) !== 'pending') return;
    btn.disabled = true;
    try {
      const ok = await updatePassStatus(id, 'admitted');
      if (ok) {
        showToast(`Tagged ACCEPTED for ${pass.visitorName}`);
      }
    } finally {
      if (btn.isConnected) btn.disabled = false;
    }
  });

  // Modal Focus Management & Escape Handling
  const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  let activeModal = null;
  let lastFocusedBeforeModal = null;

  function getModalFocusable(modalEl) {
    return Array.from(modalEl.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
      (el) => !el.hidden && el.offsetParent !== null
    );
  }

  function openModal(modalEl, initialFocusEl) {
    if (!modalEl) return;
    lastFocusedBeforeModal = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    activeModal = modalEl;
    modalEl.hidden = false;
    const target = initialFocusEl || getModalFocusable(modalEl)[0];
    if (target) setTimeout(() => target.focus(), 0);
  }

  function closeModal(modalEl) {
    if (!modalEl || modalEl.hidden) return;
    modalEl.hidden = true;
    if (activeModal === modalEl) activeModal = null;
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
      lastFocusedBeforeModal.focus();
      lastFocusedBeforeModal = null;
    }
  }

  document.addEventListener('keydown', (event) => {
    if (!activeModal || activeModal.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal(activeModal);
      return;
    }
    if (event.key !== 'Tab') return;
    const focusables = getModalFocusable(activeModal);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  function formatRetentionRemaining(createdAt) {
    const createdMs = createdAt ? new Date(createdAt).getTime() : NaN;
    if (Number.isNaN(createdMs)) return '24-hour window';
    const remainingMs = createdMs + 24 * 60 * 60 * 1000 - Date.now();
    if (remainingMs <= 0) return 'Expired (removing soon)';
    const totalMins = Math.ceil(remainingMs / 60000);
    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (hours > 0) return `${hours}h ${mins}m remaining`;
    return `${mins}m remaining`;
  }

  function openPassDetailsModal(pass) {
    if (!pass || !els.passDetailsModal || !els.passDetailsBody) return;
    const status = getPassStatus(pass);
    const country = getCountryByIso(
      pass.countryIso || detectCountryFromPhone(pass.visitorPhone).iso
    );
    els.passDetailsSerial.textContent = pass.serial ? `PASS ${pass.serial}` : 'CODE DETAILS';

    let timelineRow = '';
    if (status === 'admitted' && pass.admittedAt) {
      timelineRow = `
        <div class="meta-row">
          <dt>Accepted</dt>
          <dd>${escapeHtml(formatDateTime(pass.admittedAt))}</dd>
        </div>
        ${
          pass.admittedBy
            ? `<div class="meta-row">
          <dt>Accepted By</dt>
          <dd class="mono">${escapeHtml(pass.admittedBy)}</dd>
        </div>`
            : ''
        }`;
    } else if (status === 'revoked' && pass.revokedAt) {
      timelineRow = `
        <div class="meta-row">
          <dt>Revoked</dt>
          <dd>${escapeHtml(formatDateTime(pass.revokedAt))}</dd>
        </div>`;
    }

    els.passDetailsBody.innerHTML = `
      <div class="pass-details-hero">
        <span class="pass-details-code">${escapeHtml(formatCode(pass.code))}</span>
        ${renderStatusBadge(pass, false)}
      </div>
      <dl class="ticket-meta pass-details-meta">
        <div class="meta-row">
          <dt>Visitor</dt>
          <dd>${escapeHtml(pass.visitorName)}</dd>
        </div>
        <div class="meta-row">
          <dt>Telephone</dt>
          <dd class="phone-dd">
            <span class="ticket-phone-display">
              <span class="flag-slot flag-sm">${country.flag}</span>
              <span class="mono">${escapeHtml(pass.visitorPhone)}</span>
            </span>
          </dd>
        </div>
        <div class="meta-row">
          <dt>Destination</dt>
          <dd>${pass.hostUnit ? escapeHtml(pass.hostUnit) : '\u2014'}</dd>
        </div>
        <div class="meta-row">
          <dt>Gate Note</dt>
          <dd>${pass.visitNote ? escapeHtml(pass.visitNote) : '\u2014'}</dd>
        </div>
        <div class="meta-row">
          <dt>Issued By</dt>
          <dd>${escapeHtml(pass.issuedBy || 'Admin')}</dd>
        </div>
        <div class="meta-row">
          <dt>Registered</dt>
          <dd>${escapeHtml(formatDateTime(pass.createdAt))}</dd>
        </div>
        ${timelineRow}
        <div class="meta-row">
          <dt>History (24h)</dt>
          <dd>${escapeHtml(formatRetentionRemaining(pass.createdAt))}</dd>
        </div>
      </dl>
    `;

    openModal(els.passDetailsModal, els.passDetailsDoneBtn || els.passDetailsCloseBtn);
  }

  function closePassDetailsModal() {
    closeModal(els.passDetailsModal);
  }

  if (els.passDetailsCloseBtn) {
    els.passDetailsCloseBtn.addEventListener('click', closePassDetailsModal);
  }
  if (els.passDetailsDoneBtn) {
    els.passDetailsDoneBtn.addEventListener('click', closePassDetailsModal);
  }
  if (els.passDetailsModal) {
    els.passDetailsModal.addEventListener('click', (event) => {
      if (event.target === els.passDetailsModal) closePassDetailsModal();
    });
  }

  // Admin Settings Modal
  function openSettingsModal() {
    if (!state.currentAdmin) return;
    els.settingCommunityName.value =
      state.settings.communityName || store.DEFAULT_SETTINGS.communityName;
    els.settingGateOfficer.value = state.settings.gateOfficer || store.DEFAULT_SETTINGS.gateOfficer;
    els.settingAdminUsername.value = state.currentAdmin.username;
    els.settingAdminPassword.value = '';
    els.settingCommunityNameError.textContent = '';
    els.settingAdminUsernameError.textContent = '';
    openModal(els.settingsModal, els.settingCommunityName);
  }

  function closeSettingsModal() {
    closeModal(els.settingsModal);
  }

  els.settingsOpenBtn.addEventListener('click', openSettingsModal);
  els.settingsCloseBtn.addEventListener('click', closeSettingsModal);
  els.settingsCancelBtn.addEventListener('click', closeSettingsModal);
  els.settingsModal.addEventListener('click', (event) => {
    if (event.target === els.settingsModal) closeSettingsModal();
  });

  els.settingsForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!state.currentAdmin) return;

    els.settingCommunityNameError.textContent = '';
    els.settingAdminUsernameError.textContent = '';

    const rawCommunityName = els.settingCommunityName.value.trim();
    if (!rawCommunityName) {
      els.settingCommunityNameError.textContent = 'Please enter a community or estate name.';
      els.settingCommunityName.focus();
      return;
    }

    const communityName = rawCommunityName;
    const gateOfficer = els.settingGateOfficer.value.trim() || store.DEFAULT_SETTINGS.gateOfficer;
    const currentUsername = state.currentAdmin.username;
    const newUsername = els.settingAdminUsername.value.trim();
    const newPassword = els.settingAdminPassword.value;

    if (newUsername.length < 2) {
      els.settingAdminUsernameError.textContent = 'Username must be at least 2 characters.';
      els.settingAdminUsername.focus();
      return;
    }

    const admins = state.settings.admins || [];
    const currentIdx = admins.findIndex(
      (a) => a.username.toLowerCase() === currentUsername.toLowerCase()
    );
    const conflict = admins.some(
      (a, i) => i !== currentIdx && a.username.toLowerCase() === newUsername.toLowerCase()
    );
    if (conflict) {
      els.settingAdminUsernameError.textContent = 'That username is already used by another Admin.';
      els.settingAdminUsername.focus();
      return;
    }

    const nextSettings = {
      ...state.settings,
      communityName,
      gateOfficer,
      admins: admins.map((a) => ({ ...a })),
    };

    const usernameChanged = newUsername.toLowerCase() !== currentUsername.toLowerCase() || newUsername !== currentUsername;
    const passwordChanged = newPassword.trim().length > 0;

    if (currentIdx !== -1) {
      nextSettings.admins[currentIdx].username = newUsername;
      if (passwordChanged) {
        nextSettings.admins[currentIdx].password = newPassword;
      }
    }

    const accountUpdate =
      usernameChanged || passwordChanged
        ? {
            currentUsername,
            newUsername,
            newPassword: passwordChanged ? newPassword : '',
          }
        : null;

    try {
      await store.saveSettings(state.mode, nextSettings, accountUpdate);
      state.settings = nextSettings;
      if (usernameChanged) {
        state.currentAdmin = { ...state.currentAdmin, username: newUsername };
        store.saveAuthSession(state.currentAdmin);
      }
      applySettingsToUI();
      closeSettingsModal();
      showToast('Admin settings updated.');
    } catch (err) {
      showToast(err.message || 'Could not update settings.');
    }
  });

  els.clearAllPassesBtn.addEventListener('click', async () => {
    if (!state.currentAdmin) return;
    await replaceAllPasses([]);
    state.activeTicketId = null;
    renderAll();
    closeSettingsModal();
    showToast('All entries cleared from the registry.');
  });

  // Admin Sample Seeder, Export & Import
  els.seedDemoBtn.addEventListener('click', async () => {
    if (!state.currentAdmin) return;
    const now = Date.now();
    const samplePasses = [
      {
        id: generateId(),
        serial: 'UC-1024',
        code: '482915',
        visitorName: 'Eleanor Vance',
        visitorPhone: '+234 803 412 8821',
        countryIso: 'NG',
        dialCode: '+234',
        hostUnit: 'Block A, Unit 2',
        visitNote: 'Family guest',
        issuedBy: 'Mr. Akpama',
        status: 'pending',
        createdAt: new Date(now - 25 * 60 * 1000).toISOString(),
        admittedAt: null,
        revokedAt: null,
        verifiedBy: null,
      },
      {
        id: generateId(),
        serial: 'UC-1025',
        code: '739204',
        visitorName: 'Julian Mercer',
        visitorPhone: '+1 416 555 0192',
        countryIso: 'CA',
        dialCode: '+1',
        hostUnit: 'Courtyard Villa 7',
        visitNote: 'Technician',
        issuedBy: 'Mr. Jones',
        status: 'admitted',
        createdAt: new Date(now - 95 * 60 * 1000).toISOString(),
        admittedAt: new Date(now - 42 * 60 * 1000).toISOString(),
        revokedAt: null,
        verifiedBy: state.settings.gateOfficer,
      },
    ];

    const merged = [...samplePasses, ...state.passes];
    await replaceAllPasses(merged);
    state.activeTicketId = samplePasses[0].id;
    renderAll();
    showToast('Loaded sample one-time visitor entries.');
  });

  els.exportLedgerBtn.addEventListener('click', () => {
    if (!state.currentAdmin) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      communityName: state.settings.communityName,
      passes: state.passes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `unity-cluster-ledger-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Exported ledger JSON backup.');
  });

  els.importLedgerBtn.addEventListener('click', () => {
    if (!state.currentAdmin) return;
    els.importFileInput.click();
  });

  els.importFileInput.addEventListener('change', (event) => {
    if (!state.currentAdmin) return;
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const passes = Array.isArray(parsed) ? parsed : parsed.passes;
        if (!Array.isArray(passes)) {
          showToast('Invalid ledger file format.');
          return;
        }
        await replaceAllPasses(passes);
        showToast(`Imported ${passes.length} gatehouse entries.`);
      } catch {
        showToast('Could not parse JSON ledger file.');
      } finally {
        els.importFileInput.value = '';
      }
    };
    reader.readAsText(file);
  });

  // =========================================================================
  // Offline PWA Registration & Cross-Platform Install (iOS + Android + Desktop)
  // =========================================================================

  let deferredInstallPrompt = null;
  const installPwaBtn = document.getElementById('installPwaBtn');

  function isRunningStandalone() {
    return (
      (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) ||
      Boolean(global.navigator && global.navigator.standalone)
    );
  }

  function isIosDevice() {
    const ua = (global.navigator && global.navigator.userAgent) || '';
    const isAppleMobile = /iPad|iPhone|iPod/.test(ua);
    const isIpadOs =
      global.navigator && global.navigator.platform === 'MacIntel' && global.navigator.maxTouchPoints > 1;
    return isAppleMobile || isIpadOs;
  }

  function openInstallGuideModal() {
    if (!els.installGuideModal || !els.installGuideBody) return;
    if (isIosDevice()) {
      els.installGuideBody.innerHTML = `
        <p>Install <strong>Unity Cluster</strong> onto your iPhone or iPad Home Screen so it opens like a native app:</p>
        <ol class="install-steps">
          <li>Open this page in <strong>Safari</strong> (or tap the <strong>Share</strong> icon <strong>&#x21EA;</strong> in your browser toolbar).</li>
          <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
          <li>Tap <strong>Add</strong> in the top-right corner — the Unity Cluster crest icon will appear on your Home Screen.</li>
        </ol>
      `;
    } else {
      els.installGuideBody.innerHTML = `
        <p>Install <strong>Unity Cluster</strong> on your Android phone or Desktop so it appears as a standalone app:</p>
        <ol class="install-steps">
          <li>Open this page in <strong>Chrome</strong> or <strong>Edge</strong> over its live website link.</li>
          <li>Tap your browser's menu (<strong>&#8942;</strong>) and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
          <li>Alternatively, use <strong>Download Offline Website</strong> in the footer to save a single HTML copy for offline desktop or Android use.</li>
        </ol>
      `;
    }
    openModal(els.installGuideModal, els.installGuideDoneBtn || els.installGuideCloseBtn);
  }

  function closeInstallGuideModal() {
    closeModal(els.installGuideModal);
  }

  if (els.installGuideCloseBtn) {
    els.installGuideCloseBtn.addEventListener('click', closeInstallGuideModal);
  }
  if (els.installGuideDoneBtn) {
    els.installGuideDoneBtn.addEventListener('click', closeInstallGuideModal);
  }
  if (els.installGuideModal) {
    els.installGuideModal.addEventListener('click', (event) => {
      if (event.target === els.installGuideModal) closeInstallGuideModal();
    });
  }

  if (installPwaBtn && isRunningStandalone()) {
    installPwaBtn.hidden = true;
  }

  global.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    if (installPwaBtn && !isRunningStandalone()) {
      installPwaBtn.hidden = false;
    }
  });

  if (installPwaBtn) {
    installPwaBtn.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        if (choice && choice.outcome === 'accepted') {
          installPwaBtn.hidden = true;
        }
        return;
      }
      openInstallGuideModal();
    });
  }

  if (
    'serviceWorker' in navigator &&
    (global.location.protocol === 'https:' ||
      global.location.hostname === 'localhost' ||
      global.location.hostname === '127.0.0.1')
  ) {
    global.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // =========================================================================
  // Initialization
  // =========================================================================

  syncTabFromHash();
  initPersistence();
})(window);
