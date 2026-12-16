# CampusLoop MVP

CampusLoop is an unofficial, student-run app for IMT Ghaziabad that sorts club and committee updates, Passion events, NEEDZ stock and campus merch into one place, so students don't have to read 40 WhatsApp groups.

This repository is the **MVP**: students log in and use a working app, while the CampusLoop team runs it by hand behind the scenes. Every login and visit is recorded in a Google Sheet, so the group can measure real usage.

> CampusLoop is not an official app of IMT Ghaziabad and is not endorsed by the institute.

**Live MVP:** https://shwetambarasahay.github.io/campusloop-mvp-final/

## How it works

1. **Log in (`index.html`):** the first page asks for full name, college email and roll number.
2. **Use the app (`app.html`):** the home feed, Passion 2026 events, NEEDZ stock, SAWC merch, clubs and **Ask the Loop**. Anyone who hasn't logged in is sent back to the login page.
3. **Recorded automatically:** each login, each return visit (once per browser session) and each Ask the Loop question becomes a new row in the team's Google Sheet (tabs **Logins**, **Visits**, **Questions**).

| MVP type | What students see | What actually happens |
|---|---|---|
| **Wizard of Oz** | A live app: the feed and the NEEDZ stock sheet update through the day | A team member or MADF volunteer edits `data/feed.csv` and `data/needz.csv` (or a Google Sheet) by hand. There is no real backend for content |
| **Concierge** | **Ask the Loop**: ask anything, and get a personal reply within 15 minutes | Questions land in the Sheet's **Questions** tab; a team member answers each one on WhatsApp or email from `ops/console.html` |

## Files

| Path | What it is |
|---|---|
| `index.html` | Login page, the first page of the MVP |
| `app.html` | The app itself (locked behind login) |
| `backend/Code.gs` | Google Apps Script that writes logins, visits and questions into your Google Sheet |
| `backend/SETUP.md` | 5-minute setup for the Sheet and script |
| `config.js` | The one file to edit: paste the script's web app URL here |
| `loop.js` | Login, visit logging, Ask the Loop, and loading the live data |
| `ops/console.html` | Operator console: answer questions, and see usage (unique students, logins, return visits, by day) |
| `ops/PLAYBOOK.md` | How to run the MVP day to day, what to measure, privacy |
| `data/feed.csv`, `data/needz.csv` | The "live" content of the app, updated by hand |
| `styles.css`, `sw.js`, `manifest.webmanifest`, `icons/`, `assets/` | Styles, offline support, phone install, images |

## Setup

1. Follow [backend/SETUP.md](backend/SETUP.md): create the Google Sheet, paste `backend/Code.gs`, deploy it as a web app, and paste its URL into `config.js` as `backendUrl`.
2. Upload the files to GitHub (keep the folders as folders).
3. Log in on the live site once and check that a row appears in the **Logins** tab.

Until `backendUrl` is set, students can still log in and use the app, but nothing is recorded.

## What we measure

| Question | Measure (from the Sheet) |
|---|---|
| Do students try it? | Unique students in **Logins** |
| Do they come back? | **Visits**, and the share of students who return on another day |
| Is it useful day to day? | Opens per day, and opens on a phone versus a computer |
| Do they want a human-powered answer service? | Questions per day in **Questions**, and the share answered within 15 minutes |

`ops/console.html` → **Usage** calculates these from the Logins and Visits tabs.

## Privacy

- **Stated on the login page:** the login page says exactly what's recorded: name, email, roll number, and when CampusLoop is opened.
- **Private Sheet:** the data goes only to the team's private Google Sheet, never to this repository or the website. `.gitignore` blocks downloaded Sheet CSVs.
- **Not real security:** the login measures use; it doesn't protect anything, since anyone can type any name. Don't put anything private behind it.
- **Delete at the end:** when the project ends, delete the Sheet or remove students' rows.

## Updating the live site

Edit the files, bump `VERSION` in `sw.js` (for example `campusloop-v7`) so phones fetch the new version, then upload the changed files to GitHub.
