// weatherService.js
const axios = require('axios');
const { weatherApiKey } = require('../config/env');
const logger = require('../utils/logger');

exports.getWeather = async (city) => {
    if (!weatherApiKey) {
        logger.warn('WEATHER_API_KEY is not set. Weather service is disabled.');
        return null;
    }
    // This is a real API call to OpenWeatherMap
    const WEATHER_API_BASE_URL = 'http://api.openweathermap.org/data/2.5/weather';
    try {
        const response = await axios.get(WEATHER_API_BASE_URL, {
            params: {
                q: city,
                appid: weatherApiKey,
                units: 'metric' // Celsius
            }
        });
        const data = response.data;
        return {
            temperature: data.main.temp,
            description: data.weather[0].description,
            humidity: data.main.humidity
        };
    } catch (error) {
        logger.error(`Error fetching weather for ${city}: ${error.message}`);
        return null;
    }
};