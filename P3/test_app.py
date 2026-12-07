
from resorts import load_resorts, get_resort, get_resort_names


def test_load_resorts():
    resorts = load_resorts()
    assert len(resorts) == 8


def test_get_resort():
    resort = get_resort("crystal")
    assert resort is not None
    assert resort["name"] == "Crystal Mountain"


def test_get_resort_names():
    names = get_resort_names()
    assert "Crystal Mountain" in names
    assert len(names) == 8
