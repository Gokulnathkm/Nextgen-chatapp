// translationService.js
const axios = require('axios');
const { translationApiKey } = require('../config/env');
const logger = require('../utils/logger');
const Message = require('../models/Message'); // To update messages with translations

// This is a placeholder for a real translation API (e.g., Google Cloud Translation, DeepL)
// You would need to sign up for a service and integrate its SDK or API.

const TRANSLATION_API_URL = 'https://translation.googleapis.com/language/translate/v2'; // Example

exports.translateText = async (text, targetLang) => {
    if (!translationApiKey) {
        logger.warn('TRANSLATION_API_KEY is not set. Translation service is disabled.');
        return null;
    }
    try {
        const response = await axios.post(TRANSLATION_API_URL, {
            q: text,
            target: targetLang,
            key: translationApiKey
        });
        return response.data.data.translations[0].translatedText;
    } catch (error) {
        logger.error(`Error translating text to ${targetLang}: ${error.message}`);
        return null;
    }
};

exports.translateMessage = async (messageId, text, targetLang) => {
    const translatedText = await exports.translateText(text, targetLang);
    if (translatedText) {
        await Message.findByIdAndUpdate(messageId, {
            $addToSet: { translations: { lang: targetLang, text: translatedText } } // Use $addToSet to prevent duplicate languages
        });
    }
    return translatedText;
};

// You might also have a function to detect language
exports.detectLanguage = async (text) => {
    if (!translationApiKey) {
        logger.warn('TRANSLATION_API_KEY is not set. Language detection service is disabled.');
        return null;
    }
    try {
        const response = await axios.post(TRANSLATION_API_URL + '/detect', {
            q: text,
            key: translationApiKey
        });
        return response.data.data.detections[0][0].language;
    } catch (error) {
        logger.error(`Error detecting language: ${error.message}`);
        return null;
    }
};

// Placeholder for an internal "weather" service that could be used by a bot
const weatherApiKey = require('../config/env').weatherApiKey;
exports.getWeather = async (city) => {
    if (!weatherApiKey) {
        logger.warn('WEATHER_API_KEY is not set. Weather service is disabled.');
        return null;
    }
    // This would be a real API call to a weather service like OpenWeatherMap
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