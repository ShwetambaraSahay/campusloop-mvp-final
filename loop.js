/* =====================================================================
   loop.js: the "behind the curtain" part of CampusLoop.

   Wizard of Oz: the page looks like a live app, but its content comes
   from plain CSV files (or a Google Sheet) that a person updates by hand.
   Concierge: sign-ups and questions go to Google Forms that a person reads
   and answers on WhatsApp.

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

  /* ---------- Google Forms ----------
     Google Forms accept a plain POST to .../formResponse. With mode
     "no-cors" the browser cannot read Google's reply, so we treat
     "the request left without a network error" as success. */
  function formReady(form) {
    return !!(form && form.formId && Object.values(form.entries || {}).every(Boolean));
  }
  async function sendToForm(form, values) {
    const body = new FormData();
    for (const [key, val] of Object.entries(values)) {
      const entry = form.entries[key];
      if (!entry) continue;
      const id = String(entry).startsWith('entry.') ? entry : 'entry.' + entry;
      [].concat(val).forEach(v => body.append(id, v));
    }
    await fetch('https://docs.google.com/forms/d/e/' + form.formId + '/formResponse', {
      method: 'POST', mode: 'no-cors', body
    });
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

  /* ---------- Form wiring ---------- */
  function wire(formEl, cfgKey, collect, okText) {
    if (!formEl) return;
    const msg = formEl.querySelector('.msg');
    formEl.addEventListener('submit', async e => {
      e.preventDefault();
      const { values, error } = collect();
      msg.className = 'msg';
      if (error) { msg.classList.add('err'); msg.textContent = error; return; }
      const cfgForm = CFG[cfgKey]; // read at send time, so config changes always apply
      if (!formReady(cfgForm)) {
        msg.classList.add('err');
        msg.textContent = 'This is opening soon. Nothing was sent yet, so please try again in a few days.';
        return;
      }
      const btn = formEl.querySelector('[type=submit]');
      btn.disabled = true; msg.textContent = 'Posting…';
      try {
        await sendToForm(cfgForm, values);
        msg.classList.add('ok'); msg.textContent = okText;
        formEl.reset();
      } catch (err) {
        msg.classList.add('err');
        msg.textContent = 'Could not post it. Check your connection and try again.';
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
    // Ask the Loop (home page)
    wire(document.getElementById('ask'), 'askForm', () => {
      const question = val('ask-q').trim(), contactRaw = val('ask-contact').trim(), topic = val('ask-topic');
      if (question.length < 5) return { error: 'Write your question in a few words first.' };
      const contact = normPhone(contactRaw) || (isEmail(contactRaw) ? contactRaw : '');
      if (!contact) return { error: 'Add a 10-digit WhatsApp number or an email so the Loop can reply.' };
      return { values: { question, contact, topic } };
    }, `Slip posted. The Loop replies on WhatsApp or email, usually within ${CFG.replyWithin || '15 minutes'} (${CFG.replyHours || '9 AM to midnight'}).`);

    // Concierge sign-up (concierge.html)
    wire(document.getElementById('digest'), 'conciergeForm', () => {
      const name = val('d-name').trim(), whatsapp = normPhone(val('d-phone'));
      const interests = [...document.querySelectorAll('input[name=interest]:checked')].map(i => i.value);
      const consent = document.getElementById('d-consent');
      if (name.length < 2) return { error: 'Add your name so the digest can greet you.' };
      if (!whatsapp) return { error: 'Add a 10-digit Indian WhatsApp number.' };
      if (!interests.length) return { error: 'Pick at least one thing you want in your digest.' };
      if (!consent || !consent.checked) return { error: 'Tick the consent box so we can message you on WhatsApp.' };
      return { values: {
        name, whatsapp, interests: interests.join(', '),
        batch: val('d-batch'), residence: val('d-res'), frequency: val('d-freq'),
        consent: 'Yes'
      } };
    }, "You're on the list. Your first digest arrives on WhatsApp this evening. Reply STOP anytime to leave.");
  }

  // Fill the reply-time text wherever the page asks for it
  function fillCopy() {
    document.querySelectorAll('[data-reply-within]').forEach(el => el.textContent = CFG.replyWithin || '15 minutes');
    document.querySelectorAll('[data-reply-hours]').forEach(el => el.textContent = CFG.replyHours || '9 AM to midnight');
  }

  document.addEventListener('DOMContentLoaded', () => {
    fillCopy(); wireForms(); renderFeed(); renderNeedz();
  });

  // Exposed for the operator console (ops/console.html)
  window.CL = { parseCsv, loadCsv, esc, safeUrl, normPhone };
})();
