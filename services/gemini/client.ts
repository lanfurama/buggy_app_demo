import { GoogleGenAI } from "@google/genai";
import logger from "../../utils/logger.js";

const apiKey =
  (import.meta as any).env?.VITE_GEMINI_API_KEY ||
  (typeof process !== "undefined" && process.env
    ? process.env.VITE_GEMINI_API_KEY
    : undefined);

if (!apiKey) {
  logger.error("VITE_GEMINI_API_KEY is not set. Please check your .env file.");
  logger.error("AI features will not work without a valid API key.");
}

export const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;
export { apiKey };
