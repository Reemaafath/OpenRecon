"""
app.py
------
Main Flask application for OpenRecon - Username OSINT Correlator.

This file wires everything together:
  - Receives the username from the search form
  - Calls the three search modules (GitHub, Reddit, Gravatar)
  - Sends results through the correlation engine
  - Saves a record of the search to SQLite
  - Generates a downloadable PDF report
  - Renders the results dashboard

ETHICS NOTE:
This tool only queries OFFICIAL PUBLIC APIs for information that is
already visible to anyone on the public internet. It performs no
authentication bypass, scraping of private/restricted content, or
any other unauthorized activity.
"""

import os
import re
from flask import (
    Flask, render_template, request, redirect,
    url_for, flash, send_from_directory, abort
)

from search.github import search_github
from search.reddit import search_reddit
from search.gravatar import search_gravatar
from correlator import correlate
from report_generator import generate_pdf_report, REPORTS_DIR
import database

app = Flask(__name__)
app.secret_key = "openrecon-dev-secret-key-change-if-deploying-publicly"

# Only allow safe, realistic username characters (letters, numbers, - _ .)
# This prevents weird input from breaking API calls and blocks basic
# injection-style junk before it ever reaches the network layer.
USERNAME_PATTERN = re.compile(r"^[A-Za-z0-9_\-.]{1,39}$")


@app.before_request
def setup():
    """Ensures the database and its table exist before handling any request."""
    database.init_db()


@app.route("/", methods=["GET"])
def index():
    """Renders the home page with the search form and recent history."""
    history = database.get_history(limit=8)
    return render_template("index.html", history=history)


@app.route("/search", methods=["POST"])
def search():
    """
    Handles the search form submission:
    1. Validates the username
    2. Queries GitHub, Reddit, and Gravatar
    3. Runs the correlation engine
    4. Saves the search to the database
    5. Generates a PDF report
    6. Renders the results dashboard
    """
    username = request.form.get("username", "").strip()

    if not username:
        flash("Please enter a username to search.", "warning")
        return redirect(url_for("index"))

    if not USERNAME_PATTERN.match(username):
        flash(
            "Invalid username. Use only letters, numbers, dashes, "
            "underscores, or dots (max 39 characters).",
            "danger",
        )
        return redirect(url_for("index"))

    # ---- Query all three platforms ----
    github_data = search_github(username)
    reddit_data = search_reddit(username)
    gravatar_data = search_gravatar(username)

    # ---- Run correlation engine ----
    correlation = correlate(github_data, reddit_data, gravatar_data)

    # ---- Generate PDF report ----
    try:
        report_path = generate_pdf_report(
            username, github_data, reddit_data, gravatar_data, correlation
        )
        report_filename = os.path.basename(report_path)
    except Exception as e:
        # Even if PDF generation fails, still show results on screen
        report_filename = None
        flash(f"Could not generate PDF report: {e}", "warning")

    # ---- Save to history database ----
    database.save_search(
        username=username,
        github_found=github_data["found"],
        reddit_found=reddit_data["found"],
        gravatar_found=gravatar_data["found"],
        confidence_score=correlation["confidence_score"],
        risk_level=correlation["risk_level"],
        report_path=report_filename,
    )

    return render_template(
        "results.html",
        username=username,
        github=github_data,
        reddit=reddit_data,
        gravatar=gravatar_data,
        correlation=correlation,
        report_filename=report_filename,
    )


@app.route("/history", methods=["GET"])
def history():
    """Displays the full search history stored in SQLite."""
    records = database.get_history(limit=100)
    return render_template("history.html", history=records)


@app.route("/download/<filename>", methods=["GET"])
def download_report(filename):
    """
    Serves a previously generated PDF report for download.
    Filename is restricted to files inside the reports/ folder only,
    preventing directory traversal.
    """
    safe_name = os.path.basename(filename)
    filepath = os.path.join(REPORTS_DIR, safe_name)

    if not os.path.isfile(filepath):
        abort(404)

    return send_from_directory(REPORTS_DIR, safe_name, as_attachment=True)


@app.errorhandler(404)
def not_found(e):
    return render_template("error.html", code=404, message="Page not found."), 404


@app.errorhandler(500)
def server_error(e):
    return render_template("error.html", code=500, message="Something went wrong on our end."), 500


if __name__ == "__main__":
    # debug=True gives helpful error pages during development.
    # Turn this off (debug=False) before any real deployment.
    app.run(debug=True, host="127.0.0.1", port=5000)
