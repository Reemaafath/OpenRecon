/**
 * js/gravatar.js
 * --------------
 * Looks up a Gravatar public profile using Gravatar's official public
 * profile JSON endpoint: https://en.gravatar.com/{username}.json
 *
 * Same CORS relay note as reddit.js applies here - see that file for
 * the full explanation.
 *
 * HONEST LIMITATION: Gravatar accounts are tied to an email address, not
 * a username. This only checks the optional public profile "slug" a
 * person can choose to claim (gravatar.com/theirname). If nobody has
 * claimed that public slug, we correctly report "not found" rather than
 * guessing or hashing anyone's email.
 */

const CORS_RELAY = "https://api.allorigins.win/raw?url=";

export async function searchGravatar(username) {
    const result = {
        found: false,
        username,
        display_name: null,
        bio: null,
        avatar_url: null,
        profile_url: `https://en.gravatar.com/${username}`,
        website: null,
        error: null,
    };

    const targetUrl = `https://en.gravatar.com/${encodeURIComponent(username)}.json`;

    try {
        const response = await fetch(CORS_RELAY + encodeURIComponent(targetUrl));

        if (response.status === 200) {
            const payload = await response.json();
            const entries = payload.entry || [];

            if (entries.length > 0) {
                const entry = entries[0];
                result.found = true;
                result.display_name = entry.displayName || null;
                result.bio = entry.aboutMe || null;
                result.avatar_url = entry.thumbnailUrl || null;
                result.profile_url = entry.profileUrl || result.profile_url;

                if (entry.urls && entry.urls.length > 0) {
                    result.website = entry.urls[0].value;
                }
            }
        } else if (response.status === 404) {
            result.found = false;
        } else {
            result.error = `Gravatar returned status ${response.status}`;
        }
    } catch (e) {
        result.error = "Could not reach Gravatar (the CORS relay may be temporarily unavailable). Try again shortly.";
    }

    return result;
}
