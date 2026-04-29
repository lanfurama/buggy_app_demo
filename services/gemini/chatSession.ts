import { ai, apiKey } from "./client.js";
import logger from "../../utils/logger.js";
import { getKnowledgeBase, getEvents, getPromotions } from "../dataService.js";

/** Ensures the Gemini client is configured. Throws a descriptive error if not. */
const requireAiClient = () => {
  if (!apiKey || !ai) {
    throw new Error(
      "Gemini API key is not configured. Please set VITE_GEMINI_API_KEY in your environment variables.",
    );
  }
  return ai;
};

/**
 * Re-throws Gemini SDK errors with a human-readable, classifiable message.
 * Consumers (e.g. ConciergeChat) pattern-match on these messages to derive UI status.
 */
const rethrowClassified = (error: any, context: string): never => {
  logger.error(context, { error });

  if (error?.message?.includes("quota") || error?.status === 429) {
    throw new Error("API quota exceeded. Please try again later.");
  }
  if (error?.message?.includes("API key") || error?.status === 401 || error?.status === 403) {
    throw new Error("Invalid or missing Gemini API key. Please check your configuration.");
  }
  throw error;
};

/**
 * Lightweight probe to verify Gemini API is reachable and quota is available.
 * Sends a minimal request so we can detect 429/auth errors early.
 */
export const checkAiHealth = async (): Promise<void> => {
  const client = requireAiClient();

  try {
    await client.models.generateContent({
      model: "gemini-2.0-flash",
      contents: "Hi",
      config: { maxOutputTokens: 1 },
    });
  } catch (error: any) {
    rethrowClassified(error, "AI health check failed");
  }
};

export const createChatSession = async () => {
  const client = requireAiClient();

  try {
    const [knowledgeItems, eventsList, promosList] = await Promise.all([
      getKnowledgeBase(),
      getEvents(),
      getPromotions(),
    ]);

    const knowledge = knowledgeItems
      .map((k) => `Q: ${k.question} A: ${k.answer} `)
      .join("\n");
    const events = eventsList
      .map((e) => `Event: ${e.title} at ${e.time} on ${e.date} (${e.location})`)
      .join("\n");
    const promos = promosList
      .map((p) => `Promo: ${p.title} - ${p.description} (${p.discount})`)
      .join("\n");

    return await client.chats.create({
      model: "gemini-2.0-flash",
      config: {
        systemInstruction: `You are the virtual concierge for Furama Resort & Villas Da Nang.
        Your tone is polite, luxurious, and helpful.
        Assist guests with booking buggies, finding restaurants, and general information.

        Here is the current Resort Knowledge Base(Answer these exactly):
        ${knowledge}

        Current Resort Events:
        ${events}

        Active Promotions:
        ${promos}

        The resort is located in Da Nang, Vietnam.
        Keep answers concise and suitable for a mobile screen.`,
        tools: [{ googleMaps: {} }],
      },
    });
  } catch (error: any) {
    rethrowClassified(error, "Error creating chat session");
  }
};
