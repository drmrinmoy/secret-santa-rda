# Secret Santa – RDA AIIMS Kalyani 🎁

A small Secret Santa web app for the residents of AIIMS Kalyani, run by the Resident Doctors' Association (RDA).

- **Resident page** (`index.html`): register with name, gender, email ID and mobile number, get a 6-character secret code, and after the draw see whom you are gifting.
- **Organiser panel** (`admin.html`): protected by an admin key. Set the budget and dates, see and search participants, remove duplicates, close registration, run the draw, email everyone their match, and download a CSV.

It costs nothing to run: the website is hosted on **GitHub Pages** and the data lives in a **Google Sheet** through a **Google Apps Script** web app. Residents don't need any account.

```
index.html, admin.html, assets/   →  GitHub Pages (static website)
            │  fetch (POST JSON)
            ▼
backend/Code.gs                    →  Google Apps Script web app
            │
            ▼
Google Sheet: "Participants", "Settings"
```

## How the draw works

Participants are shuffled at random and each person gifts the next one in the list, with the last person gifting the first. Everyone sits in one loop, so nobody draws themselves and no two people simply swap names. At least 3 participants are needed.

## Privacy

- Residents only ever see their own match: name, gender and gift hints. They never see anyone's email or phone number.
- Seeing your match needs your email **and** your secret code.
- Only organisers with the admin key can see the full list and the pairs. Pairs stay hidden in the panel until you tap **Show pairs**.
- The admin key is stored in the Apps Script project, never in this repository.

---

## Setup (about 15 minutes)

### 1. Backend: Google Sheet + Apps Script

1. Using the RDA Gmail account (rda.aiimskalyani@gmail.com), create a new **Google Sheet** named `Secret Santa 2026`.
2. Open **Extensions → Apps Script**. Delete the sample code and paste the whole of [`backend/Code.gs`](backend/Code.gs). Save.
3. Open **Project Settings** (gear icon) → **Script properties** → **Add script property**:
   - Property: `ADMIN_KEY`
   - Value: a long secret, for example `Santa-RDA-2026-xY7q`. Share it only with the organisers.
4. Back in the editor, select the function **`setup`** and click **Run**. Allow the permissions (Sheets + send email). This creates the `Participants` and `Settings` tabs.
5. Click **Deploy → New deployment** → type **Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
   Click **Deploy** and copy the **Web app URL** (it ends with `/exec`).

> If you change `Code.gs` later, use **Deploy → Manage deployments → Edit → New version**, so the URL stays the same.

### 2. Frontend: GitHub Pages

1. Open `config.js` and paste the web app URL:
   ```js
   window.SANTA_API_URL = "https://script.google.com/macros/s/XXXXXXXX/exec";
   ```
2. Commit and push.
3. In the GitHub repository go to **Settings → Pages** → Source **Deploy from a branch** → Branch **main**, folder **/ (root)** → **Save**.
4. After a minute the site is live at `https://<your-username>.github.io/secret-santa-rda/`.
   - Residents: share that link.
   - Organisers: open `…/admin.html` and enter the admin key.

### Demo mode

If `config.js` still has the placeholder, the app runs in **demo mode**: everything works, but data is saved only in that browser. The demo admin key is `demo`. This is handy for trying the app before the backend is set up.

---

## Running the event

| When | Organiser does | Residents do |
|---|---|---|
| Launch | Set budget, last date and exchange day in the panel. Share the link in the residents' WhatsApp group. | Register and save their secret code. |
| Last date | **Close registration**. Remove duplicates or test entries. | — |
| Draw day | **Run the draw**, then **Email everyone their match**. | Open **Reveal my match** or check their email. |
| Exchange day | — | Bring the wrapped gift labelled with the receiver's name. |

**Someone drops out after the draw?** Tap **Undo draw**, then **Reopen registration** and remove them, close registration again, run the draw and email everyone again. Everyone gets a new match, so tell the group.

**Email limits:** a free Gmail account can send about 100 emails a day from Apps Script, and Google Workspace accounts more. The panel shows how many are left. If you hit the limit, residents can still see their match on the website.

## Files

| Path | What it is |
|---|---|
| `index.html` | Resident page: register and reveal |
| `admin.html` | Organiser panel |
| `assets/style.css` | RDA purple and indigo theme, taken from the association letterhead |
| `assets/app.js` | Resident page logic |
| `assets/admin.js` | Organiser panel logic |
| `assets/api.js` | Calls the Apps Script backend; includes the demo backend |
| `assets/logo.png` | RDA AIIMS Kalyani logo |
| `config.js` | Your Apps Script URL |
| `backend/Code.gs` | Google Apps Script backend (paste into Apps Script; it does not run on GitHub) |

---

Resident Doctors' Association, AIIMS Kalyani · rda.aiimskalyani@gmail.com
