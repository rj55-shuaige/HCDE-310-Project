
from resort_data import (
    get_resort_data,
    get_all_resort_ids,
    get_comparison_data,
)


def test_get_all_resort_ids():
    resort_ids = get_all_resort_ids()

    assert len(resort_ids) == 8
    assert "crystal" in resort_ids


def test_get_resort_data():
    data = get_resort_data("crystal")

    assert data is not None
    assert data["resort"]["name"] == "Crystal Mountain"
    assert "forecast" in data
    assert "snowpack" in data
    assert data["station"]["name"] == "Morse Lake"


def test_get_comparison_data():
    comparison = get_comparison_data(["crystal"])

    assert len(comparison) == 1
    assert comparison[0]["resort"]["id"] == "crystal"
