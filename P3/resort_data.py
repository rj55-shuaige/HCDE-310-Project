
from resorts import load_resorts, get_resort
from open_meteo import get_forecast
from nrcs import get_snotel_data


def get_resort_data(resort_id):
    """Combine weather forecast and observed snowpack for one resort."""

    resort = get_resort(resort_id)

    if resort is None:
        return None

    # Get weather forecast using the resort's coordinates
    forecast = get_forecast(
        resort["latitude"],
        resort["longitude"],
    )

    # Get observed snowpack using the configured SNOTEL station
    station = resort["snotel"]

    snowpack = get_snotel_data(
        station["station_triplet"]
    )

    # Return both datasets with resort metadata
    return {
        "resort": resort,
        "forecast": forecast,
        "snowpack": snowpack,
        "station": {
            "name": station["station_name"],
            "triplet": station["station_triplet"],
            "elevation_ft": station["elevation_ft"],
        },
        "errors": {
            "forecast": forecast is None,
            "snowpack": snowpack is None,
        },
    }


def get_all_resort_ids():
    """Return IDs for all configured resorts."""
    return [
        resort["id"]
        for resort in load_resorts()
    ]


def get_comparison_data(resort_ids):
    """Fetch data for multiple selected resorts."""

    comparison = []

    for resort_id in resort_ids:
        data = get_resort_data(resort_id)

        if data is not None:
            comparison.append(data)

    return comparison
