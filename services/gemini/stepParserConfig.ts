import { Schema, Type } from "@google/genai";
import { Location } from "../../types.js";

export type StepType = "pickup" | "destination" | "guestCount" | "notes";

export function getStepConfig(
  step: StepType,
  transcript: string,
  locations: Location[],
  context?: { pickup?: string; destination?: string }
): { schema: Schema; prompt: string } {
  switch (step) {
    case "pickup":
    case "destination": {
      const schema: Schema = {
        type: Type.OBJECT,
        properties: {
          locationName: { type: Type.STRING, description: "The location name or code mentioned by user" },
          confidence: { type: Type.STRING, enum: ["high", "medium", "low"], description: "How confident is the detection" },
        },
        required: ["locationName"],
      };
      const locationList = locations.map((l) => `- ${l.name}${l.id ? ` (Code: ${l.id})` : ""}`).join("\n");
      const prompt = `User is specifying a ${step === "pickup" ? "pickup location" : "destination"}.
Available locations:\n${locationList}
Common codes: ACC = Asian Civic Center, ICP = International Convention Palace, Lobby/Lễ tân = Main Lobby, Hồ bơi/Pool = Lagoon Pool
Phonetic corrections: "a xê xê"/"A C C" → ACC, "ai si pi"/"I C P" → ICP, "hô bơi" → Lagoon Pool, "lể tân"/"sảnh" → Main Lobby
User said: "${transcript}"
Extract the location name or code. If user mentions a room number (like D1, B11, 101), that IS a valid location.`;
      return { schema, prompt };
    }
    case "guestCount": {
      const schema: Schema = {
        type: Type.OBJECT,
        properties: { count: { type: Type.NUMBER, description: "Number of guests/passengers" } },
        required: ["count"],
      };
      const prompt = `Extract the number of guests from this Vietnamese voice input.
Phonetic number corrections: "năm"/"nằm"/"em"/"lăm" → 5, "một" → 1, "hai" → 2, "ba" → 3, "bốn" → 4, "sáu" → 6, "bảy" → 7
User said: "${transcript}"
Return the guest count as a number (1-7). Default to 1 if unclear.`;
      return { schema, prompt };
    }
    case "notes":
    default: {
      const schema: Schema = {
        type: Type.OBJECT,
        properties: {
          notes: { type: Type.STRING, description: "Special notes or requests" },
          hasNotes: { type: Type.BOOLEAN, description: "Whether user provided any notes" },
        },
        required: ["hasNotes"],
      };
      const prompt = `User is providing optional notes for a ride request.
Common notes: "có hành lý"/"luggage" → has luggage, "có trẻ em"/"children" → has children, "cần gấp"/"urgent" → urgent, "không"/"no" → no notes
User said: "${transcript}"
Extract any special requests. If user says "không" or similar, return hasNotes: false.`;
      return { schema, prompt };
    }
  }
}
