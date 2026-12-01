# My City Weather

A Persian weather website developed as a midterm project
for the Internet Engineering course at Amirkabir
University of Technology.

## Features

- City search using Open-Meteo Geocoding API
- Current weather information
- Seven-day weather forecast
- WMO weather condition mapping
- Automatic day and night weather card themes
- Responsive and RTL layout
- 30-minute weather caching using localStorage
- Stale cache fallback on network failures
- Celsius and Fahrenheit conversion
- Recent five cities history
- Loading states and error handling
- Labelled mock data for development, with separate recent cities and no weather cache writes

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript
- Fetch API
- Local Storage
- Open-Meteo API
- Vazirmatn Font

## Project Structure

```text
.
├── index.html
├── style.css
├── script.js
├── README.md
└── data/
    ├── search.json
    └── forecast.json
```

## Running Locally

Start a local HTTP server:

```bash
python -m http.server 8000
```

Open http://localhost:8000 in your browser.

## Mock Data

To use local mock responses during development,
set `USE_MOCK_DATA` to `true` in `script.js`.

The production version uses the live API.

## Weather Data

Weather data is provided by [Open-Meteo](https://open-meteo.com/)
under the [CC BY 4.0 licence](https://creativecommons.org/licenses/by/4.0/).
The app rounds temperatures for display and can convert them from Celsius to Fahrenheit.

## Verification

- Search in Persian or English, select a city, and check that seven days appear.
- At 599px the forecast should form seven rows. At 600px it should fit in one row.
- Repeat a city selection within 30 minutes to check the cache message.
- Change the temperature unit and reload to check that the choice persists.
- Use Tab and Enter to search and select results. Check the focus indicator
  and confirm that the weather heading receives focus after a successful selection.

## Submission

- [Public repository](https://github.com/Hessam-Hosseinian/city-weather-hessam)
- [GitHub Pages](https://hessam-hosseinian.github.io/city-weather-hessam/)

The submission links are also listed in `submission.txt`.

## Author

Made with ❤️ by Hessam
