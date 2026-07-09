"""
correlator.py
--------------
The "brain" of OpenRecon.

Takes the raw results from GitHub, Reddit, and Gravatar, and:
  1. Calculates a confidence score (0-100) that these profiles
     likely belong to the same real person, using simple additive
     rules.
  2. Calculates a "Digital Footprint Risk" / exposure level based on
     how much public information is spread across how many platforms.

This is intentionally rule-based (not AI/ML) so the logic is fully
transparent and easy to explain in a viva/demo.
"""

import difflib


def _text_similarity(a, b) -> float:
    """
    Returns a similarity ratio between two strings, from 0.0 to 1.0,
    using Python's built-in difflib (no external NLP libraries needed).
    Handles None safely.
    """
    if not a or not b:
        return 0.0
    a, b = a.lower().strip(), b.lower().strip()
    if not a or not b:
        return 0.0
    return difflib.SequenceMatcher(None, a, b).ratio()


def correlate(github_data: dict, reddit_data: dict, gravatar_data: dict) -> dict:
    """
    Compares the three platform results and produces a correlation report.

    Scoring rules (as specified in the project brief):
      +40  same username exists as a profile on more than one platform
      +30  same/very similar display name across platforms
      +20  similar bio/about text across platforms
      +10  same website/link listed across platforms

    Returns:
    {
        "confidence_score": int (0-100),
        "score_breakdown": [ {"rule": str, "points": int, "matched": bool}, ... ],
        "platforms_found": int,
        "platforms_checked": int,
        "risk_level": str,
        "risk_description": str,
        "exposure_points": [str, ...]
    }
    """
    platforms = [github_data, reddit_data, gravatar_data]
    found_platforms = [p for p in platforms if p.get("found")]

    score = 0
    breakdown = []

    # ---- Rule 1: Same username found on 2+ platforms (+40) ----
    same_username_match = len(found_platforms) >= 2
    if same_username_match:
        score += 40
    breakdown.append({
        "rule": "Same username registered on multiple platforms",
        "points": 40,
        "matched": same_username_match,
    })

    # ---- Rule 2: Same / very similar display name (+30) ----
    display_names = [p.get("display_name") for p in found_platforms if p.get("display_name")]
    display_name_match = False
    if len(display_names) >= 2:
        for i in range(len(display_names)):
            for j in range(i + 1, len(display_names)):
                if _text_similarity(display_names[i], display_names[j]) >= 0.6:
                    display_name_match = True
    if display_name_match:
        score += 30
    breakdown.append({
        "rule": "Same or similar display name across platforms",
        "points": 30,
        "matched": display_name_match,
    })

    # ---- Rule 3: Similar bio / about text (+20) ----
    bios = [p.get("bio") for p in found_platforms if p.get("bio")]
    bio_match = False
    if len(bios) >= 2:
        for i in range(len(bios)):
            for j in range(i + 1, len(bios)):
                if _text_similarity(bios[i], bios[j]) >= 0.4:
                    bio_match = True
    if bio_match:
        score += 20
    breakdown.append({
        "rule": "Similar bio / about text across platforms",
        "points": 20,
        "matched": bio_match,
    })

    # ---- Rule 4: Same website / link listed (+10) ----
    websites = [p.get("website") for p in found_platforms if p.get("website")]
    website_match = False
    if len(websites) >= 2:
        cleaned = [w.lower().strip().rstrip("/") for w in websites]
        if len(set(cleaned)) < len(cleaned):
            website_match = True
    if website_match:
        score += 10
    breakdown.append({
        "rule": "Same personal website/link listed on multiple platforms",
        "points": 10,
        "matched": website_match,
    })

    score = min(score, 100)

    # ---- Digital Footprint Risk / Exposure Level ----
    exposure_points = []
    if github_data.get("found"):
        exposure_points.append("Public code repositories and activity visible on GitHub")
    if reddit_data.get("found"):
        exposure_points.append("Public posting history and karma visible on Reddit")
    if gravatar_data.get("found"):
        exposure_points.append("Public profile photo and bio visible on Gravatar")

    platforms_found_count = len(found_platforms)

    if platforms_found_count == 0:
        risk_level = "Minimal"
        risk_description = "No public profiles were found for this username on the checked platforms."
    elif platforms_found_count == 1:
        risk_level = "Low"
        risk_description = "A public profile exists on one platform. Limited cross-platform exposure."
    elif platforms_found_count == 2:
        risk_level = "Moderate"
        risk_description = "Public profiles exist on two platforms, allowing partial correlation of identity."
    else:
        risk_level = "High"
        risk_description = "Public profiles exist on all checked platforms, making this identity easy to correlate and track."

    # Confidence score nudges the risk level up if identity correlation is very strong
    if score >= 70 and risk_level in ("Low", "Moderate"):
        risk_level = "High"
        risk_description += " High confidence that all profiles belong to the same person increases exposure risk."

    return {
        "confidence_score": score,
        "score_breakdown": breakdown,
        "platforms_found": platforms_found_count,
        "platforms_checked": len(platforms),
        "risk_level": risk_level,
        "risk_description": risk_description,
        "exposure_points": exposure_points,
    }
