# CampusLoop: Concierge and Wizard of Oz MVP

CampusLoop is an unofficial, student-run app for IMT Ghaziabad that sorts club and committee updates, Passion events, NEEDZ stock and campus merch into one place, so students don't have to read 40 WhatsApp groups.

This repository is the **MVP**: the service is delivered to real students by hand, before anything is automated, to test whether students actually use it and find it valuable.

> CampusLoop is not an official app of IMT Ghaziabad and is not endorsed by the institute.

**Live app:** https://shwetambarasahay.github.io/campus-loop/
**Digest sign-up:** https://shwetambarasahay.github.io/campus-loop/concierge.html

## The two MVPs

| MVP | What students see | What actually happens |
|---|---|---|
| **Wizard of Oz** | A live app (`index.html`): a home feed, a NEEDZ stock sheet that changes through the evening, and an **Ask the Loop** box that answers within 15 minutes | A group member or MADF volunteer updates a spreadsheet by hand; questions arrive in a Google Form and a person replies on WhatsApp. There is no backend |
| **Concierge** | A personal WhatsApp digest every evening (sign up on `concierge.html`) with only what they picked | A group member reads the club groups, picks the day's updates and sends each digest personally from the operator console (`ops/console.html`) |

## Files

| Path | What it is |
|---|---|
| `index.html` | The app students use (Wizard of Oz): feed, Passion 2026 events, NEEDZ stock, SAWC merch, clubs, Ask the Loop |
| `concierge.html` | Concierge sign-up for the WhatsApp digest |
| `ops/console.html` | Operator console: writes each subscriber's digest and Ask replies with one-tap WhatsApp links. Reads Google Form exports in the browser only |
| `ops/PLAYBOOK.md` | How to run both MVPs: setup, daily routine, hypotheses and pass marks, ethics and privacy, decision rules |
| `config.js` | The one file to edit: Google Form IDs and where the live data comes from |
| `loop.js` | Loads the live data and sends form submissions to Google Forms |
| `data/feed.csv`, `data/needz.csv` | The "live" content: edit these (or a published Google Sheet) to update the app |
| `styles.css` | Shared styles |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline support and install-to-home-screen on iPhone and Android |
| `assets/` | Passion 2026 banners and SAWC merch photos |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

## Setting it up

1. Create the two Google Forms (Ask the Loop, Digest sign-ups) and paste their IDs into `config.js`. Step-by-step instructions are in [ops/PLAYBOOK.md](ops/PLAYBOOK.md), section 1. Until then the forms say "opening soon" and send nothing.
2. Optionally, move `data/feed.csv` and `data/needz.csv` into a Google Sheet, publish it as CSV, and paste the links into `config.js` so volunteers can update from their phones.
3. When a volunteer is really updating NEEDZ stock, set `needzIsSample: false` in `config.js`.

## What we measure

| Hypothesis | Measure | Pass mark |
|---|---|---|
| Students want sorted campus updates | Digest sign-ups ÷ people who opened the link | 20% or more |
| The digest is worth reading | Subscribers who reply, react or ask in week 1 | 30% or more |
| They keep wanting it | STOP replies after 14 days | under 10% |
| Students use Ask the Loop | Questions per day | 5 or more |
| It can be delivered by hand | Questions answered within 15 minutes | 90% or more |

## Privacy

Phone numbers and questions go only to the group's private Google Form responses. They are never stored on the website or in this repository. `.gitignore` blocks exported response files. STOP is honoured immediately and DELETE within 24 hours.

## Updating the live site

Edit the files, bump `VERSION` in `sw.js` (for example `campusloop-v6`) so phones fetch the new version, then upload the changed files to GitHub. The site updates within a couple of minutes.

## Content sources

- **Passion 2026:** the Unstop fest page and each event's Unstop page (read 1 Dec 2026).
- **NEEDZ:** MADF's Instagram post (opened 5 Oct; 9:15 to 11:15 PM; E Block, ground floor, opposite I Block). Stock levels are placeholders until a volunteer updates them.
- **Merch:** the SAWC Official Winter Batch Apparel 2026 order form. Organiser phone numbers were cropped off the catalogue.
