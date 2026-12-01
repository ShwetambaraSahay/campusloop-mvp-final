# CampusLoop MVP Playbook

How to run CampusLoop as two MVPs at once, without building a real backend:

| MVP | What students see | What actually happens |
|---|---|---|
| **Wizard of Oz** | A live app: a home feed, a NEEDZ stock sheet that changes through the evening, and an "Ask the Loop" box that answers in minutes | A person (you or a MADF volunteer) edits a spreadsheet by hand and answers questions from WhatsApp |
| **Concierge** | A personal WhatsApp digest every evening, matched to what they picked | You read the club groups, pick the updates, and send each digest yourself from the operator console |

**What you're testing:** do IMT students want campus updates sorted for them, enough to sign up, keep reading and ask questions? You find out *before* anyone writes a real backend.

---

## 1. One-time setup (about 30 minutes)

### 1a. Make three Google Forms

Create them at forms.google.com while signed in to your Google account. In each form's **Settings**:
- **Turn OFF "Restrict to users in IMT Ghaziabad and its trusted organisations".** If it's on, the website can't submit to the form.
- Turn OFF "Collect email addresses". The site sends the contact itself.

**Form 1, "CampusLoop beta"**: one Short answer question: `Email`.

**Form 2, "Ask the Loop"**: three questions, in this order:
1. `About` (Short answer)
2. `Your question` (Paragraph)
3. `Reply to` (Short answer)

**Form 3, "CampusLoop Digest sign-ups"**: all Short answer, in this order:
1. `Name`
2. `WhatsApp number`
3. `Batch`
4. `Residence`
5. `Interests`
6. `How often`
7. `Consent`

Use **Short answer** for everything, even Batch and Interests. The website sends plain text, and choice questions reject text that doesn't exactly match an option.

### 1b. Copy each form's IDs into `config.js`

For each form:
1. Click the **⋮** menu (top right) → **Get pre-filled link**.
2. Type anything into every question (for example `a`, `b`, `c`) → **Get link** → **Copy link**.
3. Paste the link somewhere. It looks like:
   `https://docs.google.com/forms/d/e/1FAIpQLSf...XYZ/viewform?usp=pp_url&entry.1234567=a&entry.7654321=b`
4. The part between `/d/e/` and `/viewform` is the **formId**. Each `entry.NNNN` belongs to one question, in order.

Then fill `config.js`, for example:

```js
askForm: {
  formId: "1FAIpQLSf...XYZ",
  entries: { topic: "entry.1234567", question: "entry.7654321", contact: "entry.1111111" }
},
```

Match each entry to the right question. For the Ask form: About → `topic`, Your question → `question`, Reply to → `contact`.

**Test it:** open the site, submit each form once, and check the response appears in Google Forms → **Responses**. Until a form is filled in, the site honestly says "opening soon" and sends nothing.

### 1c. (Optional) Let volunteers update from their phone

The site reads the feed and NEEDZ stock from `data/feed.csv` and `data/needz.csv`. You can edit those on GitHub (open the file → pencil icon → Commit). That works, but a Google Sheet is easier on a phone:

1. Create a Google Sheet with two tabs, `feed` and `needz`. **File → Import** each CSV from the `data` folder into its tab.
2. **File → Share → Publish to web** → choose the `feed` tab → **Comma-separated values (.csv)** → **Publish** → copy the link. Do the same for `needz`.
3. Paste the two links into `config.js` as `feedCsv` and `needzCsv`.
4. Share the Sheet (Editor access) only with your operators.

**Privacy rule: this Sheet is public.** Anyone with the link can read it. Put only public content in it, and **never** the form responses, which hold students' numbers. Google refreshes the published copy about every 5 minutes.

**Columns:**
- **`feed`:** `category` (events / needz / merch / clubs), `source`, `title`, `body`, `link`, `link_label`, `when`.
- **`needz`:** `item`, `category`, `level` (0–100, where 0 = out and under 30 = running low), `updated_by`, `updated_at` (for example `9:40 PM`).

When someone really is updating NEEDZ stock, set `needzIsSample: false` in `config.js` so the page stops labelling it as sample data.

---

## 2. Daily routine

| Time | Who | What |
|---|---|---|
| 8:30–9:00 PM | Operator | Skim the club, committee and Passion groups, Instagram and Unstop. Add the day's 3–6 most useful updates to the feed |
| 9:00 PM | MADF volunteer | Update NEEDZ stock levels and `updated_at` as the shop opens (9:15 PM). Update again around 10:15 PM |
| 9:00–9:15 PM | Operator | **Concierge:** open `ops/console.html` (on the live site: `/ops/console.html`). Load the Digest responses CSV, tick today's updates, press **Write today's digests**, then **Open in WhatsApp** → send, for each person |
| 9 AM to midnight | Operator on duty | **Wizard of Oz:** keep the Ask the Loop responses open (the Google Forms app sends notifications). Reply on WhatsApp or email within 15 minutes. The console's Ask inbox writes the reply link for you |
| 11:30 PM | Operator | Record the day's numbers (section 4). Add anyone who replied STOP or DELETE to the console's STOP list |

**Message rules:**
- **Short:** a digest is 3–5 lines. One WhatsApp screen, no essays.
- **Real:** only updates that are real and came from the organisers. Link to the source.
- **Personal:** the student's first name, and only the categories they picked.
- **No upselling or forwarding:** never forward someone's number or add them to a group.
- **Honour STOP and DELETE:** STOP means no more messages. DELETE means also remove their row from the responses sheet, within 24 hours.

---

## 3. What to measure (your demand and value hypotheses)

Set these targets before you start, then compare after 2 weeks. The numbers below are suggestions. Adjust them to how many students you can reach.

| Hypothesis | Measure | Suggested pass mark |
|---|---|---|
| Students want sorted campus updates | Digest sign-ups ÷ people who opened the link | 20% or more |
| The digest is worth reading | Students who reply, react or ask something in week 1 | 30% or more of subscribers |
| They keep wanting it | STOP replies after 14 days | under 10% |
| They'd use "Ask the Loop" | Questions per day | 5 or more per day once 100+ students know the link |
| The promise is deliverable | Questions answered within 15 minutes | 90% or more |
| NEEDZ stock saves a walk | Students who mention or ask about NEEDZ stock | track it, and look for a pattern |

**Track daily** in a private sheet with these columns: `date, site_visits (optional, see below), digest_signups_total, digests_sent, replies_or_reactions, stop_count, questions, answered_within_15, notes`. The console's **Results log** tab gives you most of these numbers each evening.

**Visit counts (optional):** add a free, privacy-friendly counter such as GoatCounter. Without one, count link clicks with a short link service, or ask in the sign-up form "Where did you hear about this?".

---

## 4. Ethics and privacy

- **Consent first:** the digest needs a ticked consent box. No tick, no messages.
- **Data stays private:** phone numbers live only in your Google Form responses. Never commit the exported CSVs to GitHub; `.gitignore` already blocks files named `*responses*.csv` and the `ops/exports/` folder.
- **Honest wording:** the site never claims "AI" or "automatic". It says "the Loop replies", which is true, because a person does.
- **At the end of the test,** tell participants it was run by hand while you tested the idea, thank them, and either keep going with their permission or delete their data.
- **Stay unofficial:** keep the unofficial-app disclaimer on every page. It is not an IMT Ghaziabad service.

---

## 5. Ending the test (decision rules)

After 2 weeks, look at section 3:
- **Most pass marks hit:** demand is real. Automate the most painful manual step first (usually reading 40 groups, or sending digests).
- **Sign-ups are high but replies are low or STOPs are high:** the idea appeals but the content doesn't land. Change what goes in the digest and run another week.
- **Sign-ups are low:** test the message before the product. Try a different headline or channel, or pick one problem (for example NEEDZ only).
