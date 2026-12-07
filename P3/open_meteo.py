
import requests


BASE_URL = "https://api.open-meteo.com/v1/forecast"


def get_forecast(latitude, longitude):
    """Fetch a 3-day weather forecast for a location."""

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "daily": [
            "weather_code",
            "temperature_2m_max",
            "temperature_2m_min",
            "precipitation_sum",
            "snowfall_sum",
            "wind_speed_10m_max",
        ],
        "temperature_unit": "fahrenheit",
        "wind_speed_unit": "mph",
        "precipitation_unit": "inch",
        "forecast_days": 3,
        "timezone": "America/Los_Angeles",
    }

    try:
        response = requests.get(
            BASE_URL,
            params=params,
            timeout=10,
        )
        response.raise_for_status()
        data = response.json()

        daily = data.get("daily", {})

        return {
            "dates": daily.get("time", []),
            "weather_codes": daily.get("weather_code", []),
            "highs": daily.get("temperature_2m_max", []),
            "lows": daily.get("temperature_2m_min", []),
            "precipitation": daily.get("precipitation_sum", []),
            "snowfall": daily.get("snowfall_sum", []),
            "wind_speeds": daily.get("wind_speed_10m_max", []),
        }

    except requests.RequestException as error:
        print(f"Weather API request failed: {error}")
        return None
