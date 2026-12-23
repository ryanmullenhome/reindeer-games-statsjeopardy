# 🦌 Reindeer Games: Christmas Statistics Jeopardy

A festive, projector-safe, multiplayer Christmas Statistics Jeopardy web app built with pure HTML/CSS/JavaScript and **Firebase Realtime Database** (with an automatic **Local Demo Mode** so you can test immediately in two browser tabs before deploying!).

## Files
- **`index.html`** — Student Join & Live Answer Screen (mobile/Chromebook friendly)
- **`teacher.html`** — Teacher Host Dashboard (projector-safe, team & roster management, 2-step reveal, manual scoring, Reindeer Games Challenges, and Google Sheets tracking)
- **`config.js`** — Single configuration file for **Firebase Realtime Database** AND **Google Sheets Web App URL**
- **`Code.gs`** — Google Apps Script code to paste into your Google Sheet (`Extensions → Apps Script`)
- **`js/questions.js`** — Complete 25-question Christmas Statistics bank, two-way table, inline SVG Normal curves, and the 5 embedded Reindeer Games Challenges
- **`js/grading.js`** — Smart auto-grader (decimals, percentages, fractions, units, Yes/No + justification, Mean + SD pairs)
- **`js/sheets.js`** — Google Sheets logger + Session Summary exporter + CSV backup
- **`js/sync.js`** — Unified Firebase Realtime Database + Local Demo Mode sync layer
- **`css/styles.css`** — High-contrast North Pole theme (`#0F291E` evergreen, `#B91C1C` crimson, `#F59E0B` warm gold, `#F8FAFC` snow white) with falling-snow toggle

---

## Quick Local Test (No Setup Needed!)
1. Open **`teacher.html`** in your browser — it automatically generates a 4-character **Join Code** in **Local Demo Mode**.
2. Click **📱 Open Student View ↗** (or open **`index.html`** in a second tab).
3. Enter the Join Code + a student name, click a tile on `teacher.html`, submit an answer on `index.html`, and test the 2-step reveal and manual scoring!

---

## Go Live for Your Classroom (Free Firebase + GitHub Pages / Netlify — ~5 Minutes)

### Step 1: Create a Free Firebase Realtime Database
1. Go to [Firebase Console](https://console.firebase.google.com/) and click **Create a project** (you can skip Google Analytics).
2. In the left sidebar, click **Build → Realtime Database → Create Database**.
3. Pick your nearest region and start in **Test mode** (or paste the classroom rules below under the **Rules** tab):
   ```json
   {
     "rules": {
       "sessions": {
         "$roomCode": {
           ".read": true,
           ".write": true
         }
       }
     }
   }
   ```
4. Click the **gear icon → Project settings → Your apps → Web (`</>`) → Register app**.
5. Copy the `firebaseConfig` object (make sure it includes `databaseURL`!).

### Step 2: Connect Google Sheets Student Response Tracking (Optional, ~2 Minutes)
1. Open a new Google Sheet → click **Extensions → Apps Script**.
2. Delete any starter code in `Code.gs`, paste the contents of **`Code.gs`**, and click **Save**.
3. Click **Deploy → New deployment → Select type: Web app**.
4. Set **Execute as:** `Me` and **Who has access:** `Anyone` → click **Deploy** and authorize once.
5. Copy the **Web app URL** (ends in `/exec`).

### Step 3: Paste Both into `config.js`
Open **`config.js`** and paste your `firebaseConfig` object and your `googleSheetsWebhookUrl` inside `window.REINDEER_CONFIG = { ... };`.

*(You can also test both right inside `teacher.html` using the **💻 Local Demo Mode** and **📊 Google Sheets** buttons in the top bar!)*

### Step 4: Host Free Static Files on GitHub Pages
- **GitHub Pages:** Upload this folder to a GitHub repository → **Settings → Pages → Deploy from branch (`main`)**.
  - Share `https://<your-username>.github.io/<repo-name>/` (`index.html`) with students!
  - Open `https://<your-username>.github.io/<repo-name>/teacher.html` on your teacher laptop/projector!
- **Netlify Drop:** Drag and drop the entire `reindeer-games-jeopardy` folder onto [app.netlify.com/drop](https://app.netlify.com/drop) for an instant HTTPS link!

---

## Classroom Workflow Highlights
- **Up to 7 Teams & Full Roster Control:** Click **👥 Teams & Students** to add up to 7 teams, rename teams, manually add students, or move connected students between teams.
- **Projector-Safe Mode (ON by default):** Clicking a tile never exposes the answer on the projector. The private **Teacher Answer Key** stays collapsed and blurred unless you explicitly expand and click **Unblur Peek**.
- **2-Step Answer Reveal:**
  1. As students submit, neutral blue alerts appear (`📩 Submitted`) with an optional chime — **no right/wrong colors and no answers shown**.
  2. Press **✅ Reveal & Grade Student Answers** to turn cards **Green** (correct) or **Red** (incorrect) and display each student's answer (with a 1-click manual override per student).
  3. Press **📢 Reveal Official Solution to Class** to push the official answer and step-by-step math solution to all student screens.
- **One-Click Manual Scoring:** Press **`+300` / `−300`** (matching the tile's value) on any team you want.
- **Reindeer Games Bonus Challenges:** Hidden in 5 tiles (including the built-in **Blind 5-Second Stopwatch** for the *Five Second Challenge*). Toggle **Single (1×)** or **Double (2×)** points and use **`+` / `−`** for any team.
- **New Session:** Click **✨ New Session** to generate a brand-new join code, reset all scores to `0`, and unlock all 25 tiles for your next class period!
