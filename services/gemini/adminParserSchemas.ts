import { Schema, Type } from "@google/genai";

export function getAdminSchema(type: string): Schema {
  if (type === "MENU_ITEM") {
    return {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        price: { type: Type.NUMBER },
        category: { type: Type.STRING, description: "Must be 'Dining' or 'Spa'" },
        description: { type: Type.STRING },
      },
      required: ["name", "price", "category"],
    };
  }

  if (type === "RESORT_EVENT") {
    return {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        date: { type: Type.STRING, description: "YYYY-MM-DD format" },
        time: { type: Type.STRING, description: "HH:mm format" },
        location: { type: Type.STRING },
        description: { type: Type.STRING },
      },
      required: ["title", "date", "location"],
    };
  }

  if (type === "PROMOTION") {
    return {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        description: { type: Type.STRING },
        discount: { type: Type.STRING, description: "e.g. '50% OFF' or '$10'" },
        validUntil: { type: Type.STRING, description: "e.g. 'Nov 30' or 'Daily 5pm'" },
      },
      required: ["title", "description"],
    };
  }

  if (type === "KNOWLEDGE_ITEM") {
    return {
      type: Type.OBJECT,
      properties: {
        question: { type: Type.STRING, description: "The topic or user question" },
        answer: { type: Type.STRING, description: "The factual answer" },
      },
      required: ["question", "answer"],
    };
  }

  if (type === "ROOM_INVENTORY") {
    return {
      type: Type.OBJECT,
      properties: {
        number: { type: Type.STRING, description: "The room number (e.g. 101)" },
        typeName: { type: Type.STRING, description: "The name of the Room Type (e.g. Ocean Suite)" },
      },
      required: ["number", "typeName"],
    };
  }

  if (type === "RIDE_REQUEST") {
    return {
      type: Type.OBJECT,
      properties: {
        roomNumber: { type: Type.STRING, description: "The guest's room number, e.g., '101' or 'Villa D03'" },
        pickup: { type: Type.STRING, description: "The pickup location name. Must match exactly one of the valid location names provided in context. If not specified, assume it's the guest's room number." },
        destination: { type: Type.STRING, description: "The destination location name. Must match exactly one of the valid location names provided in context." },
        guestName: { type: Type.STRING, description: "The name of the guest." },
        guestCount: { type: Type.NUMBER, description: "The number of guests, default to 1 if not mentioned." },
        notes: { type: Type.STRING, description: "Any special notes or requests, like 'has luggage', 'needs baby seat', 'urgent', or 'has many bags'." },
      },
      required: ["pickup", "destination"],
    };
  }

  // Default: LOCATION
  return {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING },
      lat: { type: Type.NUMBER },
      lng: { type: Type.NUMBER },
      type: { type: Type.STRING, enum: ["VILLA", "FACILITY", "RESTAURANT"] },
    },
    required: ["name", "lat", "lng"],
  };
}
