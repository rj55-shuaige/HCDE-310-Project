
from datetime import date, timedelta
import time

import requests


BASE_URL = "https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data"


def get_snotel_data(station_triplet, days=7):
    """Fetch recent daily snow depth and snow water equivalent data."""

    end_date = date.today()
    begin_date = end_date - timedelta(days=days)

    params = {
        "stationTriplets": station_triplet,
        "elements": "SNWD,WTEQ",
        "duration": "DAILY",
        "beginDate": begin_date.isoformat(),
        "endDate": end_date.isoformat(),
        "periodRef": "END",
        "returnFlags": "true",
        "returnOriginalValues": "false",
        "returnSuspectData": "false",
    }

    result = None

    # Retry the request up to 3 times
    for attempt in range(3):
        try:
            response = requests.get(
                BASE_URL,
                params=params,
                timeout=60,
            )

            if response.status_code in (502, 503, 504):
                if attempt < 2:
                    print(
                        f"NRCS server temporarily unavailable. "
                        f"Retry {attempt + 1}/2..."
                    )
                    time.sleep(3 * (attempt + 1))
                    continue

            response.raise_for_status()
            result = response.json()
            break

        except requests.RequestException as error:
            if attempt < 2:
                print(f"Request failed. Retry {attempt + 1}/2: {error}")
                time.sleep(3 * (attempt + 1))
            else:
                print(f"NRCS API request failed after 3 attempts: {error}")
                return None

    if not result:
        return None

    station_data = result[0]
    elements = station_data.get("data", [])

    def extract_values(element_code):
        for element in elements:
            metadata = element.get("stationElement", {})

            if metadata.get("elementCode") == element_code:
                return [
                    {
                        "date": item.get("date"),
                        "value": item.get("value"),
                        "qc_flag": item.get("qcFlag"),
                        "qa_flag": item.get("qaFlag"),
                    }
                    for item in element.get("values", [])
                    if item.get("value") is not None
                ]

        return []

    snow_depth = extract_values("SNWD")
    swe = extract_values("WTEQ")

    return {
        "station_triplet": station_triplet,
        "snow_depth": {
            "values": snow_depth,
            "latest": snow_depth[-1] if snow_depth else None,
        },
        "swe": {
            "values": swe,
            "latest": swe[-1] if swe else None,
        },
    }
