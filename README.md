# Buggy Demo — Driver + Guest Frontend

Demo standalone source for a luxury resort buggy dispatch + digital concierge PWA. Includes:

- React 19 + TypeScript + Vite frontend (Guest + Driver modules only)
- Mock Express backend (in-memory state, resets on restart)
- Optional Gemini AI integration for the concierge chatbot

## Quickstart

```bash
npm install
npm run mock   # Terminal 1 — Express mock backend on :8008
npm run dev    # Terminal 2 — Vite dev server on :8007
```

Open <http://localhost:8007>.

## Demo accounts

| Role   | Login                                |
|--------|--------------------------------------|
| Guest  | Room `101`, Last name `Smith`        |
| Driver | Username `mike`, Password `123`      |

## Optional: enable real Gemini AI

Copy `.env.example` to `.env` and set:

```
VITE_GEMINI_API_KEY=your_google_ai_studio_key
```

Without a key, the chatbot returns canned demo replies.

## Architecture

```
buggy-demo/
├── App.tsx, index.tsx, index.html        # FE entry
├── components/                            # UI (driver/, guest/, shared)
├── pages/                                 # Login pages
├── hooks/                                 # ~25 custom hooks
├── contexts/                              # Buggy status, language
├── services/                              # API client, data, gemini hybrid
├── config/                                # Demo resort config, translations (en+vi)
├── utils/                                 # Pure logic (GPS, AI assignment, etc)
└── mock-server/
    ├── server.js                          # Express entry, port 8008
    ├── state.js                           # In-memory Maps
    ├── seed.js                            # Demo data
    └── routes/                            # Auth, rides, drivers, menu, etc
```

## Features

**Guest module:**
- Buggy booking (pickup/dropoff, live driver tracking, chat)
- Service request (Dining, Spa, Pool, Butler)
- Events list, promotions, account
- Multilingual (EN + VI)
- Concierge chatbot (mock or real Gemini)

**Driver module:**
- Driver portal with ride queue, accept/arrive/pickup/drop-off flow
- Live GPS update, schedule view, history
- Voice announcements (TTS) for incoming rides

## Mock backend behavior

- Demo guest creates a ride → status `SEARCHING`
- After 3 seconds, server auto-assigns to driver `mike` → `ASSIGNED`
- Driver can manually move through `ARRIVING` → `ON_TRIP` → `COMPLETED` via the portal UI
- Driver position simulated as straight-line movement toward target every 2 seconds

## Limitations

- All state resets when mock server restarts
- No web push (notifications use polling)
- No native build — Capacitor / Android removed
- No real authentication (plaintext password in demo)

## License

Demo / handoff source. Do not deploy to production without replacing the mock backend with a real API.
