
const resortList = document.getElementById("resort-list");
const compareButton = document.getElementById("compare-button");
const saveButton = document.getElementById("save-button");
const comparisonResults = document.getElementById("comparison-results");
const savedComparisons = document.getElementById("saved-comparisons");
const selectionMessage = document.getElementById("selection-message");

let resorts = [];
let currentComparison = [];

async function loadResorts() {
    try {
        const response = await fetch("/api/resorts");
        if (!response.ok) {
            throw new Error("Could not load resorts.");
        }

        resorts = await response.json();
        resortList.innerHTML = "";

        resorts.forEach((resort) => {
            const label = document.createElement("label");
            label.className = "resort-option";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.value = resort.id;

            const name = document.createElement("span");
            name.textContent = resort.name;

            label.appendChild(checkbox);
            label.appendChild(name);
            resortList.appendChild(label);
        });
    } catch (error) {
        resortList.innerHTML =
            '<p class="error">Unable to load resorts. Please refresh the page.</p>';
    }
}

function getSelectedResortIds() {
    return Array.from(
        resortList.querySelectorAll('input[type="checkbox"]:checked')
    ).map((checkbox) => checkbox.value);
}

function formatNumber(value, digits = 1) {
    if (value === null || value === undefined || Number.isNaN(Number(value))) {
        return "N/A";
    }
    return Number(value).toFixed(digits);
}

function formatDate(dateString) {
    if (!dateString) return "Unknown date";

    return new Date(`${dateString}T12:00:00`).toLocaleDateString(
        "en-US",
        { weekday: "short", month: "short", day: "numeric" }
    );
}

function renderComparison(data) {
    comparisonResults.innerHTML = "";

    if (!data.length) {
        comparisonResults.textContent = "No comparison data available.";
        return;
    }

    data.forEach((item) => {
        const card = document.createElement("article");
        card.className = "resort-card";

        const title = document.createElement("h3");
        title.textContent = item.resort.name;
        card.appendChild(title);

        const station = document.createElement("p");
        station.textContent =
            `Snow station: ${item.station.name} (${item.station.elevation_ft} ft)`;
        card.appendChild(station);

        if (item.errors?.forecast) {
            const error = document.createElement("p");
            error.className = "error";
            error.textContent = "Weather forecast is currently unavailable.";
            card.appendChild(error);
        } else if (item.forecast) {
            const forecastTitle = document.createElement("h4");
            forecastTitle.textContent = "3-Day Forecast";
            card.appendChild(forecastTitle);

            const grid = document.createElement("div");
            grid.className = "forecast-grid";

            item.forecast.dates.forEach((date, index) => {
                const day = document.createElement("div");
                day.className = "forecast-day";

                const heading = document.createElement("strong");
                heading.textContent = formatDate(date);
                day.appendChild(heading);

                const details = document.createElement("p");
                details.textContent =
                    `High: ${formatNumber(item.forecast.highs[index])}°F\n` +
                    `Low: ${formatNumber(item.forecast.lows[index])}°F\n` +
                    `Snowfall: ${formatNumber(item.forecast.snowfall[index])} in\n` +
                    `Wind: ${formatNumber(item.forecast.wind_speeds[index])} mph`;
                day.appendChild(details);

                grid.appendChild(day);
            });

            card.appendChild(grid);
        }

        const snowTitle = document.createElement("h4");
        snowTitle.textContent = "Observed Snowpack";
        card.appendChild(snowTitle);

        if (item.errors?.snowpack || !item.snowpack) {
            const error = document.createElement("p");
            error.className = "error";
            error.textContent = "Snowpack observations are currently unavailable.";
            card.appendChild(error);
        } else {
            const depth = item.snowpack.snow_depth.latest;
            const swe = item.snowpack.swe.latest;

            const depthText = document.createElement("p");
            depthText.textContent = depth
                ? `Snow depth: ${depth.value} in (observed ${depth.date})`
                : "Snow depth: N/A";
            card.appendChild(depthText);

            const sweText = document.createElement("p");
            sweText.textContent = swe
                ? `Snow water equivalent: ${swe.value} in (observed ${swe.date})`
                : "Snow water equivalent: N/A";
            card.appendChild(sweText);
        }

        const note = document.createElement("p");
        note.textContent =
            "Snowpack data comes from the listed SNOTEL station, which may be some distance from the resort.";
        card.appendChild(note);

        comparisonResults.appendChild(card);
    });
}

async function compareResorts(resortIds = getSelectedResortIds()) {
    selectionMessage.textContent = "";

    if (resortIds.length === 0) {
        selectionMessage.textContent = "Please select at least one resort.";
        return;
    }

    if (resortIds.length > 8) {
        selectionMessage.textContent = "You can compare up to 8 resorts.";
        return;
    }

    comparisonResults.textContent = "Loading comparison data...";
    compareButton.disabled = true;

    try {
        const response = await fetch("/api/compare", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ resort_ids: resortIds })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Comparison failed.");
        }

        currentComparison = resortIds;
        renderComparison(result);
    } catch (error) {
        comparisonResults.innerHTML =
            `<p class="error">${error.message}</p>`;
    } finally {
        compareButton.disabled = false;
    }
}

async function saveComparison() {
    const resortIds = getSelectedResortIds();

    if (resortIds.length === 0) {
        selectionMessage.textContent = "Select resorts before saving.";
        return;
    }

    try {
        const response = await fetch("/api/save", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ resort_ids: resortIds })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not save comparison.");
        }

        selectionMessage.textContent = result.message;
        loadSavedComparisons();
    } catch (error) {
        selectionMessage.textContent = error.message;
    }
}

async function loadSavedComparisons() {
    try {
        const response = await fetch("/api/saved");
        if (!response.ok) {
            throw new Error("Could not load saved comparisons.");
        }

        const saved = await response.json();
        savedComparisons.innerHTML = "";

        if (saved.length === 0) {
            savedComparisons.textContent = "No saved comparisons yet.";
            return;
        }

        saved.forEach((resortIds) => {
            const item = document.createElement("div");
            item.className = "saved-item";

            const names = resortIds.map((id) => {
                const resort = resorts.find((entry) => entry.id === id);
                return resort ? resort.name : id;
            });

            const description = document.createElement("span");
            description.textContent = names.join(" vs. ");

            const button = document.createElement("button");
            button.textContent = "Load";
            button.addEventListener("click", () => {
                resortList.querySelectorAll('input[type="checkbox"]').forEach(
                    (checkbox) => {
                        checkbox.checked = resortIds.includes(checkbox.value);
                    }
                );
                compareResorts(resortIds);
            });

            item.appendChild(description);
            item.appendChild(button);
            savedComparisons.appendChild(item);
        });
    } catch (error) {
        savedComparisons.textContent = "Unable to load saved comparisons.";
    }
}

compareButton.addEventListener("click", () => compareResorts());
saveButton.addEventListener("click", saveComparison);

async function initializePage() {
    await loadResorts();
    await loadSavedComparisons();
}

initializePage();
