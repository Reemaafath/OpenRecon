/* ==========================================================
   OpenRecon - script.js
   Handles Chart.js rendering for the results dashboard.
   ========================================================== */

/**
 * Renders a bar chart showing which platforms were found vs not found.
 * @param {string[]} labels - Platform names, e.g. ["GitHub", "Reddit", "Gravatar"]
 * @param {number[]} foundArray - 1 if found, 0 if not, matching the labels order
 */
function initPlatformChart(labels, foundArray) {
    const canvas = document.getElementById("platformChart");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    new Chart(ctx, {
        type: "bar",
        data: {
            labels: labels,
            datasets: [{
                label: "Profile Found (1) / Not Found (0)",
                data: foundArray,
                backgroundColor: foundArray.map(v => v === 1 ? "#00e5c7" : "#3a4a6b"),
                borderRadius: 8,
                barThickness: 40,
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return context.raw === 1 ? "Found" : "Not Found";
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 1,
                    ticks: {
                        stepSize: 1,
                        color: "#7d8bab",
                        callback: function (value) {
                            return value === 1 ? "Found" : "Not Found";
                        }
                    },
                    grid: { color: "#1f2b45" }
                },
                x: {
                    ticks: { color: "#dbe4f0" },
                    grid: { display: false }
                }
            }
        }
    });
}

/**
 * Renders a doughnut-style gauge showing the correlation confidence score.
 * @param {number} score - Confidence score from 0 to 100
 */
function initConfidenceGauge(score) {
    const canvas = document.getElementById("confidenceGauge");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    let gaugeColor = "#00e5c7";
    if (score >= 70) {
        gaugeColor = "#ff5470";
    } else if (score >= 40) {
        gaugeColor = "#ffb84d";
    }

    new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: ["Confidence", "Remaining"],
            datasets: [{
                data: [score, 100 - score],
                backgroundColor: [gaugeColor, "#1f2b45"],
                borderWidth: 0,
            }]
        },
        options: {
            responsive: true,
            cutout: "75%",
            circumference: 360,
            rotation: 0,
            plugins: {
                legend: { display: false },
                tooltip: { enabled: false }
            }
        }
    });
}
