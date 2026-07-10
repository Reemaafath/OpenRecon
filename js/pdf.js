/**
 * js/pdf.js
 * ---------
 * Generates a downloadable PDF report entirely in the browser using
 * jsPDF (loaded via CDN in index.html), replacing the Python version's
 * reportlab-based generator.
 */

export function generatePdfReport(username, githubData, redditData, gravatarData, correlation) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });

    const marginX = 18;
    let y = 20;
    const pageWidth = doc.internal.pageSize.getWidth();

    // ---- Header ----
    doc.setFontSize(18);
    doc.setTextColor(13, 27, 42);
    doc.text("OpenRecon - OSINT Correlation Report", marginX, y);
    y += 8;

    doc.setFontSize(10);
    doc.setTextColor(80, 80, 80);
    doc.text(`Username searched: ${username}`, marginX, y);
    y += 5;
    doc.text(`Report generated: ${new Date().toLocaleString()}`, marginX, y);
    y += 10;

    // ---- Summary ----
    doc.setFontSize(13);
    doc.setTextColor(27, 38, 59);
    doc.text("Summary", marginX, y);
    y += 6;

    doc.setFontSize(10);
    doc.setTextColor(30, 30, 30);
    doc.text(`Confidence Score: ${correlation.confidence_score}%`, marginX, y);
    y += 5;
    doc.text(`Digital Footprint Risk Level: ${correlation.risk_level}`, marginX, y);
    y += 5;

    const descLines = doc.splitTextToSize(correlation.risk_description, pageWidth - marginX * 2);
    doc.text(descLines, marginX, y);
    y += descLines.length * 5 + 6;

    // ---- Platform Results Table ----
    doc.setFontSize(13);
    doc.setTextColor(27, 38, 59);
    doc.text("Platform Results", marginX, y);
    y += 6;

    const platformRows = [
        buildPlatformRow("GitHub", githubData),
        buildPlatformRow("Reddit", redditData),
        buildPlatformRow("Gravatar", gravatarData),
    ];

    doc.autoTable({
        startY: y,
        head: [["Platform", "Status", "Public Details"]],
        body: platformRows,
        margin: { left: marginX, right: marginX },
        styles: { fontSize: 9, cellPadding: 2.5 },
        headStyles: { fillColor: [13, 27, 42], textColor: 255 },
        alternateRowStyles: { fillColor: [245, 245, 245] },
    });
    y = doc.lastAutoTable.finalY + 10;

    // ---- Score Breakdown Table ----
    doc.setFontSize(13);
    doc.setTextColor(27, 38, 59);
    doc.text("Correlation Score Breakdown", marginX, y);
    y += 6;

    const scoreRows = correlation.score_breakdown.map(rule => [
        rule.rule,
        `+${rule.points}`,
        rule.matched ? "Yes" : "No",
    ]);

    doc.autoTable({
        startY: y,
        head: [["Rule", "Points", "Matched?"]],
        body: scoreRows,
        margin: { left: marginX, right: marginX },
        styles: { fontSize: 9, cellPadding: 2.5 },
        headStyles: { fillColor: [27, 38, 59], textColor: 255 },
        alternateRowStyles: { fillColor: [245, 245, 245] },
    });
    y = doc.lastAutoTable.finalY + 10;

    // ---- Exposure Points ----
    if (correlation.exposure_points.length > 0) {
        doc.setFontSize(13);
        doc.setTextColor(27, 38, 59);
        doc.text("Public Exposure Points", marginX, y);
        y += 6;

        doc.setFontSize(10);
        doc.setTextColor(30, 30, 30);
        correlation.exposure_points.forEach(point => {
            const lines = doc.splitTextToSize(`- ${point}`, pageWidth - marginX * 2);
            doc.text(lines, marginX, y);
            y += lines.length * 5;
        });
        y += 6;
    }

    // ---- Disclaimer ----
    doc.setFontSize(8);
    doc.setTextColor(130, 130, 130);
    const disclaimer = doc.splitTextToSize(
        "This report was generated using only publicly available information retrieved through " +
        "official public APIs (GitHub, Reddit, Gravatar). OpenRecon is a university OSINT " +
        "demonstration project and does not access private data, bypass authentication, or " +
        "perform any unauthorized activity.",
        pageWidth - marginX * 2
    );
    doc.text(disclaimer, marginX, 285);

    const filename = `OpenRecon_${username}_${Date.now()}.pdf`;
    doc.save(filename);
}

function buildPlatformRow(name, data) {
    if (data.found) {
        const details = [];
        if (data.display_name) details.push(`Name: ${data.display_name}`);
        if (data.bio) details.push(`Bio: ${data.bio.slice(0, 100)}${data.bio.length > 100 ? "..." : ""}`);
        if (data.public_repos !== null && data.public_repos !== undefined) details.push(`Public repos: ${data.public_repos}`);
        if (data.karma !== null && data.karma !== undefined) details.push(`Karma: ${data.karma}`);
        if (data.profile_url) details.push(`URL: ${data.profile_url}`);
        return [name, "Found", details.join("\n") || "No further public details."];
    } else {
        return [name, "Not Found", data.error || "No public profile found for this username."];
    }
}
