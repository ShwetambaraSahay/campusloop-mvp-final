/* =====================================================================
   CampusLoop logger: Google Apps Script web app.

   What it does: the CampusLoop website sends it a small message every time
   a student logs in, opens the app again, or asks a question. This script
   writes each one as a new row in YOUR Google Sheet, in one of three tabs:

     Logins     - every login (name, email, roll number, time, device)
     Visits     - every later visit by someone already logged in
     Questions  - every "Ask the Loop" question, for a person to answer

   It costs nothing: it runs on your own Google account.
   Setup (about 5 minutes): backend/SETUP.md
   ===================================================================== */

// Indian time for the Timestamp column
const TZ = 'Asia/Kolkata';

// The tabs and their column headers. setup() creates any that are missing.
const TABS = {
  Logins:    ['Timestamp', 'Name', 'Email', 'Roll number', 'Device', 'Page'],
  Visits:    ['Timestamp', 'Name', 'Email', 'Roll number', 'Device', 'Page'],
  Questions: ['Timestamp', 'Name', 'Email', 'Roll number', 'Topic', 'Question', 'Reply to', 'Status']
};

/* Run this once from the editor (select "setup" → Run). It creates the three
   tabs with bold, frozen header rows. Safe to run again. */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABS).forEach(name => {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
}

/* The website POSTs JSON here, as plain text, e.g.
   {"action":"login","name":"...","email":"...","roll":"...","device":"Phone","page":"/"} */
function doPost(e) {
  // A lock stops two students who log in at the same moment from
  // overwriting each other's row.
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');

    const name  = clean(data.name, 80);
    const email = clean(data.email, 120).toLowerCase();
    const roll  = clean(data.roll, 30).toUpperCase();
    const device = clean(data.device, 40);
    const page  = clean(data.page, 120);

    if (data.action === 'login' || data.action === 'visit') {
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !roll) {
        return json({ ok: false, error: 'Name, a valid email and roll number are all needed.' });
      }
      const tab = data.action === 'login' ? 'Logins' : 'Visits';
      sheet(tab).appendRow([now, name, email, roll, device, page]);
      return json({ ok: true });
    }

    if (data.action === 'ask') {
      const question = clean(data.question, 400);
      const contact = clean(data.contact, 120);
      if (question.length < 5) return json({ ok: false, error: 'Write your question in a few words first.' });
      if (!contact) return json({ ok: false, error: 'Add a WhatsApp number or an email so the Loop can reply.' });
      sheet('Questions').appendRow([now, name, email, roll, clean(data.topic, 40), question, contact, 'Waiting']);
      return json({ ok: true });
    }

    return json({ ok: false, error: 'Unknown action.' });
  } catch (err) {
    return json({ ok: false, error: 'Could not save that. Please try again.' });
  } finally {
    lock.releaseLock();
  }
}

/* Open the Web app URL in a browser to check it's running. */
function doGet() {
  return json({ ok: true, service: 'CampusLoop logger' });
}

/* ---------- helpers ---------- */

// Get a tab, creating it with headers if someone deleted it.
function sheet(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

// Trim, cap the length, and stop "formula injection": a value starting with
// = + - or @ would otherwise run as a spreadsheet formula, so it gets a
// leading apostrophe and is stored as plain text.
function clean(v, max) {
  let s = String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
