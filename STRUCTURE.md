# HMHW Coach MVP - Project Structure

## Complete File Tree

```
/
├── README.md                          # Main documentation
├── QUICK_START.md                     # Quick start guide
├── STRUCTURE.md                       # This file - project structure overview
├── package.json                       # Root package.json with workspace config
├── .gitignore                         # Git ignore rules
│
├── apps/
│   ├── extension/                     # Chrome Extension (MV3)
│   │   ├── manifest.json              # Extension manifest
│   │   ├── package.json               # Extension dependencies
│   │   ├── tsconfig.json              # TypeScript config
│   │   ├── vite.config.ts             # Vite build config
│   │   ├── public/
│   │   │   └── assets/
│   │   │       ├── icon-16.png        # Extension icon 16x16
│   │   │       ├── icon-48.png        # Extension icon 48x48
│   │   │       └── icon-128.png       # Extension icon 128x128
│   │   └── src/
│   │       ├── background.ts          # Service worker
│   │       └── sidepanel/
│   │           ├── index.html         # Side panel HTML
│   │           ├── main.tsx           # React entry point
│   │           └── App.tsx            # Main React component
│   │
│   └── backend/                       # FastAPI Backend (Python)
│       ├── requirements.txt           # Python dependencies
│       ├── .env.example               # Environment variables template
│       └── app/
│           ├── __init__.py            # Package init
│           └── main.py                # FastAPI app with all routes
│
└── packages/
    └── shared/                        # Shared TypeScript types
        ├── package.json               # Package config
        ├── tsconfig.json              # TypeScript config
        └── src/
            ├── index.ts               # Package exports
            └── types.ts               # Shared type definitions
```

## Key Technologies

### Extension (`/apps/extension`)
- **Vite** - Fast build tool
- **React 18** - UI framework
- **TypeScript 5** - Type safety
- **Manifest V3** - Chrome extension standard
- **Side Panel API** - Chrome side panel

### Backend (`/apps/backend`)
- **FastAPI** - Modern Python web framework
- **Uvicorn** - ASGI server
- **Pydantic** - Data validation
- **python-dotenv** - Environment configuration

### Shared (`/packages/shared`)
- **TypeScript** - Shared type definitions
- Used by extension for type safety

## API Endpoints

### `GET /health`
Health check endpoint
```json
{ "ok": true }
```

### `POST /chat`
Chat with AI assistant

**Request:**
```json
{
  "message": "string",
  "dealId": "string (optional)",
  "activeUrl": "string (optional)",
  "deal": { /* Deal object (optional) */ },
  "messages": [ /* ChatMessage[] (optional) */ ]
}
```

**Response:**
```json
{
  "assistantMessage": "string",
  "suggestedStage": "SOURCING | NUMBERS | ... (optional)",
  "newTasks": [ /* DealTask[] (optional) */ ],
  "stopSigns": [ /* StopSign[] (optional) */ ]
}
```

### `POST /vision`
Analyze property images

**Request:**
```json
{
  "dealId": "string",
  "imageUrls": ["string[]"]
}
```

**Response:**
```json
{
  "rehabBucket": "COSMETIC | LIGHT | MODERATE | HEAVY",
  "flags": [ /* VisionFlag[] */ ]
}
```

## Shared Types

All types are defined in `/packages/shared/src/types.ts`:

- **Deal Types:** `Deal`, `DealStage`, `DealTask`, `DealMedia`, `StopSign`
- **Chat Types:** `ChatMessage`, `ChatRequest`, `ChatResponse`
- **Vision Types:** `VisionRequest`, `VisionResponse`, `VisionFlag`, `RehabBucket`

## Build & Run Commands

### Root Scripts
```bash
npm run install:all       # Install all dependencies
npm run build:shared      # Build shared types package
npm run build:extension   # Build extension
npm run dev:extension     # Build extension in watch mode
npm run backend           # Start backend server
```

### Extension Scripts (from apps/extension)
```bash
npm install              # Install dependencies
npm run dev              # Build in watch mode
npm run build            # Build for production
```

### Backend (from apps/backend)
```bash
pip install -r requirements.txt           # Install dependencies
python -m uvicorn app.main:app --reload  # Start server
```

## CORS Configuration

The backend allows requests from:
- `http://localhost:*`
- `http://127.0.0.1:*`
- `chrome-extension://*`

This ensures the extension can safely call the backend.

## Environment Variables

Create `apps/backend/.env`:

```env
OPENAI_API_KEY=your_key_here
ANTHROPIC_API_KEY=your_key_here
BACKEND_HOST=127.0.0.1
BACKEND_PORT=8000
```

**Important:** Never commit the `.env` file! Use `.env.example` as a template.

## Acceptance Criteria ✓

1. ✅ Backend runs with `python -m uvicorn app.main:app --reload`
2. ✅ `/health` endpoint returns `{"ok": true}`
3. ✅ Extension builds with `npm run build:extension`
4. ✅ `dist/` folder contains manifest.json and all assets
5. ✅ Load unpacked extension opens side panel
6. ✅ Side panel shows "Backend: Connected" when backend running
7. ✅ Sending chat message displays assistant response

## Next Sections

- **Section 1:** Zillow extraction and content script
- **Section 2:** IndexedDB for local deal storage
- **Section 3:** Real LLM/vision API integration
- **Section 4:** UI polish and advanced features

## Development Notes

### Extension Loading
Always load the `apps/extension/dist` folder, not the source folder.

### Hot Reload
- Extension: Run `npm run dev:extension` and reload extension in Chrome
- Backend: Runs with `--reload` flag by default

### Type Safety
The extension imports types from `@hmhw/shared` via alias in vite.config.ts.

### Manifest V3
Uses service worker (`background.ts`) instead of background pages.
Side panel API requires Chrome 114+.

