/* =====================================================================
   CampusLoop settings. This is the ONLY file you edit to connect the
   MVP to your Google Sheet and data.
   Step-by-step setup: backend/SETUP.md
   ===================================================================== */
window.CL_CONFIG = {

  /* ---- Wizard of Oz: where the "live" content comes from ----------------
     Start with the CSV files in /data (edit them on GitHub to update the site).
     Later, swap in a Google Sheet "Publish to web" CSV link so volunteers can
     update from their phone. Google takes up to ~5 minutes to refresh it. */
  feedCsv:  "data/feed.csv",
  needzCsv: "data/needz.csv",

  /* ---- Google Sheet logger (backend/Code.gs) ----------------------------
     Paste the Web app URL from Apps Script → Deploy (it ends in /exec).
     Every login, return visit and Ask the Loop question is then written to
     your Google Sheet automatically. Until it's set, students can still log
     in and use the app, but nothing is recorded and Ask says "opening soon".
     Setup guide: backend/SETUP.md */
  backendUrl: "https://script.google.com/macros/s/AKfycbx7a0G237_6y2N-Bc13ghgq3Ymcuh3hIvX_F3_LhLPw8mZGtqv0OjxjrBiGs-aM1GSA/exec",

  // Shown to students next to Ask the Loop
  replyHours: "9 AM to midnight",
  replyWithin: "15 minutes",

  /* Set to false once a real person is updating NEEDZ stock, so the page
     stops labelling the stock sheet as sample data. */
  needzIsSample: true
};
