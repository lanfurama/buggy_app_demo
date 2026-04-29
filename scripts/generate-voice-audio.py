#!/usr/bin/env python3
"""
One-time script: generate Vietnamese voice audio files for driver announcements.
Uses Google Translate TTS (gTTS) — free, no API key needed.

Usage:
    pip3 install gtts
    python3 scripts/generate-voice-audio.py

Output: public/audio/*.mp3
"""

import os
from gtts import gTTS

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(SCRIPT_DIR)
OUT_DIR = os.path.join(ROOT, "public", "audio")

os.makedirs(OUT_DIR, exist_ok=True)

# All voice templates (matching utils/voiceTemplates.ts)
TEMPLATES = {
    # Fixed templates
    "HEADING_TO_PICKUP": "Đang đến đón khách, vui lòng đến điểm đón",
    "ON_TRIP": "Đã đón khách, vui lòng đưa khách đến điểm cuối",
    "GUEST_DROPPED_OFF": "Đã trả khách, cảm ơn bạn",
    "RIDE_CANCELLED": "Chuyến đã bị hủy",
    "MERGE_SUGGESTION": "Có gợi ý ghép chuyến",
    "MERGE_ACCEPTED": "Đã ghép chuyến, vui lòng đến đón khách",
    "MERGED_GUEST_PICKED_UP": "Đã đón khách, vui lòng đưa khách đến điểm cuối",
    "MERGED_GUEST_DROPPED_OFF": "Đã trả khách",
    "MERGED_ALL_COMPLETED": "Đã hoàn thành tất cả chuyến ghép, cảm ơn bạn",
    "MERGED_NEXT_PICKUP": "Đã đón khách, vui lòng đến đón khách tiếp theo",
    "MERGED_ALL_ONTRIP": "Đã đón tất cả khách, vui lòng đưa khách đến điểm cuối",
    "MERGED_REMAINING_ONTRIP": "Đã trả khách, vui lòng đưa khách còn lại đến điểm cuối",
    "MERGED_REMAINING_PICKUP": "Đã trả khách, vui lòng đến đón khách còn lại",
    "NEW_CHAT_MESSAGE": "Có tin nhắn mới từ khách",
    "WELCOME_SELECT_VEHICLE": "Chào bạn ngày mới, vui lòng chọn xe để bắt đầu hành trình",
    # NEW_RIDE_REQUEST variants (dynamic text from buildNewRideText)
    "NEW_RIDE_BASE": "Có khách mới",
    "NEW_RIDE_2": "Có khách mới, số lượng 2",
    "NEW_RIDE_3": "Có khách mới, số lượng 3",
    "NEW_RIDE_4": "Có khách mới, số lượng 4",
    "NEW_RIDE_5": "Có khách mới, số lượng 5",
    "NEW_RIDE_6": "Có khách mới, số lượng 6",
    "NEW_RIDE_7": "Có khách mới, số lượng 7",
    "NEW_RIDE_LUGGAGE": "Có khách mới, có hành lý",
    "NEW_RIDE_BABY": "Có khách mới, có em bé",
    "NEW_RIDE_WHEELCHAIR": "Có khách mới, có xe lăn",
}

ok = 0
fail = 0

print(f"Generating {len(TEMPLATES)} voice audio files...\n")

for name, text in TEMPLATES.items():
    out_path = os.path.join(OUT_DIR, f"{name}.mp3")

    if os.path.exists(out_path):
        size_kb = os.path.getsize(out_path) / 1024
        print(f"  SKIP {name}.mp3 ({size_kb:.1f} KB, already exists)")
        ok += 1
        continue

    try:
        tts = gTTS(text=text, lang="vi", slow=False)
        tts.save(out_path)
        size_kb = os.path.getsize(out_path) / 1024
        print(f"  OK   {name}.mp3 ({size_kb:.1f} KB)")
        ok += 1
    except Exception as e:
        print(f"  FAIL {name}: {e}")
        fail += 1

print(f"\nDone: {ok} OK, {fail} failed")
print(f"Output: {OUT_DIR}/")
