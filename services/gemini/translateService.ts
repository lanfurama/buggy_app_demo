import { ai } from "./client.js";
import logger from "../../utils/logger.js";
import { ContentTranslation } from "../../types.js";

export const translateText = async (
  text: string,
  targetLanguage: string,
): Promise<string> => {
  if (!text || !targetLanguage || targetLanguage === "Original") return text;

  if (!ai) {
    logger.error("Gemini AI is not initialized. Returning original text.");
    return text;
  }

  try {
    const safeText = text.replace(/"/g, '\\"');
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: `Translate the following text into ${targetLanguage}.
            Preserve the original tone(polite, service - oriented).
            Only output the translated text, no explanations.

    Text: "${safeText}"`,
    });
    return response.text?.trim() || text;
  } catch (e) {
    logger.error("Translation Error", { error: e });
    return text;
  }
};

export const generateTranslations = async (
  content: Record<string, string>,
): Promise<ContentTranslation> => {
  if (!ai) {
    logger.error("Gemini AI is not initialized. Returning empty translations.");
    return {};
  }

  try {
    const prompt = `Translate the following content fields into Vietnamese, Korean, Japanese, Chinese, and Russian.
        Return a JSON object where keys are the language names(Vietnamese, Korean, Japanese, Chinese, Russian) and values are objects containing the translated fields.

        Source Content: ${JSON.stringify(content)}
  `;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });

    return JSON.parse(response.text || "{}");
  } catch (e) {
    logger.error("Batch Translation Error", { error: e });
    return {};
  }
};
