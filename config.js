/* =====================================================================
   CampusLoop settings. This is the ONLY file you edit to connect the
   Wizard of Oz and Concierge parts to your own Google Sheet and Forms.
   Step-by-step setup: ops/PLAYBOOK.md
   ===================================================================== */
window.CL_CONFIG = {

  /* ---- Wizard of Oz: where the "live" content comes from ----------------
     Start with the CSV files in /data (edit them on GitHub to update the site).
     Later, swap in a Google Sheet "Publish to web" CSV link so volunteers can
     update from their phone. Google takes up to ~5 minutes to refresh it. */
  feedCsv:  "data/feed.csv",
  needzCsv: "data/needz.csv",

  /* ---- Google Forms that receive submissions ----------------------------
     Leave formId empty until the form exists; the page then shows
     "opening soon" instead of pretending it worked.
     formId  = the long id in the form's share link (.../forms/d/e/<formId>/viewform)
     entries = the entry.NNNN numbers from the form's "Get pre-filled link". */

  // "Ask the Loop" questions (answered by a human on WhatsApp/email)
  askForm: {
    formId: "",
    entries: { question: "", contact: "", topic: "" }
  },

  // Concierge: WhatsApp digest sign-ups (concierge.html)
  conciergeForm: {
    formId: "",
    entries: { name: "", whatsapp: "", batch: "", residence: "", interests: "", frequency: "", consent: "" }
  },

  // Shown to students on the Ask and Concierge pages
  replyHours: "9 AM to midnight",
  replyWithin: "15 minutes",

  /* Set to false once a real person is updating NEEDZ stock, so the page
     stops labelling the stock sheet as sample data. */
  needzIsSample: true
};
