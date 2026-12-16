/* =====================================================================
   loop.js: the "behind the curtain" part of CampusLoop.

   Wizard of Oz: the page looks like a live app, but its content comes
   from plain CSV files (or a Google Sheet) that a person updates by hand.
   Concierge: "Ask the Loop" questions are answered personally by a person.
   Login: students log in with name, email and roll number; every login and
   visit is written to the team's Google Sheet (backend/Code.gs).

   Settings live in config.js (window.CL_CONFIG).
   ===================================================================== */
(function () {
  const CFG = window.CL_CONFIG || {};

  /* ---------- tiny helpers ---------- */

  // Escape text before putting it into HTML, so a typo in the sheet
  // (or a "<" in a title) can never break the page.
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  // Only allow http(s) links from the sheet; anything else is dropped.
  const safeUrl = u => /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';

  // Parse CSV text into an array of objects keyed by the header row.
  // Handles quoted fields with commas, quotes ("") and line breaks inside.
  function parseCsv(text) {
    const rows = []; let row = [], field = '', inQuotes = false;
    text = String(text).replace(/^﻿/, ''); // strip Excel/Sheets BOM
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQuotes) {
        if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (c === '"') inQuotes = false;
        else field += c;
      } else if (c === '"') inQuotes = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.some(v => v.trim() !== '')) rows.push(row);
        row = [];
      } else field += c;
    }
    row.push(field);
    if (row.some(v => v.trim() !== '')) rows.push(row);
    if (!rows.length) return [];
    const head = rows.shift().map(h => h.trim().toLowerCase());
    return rows.map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
  }

  // Fetch a CSV (local file or published Google Sheet). "no-store" so the
  // browser never shows yesterday's stock; the offline cache in sw.js still
  // serves the last good copy when there is no signal.
  async function loadCsv(url) {
    if (!url) return null;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return parseCsv(await res.text());
  }

  /* ---------- Backend (Google Apps Script) ----------
     Sent as text/plain so the browser makes a "simple" request: no extra
     permission check, which Apps Script can't answer. The script replies
     with JSON like {ok:true} or {ok:false, error:"..."}. */
  async function postBackend(payload, timeoutMs) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs || 15000);
    try {
      const res = await fetch(CFG.backendUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        redirect: 'follow',
        keepalive: true,      // lets a visit finish sending even if the page closes
        signal: ctrl.signal
      });
      return await res.json();
    } finally { clearTimeout(timer); }
  }

  /* ---------- Who is logged in ----------
     The login is remembered in this browser (localStorage), so a student
     logs in once and goes straight to the app next time. This is a sign-in
     for measuring use, not a security wall: anyone can type any name. */
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const USER_KEY = 'cl-user', QUEUE_KEY = 'cl-pending';
  const currentUser = () => store.get(USER_KEY);
  const device = () => (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Phone' : 'Computer') +
    (window.matchMedia && matchMedia('(display-mode: standalone)').matches ? ' (installed app)' : '');

  // Rows that couldn't be sent (no signal) wait here and go out on the next page load.
  function queue(payload) { const q = store.get(QUEUE_KEY) || []; q.push(payload); store.set(QUEUE_KEY, q.slice(-50)); }
  async function flushQueue() {
    if (!CFG.backendUrl) return;
    const q = store.get(QUEUE_KEY) || []; if (!q.length) return;
    store.del(QUEUE_KEY);
    for (const p of q) { try { const r = await postBackend(p, 10000); if (!r || !r.ok) throw 0; } catch (e) { queue(p); } }
  }

  // Send one log row; never blocks the student if the Sheet is unreachable.
  async function logEvent(action, user) {
    const payload = { action, name: user.name, email: user.email, roll: user.roll, device: device(), page: location.pathname };
    if (!CFG.backendUrl) return false;
    try { const r = await postBackend(payload, 6000); if (!r || !r.ok) throw 0; return true; }
    catch (e) { queue(payload); return false; }
  }

  // On the app page: log one "visit" per browser session (not on every scroll or refresh).
  function logVisit() {
    const user = currentUser(); if (!user) return;
    try { if (sessionStorage.getItem('cl-visit-logged')) return; sessionStorage.setItem('cl-visit-logged', '1'); } catch (e) {}
    logEvent('visit', user);
  }

  function logout() {
    store.del(USER_KEY);
    try { sessionStorage.removeItem('cl-visit-logged'); } catch (e) {}
    location.href = 'index.html';
  }

  /* ---------- Home feed (Wizard of Oz) ---------- */
  const KINDS = { events: 'Events', merch: 'Merch', needz: 'NEEDZ', clubs: 'Club news' };
  async function renderFeed() {
    const ledger = document.getElementById('ledger');
    if (!ledger || !CFG.feedCsv) return;
    try {
      const rows = (await loadCsv(CFG.feedCsv)).filter(r => r.title && KINDS[r.category]);
      if (!rows.length) return; // keep the built-in entries
      ledger.innerHTML = rows.map(r => {
        const link = safeUrl(r.link);
        return `<article class="entry t-${r.category}" data-k="${r.category}"><div>` +
          `<small>${esc(r.source || KINDS[r.category])}</small><h3>${esc(r.title)}</h3>` +
          `<p>${esc(r.body)}${link ? ` <a href="${esc(link)}" target="_blank" rel="noopener">${esc(r.link_label || 'Open')}</a>` : ''}</p>` +
          `</div><time>${esc(r.when)}</time></article>`;
      }).join('');
      // re-apply whichever sorter button is active
      const active = document.querySelector('.sorter button[aria-pressed="true"]');
      if (active && active.dataset.f !== 'all') active.click();
    } catch (e) { /* network or sheet problem: the built-in entries stay */ }
  }

  /* ---------- NEEDZ stock sheet (Wizard of Oz) ---------- */
  function stockStatus(level) {
    if (level <= 0) return ['out', 'Out', 'var(--c-out)'];
    if (level < 30) return ['low', 'Running low', 'var(--c-low)'];
    return ['ok', 'In stock', 'var(--c-ok)'];
  }
  async function renderNeedz() {
    const table = document.getElementById('needz-table');
    if (!table || !CFG.needzCsv) return;
    try {
      const rows = (await loadCsv(CFG.needzCsv)).filter(r => r.item);
      if (!rows.length) return;
      const body = rows.map(r => {
        const lvl = Math.max(0, Math.min(100, parseInt(r.level, 10) || 0));
        const [cls, label, color] = stockStatus(lvl);
        return `<div class="row" role="row"><span class="nm" role="cell">${esc(r.item)}<small>${esc(r.category)}</small></span>` +
          `<span class="bar" role="cell"><i style="width:${lvl}%;background:${color}"></i></span>` +
          `<span class="st ${cls}" role="cell">${label}</span></div>`;
      }).join('');
      table.innerHTML = body;
      // "Updated 9:40 PM by MADF" from the newest updated_at in the sheet
      const stamp = document.getElementById('needz-stamp');
      const latest = rows.map(r => r.updated_at).filter(Boolean).sort().pop();
      const by = (rows.find(r => r.updated_by) || {}).updated_by || 'MADF';
      if (stamp) {
        stamp.textContent = CFG.needzIsSample
          ? 'sample stock, shows how the live sheet will look'
          : (latest ? `updated ${latest} by ${by}` : `updated by ${by}`);
      }
    } catch (e) { /* keep the built-in rows */ }
  }

  /* ---------- Form wiring ----------
     collect() validates the form and returns {values} or {error}.
     okText(result) builds the success message from the backend's reply. */
  function wire(formEl, action, collect, okText) {
    if (!formEl) return;
    const msg = formEl.querySelector('.msg');
    formEl.addEventListener('submit', async e => {
      e.preventDefault();
      const { values, error } = collect();
      msg.className = 'msg';
      if (error) { msg.classList.add('err'); msg.textContent = error; return; }
      if (!CFG.backendUrl) {   // honest about it until the backend is connected
        msg.classList.add('err');
        msg.textContent = 'This is opening soon. Nothing was sent yet, so please try again in a few days.';
        return;
      }
      const btn = formEl.querySelector('[type=submit]');
      btn.disabled = true; msg.textContent = 'Sending…';
      try {
        const result = await postBackend(Object.assign({ action }, values));
        if (!result || !result.ok) throw new Error((result && result.error) || 'failed');
        msg.classList.add('ok'); msg.textContent = okText(result, values);
        formEl.reset();
      } catch (err) {
        msg.classList.add('err');
        msg.textContent = err.message && err.message !== 'failed' && !/fetch|network|json/i.test(err.message)
          ? err.message : 'Could not send it. Check your connection and try again.';
      } finally { btn.disabled = false; }
    });
  }

  const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  // Indian mobile: optional +91 / 0, then 10 digits starting 6-9
  const normPhone = v => {
    const d = String(v).replace(/[^\d]/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
    return /^[6-9]\d{9}$/.test(d) ? '+91' + d : '';
  };
  const val = id => (document.getElementById(id) || {}).value || '';

  function wireForms() {
    // Ask the Loop (home page): saved to the "Questions" tab, answered by a person
    wire(document.getElementById('ask'), 'ask', () => {
      const question = val('ask-q').trim(), contactRaw = val('ask-contact').trim(), topic = val('ask-topic');
      if (question.length < 5) return { error: 'Write your question in a few words first.' };
      const contact = normPhone(contactRaw) || (isEmail(contactRaw) ? contactRaw : '');
      if (!contact) return { error: 'Add a 10-digit WhatsApp number or an email so the Loop can reply.' };
      const u = currentUser() || {};
      return { values: { question, contact, topic, name: u.name || '', email: u.email || '', roll: u.roll || '' } };
    }, () => `Slip posted. The Loop replies on WhatsApp or email, usually within ${CFG.replyWithin || '15 minutes'} (${CFG.replyHours || '9 AM to midnight'}).`);

    // Login (index.html): saved to the "Logins" tab, then on to the app
    const loginForm = document.getElementById('login');
    if (loginForm) loginForm.addEventListener('submit', async e => {
      e.preventDefault();
      const msg = loginForm.querySelector('.msg'), btn = loginForm.querySelector('[type=submit]');
      const user = { name: val('l-name').trim().replace(/\s+/g, ' '), email: val('l-email').trim().toLowerCase(), roll: val('l-roll').trim().toUpperCase() };
      msg.className = 'msg';
      let error = '';
      if (user.name.length < 2) error = 'Add your full name.';
      else if (!isEmail(user.email)) error = 'Check your email address.';
      else if (!/^[A-Z0-9\-\/]{3,20}$/.test(user.roll)) error = 'Check your roll number: letters, numbers, - or / only.';
      if (error) { msg.classList.add('err'); msg.textContent = error; return; }
      btn.disabled = true; msg.textContent = 'Logging you in…';
      store.set(USER_KEY, user);
      try { sessionStorage.setItem('cl-visit-logged', '1'); } catch (err) {} // this login counts as today's visit
      await logEvent('login', user);
      location.href = 'app.html';
    });
  }

  // Fill the reply-time text wherever the page asks for it
  function fillCopy() {
    document.querySelectorAll('[data-reply-within]').forEach(el => el.textContent = CFG.replyWithin || '15 minutes');
    document.querySelectorAll('[data-reply-hours]').forEach(el => el.textContent = CFG.replyHours || '9 AM to midnight');
  }

  // Show who is logged in, and wire every "Log out" link
  function showUser() {
    const user = currentUser();
    document.querySelectorAll('[data-user-name]').forEach(el => el.textContent = user ? user.name.split(' ')[0] : '');
    document.querySelectorAll('[data-logout]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); logout(); }));
    const back = document.getElementById('welcome-back');
    if (back && user) back.hidden = false;
  }

  document.addEventListener('DOMContentLoaded', () => {
    fillCopy(); wireForms(); showUser(); renderFeed(); renderNeedz();
    if (document.body.dataset.page === 'app') logVisit();
    flushQueue();
  });

  // Exposed for the operator console (ops/console.html)
  window.CL = { parseCsv, loadCsv, esc, safeUrl, normPhone, currentUser, logout };
})();
