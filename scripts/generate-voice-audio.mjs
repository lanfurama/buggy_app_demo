#!/usr/bin/env node

/**
 * One-time script: generate Vietnamese voice audio files for driver announcements.
 * Uses Gemini TTS API → saves as .wav files in public/audio/.
 *
 * Usage:
 *   node scripts/generate-voice-audio.mjs
 *
 * Requires VITE_GEMINI_API_KEY in .env
 */

import { GoogleGenAI, Modality } from '@google/genai';
import { writeFileSync, readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const OUT_DIR = resolve(ROOT, 'public/audio');

// Load .env manually (no dotenv dependency needed)
function loadEnv() {
  const envPath = resolve(ROOT, '.env');
  if (!existsSync(envPath)) {
    console.error('.env file not found');
    process.exit(1);
  }
  const content = readFileSync(envPath, 'utf-8');
  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const val = match[2].trim();
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

loadEnv();

const apiKey = process.env.VITE_GEMINI_API_KEY;
if (!apiKey) {
  console.error('VITE_GEMINI_API_KEY not found in .env');
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

// ─── All voice templates ────────────────────────────────────────────
const TEMPLATES = {
  // Fixed templates (same as voiceTemplates.ts)
  HEADING_TO_PICKUP: 'Đang đến đón khách, vui lòng đến điểm đón',
  ON_TRIP: 'Đã đón khách, vui lòng đưa khách đến điểm cuối',
  GUEST_DROPPED_OFF: 'Đã trả khách, cảm ơn bạn',
  RIDE_CANCELLED: 'Chuyến đã bị hủy',
  MERGE_SUGGESTION: 'Có gợi ý ghép chuyến',
  MERGE_ACCEPTED: 'Đã ghép chuyến, vui lòng đến đón khách',
  MERGED_GUEST_PICKED_UP: 'Đã đón khách, vui lòng đưa khách đến điểm cuối',
  MERGED_GUEST_DROPPED_OFF: 'Đã trả khách',
  MERGED_ALL_COMPLETED: 'Đã hoàn thành tất cả chuyến ghép, cảm ơn bạn',
  MERGED_NEXT_PICKUP: 'Đã đón khách, vui lòng đến đón khách tiếp theo',
  MERGED_ALL_ONTRIP: 'Đã đón tất cả khách, vui lòng đưa khách đến điểm cuối',
  MERGED_REMAINING_ONTRIP: 'Đã trả khách, vui lòng đưa khách còn lại đến điểm cuối',
  MERGED_REMAINING_PICKUP: 'Đã trả khách, vui lòng đến đón khách còn lại',
  NEW_CHAT_MESSAGE: 'Có tin nhắn mới từ khách',
  WELCOME_SELECT_VEHICLE: 'Chào bạn ngày mới, vui lòng chọn xe để bắt đầu hành trình',

  // NEW_RIDE_REQUEST variants (dynamic text from buildNewRideText)
  NEW_RIDE_BASE: 'Có khách mới',
  NEW_RIDE_2: 'Có khách mới, số lượng 2',
  NEW_RIDE_3: 'Có khách mới, số lượng 3',
  NEW_RIDE_4: 'Có khách mới, số lượng 4',
  NEW_RIDE_5: 'Có khách mới, số lượng 5',
  NEW_RIDE_6: 'Có khách mới, số lượng 6',
  NEW_RIDE_7: 'Có khách mới, số lượng 7',
  NEW_RIDE_LUGGAGE: 'Có khách mới, có hành lý',
  NEW_RIDE_BABY: 'Có khách mới, có em bé',
  NEW_RIDE_WHEELCHAIR: 'Có khách mới, có xe lăn',
};

// ─── WAV header builder (Gemini TTS returns raw PCM 24kHz 16-bit mono) ──
function pcmToWav(pcmData, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = pcmData.length;
  const headerSize = 44;
  const buffer = Buffer.alloc(headerSize + dataSize);

  // RIFF header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);

  // fmt chunk
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);          // chunk size
  buffer.writeUInt16LE(1, 20);           // PCM format
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bitsPerSample, 34);

  // data chunk
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  pcmData.copy(buffer, headerSize);

  return buffer;
}

// ─── Generate one audio file ────────────────────────────────────────
async function generateAudio(name, text) {
  const outPath = resolve(OUT_DIR, `${name}.wav`);

  // Skip if already exists
  if (existsSync(outPath)) {
    console.log(`  SKIP ${name}.wav (already exists)`);
    return true;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-preview-tts',
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    const mimeType =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.mimeType;

    if (!base64Audio) {
      console.error(`  FAIL ${name}: no audio data in response`);
      return false;
    }

    const rawBytes = Buffer.from(base64Audio, 'base64');

    // Gemini may return with mimeType info — if it's already wav/mp3, save directly
    // Otherwise wrap raw PCM in WAV headers
    let audioData;
    if (mimeType && (mimeType.includes('wav') || mimeType.includes('mp3') || mimeType.includes('ogg'))) {
      audioData = rawBytes;
    } else {
      // Raw PCM → WAV
      audioData = pcmToWav(rawBytes);
    }

    writeFileSync(outPath, audioData);
    console.log(`  OK   ${name}.wav (${(audioData.length / 1024).toFixed(1)} KB)`);
    return true;
  } catch (error) {
    console.error(`  FAIL ${name}: ${error.message}`);
    return false;
  }
}

// ─── Main ───────────────────────────────────────────────────────────
async function main() {
  const entries = Object.entries(TEMPLATES);
  console.log(`Generating ${entries.length} voice audio files...`);
  console.log(`Rate limit: 3 req/min (free tier) → ~22s delay between requests\n`);

  let ok = 0;
  let fail = 0;
  let requestCount = 0;

  for (const [name, text] of entries) {
    const outPath = resolve(OUT_DIR, `${name}.wav`);
    if (existsSync(outPath)) {
      console.log(`  SKIP ${name}.wav (already exists)`);
      ok++;
      continue;
    }

    // Rate limit: 3 per minute → wait 22s between requests
    if (requestCount > 0 && requestCount % 3 === 0) {
      console.log(`  ... waiting 65s for rate limit reset ...`);
      await new Promise((r) => setTimeout(r, 65000));
    }

    const success = await generateAudio(name, text);
    requestCount++;
    if (success) ok++;
    else fail++;

    // Small delay between requests within the same minute
    await new Promise((r) => setTimeout(r, 1500));
  }

  console.log(`\nDone: ${ok} OK, ${fail} failed`);
  console.log(`Output: ${OUT_DIR}/`);

  if (fail > 0) {
    console.log('\nRe-run the script to retry failed files (existing files are skipped).');
    process.exit(1);
  }
}

main();
