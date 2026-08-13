/**
 * js/storage.js
 * -------------
 * Replaces the Python version's SQLite database with the browser's
 * localStorage, since a static site has no server to run a database on.
 *
 * IMPORTANT: this history is per-browser, per-device. It won't sync
 * across different computers or browsers the way a real database would.
 */

const STORAGE_KEY = "openrecon_history";
const MAX_HISTORY = 100;

export function saveSearch(record) {
    const history = getHistory();
    const entry = {
        id: Date.now(),
        username: record.username,
        github_found: record.githubFound,
        reddit_found: record.redditFound,
        gravatar_found: record.gravatarFound,
        confidence_score: record.confidenceScore,
        risk_level: record.riskLevel,
        timestamp: new Date().toLocaleString(),
    };
    history.unshift(entry);
    if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    return entry;
}

export function getHistory(limit = MAX_HISTORY) {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const history = raw ? JSON.parse(raw) : [];
        return history.slice(0, limit);
    } catch (e) {
        return [];
    }
}

export function clearHistory() {
    localStorage.removeItem(STORAGE_KEY);
}
