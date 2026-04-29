import { ai } from "./client.js";
import logger from "../../utils/logger.js";
import { Location } from "../../types.js";
import { getStepConfig, StepType } from "./stepParserConfig.js";

export const parseStepResponse = async (
  transcript: string,
  step: StepType,
  locations: Location[],
  context?: { pickup?: string; destination?: string }
): Promise<any> => {
  const model = "gemini-2.0-flash";

  if (!ai) {
    logger.error("Gemini AI is not initialized.");
    return null;
  }

  const config = getStepConfig(step, transcript, locations, context);
  if (!config) return null;

  const { schema, prompt } = config;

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
    logger.error(`AI Parse Error (Step: ${step})`, { step, error: e });
    return null;
  }
};
