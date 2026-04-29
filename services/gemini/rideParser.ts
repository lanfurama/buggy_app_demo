import { Schema, Type } from "@google/genai";
import { ai } from "./client.js";
import logger from "../../utils/logger.js";
import { Location } from "../../types.js";

export const parseRideRequestWithContext = async (
  input: string,
  locations: Location[],
) => {
  const model = "gemini-2.0-flash";

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      passengers: { type: Type.NUMBER, description: "Number of guests (pax). Default to 1." },
      pickup: { type: Type.STRING, description: "Pickup location code or name (e.g. ACC, 101, Lobby)." },
      dropoff: { type: Type.STRING, description: "Destination location code or name (e.g. ICP, Pool)." },
      status: { type: Type.STRING, enum: ["valid", "invalid"], description: "Whether the request seems logically complete." },
    },
    required: ["pickup", "dropoff"],
  };

  if (schema.properties) {
    schema.properties.notes = {
      type: Type.STRING,
      description: "Optional notes from the command (e.g. 'with luggage', 'urgent')",
    };
  }

  const locationGuide = locations.map((l) => {
    let desc = l.name;
    if (l.name === "Asian Civic Center") desc += " (ACC)";
    if (l.name === "International Convention Palace") desc += " (ICP)";
    return `- ${l.name}${desc !== l.name ? ` [Code: ${desc.match(/\[Code: (.*?)\]/)?.[1] || desc.match(/\((.*?)\)/)?.[1]}]` : ""}`;
  }).join("\n");

  const prompt = `HƯỚNG DẪN XỬ LÝ LỖI PHÁT ÂM (Phonetic Corrections):
- "nằm", "năm", "em", "lăm" -> Hiểu là số 5.
- "B 1 1", "B 11", "bê mười một" -> Hiểu là "B11" (Villa).
- "A C C", "a xê xê" -> Hiểu là "ACC" (Sảnh/Nhà hàng).
- "I C P", "ai si pi" -> Hiểu là "ICP" (Hội nghị).
- "D 1", "đê một" -> Hiểu là "D01" hoặc "D1".
- "P 1", "pê một", "B 1" (nếu ngữ cảnh là phòng) -> Hiểu là "P1" hoặc "B1".

Lưu ý: Hotline có thể nói nhiều cách:
Bạn là trợ lý điều phối cho ứng dụng Buggy tại Furama Resort Đà Nẵng.
Nhiệm vụ: Trích xuất thông tin từ câu lệnh điều phối viên thành JSON.

***QUAN TRỌNG: CẤU TRÚC BẮT BUỘC***
Người dùng sẽ nói theo form: "[Số khách] khách đi từ [Điểm đón] đến [Điểm đến], [Ghi chú tùy chọn]"

Ví dụ mẫu chuẩn:
- "5 khách đi từ ACC đến ICP" -> {"passengers": 5, "pickup": "ACC", "dropoff": "ICP", "status": "valid"}
- "2 người từ D1 tới Hồ Bơi, có trẻ em" -> {"passengers": 2, "pickup": "D1", "dropoff": "Lagoon Pool", "notes": "có trẻ em", "status": "valid"}
- "1 khách từ Lễ tân về Phòng 101" -> {"passengers": 1, "pickup": "Main Lobby", "dropoff": "101", "status": "valid"}

HƯỚNG DẪN XỬ LÝ:
1. 'passengers': Tìm số lượng đứng trước từ "khách", "người", "pax". Mặc định = 1.
2. 'pickup': Tìm địa điểm sau từ "từ", "ở", "tại".
3. 'dropoff': Tìm địa điểm sau từ "đến", "đi", "tới", "về", "qua".
4. 'notes': Phần thông tin còn lại sau cùng (nếu có), thường sau dấu phẩy hoặc ngắt hơi.
5. 'status': "valid" nếu có đủ pickup VÀ dropoff. Nếu thiếu 1 trong 2, trả về "invalid".

MÃ ĐỊA ĐIỂM THƯỜNG GẶP (Mapping):
- ACC -> Asian Civic Center
- ICP -> International Convention Palace
- Sảnh / Lễ tân -> Main Lobby
- Hồ bơi -> Lagoon Pool
- Biển -> Beach Access

Lệnh thực tế: "${input}"`;

  if (!ai) {
    logger.error("Gemini AI is not initialized.");
    return null;
  }

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { responseMimeType: "application/json", responseSchema: schema },
    });
    return JSON.parse(response.text || "{}");
  } catch (e) {
    logger.error("AI Parse Error (Ride Request)", { error: e });
    return null;
  }
};
