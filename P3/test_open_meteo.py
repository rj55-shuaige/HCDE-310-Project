
from open_meteo import get_forecast


def test_get_forecast():
    # Crystal Mountain coordinates
    forecast = get_forecast(46.933481, -121.478653)

    assert forecast is not None
    assert len(forecast["dates"]) == 3
    assert len(forecast["highs"]) == 3
    assert len(forecast["lows"]) == 3

    print("\nCrystal Mountain forecast:")
    for i in range(3):
        print(
            forecast["dates"][i],
            f"High: {forecast['highs'][i]}°F",
            f"Low: {forecast['lows'][i]}°F",
            f"Snow: {forecast['snowfall'][i]} in",
            f"Wind: {forecast['wind_speeds'][i]} mph",
        )
