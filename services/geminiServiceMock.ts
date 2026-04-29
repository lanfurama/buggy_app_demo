// Mock Gemini service — used when VITE_GEMINI_API_KEY is empty
// Returns canned responses to demo the chatbot flow without an API key

const MOCK_REPLIES_EN = [
  "Hello! I'm a demo concierge. The real AI is not configured — set VITE_GEMINI_API_KEY in your .env to enable it.",
  "I can help you with buggy bookings, dining, spa, pool, and event info — but right now I'm in demo mode with canned replies.",
  "Try asking the real AI by adding your Gemini API key.",
];

const MOCK_REPLIES_VI = [
  "Xin chào! Đây là chatbot demo. Để dùng AI thật, hãy đặt VITE_GEMINI_API_KEY trong file .env.",
  "Tôi có thể hỗ trợ đặt buggy, ăn uống, spa, hồ bơi và sự kiện — nhưng đang ở chế độ demo với câu trả lời cố định.",
  "Thêm Gemini API key để trải nghiệm AI đầy đủ.",
];

let counter = 0;

export async function mockChatReply(_message: string, language: string = 'en'): Promise<string> {
  await new Promise(r => setTimeout(r, 400)); // simulate network delay
  const pool = language === 'vi' ? MOCK_REPLIES_VI : MOCK_REPLIES_EN;
  const reply = pool[counter % pool.length];
  counter++;
  return reply;
}

export function isGeminiConfigured(): boolean {
  const key = (import.meta as any).env?.VITE_GEMINI_API_KEY;
  return typeof key === 'string' && key.length > 0;
}
