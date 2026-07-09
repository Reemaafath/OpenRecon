"""
search/gravatar.py
-------------------
Looks up a Gravatar public profile using Gravatar's OFFICIAL public
profile JSON endpoint.

Endpoint used: https://en.gravatar.com/{username}.json

IMPORTANT / HONEST LIMITATION (explained in the UI too):
Gravatar accounts are fundamentally tied to an EMAIL address, not a
username. However, Gravatar allows users to optionally claim a public
"profile slug" (e.g. gravatar.com/johnsmith) that acts like a
username. This module only checks that public slug - it never
guesses, hashes, or looks up anyone's email address, and it never
tries to reveal an email from a username. If a person hasn't
claimed a matching public slug, we correctly report "not found"
rather than fabricating a match.
"""

import requests

GRAVATAR_PROFILE_URL = "https://en.gravatar.com/{}.json"
TIMEOUT = 6


def search_gravatar(username: str) -> dict:
    """
    Queries Gravatar's public profile JSON endpoint for a given
    profile slug (treated the same as a username here).

    Returns a dictionary with a consistent shape:

    {
        "found": bool,
        "username": str,
        "display_name": str or None,
        "bio": str or None,
        "avatar_url": str or None,
        "profile_url": str or None,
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
        "profile_url": f"https://en.gravatar.com/{username}",
        "website": None,
        "error": None,
    }

    try:
        response = requests.get(
            GRAVATAR_PROFILE_URL.format(username),
            timeout=TIMEOUT,
        )

        if response.status_code == 200:
            payload = response.json()
            entries = payload.get("entry", [])

            if entries:
                entry = entries[0]
                result["found"] = True
                result["display_name"] = entry.get("displayName")
                result["bio"] = entry.get("aboutMe")
                result["avatar_url"] = entry.get("thumbnailUrl")
                result["profile_url"] = entry.get("profileUrl") or result["profile_url"]

                urls = entry.get("urls", [])
                if urls:
                    result["website"] = urls[0].get("value")

        elif response.status_code == 404:
            # No public profile claimed under this slug
            result["found"] = False

        else:
            result["error"] = f"Gravatar returned status {response.status_code}"

    except requests.exceptions.Timeout:
        result["error"] = "Gravatar request timed out."
    except requests.exceptions.RequestException as e:
        result["error"] = f"Could not reach Gravatar: {e}"
    except ValueError:
        result["error"] = "Gravatar returned an unexpected response."

    return result
