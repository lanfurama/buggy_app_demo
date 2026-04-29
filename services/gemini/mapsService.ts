import { ai } from "./client.js";
import logger from "../../utils/logger.js";
import { RESORT_CENTER } from "../../constants.js";

export const queryResortInfo = async (
  query: string,
  userLocation?: { lat: number; lng: number },
) => {
  const latitude = userLocation?.lat ?? RESORT_CENTER.lat;
  const longitude = userLocation?.lng ?? RESORT_CENTER.lng;

  if (!ai) {
    logger.error("Gemini AI is not initialized. Cannot query maps.");
    return null;
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: query,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: {
          retrievalConfig: {
            latLng: { latitude, longitude },
          },
        },
      },
    });
    return response;
  } catch (error) {
    logger.error("Maps query failed", { error });
    return null;
  }
};
