
const resortList = document.getElementById("resort-list");
const compareButton = document.getElementById("compare-button");
const saveButton = document.getElementById("save-button");
const comparisonResults = document.getElementById("comparison-results");
const savedComparisons = document.getElementById("saved-comparisons");
const selectionMessage = document.getElementById("selection-message");

let resorts = [];
let currentComparison = [];


// ========================================
// RESORT COLOR IDENTITY
// ========================================

const resortPalette = [
    "#2563b5", // Crystal Mountain
    "#16796e", // Stevens Pass
    "#7355a6", // Snoqualmie
    "#a85b1c", // Mt. Baker
    "#28768d", // White Pass
    "#a34460", // Mission Ridge
    "#4b579b", // Additional resort
    "#68752b"  // Additional resort
];

const resortColors = {};

function assignResortColors() {
    const knownResorts = [
        /crystal/i,
        /stevens/i,
        /snoqualmie|summit/i,
        /baker/i,
        /white pass/i,
        /mission ridge/i
    ];

    const usedColors = new Set();

    resorts.forEach((resort) => {
        const index = knownResorts.findIndex(
            (pattern) => pattern.test(resort.name)
        );

        if (index !== -1 && !usedColors.has(resortPalette[index])) {
            resortColors[resort.id] = resortPalette[index];
            usedColors.add(resortPalette[index]);
        }
    });

    const remainingColors = resortPalette.filter(
        (color) => !usedColors.has(color)
    );

    const remainingResorts = resorts
        .filter((resort) => !resortColors[resort.id])
        .sort((a, b) => String(a.id).localeCompare(String(b.id)));

    remainingResorts.forEach((resort, index) => {
        resortColors[resort.id] =
            remainingColors[index % remainingColors.length]
            || "#2563b5";
    });
}

function getResortColor(id) {
    return resortColors[id] || "#2563b5";
}


// ========================================
// HELPER FUNCTIONS
// ========================================

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

function numericValue(value) {
    if (
        value === null ||
        value === undefined ||
        typeof value === "boolean" ||
        String(value).trim() === ""
    ) {
        return null;
    }

    const number = Number(value);

    return Number.isFinite(number) ? number : null;
}

function formatNumber(value, digits = 1) {
    const number = numericValue(value);

    return number === null ? "N/A" : number.toFixed(digits);
}

function formatMeasurement(value, unit, digits = 1) {
    const number = numericValue(value);

    if (number === null) {
        return "N/A";
    }

    return `${number.toFixed(digits)}${unit}`;
}

function formatDate(dateString) {
    if (!dateString) return "Unknown date";

    return new Date(`${dateString}T12:00:00`).toLocaleDateString(
        "en-US",
        {
            weekday: "short",
            month: "short",
            day: "numeric"
        }
    );
}

function applyResortColor(element, resortId) {
    const color = getResortColor(resortId);

    element.style.setProperty("--resort-color", color);
    element.style.setProperty("--resort-tint", `${color}12`);
}


// ========================================
// LOAD RESORTS
// ========================================

async function loadResorts() {
    try {
        const response = await fetch("/api/resorts");

        if (!response.ok) {
            throw new Error("Could not load resorts.");
        }

        resorts = await response.json();

        assignResortColors();

        resortList.replaceChildren();

        resorts.forEach((resort) => {
            const label = document.createElement("label");

            label.className = "resort-option";

            applyResortColor(label, resort.id);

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
        resortList.replaceChildren(
            createElement(
                "p",
                "error",
                "Unable to load resorts. Please refresh the page."
            )
        );
    }
}

function getSelectedResortIds() {
    return Array.from(
        resortList.querySelectorAll(
            'input[type="checkbox"]:checked'
        )
    ).map((checkbox) => checkbox.value);
}


// ========================================
// THREE-DAY SNOWFALL CALCULATION
// ========================================

function getTotalSnowfall(item) {
    if (item.errors?.forecast || !item.forecast) {
        return null;
    }

    const dates = item.forecast.dates;
    const snowfall = item.forecast.snowfall;

    if (
        !Array.isArray(dates) ||
        !Array.isArray(snowfall) ||
        dates.length < 3 ||
        snowfall.length < 3
    ) {
        return null;
    }

    const values = snowfall
        .slice(0, 3)
        .map(numericValue);

    if (values.some((value) => value === null || value < 0)) {
        return null;
    }

    return values.reduce(
        (total, value) => total + value,
        0
    );
}


// ========================================
// SNOWFALL COMPARISON CHART
// ========================================

function renderSnowfallChart(data) {
    const chart = createElement(
        "section",
        "snowfall-chart"
    );

    const title = createElement(
        "h3",
        "chart-title",
        "3-Day Snowfall Comparison"
    );

    const subtitle = createElement(
        "p",
        "chart-subtitle",
        "Total forecast snowfall · inches"
    );

    chart.append(title, subtitle);

    const totals = data.map((item) => ({
        id: item.resort.id,
        name: item.resort.name,
        total: getTotalSnowfall(item)
    }));

    const validTotals = totals
        .filter((item) => item.total !== null)
        .map((item) => item.total);

    const maxSnowfall = Math.max(1, ...validTotals);

    totals.forEach((resort) => {
        const row = createElement("div", "chart-row");

        applyResortColor(row, resort.id);

        const heading = createElement(
            "div",
            "chart-row-heading"
        );

        const nameGroup = createElement(
            "div",
            "chart-resort-name"
        );

        const dot = createElement("span", "resort-color-dot");

        const name = createElement(
            "span",
            "",
            resort.name
        );

        nameGroup.append(dot, name);

        const value = createElement(
            "strong",
            "chart-value",
            resort.total === null
                ? "N/A"
                : `${formatNumber(resort.total)} in`
        );

        heading.append(nameGroup, value);

        const track = createElement(
            "div",
            "snowfall-bar-track"
        );

        track.setAttribute("aria-hidden", "true");

        const bar = createElement(
            "div",
            "snowfall-bar"
        );

        if (resort.total !== null) {
            bar.style.width =
                `${resort.total / maxSnowfall * 100}%`;
        } else {
            bar.style.width = "0%";
            track.classList.add("unavailable-track");
        }

        track.appendChild(bar);

        row.append(heading, track);

        chart.appendChild(row);
    });

    const note = createElement(
        "p",
        "chart-note",
        "Forecast snowfall represents expected new snow over the three-day forecast period, not existing snow depth. N/A indicates incomplete forecast data."
    );

    chart.appendChild(note);

    return chart;
}


// ========================================
// DAILY WEATHER FORECAST CARDS
// ========================================

function createForecastDay(forecast, date, index) {
    const day = createElement(
        "div",
        "forecast-day"
    );

    const heading = createElement(
        "strong",
        "forecast-date",
        formatDate(date)
    );

    const snowIcon = createElement(
        "div",
        "weather-icon",
        "❄"
    );

    snowIcon.setAttribute("aria-hidden", "true");

    const snowfall = createElement(
        "div",
        "snowfall-value",
        formatMeasurement(
            forecast.snowfall?.[index],
            " in"
        )
    );

    const snowLabel = createElement(
        "div",
        "weather-label",
        "Forecast snowfall"
    );

    const temperature = createElement(
        "div",
        "temperature-value",
        `${formatMeasurement(forecast.highs?.[index], "°", 0)} / ` +
        `${formatMeasurement(forecast.lows?.[index], "°", 0)}`
    );

    const temperatureLabel = createElement(
        "div",
        "weather-label",
        "High / Low °F"
    );

    const wind = createElement(
        "div",
        "wind-value",
        formatMeasurement(
            forecast.wind_speeds?.[index],
            " mph"
        )
    );

    const windLabel = createElement(
        "div",
        "weather-label",
        "Wind speed"
    );

    day.append(
        heading,
        snowIcon,
        snowfall,
        snowLabel,
        temperature,
        temperatureLabel,
        wind,
        windLabel
    );

    return day;
}


// ========================================
// OBSERVED SNOWPACK METRICS
// ========================================

function createSnowpackMetric(label, icon, observation) {
    const metric = createElement(
        "div",
        "snowpack-metric"
    );

    const metricIcon = createElement(
        "div",
        "metric-icon",
        icon
    );

    metricIcon.setAttribute("aria-hidden", "true");

    const metricLabel = createElement(
        "div",
        "metric-label",
        label
    );

    const value = createElement(
        "div",
        "metric-value",
        formatMeasurement(observation?.value, " in")
    );

    const observedDate = createElement(
        "div",
        "metric-date",
        observation?.date
            ? `Observed ${formatDate(observation.date)}`
            : "Observation unavailable"
    );

    metric.append(
        metricIcon,
        metricLabel,
        value,
        observedDate
    );

    return metric;
}


// ========================================
// INDIVIDUAL RESORT RESULT CARD
// ========================================

function createResortCard(item) {
    const card = createElement(
        "article",
        "resort-card"
    );

    applyResortColor(card, item.resort.id);

    // Colored resort header

    const header = createElement(
        "div",
        "resort-card-header"
    );

    const mountainIcon = createElement(
        "span",
        "mountain-icon",
        "▲"
    );

    mountainIcon.setAttribute("aria-hidden", "true");

    const headerText = createElement(
        "div",
        "resort-header-text"
    );

    const title = createElement(
        "h3",
        "",
        item.resort.name
    );

    const stationName =
        item.station?.name || "Unknown station";

    const elevation =
        numericValue(item.station?.elevation_ft);

    const stationText = elevation === null
        ? `SNOTEL · ${stationName}`
        : `SNOTEL · ${stationName} · ${elevation.toLocaleString("en-US")} ft`;

    const station = createElement(
        "p",
        "station-info",
        stationText
    );

    headerText.append(title, station);

    header.append(mountainIcon, headerText);

    card.appendChild(header);


    // Card content

    const content = createElement(
        "div",
        "resort-card-content"
    );

    const forecastTitle = createElement(
        "h4",
        "",
        "3-Day Forecast"
    );

    content.appendChild(forecastTitle);

    if (
        item.errors?.forecast ||
        !item.forecast ||
        !Array.isArray(item.forecast.dates) ||
        item.forecast.dates.length === 0
    ) {
        content.appendChild(
            createElement(
                "p",
                "error",
                "Weather forecast is currently unavailable."
            )
        );

    } else {
        const grid = createElement(
            "div",
            "forecast-grid"
        );

        item.forecast.dates
            .slice(0, 3)
            .forEach((date, index) => {
                grid.appendChild(
                    createForecastDay(
                        item.forecast,
                        date,
                        index
                    )
                );
            });

        content.appendChild(grid);
    }


    // Observed Snowpack

    const snowTitle = createElement(
        "h4",
        "snowpack-title",
        "Observed Snowpack"
    );

    content.appendChild(snowTitle);

    if (item.errors?.snowpack || !item.snowpack) {
        content.appendChild(
            createElement(
                "p",
                "error",
                "Snowpack observations are currently unavailable."
            )
        );

    } else {
        const snowpackGrid = createElement(
            "div",
            "snowpack-grid"
        );

        const depth = item.snowpack.snow_depth?.latest;
        const swe = item.snowpack.swe?.latest;

        snowpackGrid.appendChild(
            createSnowpackMetric(
                "Snow depth",
                "❄",
                depth
            )
        );

        snowpackGrid.appendChild(
            createSnowpackMetric(
                "Snow water equivalent",
                "◇",
                swe
            )
        );

        content.appendChild(snowpackGrid);
    }

    const note = createElement(
        "p",
        "snowpack-note",
        "Snowpack measurements come from the listed SNOTEL station, which may be some distance from the resort."
    );

    content.appendChild(note);

    card.appendChild(content);

    return card;
}


// ========================================
// RENDER COMPARISON RESULTS
// ========================================

function renderComparison(data) {
    comparisonResults.replaceChildren();

    if (!Array.isArray(data) || !data.length) {
        comparisonResults.textContent =
            "No comparison data available.";
        return;
    }

    // Snowfall chart at the top

    comparisonResults.appendChild(
        renderSnowfallChart(data)
    );

    // Individual resort cards below the chart

    const cardsGrid = createElement(
        "div",
        "resort-results-grid"
    );

    data.forEach((item) => {
        cardsGrid.appendChild(
            createResortCard(item)
        );
    });

    comparisonResults.appendChild(cardsGrid);
}


// ========================================
// COMPARE RESORTS
// ========================================

async function compareResorts(
    resortIds = getSelectedResortIds()
) {
    selectionMessage.textContent = "";

    if (resortIds.length === 0) {
        selectionMessage.textContent =
            "Please select at least one resort.";
        return;
    }

    if (resortIds.length > 8) {
        selectionMessage.textContent =
            "You can compare up to 8 resorts.";
        return;
    }

    comparisonResults.textContent =
        "Loading comparison data...";

    compareButton.disabled = true;

// Automatically scroll to the results section
    document.querySelector(".results-section").scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        block: "start"
    });
    try {
        const response = await fetch("/api/compare", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                resort_ids: resortIds
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Comparison failed."
            );
        }

        currentComparison = resortIds;

        renderComparison(result);

    } catch (error) {
        comparisonResults.replaceChildren(
            createElement(
                "p",
                "error",
                error.message
            )
        );

    } finally {
        compareButton.disabled = false;
    }
}


// ========================================
// SAVE COMPARISON
// ========================================

async function saveComparison() {
    const resortIds = getSelectedResortIds();

    if (resortIds.length === 0) {
        selectionMessage.textContent =
            "Select resorts before saving.";
        return;
    }

    try {
        const response = await fetch("/api/save", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                resort_ids: resortIds
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Could not save comparison."
            );
        }

        selectionMessage.textContent = result.message;

        loadSavedComparisons();

    } catch (error) {
        selectionMessage.textContent = error.message;
    }
}


// ========================================
// LOAD SAVED COMPARISONS
// ========================================

async function loadSavedComparisons() {
    try {
        const response = await fetch("/api/saved");

        if (!response.ok) {
            throw new Error(
                "Could not load saved comparisons."
            );
        }

        const saved = await response.json();

        savedComparisons.replaceChildren();

        if (saved.length === 0) {
            savedComparisons.textContent =
                "No saved comparisons yet.";
            return;
        }

        saved.forEach((resortIds) => {
            const item = createElement(
                "div",
                "saved-item"
            );

            const names = resortIds.map((id) => {
                const resort = resorts.find(
                    (entry) => entry.id === id
                );

                return resort ? resort.name : id;
            });

            const description = createElement(
                "span",
                "",
                names.join(" vs. ")
            );

            const button = createElement(
                "button",
                "",
                "Load"
            );

            button.addEventListener("click", () => {
                resortList
                    .querySelectorAll('input[type="checkbox"]')
                    .forEach((checkbox) => {
                        checkbox.checked =
                            resortIds.includes(checkbox.value);
                    });

                compareResorts(resortIds);
            });

            item.append(description, button);

            savedComparisons.appendChild(item);
        });

    } catch (error) {
        savedComparisons.textContent =
            "Unable to load saved comparisons.";
    }
}


// ========================================
// EVENT LISTENERS AND INITIALIZATION
// ========================================

compareButton.addEventListener(
    "click",
    () => compareResorts()
);

saveButton.addEventListener(
    "click",
    saveComparison
);

async function initializePage() {
    await loadResorts();
    await loadSavedComparisons();
}

initializePage();

