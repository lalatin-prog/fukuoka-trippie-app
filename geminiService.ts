import { GoogleGenAI, Type } from "@google/genai";
import { ItineraryItem } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface WeatherResponse {
  text: string;
  sources: { title: string; uri: string }[];
  code?: number;
  maxTemp?: number;
  minTemp?: number;
  rain?: number;
}

/**
 * Fetches short-term forecast from Open-Meteo API.
 */
export const getOpenMeteoWeather = async (
  lat: number,
  lng: number,
  date: string
): Promise<WeatherResponse> => {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&start_date=${date}&end_date=${date}&timezone=auto`;
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.daily) {
      const max = data.daily.temperature_2m_max[0];
      const min = data.daily.temperature_2m_min[0];
      const code = data.daily.weather_code[0];
      const rain = data.daily.precipitation_sum[0];
      return {
        text: `${max}°C / ${min}°C`,
        maxTemp: max,
        minTemp: min,
        rain: rain,
        code: code,
        sources: [{ title: 'Open-Meteo', uri: 'https://open-meteo.com/' }]
      };
    }
    return { text: "--°C / --°C", sources: [] };
  } catch (error) {
    console.error("Open-Meteo Error:", error);
    return { text: "--°C / --°C", sources: [] };
  }
};

/**
 * Uses Google Search Grounding to fetch real-time weather (Optional fallback).
 */
export const getRealTimeWeather = async (
  destination: string,
  date: string
): Promise<WeatherResponse> => {
  const prompt = `Provide ONLY the high and low temperature in Celsius and the general weather condition for ${destination} on ${date}. Format example: "22°C / 15°C, 晴天". Provide condition in Traditional Chinese (繁體中文). Keep it extremely brief.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      }
    });

    const text = response.text || "N/A";
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
      .filter((chunk: any) => chunk.web)
      .map((chunk: any) => ({
        title: chunk.web.title,
        uri: chunk.web.uri
      }));

    return { text, sources };
  } catch (error) {
    console.error("Gemini Weather Error:", error);
    return { text: "--°C / --°C", sources: [] };
  }
};

export const generateItinerarySuggestion = async (
  destination: string,
  date: string,
  existingItems: string[]
): Promise<Partial<ItineraryItem>[]> => {
  const prompt = `
    I am planning a trip to ${destination} on ${date}.
    I already have these activities: ${existingItems.join(', ')}.
    Suggest 3 distinct, interesting activities or places to visit for this specific day.
    Provide all titles and notes in Traditional Chinese (繁體中文).
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              time: { type: Type.STRING },
              title: { type: Type.STRING },
              location: { type: Type.STRING },
              notes: { type: Type.STRING },
            },
            required: ['time', 'title', 'location', 'notes'],
          },
        },
      }
    });

    const text = response.text;
    if (!text) return [];

    try {
      const suggestions = JSON.parse(text);
      if (Array.isArray(suggestions)) {
        return suggestions;
      }
    } catch (e) {
      console.error("Failed to parse Gemini JSON", e);
    }
    return [];
  } catch (error) {
    console.error("Gemini API Error:", error);
    return [];
  }
};