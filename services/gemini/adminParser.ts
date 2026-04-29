import { ai } from "./client.js";
import logger from "../../utils/logger.js";
import { getAdminSchema } from "./adminParserSchemas.js";

export const parseAdminInput = async (
  input: string,
  type:
    | "MENU_ITEM"
    | "LOCATION"
    | "RESORT_EVENT"
    | "PROMOTION"
    | "KNOWLEDGE_ITEM"
    | "ROOM_INVENTORY"
    | "RIDE_REQUEST",
  context?: string,
) => {
  const model = "gemini-2.0-flash";
  const schema = getAdminSchema(type);

  const prompt = `Extract the following information from this text: "${input}".
    ${context ? `Use this context: ${context}.` : ""}
                  For Ride Requests:
  - If pickup is not mentioned, use the room number as the pickup location.
                    - Default guestCount to 1 if not specified.
                    - Match location names exactly to the provided valid locations list.Use fuzzy matching for common variations(e.g., "pool" should match "Lagoon Pool" or "Ocean Pool", "restaurant" should match restaurant names).
                    - For locations, be smart about synonyms: "pool" = any pool location, "restaurant" = any restaurant, "villa" = villa areas, "lobby" = reception / lobby areas, "beach" = beach access points.
                  For locations, if coordinates aren't provided, estimate them based on typical Da Nang beach resort coordinates near 16.04, 108.25.
                  For events, assume current year is 2024 if not specified.
                  For Menu Items, strictly categorize as 'Dining' or 'Spa' based on context.
                  For Room Inventory, match Room Type names closely.`;

  if (!ai) {
    logger.error("Gemini AI is not initialized. Please check VITE_GEMINI_API_KEY in .env file.");
    return null;
  }

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });
    return JSON.parse(response.text || "{}");
  } catch (e) {
    logger.error("AI Parse Error", { error: e });
    return null;
  }
};
