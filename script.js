const USE_MOCK_DATA = false;
// Open-Meteo API endpoints.
const GEOCODING_API = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_API = "https://api.open-meteo.com/v1/forecast";

// Local mock response paths.
const MOCK_SEARCH_URL = "./data/search.json";
const MOCK_FORECAST_URL = "./data/forecast.json";

// Search form elements.
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchButton = document.getElementById("search-button");

// Application message element.
const message = document.getElementById("message");

// City search result elements.
const searchResults = document.getElementById("search-results");
const cityList = document.getElementById("city-list");
const searchResultsTitle = document.getElementById("search-results-title");

// Display an informational or error message.
function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
}

// Clear the current application message.
function clearMessage() {
  showMessage("");
}

// Fetch JSON data and handle unsuccessful HTTP responses.
async function fetchJSON(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  return await response.json();
}

// Build the geocoding API URL with search parameters.
function buildSearchURL(city) {
  const params = new URLSearchParams({
    name: city,
    count: "5",
    language: "fa",
  });

  return `${GEOCODING_API}?${params.toString()}`;
}

// Search for cities using mock data or the real API.
async function searchCities(city) {
  const url = USE_MOCK_DATA ? MOCK_SEARCH_URL : buildSearchURL(city);

  const data = await fetchJSON(url);

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid geocoding response structure.");
  }

  const { results = [] } = data;

  if (!Array.isArray(results)) {
    throw new Error("Invalid geocoding results.");
  }

  // Skip unusable entries while keeping cities with valid names and coordinates.
  const cities = results.filter(
    (result) =>
      typeof result?.name === "string" &&
      result.name.trim() !== "" &&
      Number.isFinite(result.latitude) &&
      Math.abs(result.latitude) <= 90 &&
      Number.isFinite(result.longitude) &&
      Math.abs(result.longitude) <= 180,
  );

  if (results.length > 0 && cities.length === 0) {
    throw new Error("Geocoding results contain no usable cities.");
  }

  return cities;
}

searchForm.addEventListener("submit", handleSearchSubmit);

// Currently selected city.
let selectedCity = null;
let displayedWeather = null;
let displayedCityDate;
let weatherClockTimer;

// Clear the displayed weather and its associated state.
function clearDisplayedWeather() {
  selectedCity = null;
  displayedWeather = null;
  displayedCityDate = undefined;
  clearTimeout(weatherClockTimer);
  weatherCard.hidden = true;
  forecastSection.hidden = true;
  weatherScene.className = "weather-scene";
  cacheStatus.textContent = "";
  cacheStatus.classList.remove("stale");
}

// Move focus to new content when it has not moved to another control.
function focusSearchOutcome(heading) {
  if (
    document.activeElement === document.body ||
    document.activeElement === cityInput
  ) {
    heading.focus();
  }
}

// Fetch and display weather information for the selected city.
async function selectCity(city) {
  clearDisplayedWeather();
  selectedCity = city;
  searchResults.hidden = true;
  cityList.replaceChildren();

  clearMessage();
  setSearchLoading(true);

  showMessage("در حال دریافت اطلاعات هواشناسی...");

  try {
    const result = await getWeatherWithCache(city);

    renderCurrentWeather(city, result.data);
    displayedWeather = result;
    refreshWeatherClock();
    addRecentCity(city);
    renderRecentCities();

    clearMessage();
    focusSearchOutcome(cityName);
  } catch (error) {
    clearDisplayedWeather();

    showMessage("خطا در دریافت اطلاعات هواشناسی.", true);

    console.error(error);
  } finally {
    setSearchLoading(false);
  }
}

// Create a selectable city result element.
function createCityItem(city) {
  const item = document.createElement("li");

  const button = document.createElement("button");
  button.type = "button";
  button.className = "city-item";

  const name = document.createElement("strong");
  name.textContent = city.name;

  const location = document.createElement("span");
  location.textContent = [city.admin1, city.country].filter(Boolean).join("، ");

  button.append(name, location);

  button.addEventListener("click", () => selectCity(city));

  item.appendChild(button);

  return item;
}

// Render city search results on the page.
function renderSearchResults(cities) {
  cityList.replaceChildren();

  for (const city of cities) {
    const item = createCityItem(city);
    cityList.appendChild(item);
  }

  searchResults.hidden = false;
  focusSearchOutcome(searchResultsTitle);
}
// Handle empty, single, and multiple city search results.
async function handleSearchResults(cities) {
  if (cities.length === 0) {
    clearDisplayedWeather();
    showMessage("شهری با این نام پیدا نشد", true);
    return;
  }

  if (cities.length === 1) {
    await selectCity(cities[0]);
    return;
  }

  renderSearchResults(cities);
}

// Handle the complete city search workflow.
async function handleSearchSubmit(event) {
  event.preventDefault();

  if (searchButton.disabled) {
    return;
  }

  clearMessage();

  searchResults.hidden = true;
  cityList.replaceChildren();

  const city = cityInput.value.trim();

  if (!city) {
    showMessage("لطفاً نام شهر را وارد کنید.", true);
    return;
  }

  setSearchLoading(true);

  try {
    const cities = await searchCities(city);
    await handleSearchResults(cities);
  } catch (error) {
    clearDisplayedWeather();
    showMessage("خطا در دریافت اطلاعات. لطفاً دوباره تلاش کنید.", true);

    console.error(error);
  } finally {
    setSearchLoading(false);
  }
}

// Current weather card elements.
const weatherCard = document.getElementById("current-weather");
const cityName = document.getElementById("city-name");
const weatherIcon = document.getElementById("weather-icon");
const currentTemperature = document.getElementById("current-temperature");
const weatherDescription = document.getElementById("weather-description");
const feelsLike = document.getElementById("feels-like");
const humidity = document.getElementById("humidity");
const windSpeed = document.getElementById("wind-speed");
const weatherScene = document.getElementById("weather-scene");

// Number of days requested and required in a forecast.
const FORECAST_DAYS = 7;

// Build the forecast API URL for the selected coordinates.
function buildForecastURL(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: latitude,
    longitude: longitude,
    current: [
      "temperature_2m",
      "apparent_temperature",
      "relative_humidity_2m",
      "wind_speed_10m",
      "weather_code",
      "is_day",
    ].join(","),
    daily: [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_probability_max",
    ].join(","),
    timezone: "auto",
    forecast_days: String(FORECAST_DAYS),
  });

  return `${FORECAST_API}?${params.toString()}`;
}

// Fetch weather data from the mock file or the real API.
async function fetchWeather(city) {
  const url = USE_MOCK_DATA
    ? MOCK_FORECAST_URL
    : buildForecastURL(city.latitude, city.longitude);

  return await fetchJSON(url);
}

// WMO weather condition groups.
const WEATHER_CODES = [
  { codes: [0], description: "صاف", scene: "clear" },
  { codes: [1, 2], description: "کمی ابری", scene: "partly-cloudy" },
  { codes: [3], description: "ابری", scene: "cloudy" },
  { codes: [45, 48], description: "مه", scene: "fog" },
  { codes: [51, 53, 55, 56, 57], description: "نم‌نم باران", scene: "drizzle" },
  { codes: [61, 63, 65, 66, 67], description: "باران", scene: "rain" },
  { codes: [71, 73, 75, 77], description: "برف", scene: "snow" },
  { codes: [80, 81, 82], description: "رگبار باران", scene: "showers" },
  { codes: [85, 86], description: "رگبار برف", scene: "snow-showers" },
  { codes: [95, 96, 99], description: "رعد و برق", scene: "thunder" },
];

// Find the shared description and visual scene for a WMO weather code.
function getWeatherCondition(code) {
  return (
    WEATHER_CODES.find((condition) => condition.codes.includes(code)) ?? {
      description: "نامشخص",
      scene: "neutral",
    }
  );
}

// Keep the converted value as text and supply the previous value for the visual roll.
function renderTemperature(element, value, previousUnit) {
  const reading = formatTemperature(value);
  if (!previousUnit || !Number.isFinite(value)) {
    element.textContent = reading;
    return;
  }
  const roll = createElement("span", "unit-roll", "");
  roll.dataset.previous = formatTemperature(value, previousUnit);
  roll.append(createElement("span", "unit-reading", reading));
  element.replaceChildren(roll);
}

// Use the same unit transition for both current readings.
function renderCurrentTemperatures(current, previousUnit) {
  renderTemperature(currentTemperature, current.temperature_2m, previousUnit);
  renderTemperature(feelsLike, current.apparent_temperature, previousUnit);
}

// Render current weather information for the selected city.
function renderCurrentWeather(city, data) {
  const current = data.current;
  const condition = getWeatherCondition(current.weather_code);

  cityName.textContent = [city.name, city.country].filter(Boolean).join("، ");

  renderCurrentTemperatures(current);

  humidity.textContent = formatMeasurement(current.relative_humidity_2m, "%");

  windSpeed.textContent = formatMeasurement(current.wind_speed_10m, " km/h");

  weatherDescription.textContent = condition.description;
  const symbol = condition.scene === "clear" && current.is_day === 0 ? "moon" : condition.scene;

  if (weatherIcon.firstElementChild?.dataset.symbol !== symbol) {
    weatherIcon.replaceChildren(createWeatherSymbol(symbol));
  }
  applyWeatherTheme(current.is_day, condition.scene);
  weatherCard.hidden = false;
}

// Select the card and background themes through CSS classes.
function applyWeatherTheme(isDay, scene) {
  const isNight = isDay === 0;
  weatherCard.classList.toggle("night", isNight);

  const sceneClasses = `weather-scene weather-scene--${scene}${isNight ? " is-night" : ""}`;

  if (weatherScene.className !== sceneClasses) {
    weatherScene.className = sceneClasses;
  }
}

// Seven-day forecast elements.
const forecastSection = document.getElementById("forecast-section");
const forecastList = document.getElementById("forecast-list");

// Forecast dates are Gregorian calendar dates in the city's time zone.
function getCityDate(data, city, now) {
  for (const zone of [data.timezone, city.timezone]) {
    if (typeof zone !== "string" || !zone) continue;

    try {
      return new Intl.DateTimeFormat("sv-SE", {
        timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
      }).format(now);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }

  // Older responses may provide only an offset, or no location time at all.
  const offset = data.utc_offset_seconds;
  if (Number.isFinite(offset) && Math.abs(offset) <= 86400) {
    return new Date(now + offset * 1000).toISOString().slice(0, 10);
  }
  return null;
}

// Convert a forecast date to its Persian weekday name.
function getWeekdayName(date) {
  return new Date(date).toLocaleDateString("fa-IR", {
    weekday: "long",
    timeZone: "UTC",
  });
}

// Convert daily forecast arrays into individual day objects.
function parseDailyForecast(daily) {
  // Read each measurement from the same index as its date.
  return daily.time.map((date, index) => {
    return {
      date: date,
      weatherCode: daily.weather_code[index],
      maxTemperature: daily.temperature_2m_max[index],
      minTemperature: daily.temperature_2m_min[index],
      precipitation: daily.precipitation_probability_max[index],
    };
  });
}

// Create an HTML element with a class and text content.
function createElement(tag, className, text) {
  const element = document.createElement(tag);

  element.className = className;
  element.textContent = text;

  return element;
}

// Assemble a decorative symbol from the same shapes used across weather views.
function createWeatherSymbol(symbol) {
  const illustration = createElement("span", `weather-symbol weather-symbol--${symbol}`, "");
  illustration.dataset.symbol = symbol;
  illustration.setAttribute("aria-hidden", "true");
  illustration.append(
    createElement("span", "weather-symbol__sky", ""),
    createElement("span", "weather-symbol__cloud", ""),
    createElement("span", "weather-symbol__marks", ""),
  );

  return illustration;
}

// Create a forecast card for a single day.
function createForecastCard(day, today, previousUnit) {
  const card = document.createElement("article");
  card.className = "forecast-card";
  const isToday = day.date === today;
  if (isToday) card.setAttribute("aria-current", "date");

  const condition = getWeatherCondition(day.weatherCode);

  const dayName = createElement(
    "h3",
    "forecast-day",
    isToday ? "امروز" : getWeekdayName(day.date),
  );

  const icon = createElement("span", "forecast-icon", "");
  icon.append(createWeatherSymbol(condition.scene));

  icon.setAttribute("role", "img");
  icon.setAttribute("aria-label", condition.description);
  icon.title = condition.description;

  const maxTemperature = createElement("span", "forecast-max", "");
  renderTemperature(maxTemperature, day.maxTemperature, previousUnit);
  maxTemperature.prepend(createElement("span", "visually-hidden", "بیشترین دما: "));

  const minTemperature = createElement("span", "forecast-min", "");
  renderTemperature(minTemperature, day.minTemperature, previousUnit);
  minTemperature.prepend(createElement("span", "visually-hidden", "کمترین دما: "));

  const rain = createElement(
    "span",
    "forecast-rain",
    "بارش: ",
  );
  const rainValue = createElement(
    "bdi",
    "forecast-rain-value",
    formatMeasurement(day.precipitation, "%"),
  );
  rainValue.dir = "ltr";
  rain.append(rainValue);

  if (Number.isFinite(day.precipitation) && day.precipitation >= 0 && day.precipitation <= 100) {
    const rainMeter = document.createElement("meter");
    rainMeter.className = "forecast-rain-meter";
    rainMeter.max = 100;
    rainMeter.value = day.precipitation;
    rainMeter.setAttribute("aria-hidden", "true");
    rain.append(rainMeter);
  }

  card.append(dayName, icon, maxTemperature, minTemperature, rain);

  return card;
}

// Render all seven daily forecast cards.
function renderForecast(data, today, previousUnit) {
  const days = parseDailyForecast(data.daily);

  forecastList.replaceChildren();

  // Append each day in chronological order.
  for (const [index, day] of days.entries()) {
    const card = createForecastCard(day, today, previousUnit);
    if (previousUnit) {
      card.classList.add("forecast-card--unit-change");
      card.style.setProperty("--day-index", index);
    }
    forecastList.appendChild(card);
  }

  forecastSection.hidden = false;
}

// Weather cache validity duration in milliseconds.
const CACHE_DURATION = 30 * 60 * 1000;

// Prefix used for weather cache keys.
const CACHE_PREFIX = "weather:";

// Generate a unique weather cache key from city coordinates.
function getCacheKey(city) {
  return `${CACHE_PREFIX}${city.latitude}:${city.longitude}`;
}

// Check the forecast structure without requiring every measurement to be available.
function isForecastDataValid(data) {
  const current = data?.current;
  const daily = data?.daily;

  if (!current || typeof current !== "object" || Array.isArray(current)) {
    return false;
  }

  const dates = daily?.time;

  if (!Array.isArray(dates) || dates.length !== FORECAST_DAYS) {
    return false;
  }

  // Require real calendar dates in ascending order for the forecast labels.
  const hasValidDates = dates.every((date, index) => {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return false;
    }

    const parsedDate = new Date(date);

    return (
      Number.isFinite(parsedDate.getTime()) &&
      parsedDate.toISOString().slice(0, 10) === date &&
      (index === 0 || date > dates[index - 1])
    );
  });

  // Require one entry per day in every measurement array.
  const dailyMeasurements = [
    daily.weather_code,
    daily.temperature_2m_max,
    daily.temperature_2m_min,
    daily.precipitation_probability_max,
  ];

  return (
    hasValidDates &&
    dailyMeasurements.every(
      (values) => Array.isArray(values) && values.length === FORECAST_DAYS,
    )
  );
}

// Store weather data along with its retrieval timestamp.
function saveWeatherCache(city, data) {
  if (USE_MOCK_DATA) {
    return;
  }

  const cacheEntry = {
    timestamp: Date.now(),
    data: data,
  };

  try {
    localStorage.setItem(getCacheKey(city), JSON.stringify(cacheEntry));
  } catch (error) {
    console.warn("Unable to save weather cache.", error);
  }
}

// Retrieve a stored weather response from localStorage.
function getWeatherCache(city) {
  if (USE_MOCK_DATA) {
    return null;
  }

  try {
    const stored = localStorage.getItem(getCacheKey(city));

    if (!stored) {
      return null;
    }

    const entry = JSON.parse(stored);

    if (!Number.isFinite(entry?.timestamp) || !isForecastDataValid(entry.data)) {
      return null;
    }

    return entry;
  } catch (error) {
    console.warn("Unable to read weather cache.", error);

    return null;
  }
}

// Check whether a cache entry is still valid.
function isCacheValid(entry) {
  if (!entry) {
    return false;
  }

  const age = Date.now() - entry.timestamp;

  return age >= 0 && age < CACHE_DURATION;
}

// Cache status element.
const cacheStatus = document.getElementById("cache-status");

// Display the weather source when it is cached, stale, or simulated.
function renderCacheStatus(result, now) {
  let text = "";
  if (result.source === "cache" || result.source === "stale") {
    const age = Math.max(0, Math.floor((now - result.timestamp) / 60000));
    text = result.source === "stale"
      ? `⚠️ داده قدیمی، دریافت‌شده ${age} دقیقه پیش؛ سرویس هواشناسی در دسترس نیست.`
      : `داده از حافظه موقت، دریافت‌شده ${age} دقیقه پیش`;
  } else if (result.source === "mock") {
    text = "دادهٔ آزمایشی";
  }

  if (cacheStatus.textContent !== text) cacheStatus.textContent = text;
  cacheStatus.classList.toggle("stale", result.source === "stale");
}

// Refresh at the next clock minute or cache-age boundary, whichever comes first.
function refreshWeatherClock() {
  clearTimeout(weatherClockTimer);
  if (!displayedWeather) return;

  const now = Date.now();
  const today = getCityDate(displayedWeather.data, selectedCity, now);
  if (displayedCityDate !== today) {
    renderForecast(displayedWeather.data, today);
    displayedCityDate = today;
  }
  renderCacheStatus(displayedWeather, now);

  if (document.hidden) return;
  let delay = 60000 - now % 60000;
  if (Number.isFinite(displayedWeather.timestamp)) {
    const age = Math.max(0, now - displayedWeather.timestamp);
    delay = Math.min(delay, 60000 - age % 60000);
  }
  weatherClockTimer = setTimeout(refreshWeatherClock, delay);
}

document.addEventListener("visibilitychange", refreshWeatherClock);

// Retrieve weather data with a stale cache fallback.
async function getWeatherWithCache(city) {
  const cached = getWeatherCache(city);

  if (isCacheValid(cached)) {
    return {
      data: cached.data,
      timestamp: cached.timestamp,
      source: "cache",
    };
  }

  try {
    const data = await fetchWeather(city);

    if (!isForecastDataValid(data)) {
      throw new Error("Invalid forecast response structure.");
    }

    saveWeatherCache(city, data);

    return {
      data: data,
      source: USE_MOCK_DATA ? "mock" : "network",
    };
  } catch (error) {
    if (cached && cached.timestamp <= Date.now()) {
      return {
        data: cached.data,
        timestamp: cached.timestamp,
        source: "stale",
      };
    }

    throw error;
  }
}

// Temperature unit preference configuration.
const TEMPERATURE_UNIT_KEY = "temperature-unit";
const DEFAULT_TEMPERATURE_UNIT = "C";

// Restore the user's saved temperature unit preference.
function loadTemperatureUnit() {
  try {
    const unit = localStorage.getItem(TEMPERATURE_UNIT_KEY);

    if (unit === "C" || unit === "F") {
      return unit;
    }
  } catch (error) {
    console.warn("Unable to load temperature unit.", error);
  }

  return DEFAULT_TEMPERATURE_UNIT;
}

// Currently selected temperature unit.
let temperatureUnit = loadTemperatureUnit();

// Convert a Celsius temperature to Fahrenheit.
function celsiusToFahrenheit(value) {
  return (value * 9) / 5 + 32;
}

// Format a Celsius value using the selected temperature unit.
function formatTemperature(value, unit = temperatureUnit) {
  if (!Number.isFinite(value)) {
    return "—";
  }

  const temperature =
    unit === "F" ? celsiusToFahrenheit(value) : value;

  return `${temperature.toFixed(1)}°${unit}`;
}

// Persist the user's selected temperature unit.
function saveTemperatureUnit() {
  try {
    localStorage.setItem(TEMPERATURE_UNIT_KEY, temperatureUnit);
  } catch (error) {
    console.warn("Unable to save temperature unit.", error);
  }
}

// Temperature unit toggle element.
const unitToggle = document.getElementById("unit-toggle");

// Expose the selected temperature unit through the switch state.
function updateUnitToggle() {
  unitToggle.setAttribute("aria-checked", String(temperatureUnit === "F"));
}

updateUnitToggle();

// Switch temperature units and re-render existing weather data.
function toggleTemperatureUnit() {
  const previousUnit = temperatureUnit;
  temperatureUnit = temperatureUnit === "C" ? "F" : "C";

  saveTemperatureUnit();
  updateUnitToggle();

  if (displayedWeather) {
    renderCurrentTemperatures(displayedWeather.data.current, previousUnit);
    renderForecast(displayedWeather.data, displayedCityDate, previousUnit);
  }
}

// Handle temperature unit toggle clicks.
unitToggle.addEventListener("click", toggleTemperatureUnit);

// Recent cities history configuration.
const RECENT_CITIES_KEY = USE_MOCK_DATA
  ? "recent-cities-mock"
  : "recent-cities";

const MAX_RECENT_CITIES = 5;

// Recent cities container.
const recentCitiesContainer = document.getElementById("recent-cities");

// Restore recently viewed cities from localStorage.
function loadRecentCities() {
  try {
    const stored = localStorage.getItem(RECENT_CITIES_KEY);

    if (!stored) {
      return [];
    }

    const cities = JSON.parse(stored);

    if (!Array.isArray(cities)) {
      return [];
    }

    return cities
      .filter(
        (city) =>
          city &&
          typeof city.name === "string" &&
          Number.isFinite(city.latitude) &&
          Number.isFinite(city.longitude),
      )
      .slice(0, MAX_RECENT_CITIES);
  } catch (error) {
    console.warn("Unable to load recent cities.", error);
    return [];
  }
}

// Recently viewed cities.
let recentCities = loadRecentCities();

// Persist recently viewed cities in localStorage.
function saveRecentCities() {
  try {
    localStorage.setItem(RECENT_CITIES_KEY, JSON.stringify(recentCities));
  } catch (error) {
    console.warn("Unable to save recent cities.", error);
  }
}

// Add a city to the beginning of the recent cities history.
function addRecentCity(city) {
  recentCities = recentCities.filter(
    (item) => getCacheKey(item) !== getCacheKey(city),
  );

  recentCities.unshift(city);

  recentCities = recentCities.slice(0, MAX_RECENT_CITIES);

  saveRecentCities();
}

// Create a shortcut button for a recently viewed city.
function createRecentCityButton(city) {
  const button = createElement("button", "recent-city", city.name);

  button.type = "button";

  const location = [city.name, city.admin1, city.country].filter(Boolean).join("، ");
  button.title = location;
  button.setAttribute("aria-label", location);

  button.disabled = searchButton.disabled;

  // Ignore shortcuts while a weather request is in progress.
  button.addEventListener("click", async () => {
    if (searchButton.disabled) {
      return;
    }

    await selectCity(city);
  });

  return button;
}

// Render recently viewed city shortcuts.
function renderRecentCities() {
  recentCitiesContainer.replaceChildren();

  for (const city of recentCities) {
    const button = createRecentCityButton(city);

    recentCitiesContainer.appendChild(button);
  }
}

// Update interactive controls during API requests.
function setSearchLoading(isLoading) {
  searchButton.disabled = isLoading;

  searchButton.textContent = isLoading ? "در حال جستجو..." : "جستجو";

  const recentButtons = recentCitiesContainer.querySelectorAll(".recent-city");

  for (const button of recentButtons) {
    button.disabled = isLoading;
  }
}

// Display saved recent cities on page initialization.
renderRecentCities();

// Format a weather measurement or display a placeholder.
function formatMeasurement(value, unit) {
  return Number.isFinite(value) ? `${value}${unit}` : "—";
}

// Match the user's motion preference for the pointer spotlight.
const pointerSpotlightMedia = matchMedia("(prefers-reduced-motion: no-preference)");

// Follow the mouse at most once per frame without changing the layout.
function enablePointerSpotlight(panel) {
  let frameId;

  // Move the highlight to the latest pointer position relative to the panel.
  function moveSpotlight(event) {
    if (event.pointerType !== "mouse" || !pointerSpotlightMedia.matches) {
      return;
    }

    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(() => {
      const bounds = panel.getBoundingClientRect();

      if (!bounds.width || !bounds.height) {
        return;
      }

      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      panel.style.setProperty("--spotlight-x", `${x}px`);
      panel.style.setProperty("--spotlight-y", `${y}px`);
      panel.style.setProperty("--spotlight-drift-x", `${(x / bounds.width - 0.5) * 12}px`);
      panel.style.setProperty("--spotlight-drift-y", `${(y / bounds.height - 0.5) * 12}px`);
      panel.setAttribute("data-spotlight", "");
    });
  }

  // Fade the highlight when the pointer leaves or its interaction is cancelled.
  function hideSpotlight() {
    cancelAnimationFrame(frameId);
    panel.removeAttribute("data-spotlight");
  }

  panel.addEventListener("pointerenter", moveSpotlight);
  panel.addEventListener("pointermove", moveSpotlight);
  panel.addEventListener("pointerleave", hideSpotlight);
  panel.addEventListener("pointercancel", hideSpotlight);
  pointerSpotlightMedia.addEventListener("change", hideSpotlight);
}

// Add the effect to the opening panel and the current weather card.
for (const panel of document.querySelectorAll(".welcome, #current-weather")) {
  enablePointerSpotlight(panel);
}
