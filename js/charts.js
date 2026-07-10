/**
 * js/charts.js
 * ------------
 * Chart.js rendering, same logic as the Flask version's script.js.
 */

let platformChartInstance = null;
let gaugeChartInstance = null;

export function renderPlatformChart(labels, foundArray) {
    const canvas = document.getElementById("platformChart");
    if (!canvas) return;

    if (platformChartInstance) platformChartInstance.destroy();

    platformChartInstance = new Chart(canvas.getContext("2d"), {
        type: "bar",
        data: {
            labels,
            datasets: [{
                label: "Profile Found (1) / Not Found (0)",
                data: foundArray,
                backgroundColor: foundArray.map(v => v === 1 ? "#00e5c7" : "#3a4a6b"),
                borderRadius: 8,
                barThickness: 40,
            }],
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: ctx => ctx.raw === 1 ? "Found" : "Not Found",
                    },
                },
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 1,
                    ticks: {
                        stepSize: 1,
                        color: "#7d8bab",
                        callback: v => (v === 1 ? "Found" : "Not Found"),
                    },
                    grid: { color: "#1f2b45" },
                },
                x: {
                    ticks: { color: "#dbe4f0" },
                    grid: { display: false },
                },
            },
        },
    });
}

export function renderConfidenceGauge(score) {
    const canvas = document.getElementById("confidenceGauge");
    if (!canvas) return;

    if (gaugeChartInstance) gaugeChartInstance.destroy();

    let gaugeColor = "#00e5c7";
    if (score >= 70) gaugeColor = "#ff5470";
    else if (score >= 40) gaugeColor = "#ffb84d";

    gaugeChartInstance = new Chart(canvas.getContext("2d"), {
        type: "doughnut",
        data: {
            labels: ["Confidence", "Remaining"],
            datasets: [{
                data: [score, 100 - score],
                backgroundColor: [gaugeColor, "#1f2b45"],
                borderWidth: 0,
            }],
        },
        options: {
            responsive: true,
            cutout: "75%",
            plugins: {
                legend: { display: false },
                tooltip: { enabled: false },
            },
        },
    });
}
