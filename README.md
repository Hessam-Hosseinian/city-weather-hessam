# My City Weather · هوای شهر من

A Persian, right-to-left weather app developed as a midterm project for the Internet Engineering course at Amirkabir University of Technology. Search for a city to see its current weather and seven-day forecast. [Open the live app](https://hessam-hosseinian.github.io/city-weather-hessam/)

## Using the app

1. Enter a city name in Persian or English, then press **Enter** or select **جستجو**. A single match opens directly. For multiple matches, choose from up to five results using the region and country to tell them apart.
2. The current weather card shows the temperature, feels-like temperature, relative humidity and wind speed in km/h. Each forecast card shows the condition, high, low and maximum probability of precipitation for that day. **امروز** marks the current date in the selected city’s time zone, including when midnight passes while the page is open.
3. Use the **°C / °F** switch beside the current temperature to convert all temperature readings. The numbers roll to the new unit and the seven cards animate in date order. The conversion happens in the browser and the unit choice persists after reload.
4. Select one of the five recent-city shortcuts to reopen its weather. This also works when the geocoding service is unavailable and the browser already has a forecast for the city.

The CSS sky follows the selected city’s WMO weather code and day/night flag. Clear nights show a crescent moon and stars. Clouds, fog, drizzle, rain, snow, showers and thunderstorms each have their own treatment. The forecast forms one row at viewport widths of 600 px and above and stacks on narrower screens. Search, city selection and the unit switch support keyboard input. The weather and unit-change animations respect the system’s reduced-motion preference.

## Running locally

From the repository root, start a static server with Python 3. The app runs directly in the browser using HTML, CSS and vanilla JavaScript. Live mode needs internet access and uses the public Open-Meteo endpoints without an API key.

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local app](http://127.0.0.1:8000/) and search for a city such as تبریز. Stop the server with Ctrl+C.

### Trying the bundled forecast

Set `USE_MOCK_DATA` to `true` at the top of [script.js](script.js), reload the local page and submit a nonempty search. Every query returns the same fixture cities, تبریز and تبریزک. Selecting either opens the bundled seven-day forecast with the label **دادهٔ آزمایشی**.

Mock mode keeps its own recent-city history and skips the weather cache. Set the flag back to `false` and reload to use live data or test cache behavior.

## Data and caching

The browser calls the Open-Meteo Geocoding API for city matches, then requests current and daily weather by latitude and longitude from the Forecast API with `timezone=auto`. Missing numeric measurements appear as an em dash. [Geocoding API](https://open-meteo.com/en/docs/geocoding-api) · [Forecast API](https://open-meteo.com/en/docs)

Forecasts are stored by coordinates in `localStorage`. When a city is selected, the app uses the following rules.

| Stored forecast | What the app shows |
| --- | --- |
| Less than 30 minutes old | The saved forecast and its age in minutes. |
| At least 30 minutes old | A fresh forecast if the request succeeds. If the service fails or returns an invalid forecast, the saved data appears with a stale-data warning and its age. |
| No usable entry | A fresh forecast on success, or a Persian error message if the request fails. |

The displayed cache age updates while the page is open and catches up when the tab becomes visible again. An offline revisit uses a recent-city shortcut in an already loaded page. A new city search needs the geocoding service.

## Project files

| File | Purpose |
| --- | --- |
| [index.html](index.html) | RTL page layout, search form, current measurements and forecast container |
| [style.css](style.css) | Responsive layout, day/night scenes, weather symbols and motion |
| [script.js](script.js) | API requests, WMO code mapping, rendering, cache, recent cities and unit preference |
| [data/search.json](data/search.json) | Fixed geocoding results for local development |
| [data/forecast.json](data/forecast.json) | Sample current conditions and seven daily forecasts |
| [submission.txt](submission.txt) | Public repository and GitHub Pages links for course submission |

## Manual verification

- **Search and focus.** Submit an empty search to see the validation message. Then search for a city, select a result with the keyboard and check that focus moves to the weather heading.
- **Units and motion.** Switch to °F and check the current, feels-like and daily high/low readings. Reload and reopen the city to check the saved unit. With reduced motion enabled, the readings should update immediately.
- **Responsive layout.** Compare 599 px and 600 px viewport widths. All seven cards should be reachable in both layouts.
- **Fresh cache.** In live mode, open a city, then select its recent-city shortcut. Check the cache-age label and confirm in the browser’s Network panel that reselecting the city skips the forecast request.
- **Stale fallback.** With that page open, use browser developer tools to set the `timestamp` in its `weather:<latitude>:<longitude>` storage entry to more than 30 minutes ago (Unix time in milliseconds). Switch the Network panel to offline and select the recent-city shortcut again. The saved forecast should appear with a warning. Restore networking when finished.

## Deployment and credits

GitHub Pages serves the root of `main` directly. [Public repository](https://github.com/Hessam-Hosseinian/city-weather-hessam) · [GitHub Pages](https://hessam-hosseinian.github.io/city-weather-hessam/)

Weather data is provided by Open-Meteo under CC BY 4.0. The app maps weather codes to Persian descriptions, rounds temperatures to one decimal place and can convert them to Fahrenheit. [Open-Meteo](https://open-meteo.com/) · [CC BY 4.0 licence](https://creativecommons.org/licenses/by/4.0/)

The Persian interface uses Vazirmatn. The temperature switch adapts Subaashbala’s MIT-licensed Uiverse design. The licence notice is included with the switch styles. [Vazirmatn](https://fonts.google.com/specimen/Vazirmatn) · [Original switch](https://uiverse.io/Subaashbala/quiet-ape-66) · [Switch styles and notice](style.css)

Made with ❤️ by [Hessam](https://github.com/Hessam-Hosseinian)
