import { Router } from 'express';

export const chatbotRouter = Router();

const REPLIES_EN = [
  "Welcome to Demo Resort! How can I help you today?",
  "I can help with buggy bookings, dining reservations, spa, pool, or events.",
  "This is the demo chatbot — for real AI replies, configure Gemini API on the backend.",
  "Try asking about resort services or booking a buggy ride.",
  "Our concierge team is available 24/7 to assist you.",
];

const REPLIES_VI = [
  "Chào bạn! Tôi là chatbot của Demo Resort. Tôi có thể giúp gì cho bạn?",
  "Tôi có thể hỗ trợ đặt buggy, ăn uống, spa, hồ bơi, sự kiện.",
  "Đây là chatbot demo — để dùng AI thật, cấu hình Gemini API ở backend.",
  "Hãy hỏi về dịch vụ resort hoặc đặt buggy.",
  "Đội ngũ lễ tân luôn sẵn sàng hỗ trợ bạn 24/7.",
];

let counter = 0;

// Health check
chatbotRouter.get('/guest/health', (_req, res) => {
  res.json({ ok: true, status: 'online', mode: 'mock' });
});

// Main chat endpoint — frontend sends { message, roomNumber, language }
// Returns { answer, blocks, category } (shape expected by useChatSend)
chatbotRouter.post('/guest/chat', (req, res) => {
  const { message, language } = req.body || {};
  const pool = language === 'vi' ? REPLIES_VI : REPLIES_EN;
  const reply = pool[counter % pool.length];
  counter++;
  res.json({
    answer: reply,        // primary field used by useChatSend
    reply,               // alias
    response: reply,
    text: reply,
    blocks: [],
    category: 'GENERAL',
    echo: message,
  });
});

// Translate endpoint — used by ServiceChat and rideTranslationService
chatbotRouter.post('/guest/translate', (req, res) => {
  const { text } = req.body || {};
  // Mock: return original text unchanged (demo doesn't need real translation)
  res.json({ translated: text || '' });
});

// Fallback generic message endpoint
chatbotRouter.post('/message', (req, res) => {
  const { message, language } = req.body || {};
  const pool = language === 'vi' ? REPLIES_VI : REPLIES_EN;
  const reply = pool[counter % pool.length];
  counter++;
  res.json({ answer: reply, reply, echo: message });
});
