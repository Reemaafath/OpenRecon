"""
report_generator.py
--------------------
Generates a downloadable PDF report summarizing an OpenRecon search,
using the reportlab library (pure Python, no external binaries needed).

The PDF includes:
  - Username searched
  - Timestamp
  - Which platforms were found
  - Public information collected
  - Correlation confidence score
  - Risk level
"""

import os
from datetime import datetime
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

REPORTS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "reports")


def _platform_row(name, data):
    """Builds a single table row describing one platform's result."""
    if data.get("found"):
        status = "Found"
        details = []
        if data.get("display_name"):
            details.append(f"Name: {data['display_name']}")
        if data.get("bio"):
            bio_short = data["bio"][:120] + ("..." if len(data["bio"]) > 120 else "")
            details.append(f"Bio: {bio_short}")
        if data.get("public_repos") is not None:
            details.append(f"Public repos: {data['public_repos']}")
        if data.get("karma") is not None:
            details.append(f"Karma: {data['karma']}")
        if data.get("profile_url"):
            details.append(f"URL: {data['profile_url']}")
        detail_text = "<br/>".join(details) if details else "No further public details."
    else:
        status = "Not Found"
        detail_text = data.get("error") or "No public profile found for this username."

    return [name, status, Paragraph(detail_text, getSampleStyleSheet()["BodyText"])]


def generate_pdf_report(username, github_data, reddit_data, gravatar_data, correlation):
    """
    Builds the PDF and saves it to the reports/ folder.
    Returns the full file path of the generated PDF.
    """
    os.makedirs(REPORTS_DIR, exist_ok=True)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"OpenRecon_{username}_{timestamp}.pdf"
    filepath = os.path.join(REPORTS_DIR, filename)

    doc = SimpleDocTemplate(
        filepath, pagesize=A4,
        topMargin=2 * cm, bottomMargin=2 * cm,
        leftMargin=2 * cm, rightMargin=2 * cm,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "TitleStyle", parent=styles["Title"], textColor=colors.HexColor("#0d1b2a")
    )
    heading_style = ParagraphStyle(
        "HeadingStyle", parent=styles["Heading2"], textColor=colors.HexColor("#1b263b"),
        spaceBefore=14, spaceAfter=6,
    )
    normal = styles["BodyText"]

    elements = []

    # ---- Header ----
    elements.append(Paragraph("OpenRecon - OSINT Correlation Report", title_style))
    elements.append(Spacer(1, 6))
    elements.append(Paragraph(f"<b>Username searched:</b> {username}", normal))
    elements.append(Paragraph(
        f"<b>Report generated:</b> {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", normal
    ))
    elements.append(Spacer(1, 12))

    # ---- Summary ----
    elements.append(Paragraph("Summary", heading_style))
    elements.append(Paragraph(
        f"<b>Confidence Score:</b> {correlation['confidence_score']}%", normal
    ))
    elements.append(Paragraph(
        f"<b>Digital Footprint Risk Level:</b> {correlation['risk_level']}", normal
    ))
    elements.append(Paragraph(correlation["risk_description"], normal))
    elements.append(Spacer(1, 12))

    # ---- Platform Table ----
    elements.append(Paragraph("Platform Results", heading_style))
    table_data = [["Platform", "Status", "Public Details"]]
    table_data.append(_platform_row("GitHub", github_data))
    table_data.append(_platform_row("Reddit", reddit_data))
    table_data.append(_platform_row("Gravatar", gravatar_data))

    table = Table(table_data, colWidths=[3 * cm, 2.5 * cm, 9.5 * cm])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0d1b2a")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.whitesmoke, colors.white]),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(table)
    elements.append(Spacer(1, 12))

    # ---- Correlation Score Breakdown ----
    elements.append(Paragraph("Correlation Score Breakdown", heading_style))
    score_data = [["Rule", "Points", "Matched?"]]
    for rule in correlation["score_breakdown"]:
        score_data.append([
            rule["rule"],
            f"+{rule['points']}",
            "Yes" if rule["matched"] else "No",
        ])
    score_table = Table(score_data, colWidths=[10 * cm, 2 * cm, 3 * cm])
    score_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1b263b")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.whitesmoke, colors.white]),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    elements.append(score_table)
    elements.append(Spacer(1, 12))

    # ---- Exposure Points ----
    if correlation["exposure_points"]:
        elements.append(Paragraph("Public Exposure Points", heading_style))
        for point in correlation["exposure_points"]:
            elements.append(Paragraph(f"- {point}", normal))
        elements.append(Spacer(1, 12))

    # ---- Disclaimer ----
    elements.append(Spacer(1, 20))
    disclaimer_style = ParagraphStyle(
        "Disclaimer", parent=styles["BodyText"], fontSize=8, textColor=colors.grey
    )
    elements.append(Paragraph(
        "This report was generated using only publicly available information retrieved "
        "through official public APIs (GitHub, Reddit, Gravatar). OpenRecon is a university "
        "OSINT demonstration project and does not access private data, bypass authentication, "
        "or perform any unauthorized activity.",
        disclaimer_style,
    ))

    doc.build(elements)
    return filepath
