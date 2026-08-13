/**
 * js/github.js
 * ------------
 * Looks up a username on GitHub using GitHub's OFFICIAL PUBLIC REST API,
 * called directly from the browser.
 *
 * Endpoint: https://api.github.com/users/{username}
 * GitHub's API sends proper CORS headers (Access-Control-Allow-Origin: *)
 * for this public, read-only, unauthenticated endpoint, so no proxy is
 * needed here - unlike Reddit and Gravatar.
 *
 * Docs: https://docs.github.com/en/rest/users/users
 */

export async function searchGithub(username) {
    const result = {
        found: false,
        username,
        display_name: null,
        bio: null,
        avatar_url: null,
        profile_url: null,
        public_repos: null,
        followers: null,
        website: null,
        error: null,
    };

    try {
        const response = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
            headers: { "Accept": "application/vnd.github+json" },
        });

        if (response.status === 200) {
            const data = await response.json();
            result.found = true;
            result.display_name = data.name;
            result.bio = data.bio;
            result.avatar_url = data.avatar_url;
            result.profile_url = data.html_url;
            result.public_repos = data.public_repos;
            result.followers = data.followers;
            result.website = data.blog || null;
        } else if (response.status === 404) {
            result.found = false;
        } else if (response.status === 403) {
            result.error = "GitHub API rate limit reached. Try again later.";
        } else {
            result.error = `GitHub API returned status ${response.status}`;
        }
    } catch (e) {
        result.error = `Could not reach GitHub API: ${e.message}`;
    }

    return result;
}
