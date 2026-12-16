# Connect CampusLoop to your Google Sheet (about 5 minutes)

Once this is done, every login, return visit and Ask the Loop question is written into your Google Sheet automatically. It's free, and runs on your own Google account.

## 1. Create the Sheet
1. Go to sheets.google.com and create a **Blank spreadsheet**.
2. Name it **CampusLoop MVP data** (any name works).

## 2. Add the script
1. In the Sheet, click **Extensions → Apps Script**. A code editor opens in a new tab.
2. Delete everything in the editor, then copy **all** of `backend/Code.gs` (this folder) and paste it in.
3. Click the **Save** icon (💾).
4. In the toolbar's function menu, choose **setup**, then click **Run**.
   - Google asks for permission the first time: **Review permissions** → pick your account → **Advanced** → **Go to (project name)** → **Allow**. It only gets access to this one spreadsheet.
   - Back in the Sheet you now have three tabs: **Logins**, **Visits** and **Questions**.

## 3. Publish it as a web app
1. In Apps Script, click **Deploy → New deployment**.
2. Click the ⚙️ next to *Select type* and choose **Web app**.
3. Set:
   - **Description:** CampusLoop logger
   - **Execute as:** **Me**
   - **Who has access:** **Anyone**. This is needed so students' browsers can send rows. They can't read your Sheet.
4. Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.
5. **Check it:** open that URL in a browser. It should show `{"ok":true,"service":"CampusLoop logger"}`.

## 4. Paste the URL into the website
1. Open `config.js` and paste the URL between the quotes of `backendUrl`:
   ```js
   backendUrl: "https://script.google.com/macros/s/AKfy.../exec",
   ```
2. Upload the changed `config.js` to GitHub.
3. **Test:** open the site, log in, and check that a new row appears in the **Logins** tab within a few seconds.

## Changed the script later?
Use **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. This keeps the same URL. A *New deployment* creates a new URL, which you'd then have to paste into `config.js` again.

## Privacy
- **Keep the Sheet private.** Don't use *Publish to web*, and only share it with your group. It holds students' names, emails and roll numbers.
- **Download, never upload:** download a copy for your report (File → Download → CSV), but never upload those CSVs to GitHub. `.gitignore` blocks files named `*responses*.csv`, `*logins*.csv` and `*visits*.csv`.
- **Delete at the end:** when the assignment is over, delete the Sheet, or tell the students and remove their rows.
