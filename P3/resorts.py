
import json
from pathlib import Path


# Locate the data file relative to this Python file
DATA_FILE = Path(__file__).parent / "data" / "resorts.json"


def load_resorts():
    """Load all resort configurations from resorts.json."""
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as file:
            data = json.load(file)

        resorts = data.get("resorts", [])

        if not isinstance(resorts, list):
            raise ValueError("'resorts' must be a list.")

        return resorts

    except FileNotFoundError:
        raise FileNotFoundError(
            f"Resort configuration file not found: {DATA_FILE}"
        )


def get_resort(resort_id):
    """Find a resort by its unique ID."""
    resorts = load_resorts()

    for resort in resorts:
        if resort.get("id") == resort_id:
            return resort

    return None


def get_resort_names():
    """Return a list of all resort names."""
    return [resort["name"] for resort in load_resorts()]
