
from nrcs import get_snotel_data


def test_get_snotel_data():
    # Crystal Mountain: Morse Lake SNOTEL
    data = get_snotel_data("642:WA:SNTL")

    assert data is not None
    assert data["station_triplet"] == "642:WA:SNTL"

    print("\nCrystal Mountain - Morse Lake SNOTEL")

    print("Latest snow depth:", data["snow_depth"]["latest"])
    print("Latest snow water equivalent:", data["swe"]["latest"])

    assert data["snow_depth"]["latest"] is not None
    assert data["swe"]["latest"] is not None
