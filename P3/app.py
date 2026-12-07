
import json
from pathlib import Path

from flask import Flask, render_template, request, jsonify

from resorts import load_resorts
from resort_data import get_comparison_data


app = Flask(__name__)

SAVED_FILE = Path(__file__).parent / "data" / "saved_comparisons.json"


def load_saved_comparisons():
    """Load saved comparison configurations."""
    if not SAVED_FILE.exists():
        return []

    try:
        with open(SAVED_FILE, "r", encoding="utf-8") as file:
            return json.load(file)
    except (json.JSONDecodeError, OSError):
        return []


def save_comparisons(comparisons):
    """Persist comparison configurations to JSON."""
    SAVED_FILE.parent.mkdir(parents=True, exist_ok=True)

    with open(SAVED_FILE, "w", encoding="utf-8") as file:
        json.dump(comparisons, file, indent=4)


@app.route("/")
def index():
    """Render the main page."""
    return render_template("index.html")


@app.route("/api/resorts")
def api_resorts():
    """Return all available resorts."""
    return jsonify(load_resorts())


@app.route("/api/compare", methods=["POST"])
def api_compare():
    """Compare selected resorts."""
    data = request.get_json(silent=True) or {}
    resort_ids = data.get("resort_ids", [])

    if not isinstance(resort_ids, list) or not resort_ids:
        return jsonify({"error": "Please select at least one resort."}), 400

    if len(resort_ids) > 8:
        return jsonify({"error": "You can compare up to 8 resorts."}), 400

    if not all(isinstance(item, str) for item in resort_ids):
        return jsonify({"error": "Invalid resort selection."}), 400

    available_ids = {resort["id"] for resort in load_resorts()}

    if not all(resort_id in available_ids for resort_id in resort_ids):
        return jsonify({"error": "One or more resorts are invalid."}), 400

    comparison = get_comparison_data(resort_ids)

    return jsonify(comparison)


@app.route("/api/save", methods=["POST"])
def api_save():
    """Save a comparison configuration."""
    data = request.get_json(silent=True) or {}
    resort_ids = data.get("resort_ids", [])

    if not isinstance(resort_ids, list) or not resort_ids:
        return jsonify({"error": "Please select resorts to save."}), 400

    available_ids = {resort["id"] for resort in load_resorts()}

    if not all(
        isinstance(item, str) and item in available_ids
        for item in resort_ids
    ):
        return jsonify({"error": "Invalid resort selection."}), 400

    saved = load_saved_comparisons()

    if resort_ids not in saved:
        saved.append(resort_ids)
        save_comparisons(saved)

    return jsonify({
        "message": "Comparison saved successfully.",
        "saved": saved,
    })


@app.route("/api/saved")
def api_saved():
    """Return saved comparison configurations."""
    return jsonify(load_saved_comparisons())


if __name__ == "__main__":
    app.run(debug=True)
