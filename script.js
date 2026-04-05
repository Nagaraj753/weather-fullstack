document.addEventListener('DOMContentLoaded', () => {
    // API Configuration
    const API_KEY = 'd9cd668bf1355897dcc9a432bc5a1e1d';
    const API_BASE_URL = 'http://api.weatherstack.com/current';

    // DOM Elements - Auth
    const loginSection = document.getElementById('login-section');
    const appSection = document.getElementById('app-section');
    const loginForm = document.getElementById('login-form');
    const logoutBtn = document.getElementById('logout-btn');

    // DOM Elements - App
    const searchBtn = document.getElementById('search-btn');
    const cityInput = document.getElementById('city-input');
    const weatherContent = document.getElementById('weather-content');
    const loadingIndicator = document.getElementById('loading-indicator');
    const errorMessage = document.getElementById('error-message');
    const errorText = document.getElementById('error-text');
    const currentTimeEl = document.getElementById('current-time');

    // Weather Data Elements
    const elements = {
        city: document.getElementById('city-name'),
        state: document.getElementById('state-name'),
        country: document.getElementById('country-name'),
        temperature: document.getElementById('temperature'),
        description: document.getElementById('weather-description'),
        icon: document.getElementById('weather-icon'),
        humidity: document.getElementById('humidity'),
        windSpeed: document.getElementById('wind-speed'),
        mapLink: document.getElementById('map-link'),
        mapIframeLink: document.getElementById('map-iframe-link'),
        mapContainer: document.getElementById('map-container'),
        mapIframe: document.getElementById('map-iframe')
    };

    /**
     * Auth Logic
     */
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        // Simple simulation: Any username/password works for this frontend demo
        loginSection.classList.add('hidden');
        appSection.classList.remove('hidden');

        // Start live clock and apply theme
        startClock();
        applyTimeTheme();

        // Load default city
        fetchWeather('London');
    });

    /**
     * Theme Logic based on current time
     */
    function applyTimeTheme() {
        const hour = new Date().getHours();
        let theme = 'night';

        if (hour >= 5 && hour < 11) theme = 'morning';
        else if (hour >= 11 && hour < 17) theme = 'afternoon';
        else if (hour >= 17 && hour < 20) theme = 'evening';
        else theme = 'night';

        document.body.setAttribute('data-theme', theme);
        console.log(`System: Dynamic theme applied - ${theme.toUpperCase()}`);
    }

    logoutBtn.addEventListener('click', () => {
        appSection.classList.add('hidden');
        loginSection.classList.remove('hidden');
        clearInterval(clockInterval);
    });

    /**
     * Live Clock Logic
     */
    let clockInterval;
    function startClock() {
        function updateTime() {
            const now = new Date();
            const timeString = now.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
            });
            currentTimeEl.textContent = timeString;
        }
        updateTime();
        clockInterval = setInterval(updateTime, 1000);
    }

    /**
     * Fetch weather data from Weatherstack API
     * @param {string} city - The city name to search for
     */
    async function fetchWeather(city) {
        if (!city.trim()) return;

        showLoading();

        try {
            const url = `${API_BASE_URL}?access_key=${API_KEY}&query=${encodeURIComponent(city)}`;
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error('Network response was not ok');
            }

            const data = await response.json();

            if (data.success === false) {
                throw new Error(data.error.info || 'Location not found. Please try again.');
            }

            updateUI(data);

        } catch (error) {
            console.error('Fetch error:', error);
            showError(error.message || 'Failed to fetch weather data. Check your connection.');
        }
    }

    /**
     * Update the UI with fetched weather data
     * @param {Object} data - The API response data
     */
    function updateUI(data) {
        const { current, location } = data;

        // Update Text Content
        elements.city.textContent = location.name; // This is the city/district
        elements.state.textContent = location.region || 'N/A'; // State/Region
        elements.country.textContent = location.country;

        elements.temperature.textContent = current.temperature;
        elements.description.textContent = current.weather_descriptions[0];
        elements.humidity.textContent = `${current.humidity}%`;
        elements.windSpeed.textContent = `${current.wind_speed} km/h`;

        // Update Map Link and Embedded Map
        const searchQuery = encodeURIComponent(`${location.name}, ${location.region}, ${location.country}`);
        const mapUrl = `https://www.google.com/maps/search/?api=1&query=${searchQuery}`;
        elements.mapLink.href = mapUrl;
        elements.mapIframeLink.href = mapUrl;

        // Update Iframe Source for 4x5 map
        const embedUrl = `https://www.google.com/maps?q=${searchQuery}&output=embed&z=12`;
        elements.mapIframe.src = embedUrl;
        elements.mapContainer.classList.remove('hidden');

        // Update Icon
        if (current.weather_icons && current.weather_icons.length > 0) {
            elements.icon.src = current.weather_icons[0];
            elements.icon.alt = current.weather_descriptions[0];
        }

        showContent();
    }

    // UI Helper Functions
    function showLoading() {
        loadingIndicator.classList.remove('hidden');
        weatherContent.classList.add('hidden');
        errorMessage.classList.add('hidden');
    }

    function showContent() {
        loadingIndicator.classList.add('hidden');
        weatherContent.classList.remove('hidden');
        errorMessage.classList.add('hidden');
    }

    function showError(message) {
        loadingIndicator.classList.add('hidden');
        weatherContent.classList.add('hidden');
        errorMessage.classList.remove('hidden');
        errorText.textContent = message;
    }

    // Event Listeners
    searchBtn.addEventListener('click', () => {
        fetchWeather(cityInput.value);
        suggestionsList.classList.add('hidden');
    });

    cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            fetchWeather(cityInput.value);
            suggestionsList.classList.add('hidden');
        }
    });

    /**
     * Autocomplete Suggestion Logic
     */
    const suggestionsList = document.getElementById('suggestions-list');
    let debounceTimer;

    cityInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        const query = cityInput.value.trim();

        if (query.length < 3) {
            suggestionsList.classList.add('hidden');
            return;
        }

        debounceTimer = setTimeout(() => {
            getSuggestions(query);
        }, 400);
    });

    /**
     * Fetch suggestions from a free geocoding API
     */
    async function getSuggestions(query) {
        try {
            const response = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5`);
            const data = await response.json();

            if (data.features && data.features.length > 0) {
                renderSuggestions(data.features);
            } else {
                suggestionsList.classList.add('hidden');
            }
        } catch (error) {
            console.error('Autocomplete error:', error);
        }
    }

    /**
     * Render suggestions in the dropdown
     */
    function renderSuggestions(features) {
        suggestionsList.innerHTML = '';

        features.forEach(feature => {
            const prop = feature.properties;
            const item = document.createElement('div');
            item.className = 'suggestion-item';

            // Format: District/City, State, Country
            const mainName = prop.name || prop.city || '';
            const district = prop.district || prop.city || '';
            const state = prop.state || '';
            const country = prop.country || '';

            const subName = [district, state, country].filter(x => x && x !== mainName).join(', ');

            item.innerHTML = `
                <span class="main-name">${mainName}</span>
                <span class="sub-name">${subName}</span>
            `;

            item.addEventListener('click', () => {
                cityInput.value = `${mainName}, ${country}`;
                suggestionsList.classList.add('hidden');
                fetchWeather(cityInput.value);
            });

            suggestionsList.appendChild(item);
        });

        suggestionsList.classList.remove('hidden');
    }

    // Close suggestions when clicking outside
    document.addEventListener('click', (e) => {
        if (e.target !== cityInput && e.target !== suggestionsList) {
            suggestionsList.classList.add('hidden');
        }
    });
});
