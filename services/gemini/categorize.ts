import { Schema, Type } from "@google/genai";
import { ai } from "./client.js";
import logger from "../../utils/logger.js";

export const categorizeMessage = async (text: string): Promise<string> => {
  if (!ai) return "CONCIERGE";

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      category: {
        type: Type.STRING,
        enum: ["DINING", "BUGGY", "SPA", "POOL", "BUTLER", "HOUSEKEEPING", "GENERAL"],
        description: "The service category that best fits the user's message.",
      },
    },
    required: ["category"],
  };

  const safeText = text.replace(/"/g, '\\"').slice(0, 500);
  const prompt = `Categorize this guest request for a resort concierge into exactly one category:
  - DINING: Food, restaurants, breakfast, dinner, room service, menu.
  - BUGGY: Transportation, ride, electric car, pickup, drop-off.
  - SPA: Massage, treatments, wellness, relaxation.
  - POOL: Swimming pool, towels, beach.
  - BUTLER: Special assistance, packing, ice, personal requests.
  - HOUSEKEEPING: Cleaning, towels, amenities, laundry.
  - GENERAL: Greetings, general info about resort, weather, check-out time.

  Text: "${safeText}"`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: prompt,
      config: { responseMimeType: "application/json", responseSchema: schema },
    });

    const result = JSON.parse(response.text || "{}");
    return result.category || "GENERAL";
  } catch (e) {
    logger.error("Categorization Error", { error: e });
    return "GENERAL";
  }
};
