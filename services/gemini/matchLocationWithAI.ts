import { Schema, Type } from "@google/genai";
import { ai } from "./client.js";
import logger from "../../utils/logger.js";
import { Location } from "../../types.js";

export const matchLocationWithAI = async (
  userInput: string,
  candidateLocations: Location[]
): Promise<{ bestMatch: Location | null; confidence: number; reasoning: string }> => {
  const model = "gemini-2.0-flash";

  if (!ai) {
    logger.error("Gemini AI is not initialized.");
    return { bestMatch: null, confidence: 0, reasoning: "AI not available" };
  }

  const locationList = candidateLocations
    .map((l, idx) => `${idx + 1}. ${l.name}${l.id ? ` (${l.id})` : ""}`)
    .join("\n");

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      matchIndex: {
        type: Type.NUMBER,
        description: "Index of best matching location (1-based), or 0 if no match",
      },
      confidence: {
        type: Type.NUMBER,
        description: "Confidence score 0-100",
      },
      reasoning: {
        type: Type.STRING,
        description: "Why this location was chosen",
      },
    },
    required: ["matchIndex", "confidence"],
  };

  const prompt = `Match the user's input to one of these locations:\n\n${locationList}\n\nUser said: "${userInput}"\n\nConsider:\n- Exact name matches\n- Phonetic similarities (Vietnamese)\n- Code abbreviations (ACC, ICP, etc.)\n- Common synonyms (hồ bơi = pool, nhà hàng = restaurant)\n\nReturn the best match index (1-based) and confidence (0-100). Return 0 if no reasonable match.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { responseMimeType: "application/json", responseSchema: schema },
    });

    const result = JSON.parse(response.text || "{}");
    const matchIndex = result.matchIndex || 0;

    if (matchIndex > 0 && matchIndex <= candidateLocations.length) {
      return {
        bestMatch: candidateLocations[matchIndex - 1],
        confidence: result.confidence || 0,
        reasoning: result.reasoning || "AI matched",
      };
    }

    return { bestMatch: null, confidence: 0, reasoning: result.reasoning || "No match found" };
  } catch (e) {
    logger.error("AI Location Matching Error", { error: e });
    return { bestMatch: null, confidence: 0, reasoning: "Error occurred" };
  }
};
