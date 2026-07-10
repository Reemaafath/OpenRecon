# OpenRecon — Username OSINT Correlator (Static / GitHub Pages Version)

This is a **100% static, browser-only** version of OpenRecon, built so it can
be hosted for free on **GitHub Pages** with no server of any kind. Everything
— the API calls, correlation scoring, search history, and PDF report — runs
directly in the visitor's browser.

> A separate Flask/Python version of this same project also exists, for
> environments where you *can* run a backend server (e.g. PythonAnywhere,
> Render). Use that version if you need real SQLite storage or don't want
> a CORS relay in the mix. This README covers the static version only.

## ⚖️ Ethics & Scope

Same as the Flask version: this tool only reads **publicly available**
information through official public APIs. It never logs in, bypasses
authentication, or accesses private data.

## 📁 Project Structure

```
OpenRecon-Web/
├── index.html         # Single-page app: Search / Results / History views
├── style.css           # Dark cybersecurity theme (same as Flask version)
├── .nojekyll            # Tells GitHub Pages not to run Jekyll on this repo
├── README.md
└── js/
    ├── github.js         # Calls GitHub's public API directly (supports CORS)
    ├── reddit.js          # Calls Reddit's public API via a CORS relay
    ├── gravatar.js         # Calls Gravatar's public API via a CORS relay
    ├── correlator.js        # Scoring engine (identical rules to the Flask version)
    ├── storage.js            # Search history via localStorage (per-browser)
    ├── pdf.js                  # Client-side PDF generation (jsPDF)
    ├── charts.js                # Chart.js rendering
    └── main.js                   # Main app controller
```

## 🌐 Why a "CORS relay" for Reddit and Gravatar?

Browsers block a webpage on one domain from directly reading data from
another domain unless that other domain explicitly allows it (a security
rule called CORS). GitHub's API explicitly allows this, so `github.js` calls
`api.github.com` directly. Reddit and Gravatar do not send that permission
header, so `reddit.js` and `gravatar.js` route their requests through a
free public relay (`https://api.allorigins.win`) that simply re-sends the
same public request and adds the missing header. No private data, login,
or anything beyond the public JSON that a browser could already see is
involved — see the comments at the top of those two files for the full
explanation.

**Known limitation:** free public CORS relays can occasionally be slow or
rate-limited since they're shared infrastructure. If a search shows an error
for Reddit or Gravatar specifically, wait a few seconds and try again.

## 🚀 Deploying to GitHub Pages (Step-by-Step)

### 1. Create a GitHub repository
Go to github.com → the **+** icon → **New repository** → name it (e.g.
`OpenRecon`) → **Public** → **Create repository**. Don't add a README (this
folder already has one).

### 2. Push this project to it
Open a terminal inside this `OpenRecon-Web` folder and run:

```bash
git init
git add .
git commit -m "Initial commit - OpenRecon static site"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/OpenRecon.git
git push -u origin main
```

(If it asks for a password, use a GitHub Personal Access Token instead —
Settings → Developer settings → Personal access tokens.)

### 3. Turn on GitHub Pages
On your repository page on github.com:
- Click **Settings** (top tab)
- Click **Pages** (left sidebar)
- Under **Build and deployment** → **Source**, choose **Deploy from a branch**
- Under **Branch**, choose **main** and folder **/ (root)** → **Save**

### 4. Wait ~1 minute, then get your link
Refresh the Settings → Pages screen. GitHub will show:
```
Your site is live at https://YOUR-USERNAME.github.io/OpenRecon/
```
That's your public link — share it exactly like your classmates did.

## 🖥️ Testing Locally Before You Deploy (optional)

Because this uses JavaScript modules (`type="module"`), opening `index.html`
directly by double-clicking it won't work correctly in most browsers (they
block module loading from `file://` URLs). To preview it locally first:

```bash
# Python already has a built-in simple server:
python -m http.server 8000
```
Then open `http://localhost:8000` in your browser. This step is optional —
you can also just push to GitHub and test on the live Pages link directly.

## 🐛 Troubleshooting

- **Blank page / console shows module errors** → you opened `index.html`
  directly from your file system. Use the local server command above, or
  just test on the live GitHub Pages link.
- **Reddit/Gravatar always show an error** → the free CORS relay may be
  temporarily overloaded. Try again in a minute, or swap in a different
  relay URL in `reddit.js`/`gravatar.js` (e.g. `corsproxy.io`).
- **History disappears** → `localStorage` is tied to one browser on one
  device. Clearing your browser data, or opening the site in a different
  browser/incognito window, will show an empty history.
- **GitHub says rate limit reached** → GitHub allows 60 unauthenticated
  requests per hour per visitor's IP address. Wait a while and retry.

## 📄 Academic Use

Built as a university semester project. The Flask version and this static
version share the same correlation logic and design, just running in two
different environments (server-side vs. entirely client-side).
