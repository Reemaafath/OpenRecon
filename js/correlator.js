/**
 * js/correlator.js
 * ----------------
 * The "brain" of OpenRecon - identical scoring rules to the Python version,
 * just ported to JavaScript so it can run entirely in the browser.
 */

// Simple string similarity ratio (0.0 - 1.0), a JS equivalent of
// Python's difflib.SequenceMatcher, using longest common substring based
// character overlap. Good enough for short bios/names, no dependency needed.
function textSimilarity(a, b) {
    if (!a || !b) return 0;
    a = a.toLowerCase().trim();
    b = b.toLowerCase().trim();
    if (!a || !b) return 0;
    if (a === b) return 1;

    const longer = a.length >= b.length ? a : b;
    const shorter = a.length >= b.length ? b : a;

    if (longer.length === 0) return 1;

    // Count matching characters in order (simple LCS-based ratio)
    let matches = 0;
    let bIndex = 0;
    for (let i = 0; i < shorter.length; i++) {
        const idx = longer.indexOf(shorter[i], bIndex);
        if (idx !== -1) {
            matches++;
            bIndex = idx + 1;
        }
    }
    return (2 * matches) / (a.length + b.length);
}

export function correlate(githubData, redditData, gravatarData) {
    const platforms = [githubData, redditData, gravatarData];
    const foundPlatforms = platforms.filter(p => p.found);

    let score = 0;
    const breakdown = [];

    // Rule 1: Same username on 2+ platforms (+40)
    const sameUsernameMatch = foundPlatforms.length >= 2;
    if (sameUsernameMatch) score += 40;
    breakdown.push({
        rule: "Same username registered on multiple platforms",
        points: 40,
        matched: sameUsernameMatch,
    });

    // Rule 2: Same/similar display name (+30)
    const displayNames = foundPlatforms.map(p => p.display_name).filter(Boolean);
    let displayNameMatch = false;
    for (let i = 0; i < displayNames.length; i++) {
        for (let j = i + 1; j < displayNames.length; j++) {
            if (textSimilarity(displayNames[i], displayNames[j]) >= 0.6) displayNameMatch = true;
        }
    }
    if (displayNameMatch) score += 30;
    breakdown.push({
        rule: "Same or similar display name across platforms",
        points: 30,
        matched: displayNameMatch,
    });

    // Rule 3: Similar bio/about text (+20)
    const bios = foundPlatforms.map(p => p.bio).filter(Boolean);
    let bioMatch = false;
    for (let i = 0; i < bios.length; i++) {
        for (let j = i + 1; j < bios.length; j++) {
            if (textSimilarity(bios[i], bios[j]) >= 0.4) bioMatch = true;
        }
    }
    if (bioMatch) score += 20;
    breakdown.push({
        rule: "Similar bio / about text across platforms",
        points: 20,
        matched: bioMatch,
    });

    // Rule 4: Same website/link listed (+10)
    const websites = foundPlatforms.map(p => p.website).filter(Boolean)
        .map(w => w.toLowerCase().trim().replace(/\/$/, ""));
    const websiteMatch = new Set(websites).size < websites.length && websites.length > 1;
    if (websiteMatch) score += 10;
    breakdown.push({
        rule: "Same personal website/link listed on multiple platforms",
        points: 10,
        matched: websiteMatch,
    });

    score = Math.min(score, 100);

    // Digital Footprint Risk / Exposure Level
    const exposurePoints = [];
    if (githubData.found) exposurePoints.push("Public code repositories and activity visible on GitHub");
    if (redditData.found) exposurePoints.push("Public posting history and karma visible on Reddit");
    if (gravatarData.found) exposurePoints.push("Public profile photo and bio visible on Gravatar");

    const platformsFoundCount = foundPlatforms.length;
    let riskLevel, riskDescription;

    if (platformsFoundCount === 0) {
        riskLevel = "Minimal";
        riskDescription = "No public profiles were found for this username on the checked platforms.";
    } else if (platformsFoundCount === 1) {
        riskLevel = "Low";
        riskDescription = "A public profile exists on one platform. Limited cross-platform exposure.";
    } else if (platformsFoundCount === 2) {
        riskLevel = "Moderate";
        riskDescription = "Public profiles exist on two platforms, allowing partial correlation of identity.";
    } else {
        riskLevel = "High";
        riskDescription = "Public profiles exist on all checked platforms, making this identity easy to correlate and track.";
    }

    if (score >= 70 && (riskLevel === "Low" || riskLevel === "Moderate")) {
        riskLevel = "High";
        riskDescription += " High confidence that all profiles belong to the same person increases exposure risk.";
    }

    return {
        confidence_score: score,
        score_breakdown: breakdown,
        platforms_found: platformsFoundCount,
        platforms_checked: platforms.length,
        risk_level: riskLevel,
        risk_description: riskDescription,
        exposure_points: exposurePoints,
    };
}
