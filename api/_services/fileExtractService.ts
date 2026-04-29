import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';
import { GoogleGenAI } from '@google/genai';

const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

async function extractFromImage(buffer: Buffer, mimeType: string): Promise<string> {
  const apiKey = process.env.VITE_GEMINI_API_KEY;
  if (!apiKey) throw new Error('VITE_GEMINI_API_KEY not configured');

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: 'gemini-2.0-flash',
    contents: [{
      parts: [
        { text: 'Extract all text and information from this image. Format as structured Q&A pairs if possible.' },
        { inlineData: { mimeType, data: buffer.toString('base64') } },
      ],
    }],
  });
  return response.text ?? '';
}

export async function extractTextFromFile(buffer: Buffer, mimeType: string): Promise<string> {
  if (mimeType === 'application/pdf') {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return result.text;
    } finally {
      await parser.destroy();
    }
  }

  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  if (SUPPORTED_IMAGE_TYPES.includes(mimeType)) {
    return extractFromImage(buffer, mimeType);
  }

  throw new Error(`Unsupported file type: ${mimeType}`);
}
