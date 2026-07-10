/**
 * js/reddit.js
 * ------------
 * Looks up a username on Reddit using Reddit's PUBLIC "about.json" endpoint,
 * which mirrors exactly what anyone can see on a logged-out public profile page.
 *
 * IMPORTANT - honest note on the CORS relay:
 * Reddit's API does not send Access-Control-Allow-Origin headers, so a
 * browser on a different domain (like a GitHub Pages site) is blocked from
 * calling reddit.com directly - this is a browser security rule (CORS),
 * not something Reddit did to block bots. Since this project has no backend
 * server of its own (it's a static site), we route the request through a
 * public CORS relay (https://api.allorigins.win) that simply forwards the
 * request and adds the missing header. No extra data is collected by us;
 * the relay only sees the same public URL a browser would visit anyway.
 *
 * If you deploy your own backend later, you can call Reddit directly
 * instead (see the Flask version of this project for that approach).
 */

const CORS_RELAY = "https://api.allorigins.win/raw?url=";

export async function searchReddit(username) {
    const result = {
        found: false,
        username,
        display_name: null,
        bio: null,
        avatar_url: null,
        profile_url: `https://www.reddit.com/user/${username}`,
        karma: null,
        account_created: null,
        error: null,
    };

    const targetUrl = `https://www.reddit.com/user/${encodeURIComponent(username)}/about.json`;

    try {
        const response = await fetch(CORS_RELAY + encodeURIComponent(targetUrl));

        if (response.status === 200) {
            const payload = await response.json();
            const data = payload.data;

            if (data) {
                result.found = true;
                result.display_name = (data.subreddit && data.subreddit.title) || data.name;
                result.bio = (data.subreddit && data.subreddit.public_description) || null;

                const icon = data.icon_img || data.snoovatar_img;
                result.avatar_url = icon ? icon.replace(/&amp;/g, "&") : null;

                const linkKarma = data.link_karma || 0;
                const commentKarma = data.comment_karma || 0;
                result.karma = linkKarma + commentKarma;

                if (data.created_utc) {
                    const d = new Date(data.created_utc * 1000);
                    result.account_created = d.toISOString().split("T")[0];
                }
            }
        } else if (response.status === 404) {
            result.found = false;
        } else if (response.status === 429) {
            result.error = "Reddit API rate limit reached. Try again later.";
        } else {
            result.error = `Reddit API returned status ${response.status}`;
        }
    } catch (e) {
        result.error = "Could not reach Reddit (the CORS relay may be temporarily unavailable). Try again shortly.";
    }

    return result;
}
