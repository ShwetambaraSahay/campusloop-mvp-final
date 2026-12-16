# CampusLoop MVP Playbook

How to run the CampusLoop MVP without building a real backend.

| Part | What students see | What actually happens |
|---|---|---|
| **Login** | A login page: name, college email, roll number | Each login and later visit is written to the team's Google Sheet automatically, by `backend/Code.gs` |
| **Wizard of Oz** | A live app: the feed and NEEDZ stock change through the day | A person edits `data/feed.csv` and `data/needz.csv` (or a published Google Sheet) by hand |
| **Concierge** | Ask the Loop: a personal reply within 15 minutes | A person reads the **Questions** tab and answers each question on WhatsApp or email |

**What you're testing:** do IMT students use a single place for campus updates, come back to it, and value a quick, human answer to their questions?

---

## 1. One-time setup (about 10 minutes)

1. **Google Sheet logger:** follow `backend/SETUP.md`. At the end, a test login appears in the **Logins** tab.
2. **Live content:** the app reads `data/feed.csv` and `data/needz.csv`. Edit them on GitHub (open the file, click the pencil, then Commit), or move them to a Google Sheet that volunteers can update from their phones:
   - Create a separate Sheet with two tabs, `feed` and `needz`, and use **File → Import** to bring in each CSV.
   - **File → Share → Publish to web**: publish each tab as **CSV** and paste the links into `config.js` as `feedCsv` and `needzCsv`.
   - **This content Sheet is public.** Never put the Logins, Visits or Questions tabs in it, because those hold students' details.
3. **NEEDZ data:** once a volunteer really updates NEEDZ stock, set `needzIsSample: false` in `config.js`.

**Feed columns:** `category` (events / needz / merch / clubs), `source`, `title`, `body`, `link`, `link_label`, `when`.
**NEEDZ columns:** `item`, `category`, `level` (0–100, where 0 = out and under 30 = running low), `updated_by`, `updated_at`.

---

## 2. Daily routine

| Time | Who | What |
|---|---|---|
| Morning | Operator | Add the day's 3–6 most useful updates (club groups, Instagram, Unstop) to the feed |
| 9:00 PM and 10:15 PM | MADF volunteer | Update NEEDZ stock levels and `updated_at` around opening (9:15 PM) |
| 9 AM to midnight | Operator on duty | Keep the **Questions** tab open. Answer each new question within 15 minutes using `ops/console.html` → **Ask inbox**, then set its *Status* to `Answered` in the Sheet |
| 11:30 PM | Operator | Download the **Logins** and **Visits** tabs as CSV, load them into the console's **Usage** tab, and note the day's numbers |

---

## 3. What to measure

| Hypothesis | Measure | Suggested pass mark |
|---|---|---|
| Students want one place for campus updates | Unique students who log in, out of those who got the link | 30% or more |
| It's useful enough to return to | Students who come back on another day | 40% or more |
| It becomes a habit | Opens per student per week | 3 or more |
| They value human-powered answers | Ask the Loop questions per day | 5 or more once 100+ students have logged in |
| The promise is deliverable by hand | Questions answered within 15 minutes | 90% or more |

Record the numbers daily in a private tracking sheet. The console's **Usage** tab calculates unique students, logins, return visits, the return rate, opens per day and the most active students.

---

## 4. Ethics and privacy

- **Say what's recorded:** the login page states exactly what is recorded and why. Don't collect anything more.
- **Keep the Sheet private:** keep the logger Sheet shared with your group only. Never publish it to the web, and never upload its CSVs to GitHub.
- **Measuring, not security:** the login is for measuring use, not for security.
- **Stay honest:** never claim the app is automated or AI. "The Loop replies" stays true because a person does.
- **At the end:** tell participants the app was run by hand to test the idea, and delete their data unless they agree to keep using it.
- **Stay unofficial:** keep the unofficial-app disclaimer on every page.

---

## 5. Decision rules after two weeks

- **Many logins and many return visits:** the core idea works. Automate the most time-consuming manual step first (usually collecting updates from the groups).
- **Many logins, few returns:** the pitch works but the content doesn't keep people coming back. Change what goes in the feed and test another week.
- **Few logins:** test the message and the channel before the product.
- **Ask the Loop is barely used:** drop it and focus on the feed and NEEDZ stock.
