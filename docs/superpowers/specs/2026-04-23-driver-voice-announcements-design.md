# Driver Voice Announcements

## Mục tiêu

Thêm chức năng phát âm thanh giọng nói tiếng Việt cho driver module, thông báo các sự kiện trong quá trình vận hành: nhận chuyến, đón khách, trả khách, ghép chuyến, tin nhắn, v.v. Giúp driver không cần nhìn màn hình vẫn nắm được tình huống.

## Quyết định thiết kế

| Quyết định | Chọn | Lý do |
|---|---|---|
| Ngôn ngữ giọng nói | Luôn tiếng Việt | Tất cả driver là nhân viên Việt Nam |
| Công nghệ TTS | Web Speech API (SpeechSynthesis) | Miễn phí, offline, không cần server |
| Toggle bật/tắt | Không — luôn bật | Đơn giản, driver luôn cần nghe |
| Xử lý nhiều event | Interrupt — cắt ngang câu cũ, đọc câu mới | Sự kiện mới luôn quan trọng hơn |
| Tên địa điểm | Dịch sang tiếng Việt, fallback tiếng Anh | Driver quen tên Việt hơn |
| Background/foreground | Chỉ foreground | SpeechSynthesis tự không hoạt động background, đúng yêu cầu |

## Kiến trúc

Tách thành 3 module:

```
utils/voiceTemplates.ts       → Map event type → template function (pure)
hooks/useVoiceSynthesis.ts    → Wrapper Web Speech API (không biết business logic)
hooks/useDriverVoice.ts       → Kết nối templates + synthesis, expose announceRideEvent()
```

### 1. Voice Templates (`utils/voiceTemplates.ts`)

Định nghĩa voice event types và template map.

**Event types:**

```ts
type VoiceEvent =
  // Chuyến đơn
  | 'NEW_RIDE_REQUEST'
  | 'RIDE_ACCEPTED'
  | 'GUEST_PICKED_UP'
  | 'GUEST_DROPPED_OFF'
  | 'RIDE_CANCELLED'
  // Merged
  | 'MERGE_SUGGESTION'
  | 'MERGE_ACCEPTED'
  | 'MERGED_GUEST_PICKED_UP'
  | 'MERGED_GUEST_DROPPED_OFF'
  | 'MERGED_ALL_COMPLETED'
  // Khác
  | 'NEW_CHAT_MESSAGE'
```

**Params interface:**

```ts
interface VoiceParams {
  roomNumber?: string
  pickup?: string
  destination?: string
  roomNumberA?: string
  roomNumberB?: string
}
```

**Template map:**

```ts
const VOICE_TEMPLATES: Record<VoiceEvent, (p: VoiceParams) => string> = {
  NEW_RIDE_REQUEST: (p) =>
    `Có khách phòng ${p.roomNumber} muốn đi từ ${p.pickup} đến ${p.destination}`,
  RIDE_ACCEPTED: (p) =>
    `Bạn đã nhận chuyến, đón khách phòng ${p.roomNumber} tại ${p.pickup}`,
  GUEST_PICKED_UP: (p) =>
    `Đã đón khách phòng ${p.roomNumber}, đang đến ${p.destination}`,
  GUEST_DROPPED_OFF: (p) =>
    `Đã trả khách phòng ${p.roomNumber} tại ${p.destination}, cảm ơn bạn`,
  RIDE_CANCELLED: (p) =>
    `Chuyến phòng ${p.roomNumber} đã bị hủy`,
  MERGE_SUGGESTION: (p) =>
    `Có gợi ý ghép chuyến: phòng ${p.roomNumberA} và phòng ${p.roomNumberB}, cùng đi ${p.destination}`,
  MERGE_ACCEPTED: (p) =>
    `Đã ghép chuyến, đón khách phòng ${p.roomNumberA} và ${p.roomNumberB}`,
  MERGED_GUEST_PICKED_UP: (p) =>
    `Đã đón khách phòng ${p.roomNumber}`,
  MERGED_GUEST_DROPPED_OFF: (p) =>
    `Đã trả khách phòng ${p.roomNumber}`,
  MERGED_ALL_COMPLETED: () =>
    `Đã hoàn thành tất cả chuyến ghép, cảm ơn bạn`,
  NEW_CHAT_MESSAGE: (p) =>
    `Có tin nhắn mới từ khách phòng ${p.roomNumber}`,
}
```

**Mở rộng:** Thêm event mới chỉ cần thêm 1 entry vào `VoiceEvent` union + 1 entry vào `VOICE_TEMPLATES`.

### 2. Voice Synthesis (`hooks/useVoiceSynthesis.ts`)

Wrapper thuần cho Web Speech API — không biết gì về business logic.

**Responsibilities:**
- Check `window.speechSynthesis` tồn tại
- Tìm giọng Việt: lọc `speechSynthesis.getVoices()` có `lang` bắt đầu bằng `"vi"`
- Listen `voiceschanged` event để re-select (voices load bất đồng bộ trên một số browser)
- Fallback: nếu không có giọng Việt, dùng default voice với `lang: 'vi-VN'`

**Interface:**

```ts
function useVoiceSynthesis(): {
  speak: (text: string) => void
  isSpeaking: boolean
}
```

**speak() behavior:**
1. Gọi `speechSynthesis.cancel()` (interrupt câu đang đọc)
2. Tạo `SpeechSynthesisUtterance` với `lang: 'vi-VN'`, voice đã chọn, `rate: 1.0`
3. Gọi `speechSynthesis.speak(utterance)`

### 3. Driver Voice Hook (`hooks/useDriverVoice.ts`)

Kết nối templates + synthesis.

**Interface:**

```ts
function useDriverVoice(): {
  announceRideEvent: (event: VoiceEvent, params: VoiceParams) => void
}
```

**announceRideEvent() behavior:**
1. Lấy template function từ `VOICE_TEMPLATES[event]`
2. Gọi `template(params)` → câu tiếng Việt
3. Gọi `speak(text)`

## Điểm tích hợp

Gọi `announceRideEvent()` tại các hook hiện có:

| Hook | Sự kiện | Voice Event | Params |
|---|---|---|---|
| `useRides.ts` — polling detect ride mới | Ride mới xuất hiện trong pending list | `NEW_RIDE_REQUEST` | roomNumber, pickup, destination |
| `useRideActions.ts` — `acceptRide()` | Sau khi accept thành công | `RIDE_ACCEPTED` | roomNumber, pickup |
| `useRideActions.ts` — `pickUpGuest()` | Sau khi pickup thành công | `GUEST_PICKED_UP` | roomNumber, destination |
| `useRideActions.ts` — `completeRide()` | Sau khi complete thành công | `GUEST_DROPPED_OFF` | roomNumber, destination |
| `useRideActions.ts` — `cancelRide()` | Sau khi cancel | `RIDE_CANCELLED` | roomNumber |
| `useDriverMerge.ts` — detect suggestion | Merge suggestion xuất hiện | `MERGE_SUGGESTION` | roomNumberA, roomNumberB, destination |
| `useDriverMerge.ts` — `acceptMerge()` | Sau khi accept merge | `MERGE_ACCEPTED` | roomNumberA, roomNumberB |
| `useRideActions.ts` — `pickUpMergedGuest()` | Đón 1 khách merged | `MERGED_GUEST_PICKED_UP` | roomNumber |
| `useRideActions.ts` — `dropOffMergedGuest()` | Trả 1 khách merged | `MERGED_GUEST_DROPPED_OFF` | roomNumber |
| `useRideActions.ts` — `dropOffMergedGuest()` | Detect tất cả completed | `MERGED_ALL_COMPLETED` | (none) |
| `useRides.ts` — chat notification | Tin nhắn mới | `NEW_CHAT_MESSAGE` | roomNumber |

## Location Translation

Tên địa điểm trong DB lưu tiếng Anh (e.g. "Main Lobby", "Beach"). Khi tạo VoiceParams:

- Tìm translation key tương ứng trong i18n system (e.g. `location_main_lobby`)
- Nếu có → dùng tên tiếng Việt
- Nếu không có → fallback tên tiếng Anh từ DB

Cần thêm translation keys cho các location vào `lang.vi.ts`. Danh sách location lấy từ DB table `locations`.

## Browser Compatibility

| Browser | SpeechSynthesis | Giọng Việt |
|---|---|---|
| Chrome Android | OK | Có sẵn (Google Vietnamese) |
| Safari iOS | OK | Có sẵn |
| Firefox Android | OK | Phụ thuộc hệ thống |
| WebView (Capacitor) | OK | Dùng giọng của hệ thống |

**Fallback khi không có SpeechSynthesis:** Không phát giọng nói, không crash — `useVoiceSynthesis` check tồn tại trước khi gọi.

## Edge Cases

- **Nhiều ride mới cùng lúc trong 1 poll:** Do interrupt behavior, chỉ ride cuối cùng được đọc. Chấp nhận — driver vẫn thấy tất cả ride trên UI, giọng nói chỉ là notification bổ sung.
- **SpeechSynthesis không có giọng Việt:** Vẫn set `lang: 'vi-VN'` trên utterance — browser sẽ dùng giọng gần nhất hoặc default. Phát âm có thể không chuẩn nhưng vẫn nghe được.
- **Polling detect ride đã đọc trước đó:** `useRides.ts` cần track ride IDs đã announce để không đọc lại cùng 1 ride request. Dùng `Set<number>` lưu trong ref.

## File structure

```
utils/
  voiceTemplates.ts              ← NEW: event types + template map
components/driver/hooks/
  useVoiceSynthesis.ts           ← NEW: Web Speech API wrapper
  useDriverVoice.ts              ← NEW: kết nối templates + synthesis
  useRides.ts                    ← MODIFY: thêm announceRideEvent calls
  useRideActions.ts              ← MODIFY: thêm announceRideEvent calls
  useDriverMerge.ts              ← MODIFY: thêm announceRideEvent calls
config/translations/
  lang.vi.ts                     ← MODIFY: thêm location_* keys
```
