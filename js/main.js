/**
 * js/main.js
 * ----------
 * The main controller for the single-page OpenRecon static site.
 * Handles view switching (Search / Results / History), the search flow,
 * and wiring together all the other modules.
 */

import { searchGithub } from "./github.js";
import { searchReddit } from "./reddit.js";
import { searchGravatar } from "./gravatar.js";
import { correlate } from "./correlator.js";
import { saveSearch, getHistory, clearHistory } from "./storage.js";
import { generatePdfReport } from "./pdf.js";
import { renderPlatformChart, renderConfidenceGauge } from "./charts.js";

const USERNAME_PATTERN = /^[A-Za-z0-9_\-.]{1,39}$/;

const els = {
    views: {
        search: document.getElementById("view-search"),
        results: document.getElementById("view-results"),
        history: document.getElementById("view-history"),
    },
    navLinks: document.querySelectorAll("[data-nav]"),
    searchForm: document.getElementById("searchForm"),
    usernameInput: document.getElementById("usernameInput"),
    alertBox: document.getElementById("alertBox"),
    recentTableWrap: document.getElementById("recentTableWrap"),
    historyTableWrap: document.getElementById("historyTableWrap"),
    scanBtn: document.getElementById("scanBtn"),
    clearHistoryBtn: document.getElementById("clearHistoryBtn"),
};

let lastSearchData = null; // holds the most recent search result, for the PDF button

// ---------------- View switching ----------------
function showView(name) {
    Object.entries(els.views).forEach(([key, el]) => {
        el.classList.toggle("d-none", key !== name);
    });
    if (name === "history") renderHistoryTable();
    if (name === "search") renderRecentTable();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

els.navLinks.forEach(link => {
    link.addEventListener("click", (e) => {
        e.preventDefault();
        showView(link.dataset.nav);
    });
});

// ---------------- Alerts ----------------
function showAlert(message, type = "warning") {
    els.alertBox.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show or-alert" role="alert">
            <i class="bi bi-info-circle-fill me-2"></i>${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>`;
}

function clearAlert() {
    els.alertBox.innerHTML = "";
}

// ---------------- Search flow ----------------
els.searchForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAlert();

    const username = els.usernameInput.value.trim();

    if (!username) {
        showAlert("Please enter a username to search.", "warning");
        return;
    }
    if (!USERNAME_PATTERN.test(username)) {
        showAlert("Invalid username. Use only letters, numbers, dashes, underscores, or dots (max 39 characters).", "danger");
        return;
    }

    setLoading(true);

    try {
        const [githubData, redditData, gravatarData] = await Promise.all([
            searchGithub(username),
            searchReddit(username),
            searchGravatar(username),
        ]);

        const correlation = correlate(githubData, redditData, gravatarData);

        saveSearch({
            username,
            githubFound: githubData.found,
            redditFound: redditData.found,
            gravatarFound: gravatarData.found,
            confidenceScore: correlation.confidence_score,
            riskLevel: correlation.risk_level,
        });

        lastSearchData = { username, githubData, redditData, gravatarData, correlation };
        renderResults(lastSearchData);
        showView("results");
    } catch (err) {
        showAlert(`Something went wrong while searching: ${err.message}`, "danger");
    } finally {
        setLoading(false);
    }
});

function setLoading(isLoading) {
    els.scanBtn.disabled = isLoading;
    els.scanBtn.innerHTML = isLoading
        ? `<span class="spinner-border spinner-border-sm me-2"></span>Scanning...`
        : `<i class="bi bi-radar"></i> Scan`;
}

// ---------------- Rendering results ----------------
function renderResults({ username, githubData, redditData, gravatarData, correlation }) {
    document.getElementById("resultsUsername").textContent = username;
    document.getElementById("resultsSubtitle").textContent =
        `Generated from public API data across ${correlation.platforms_checked} platforms.`;

    // Top stat cards
    setStatCard("github", githubData.found);
    setStatCard("reddit", redditData.found);
    setStatCard("gravatar", gravatarData.found);

    const riskCard = document.getElementById("riskStatCard");
    riskCard.className = `or-stat-card text-center or-risk-${correlation.risk_level.toLowerCase()}`;
    document.getElementById("riskLabel").textContent = `Risk: ${correlation.risk_level}`;

    // Gauge + description
    document.getElementById("riskDescription").textContent = correlation.risk_description;
    renderConfidenceGauge(correlation.confidence_score);
    document.getElementById("gaugeLabel").textContent = `${correlation.confidence_score}%`;

    // Platform chart
    renderPlatformChart(
        ["GitHub", "Reddit", "Gravatar"],
        [githubData.found ? 1 : 0, redditData.found ? 1 : 0, gravatarData.found ? 1 : 0]
    );

    // Score breakdown
    const breakdownList = document.getElementById("scoreBreakdownList");
    breakdownList.innerHTML = correlation.score_breakdown.map(rule => `
        <li class="list-group-item or-list-item d-flex justify-content-between align-items-center">
            <span>
                <i class="bi ${rule.matched ? "bi-check-circle-fill text-success" : "bi-x-circle text-secondary"} me-2"></i>
                ${rule.rule}
            </span>
            <span class="badge ${rule.matched ? "bg-success" : "bg-secondary"}">${rule.matched ? "+" + rule.points : "+0"}</span>
        </li>
    `).join("");

    // Detailed platform cards
    renderPlatformCard("github", githubData, username);
    renderPlatformCard("reddit", redditData, username);
    renderPlatformCard("gravatar", gravatarData, username);

    // PDF button
    document.getElementById("downloadPdfBtn").onclick = () => {
        generatePdfReport(username, githubData, redditData, gravatarData, correlation);
    };
}

function setStatCard(platform, found) {
    const icon = document.getElementById(`${platform}StatIcon`);
    const label = document.getElementById(`${platform}StatLabel`);
    icon.className = `or-stat-icon ${found ? "text-success" : "text-danger"}`;
    label.textContent = found ? "Found" : "Not Found";
}

function renderPlatformCard(platform, data, username) {
    const container = document.getElementById(`${platform}Card`);

    if (data.found) {
        const avatarHtml = data.avatar_url
            ? `<img src="${data.avatar_url}" class="or-avatar me-3" alt="avatar">`
            : "";

        let extraHtml = "";
        if (platform === "github") {
            extraHtml = `
                <ul class="list-unstyled small text-secondary mb-0">
                    <li><i class="bi bi-journal-code"></i> Public repos: ${data.public_repos ?? "-"}</li>
                    <li><i class="bi bi-people-fill"></i> Followers: ${data.followers ?? "-"}</li>
                    ${data.website ? `<li><i class="bi bi-link-45deg"></i> ${escapeHtml(data.website)}</li>` : ""}
                </ul>`;
        } else if (platform === "reddit") {
            extraHtml = `
                <ul class="list-unstyled small text-secondary mb-0">
                    <li><i class="bi bi-star-fill"></i> Karma: ${data.karma ?? "-"}</li>
                    ${data.account_created ? `<li><i class="bi bi-calendar3"></i> Account created: ${data.account_created}</li>` : ""}
                </ul>`;
        } else if (platform === "gravatar" && data.website) {
            extraHtml = `
                <ul class="list-unstyled small text-secondary mb-0">
                    <li><i class="bi bi-link-45deg"></i> ${escapeHtml(data.website)}</li>
                </ul>`;
        }

        container.innerHTML = `
            <div class="d-flex align-items-center mb-3">
                ${avatarHtml}
                <div>
                    <div class="fw-semibold">${escapeHtml(data.display_name || username)}</div>
                    <a href="${data.profile_url}" target="_blank" rel="noopener" class="small">${escapeHtml(data.profile_url)}</a>
                </div>
            </div>
            ${data.bio ? `<p class="small">${escapeHtml(data.bio)}</p>` : ""}
            ${extraHtml}
        `;
    } else if (data.error) {
        container.innerHTML = `
            <div class="alert alert-warning small mb-0"><i class="bi bi-exclamation-triangle"></i> ${escapeHtml(data.error)}</div>`;
    } else {
        const platformLabel = platform === "gravatar" ? "Gravatar profile slug" : `${capitalize(platform)} profile`;
        container.innerHTML = `
            <p class="text-secondary small mb-0"><i class="bi bi-slash-circle"></i> No public ${platformLabel} found for this username.</p>`;
    }
}

function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}

function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

// ---------------- History & recent tables ----------------
function riskBadge(risk) {
    return `<span class="badge or-badge-${risk.toLowerCase()}">${risk}</span>`;
}

function foundIcon(found) {
    return found
        ? `<i class="bi bi-check-circle-fill text-success"></i>`
        : `<i class="bi bi-x-circle text-secondary"></i>`;
}

function renderRecentTable() {
    const history = getHistory(8);
    if (history.length === 0) {
        els.recentTableWrap.innerHTML = "";
        return;
    }

    els.recentTableWrap.innerHTML = `
        <div class="mb-4">
            <div class="d-flex justify-content-between align-items-center mb-3">
                <h5 class="mb-0"><i class="bi bi-clock-history"></i> Recent Scans</h5>
                <a href="#" data-nav="history" class="btn btn-sm btn-outline-light">View all</a>
            </div>
            <div class="table-responsive or-card p-2">
                <table class="table table-dark table-hover align-middle mb-0">
                    <thead><tr><th>Username</th><th>Confidence</th><th>Risk</th><th>Platforms Found</th><th>When</th></tr></thead>
                    <tbody>
                        ${history.map(row => `
                            <tr>
                                <td class="fw-semibold">${escapeHtml(row.username)}</td>
                                <td>${row.confidence_score}%</td>
                                <td>${riskBadge(row.risk_level)}</td>
                                <td>
                                    ${row.github_found ? '<i class="bi bi-github text-success" title="GitHub"></i>' : ""}
                                    ${row.reddit_found ? '<i class="bi bi-reddit text-success ms-1" title="Reddit"></i>' : ""}
                                    ${row.gravatar_found ? '<i class="bi bi-camera-fill text-success ms-1" title="Gravatar"></i>' : ""}
                                </td>
                                <td class="text-secondary small">${row.timestamp}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        </div>
    `;

    // Re-bind the new "View all" link since it was just injected
    els.recentTableWrap.querySelector("[data-nav]").addEventListener("click", (e) => {
        e.preventDefault();
        showView("history");
    });
}

function renderHistoryTable() {
    const history = getHistory(100);

    if (history.length === 0) {
        els.historyTableWrap.innerHTML = `
            <div class="or-card p-5 text-center">
                <i class="bi bi-inbox fs-1 text-secondary"></i>
                <p class="mt-3 mb-0 text-secondary">No searches yet. Run your first scan from the Search page.</p>
            </div>`;
        return;
    }

    els.historyTableWrap.innerHTML = `
        <div class="table-responsive or-card p-2">
            <table class="table table-dark table-hover align-middle mb-0">
                <thead>
                    <tr><th>#</th><th>Username</th><th>GitHub</th><th>Reddit</th><th>Gravatar</th><th>Confidence</th><th>Risk</th><th>Timestamp</th></tr>
                </thead>
                <tbody>
                    ${history.map((row, i) => `
                        <tr>
                            <td class="text-secondary">${history.length - i}</td>
                            <td class="fw-semibold">${escapeHtml(row.username)}</td>
                            <td>${foundIcon(row.github_found)}</td>
                            <td>${foundIcon(row.reddit_found)}</td>
                            <td>${foundIcon(row.gravatar_found)}</td>
                            <td>${row.confidence_score}%</td>
                            <td>${riskBadge(row.risk_level)}</td>
                            <td class="text-secondary small">${row.timestamp}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

els.clearHistoryBtn.addEventListener("click", () => {
    if (confirm("Clear all local search history? This cannot be undone.")) {
        clearHistory();
        renderHistoryTable();
    }
});

// ---------------- Init ----------------
renderRecentTable();
showView("search");
