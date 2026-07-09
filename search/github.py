"""
search/github.py
-----------------
Looks up a username on GitHub using GitHub's OFFICIAL PUBLIC REST API.

Endpoint used: https://api.github.com/users/{username}
This is a read-only, public, unauthenticated endpoint that GitHub
explicitly provides for looking up public profile information.
No login, scraping, or bypassing of any kind is involved.

Docs: https://docs.github.com/en/rest/users/users
"""

import requests

GITHUB_API_URL = "https://api.github.com/users/{}"
TIMEOUT = 6  # seconds - fail fast instead of hanging the whole request


def search_github(username: str) -> dict:
    """
    Queries the public GitHub API for a given username.

    Returns a dictionary with a consistent shape regardless of outcome,
    so the rest of the app never has to worry about missing keys:

    {
        "found": bool,
        "username": str,
        "display_name": str or None,
        "bio": str or None,
        "avatar_url": str or None,
        "profile_url": str or None,
        "public_repos": int or None,
        "followers": int or None,
        "website": str or None,
        "error": str or None
    }
    """
    result = {
        "found": False,
        "username": username,
        "display_name": None,
        "bio": None,
        "avatar_url": None,
        "profile_url": None,
        "public_repos": None,
        "followers": None,
        "website": None,
        "error": None,
    }

    try:
        response = requests.get(
            GITHUB_API_URL.format(username),
            headers={"Accept": "application/vnd.github+json"},
            timeout=TIMEOUT,
        )

        if response.status_code == 200:
            data = response.json()
            result["found"] = True
            result["display_name"] = data.get("name")
            result["bio"] = data.get("bio")
            result["avatar_url"] = data.get("avatar_url")
            result["profile_url"] = data.get("html_url")
            result["public_repos"] = data.get("public_repos")
            result["followers"] = data.get("followers")
            result["website"] = data.get("blog") or None

        elif response.status_code == 404:
            # Username simply does not exist on GitHub - not an error
            result["found"] = False

        elif response.status_code == 403:
            # GitHub's unauthenticated rate limit is 60 requests/hour/IP
            result["error"] = "GitHub API rate limit reached. Try again later."

        else:
            result["error"] = f"GitHub API returned status {response.status_code}"

    except requests.exceptions.Timeout:
        result["error"] = "GitHub API request timed out."
    except requests.exceptions.RequestException as e:
        result["error"] = f"Could not reach GitHub API: {e}"

    return result
