
import json
import app as app_module


def test_home_page():
    client = app_module.app.test_client()
    response = client.get("/")
    assert response.status_code == 200


def test_get_resorts():
    client = app_module.app.test_client()
    response = client.get("/api/resorts")

    assert response.status_code == 200
    resorts = response.get_json()
    assert len(resorts) == 8
    assert any(resort["id"] == "crystal" for resort in resorts)


def test_get_saved_comparisons():
    client = app_module.app.test_client()
    response = client.get("/api/saved")

    assert response.status_code == 200
    assert isinstance(response.get_json(), list)


def test_compare_without_resorts():
    client = app_module.app.test_client()
    response = client.post("/api/compare", json={"resort_ids": []})

    assert response.status_code == 400
    assert "error" in response.get_json()


def test_compare_with_invalid_resort():
    client = app_module.app.test_client()
    response = client.post(
        "/api/compare",
        json={"resort_ids": ["invalid_resort"]}
    )

    assert response.status_code == 400


def test_compare_valid_resort(monkeypatch):
    fake_data = [
        {
            "resort": {"id": "crystal", "name": "Crystal Mountain"},
            "forecast": {"highs": [35, 36, 37]},
            "snowpack": {"snow_depth": {"latest": {"value": 32}}}
        }
    ]

    monkeypatch.setattr(
        app_module,
        "get_comparison_data",
        lambda resort_ids: fake_data
    )

    client = app_module.app.test_client()
    response = client.post(
        "/api/compare",
        json={"resort_ids": ["crystal"]}
    )

    assert response.status_code == 200
    result = response.get_json()
    assert len(result) == 1
    assert result[0]["resort"]["id"] == "crystal"


def test_save_comparison(monkeypatch, tmp_path):
    test_file = tmp_path / "saved_comparisons.json"
    monkeypatch.setattr(app_module, "SAVED_FILE", test_file)

    client = app_module.app.test_client()
    response = client.post(
        "/api/save",
        json={"resort_ids": ["crystal", "stevens"]}
    )

    assert response.status_code == 200
    result = response.get_json()

    assert result["message"] == "Comparison saved successfully."
    assert ["crystal", "stevens"] in result["saved"]

    with open(test_file, "r", encoding="utf-8") as file:
        saved_data = json.load(file)

    assert ["crystal", "stevens"] in saved_data


def test_save_invalid_resort():
    client = app_module.app.test_client()
    response = client.post(
        "/api/save",
        json={"resort_ids": ["not_a_resort"]}
    )

    assert response.status_code == 400
