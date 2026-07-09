# OpenRecon — Username OSINT Correlator

A Flask-based web application for a university cybersecurity/OSINT semester
project. OpenRecon takes a single username and checks whether a **public**
profile exists for it on **GitHub**, **Reddit**, and **Gravatar**, using each
platform's official public API. It then correlates the results, calculates a
confidence score and a digital footprint risk level, shows an interactive
dashboard, and generates a downloadable PDF report.

## ⚖️ Ethics & Scope (please read)

This tool **only**:
- Queries official, public, unauthenticated API endpoints.
- Reads data that is already visible to anyone visiting the public profile
  page in a browser.

This tool **never**:
- Logs in, bypasses authentication, or accesses private/restricted data.
- Scrapes content behind logins or paywalls.
- Guesses passwords, emails, or performs any kind of account takeover.

It is intended purely as an educational demonstration of OSINT correlation
techniques for a semester project.

## 📁 Project Structure

```
OpenRecon/
│
├── app.py                 # Main Flask application (routes)
├── correlator.py           # Correlation engine (scoring logic)
├── report_generator.py     # PDF report generation (reportlab)
├── database.py              # SQLite history storage
├── requirements.txt
├── README.md
│
├── search/
│   ├── __init__.py
│   ├── github.py           # GitHub public API lookup
│   ├── reddit.py            # Reddit public API lookup
│   └── gravatar.py          # Gravatar public profile lookup
│
├── templates/
│   ├── base.html            # Shared dark-theme layout
│   ├── index.html           # Search page
│   ├── results.html         # Dashboard with charts + PDF download
│   ├── history.html         # Search history table
│   └── error.html           # 404 / 500 error page
│
├── static/
│   ├── style.css            # Dark cybersecurity theme + animations
│   └── script.js            # Chart.js gauge + bar chart logic
│
├── reports/                 # Generated PDF reports are saved here
└── db/                      # openrecon.db (SQLite) created automatically
```

## 🧠 How the Correlation Engine Works

For every search, OpenRecon applies four simple, transparent rules
(see `correlator.py`):

| Rule                                              | Points |
|----------------------------------------------------|--------|
| Same username found on 2+ platforms                 | +40    |
| Same/similar display name across platforms          | +30    |
| Similar bio/about text across platforms              | +20    |
| Same website/link listed on multiple platforms       | +10    |

The total (capped at 100) is the **Confidence Score** — how likely the found
profiles belong to the same real person. Separately, a **Risk Level**
(Minimal / Low / Moderate / High) is calculated from how many platforms have
a public profile and how strong the correlation is.

## 🛠️ Requirements

- Python 3.9 or newer
- Internet connection (to reach the GitHub/Reddit/Gravatar public APIs)

## 🚀 Setup & Run Instructions (Step-by-Step for Beginners)

### 1. Install Python

- Windows/Mac: download from https://www.python.org/downloads/ and run the
  installer. **On Windows, tick "Add Python to PATH"** during setup.
- Linux: Python usually comes pre-installed. Verify with:
  ```
  python3 --version
  ```

Check your install worked:
```bash
python --version
# or on Mac/Linux:
python3 --version
```

### 2. Download / Unzip the Project

Place the `OpenRecon` folder anywhere on your computer, e.g. your Desktop.
Open a terminal (Command Prompt, PowerShell, or Terminal) and navigate into it:

```bash
cd path/to/OpenRecon
```

### 3. Create a Virtual Environment (recommended, keeps dependencies isolated)

```bash
python -m venv venv
```

Activate it:

- **Windows (PowerShell):**
  ```
  venv\Scripts\Activate.ps1
  ```
- **Windows (Command Prompt):**
  ```
  venv\Scripts\activate.bat
  ```
- **Mac/Linux:**
  ```
  source venv/bin/activate
  ```

You'll know it worked because your terminal prompt will show `(venv)` at
the start of the line.

### 4. Install Dependencies

With the virtual environment active, run:

```bash
pip install -r requirements.txt
```

This installs:
- **Flask** — the web framework
- **requests** — for calling the GitHub/Reddit/Gravatar APIs
- **reportlab** — for generating PDF reports

### 5. Run the Application

```bash
python app.py
```

You should see output similar to:

```
 * Running on http://127.0.0.1:5000
```

### 6. Open It in Your Browser

Go to:
```
http://127.0.0.1:5000
```

Type in any public username (e.g. `torvalds`, `octocat`, `spez`) and click
**Scan**. You'll see the dashboard, and can download a PDF report or check
past scans under **History**.

### 7. Stopping the Server

Go back to the terminal and press `Ctrl + C`.

## 🐛 Troubleshooting

- **"python is not recognized"** → Python isn't on your PATH. Reinstall
  Python and tick "Add to PATH", or use `python3` instead of `python`.
- **`ModuleNotFoundError: No module named 'flask'`** → You forgot to
  activate the virtual environment, or forgot step 4. Run steps 3–4 again.
- **GitHub says "rate limit reached"** → GitHub allows only 60 unauthenticated
  API requests per hour per IP address. Wait a while and try again.
- **A username shows "Not Found" everywhere** → That username likely just
  doesn't have public profiles on these three platforms. Try a well-known
  one like `torvalds` (GitHub) or `spez` (Reddit) to confirm the app works.
- **Port 5000 already in use** → Edit the last line of `app.py` and change
  `port=5000` to another number like `port=5050`, then visit that port in
  your browser instead.

## 📄 License / Academic Use

This project was built as a university semester project for educational
purposes in cybersecurity/OSINT concepts. Feel free to extend it (e.g. add
more platforms, improve the scoring model, or add authentication for a
multi-user version).
