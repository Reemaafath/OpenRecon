"""
search/reddit.py
-----------------
Looks up a username on Reddit using Reddit's PUBLIC "about.json" endpoint.

Endpoint used: https://www.reddit.com/user/{username}/about.json
This is a public, read-only JSON endpoint that mirrors exactly what
anyone can see by visiting a Reddit user's public profile page in a
browser while logged out. No authentication, private data, or
scraping of restricted content is involved.

Reddit requires a descriptive User-Agent header on all requests,
which we set below as per Reddit's API rules:
https://github.com/reddit-archive/reddit/wiki/API
"""

import requests

REDDIT_API_URL = "https://www.reddit.com/user/{}/about.json"
TIMEOUT = 6

# Reddit blocks requests with generic/default User-Agent strings,
# so we identify our tool clearly and honestly.
HEADERS = {
    "User-Agent": "OpenRecon-OSINT-Tool/1.0 (University Semester Project)"
}


def search_reddit(username: str) -> dict:
    """
    Queries Reddit's public about.json endpoint for a given username.

    Returns a dictionary with a consistent shape:

    {
        "found": bool,
        "username": str,
        "display_name": str or None,
        "bio": str or None,
        "avatar_url": str or None,
        "profile_url": str or None,
        "karma": int or None,
        "account_created": str or None,
        "error": str or None
    }
    """
    result = {
        "found": False,
        "username": username,
        "display_name": None,
        "bio": None,
        "avatar_url": None,
        "profile_url": f"https://www.reddit.com/user/{username}",
        "karma": None,
        "account_created": None,
        "error": None,
    }

    try:
        response = requests.get(
            REDDIT_API_URL.format(username),
            headers=HEADERS,
            timeout=TIMEOUT,
        )

        if response.status_code == 200:
            payload = response.json()
            data = payload.get("data", {})

            if data:
                result["found"] = True
                result["display_name"] = data.get("subreddit", {}).get(
                    "title"
                ) or data.get("name")
                result["bio"] = data.get("subreddit", {}).get("public_description") or None

                # Reddit avatar images sometimes contain HTML-escaped '&amp;'
                icon = data.get("icon_img") or data.get("snoovatar_img")
                result["avatar_url"] = icon.replace("&amp;", "&") if icon else None

                # Total karma = link karma + comment karma
                link_karma = data.get("link_karma", 0)
                comment_karma = data.get("comment_karma", 0)
                result["karma"] = link_karma + comment_karma

                created_utc = data.get("created_utc")
                if created_utc:
                    from datetime import datetime
                    result["account_created"] = datetime.utcfromtimestamp(
                        created_utc
                    ).strftime("%Y-%m-%d")

        elif response.status_code == 404:
            result["found"] = False

        elif response.status_code == 429:
            result["error"] = "Reddit API rate limit reached. Try again later."

        else:
            result["error"] = f"Reddit API returned status {response.status_code}"

    except requests.exceptions.Timeout:
        result["error"] = "Reddit API request timed out."
    except requests.exceptions.RequestException as e:
        result["error"] = f"Could not reach Reddit API: {e}"
    except ValueError:
        # JSON decoding failed (e.g. Reddit returned an HTML block page)
        result["error"] = "Reddit returned an unexpected response."

    return result
