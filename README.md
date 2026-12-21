# Secret Santa – RDA AIIMS Kalyani 🎁

A Secret Santa web app for the residents of AIIMS Kalyani, run by the Resident Doctors' Association (RDA). Built with **Next.js** (static export).

- **Resident page** (`/`): register with name, gender, email ID and mobile number, get a 6-character secret code, and after the draw see whom you are gifting.
- **Organiser panel** (`/admin/`): protected by an admin key. Set the budget and dates, see and search participants, remove duplicates, close registration, run the draw, email everyone their match, and download a CSV.

It costs nothing to run: the site is built by **GitHub Actions** and hosted on **GitHub Pages**, and the data lives in a **Google Sheet** through a **Google Apps Script** web app. Residents don't need any account.

```
app/  components/  lib/        →  Next.js, exported to static HTML (./out)
            │  fetch (POST JSON)
            ▼
backend/Code.gs                →  Google Apps Script web app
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

1. Push this repository to GitHub as `secret-santa-rda`.
2. In the repo, open **Settings → Secrets and variables → Actions → Variables → New repository variable**:
   - Name: `SANTA_API_URL`
   - Value: the Apps Script web app URL from step 1.
3. Open **Settings → Pages** → Source: **GitHub Actions**.
4. Go to **Actions → Deploy to GitHub Pages → Run workflow** (it also runs on every push to `main`).
5. After a couple of minutes the site is live at `https://<your-username>.github.io/secret-santa-rda/`.
   - Residents: share that link.
   - Organisers: open `…/secret-santa-rda/admin/` and enter the admin key.

> Hosting on Vercel or Netlify instead? Import the repo, set the environment variable `NEXT_PUBLIC_SANTA_API_URL`, and leave `BASE_PATH` empty. The build command is `npm run build`, and the output folder is `out`.

### Run it locally

```bash
npm install
cp .env.example .env.local   # paste your Apps Script URL, or skip this for demo mode
npm run dev                  # http://localhost:3000  and  http://localhost:3000/admin
```

### Demo mode

If no Apps Script URL is set, the app runs in **demo mode**: everything works, but data is saved only in that browser. The demo admin key is `demo`. This is handy for trying the app before the backend is set up.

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
| `app/page.jsx` | Resident page route (`/`) |
| `app/admin/page.jsx` | Organiser panel route (`/admin/`) |
| `app/layout.jsx` | Shared layout, fonts, demo banner |
| `app/globals.css` | RDA purple and indigo theme, taken from the association letterhead |
| `components/HomePage.jsx` | Register and reveal |
| `components/AdminPanel.jsx` | Organiser panel |
| `components/Header.jsx`, `Footer.jsx`, `Msg.jsx`, `DemoBar.jsx` | Shared pieces |
| `lib/api.js` | Calls the Apps Script backend; includes the demo backend |
| `public/logo.png` | RDA AIIMS Kalyani logo |
| `backend/Code.gs` | Google Apps Script backend (paste into Apps Script; it does not run on GitHub) |
| `.github/workflows/deploy.yml` | Builds and deploys to GitHub Pages |

---

Resident Doctors' Association, AIIMS Kalyani · rda.aiimskalyani@gmail.com
