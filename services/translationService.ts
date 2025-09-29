// services/translationService.ts
import { GoogleGenAI } from "@google/genai";

// Per coding guidelines, the API key is sourced from process.env.API_KEY.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
const modelName = 'gemini-2.5-flash';

/**
 * Translates text from a source language to a target language using the Gemini API.
 * @param text The text to translate.
 * @param targetLang The target language code (e.g., 'es', 'fr').
 * @param sourceLang The source language code (e.g., 'en').
 * @returns An object with the translated text and a success flag.
 */
export const translateText = async (text: string, targetLang: string, sourceLang: string): Promise<{ translatedText: string, success: boolean }> => {
    if (!text || targetLang === sourceLang) {
        return { translatedText: text, success: true };
    }

    try {
        const prompt = `Translate the following text from ${sourceLang} to ${targetLang}. Do not add any extra comments, explanations, or quotes around the text. Just provide the direct translation.\n\nText to translate: "${text}"`;

        const response = await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
                temperature: 0.1, // Low temperature for more deterministic translation.
            }
        });

        // Per guidelines, access the text directly.
        // Trim any potential leading/trailing whitespace or quotes.
        const translated = response.text.trim().replace(/^"(.*)"$/, '$1');
        return { translatedText: translated, success: true };

    } catch (error) {
        console.error(`Error translating text to ${targetLang}:`, error);
        // Fallback to original text in case of translation error
        return { translatedText: text, success: false };
    }
};