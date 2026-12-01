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
- Mock data support for development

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
under the CC BY 4.0 data license.

## Author

Made with ❤️ by Hessam
