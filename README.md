# HMHW Coach MVP

Chrome Extension (Manifest V3) with Side Panel UI + FastAPI Backend for LLM/Vision calls.

## Project Structure

```
/
├── apps/
│   ├── extension/     # Chrome Extension (Vite + React + TypeScript)
│   └── backend/       # FastAPI backend (Python)
└── packages/
    └── shared/        # Shared TypeScript types
```

## Prerequisites

- **Node.js** >= 18.0.0
- **Python** >= 3.9
- **Chrome** or Chromium-based browser

## Setup & Run

### 🚀 Quick Start (Windows) - **RECOMMENDED**

**Start Everything with One Command:**

```cmd
start_all.bat     # Starts Qdrant + Backend + Shows extension instructions
```

**Other Useful Commands:**

```cmd
status.bat        # Check if all services are running
stop_all.bat      # Stop all services (Qdrant)
```

### 🔧 Alternative Start (Legacy)

**Older batch scripts (still work, but don't start Qdrant):**

```cmd
# Interactive menu
menu.bat

# Or run directly:
start.bat     # Auto-cleanup + start backend + build extension + open Chrome
```

### 1. Install Dependencies

```bash
# Install Node.js dependencies
npm install

# Setup Python virtual environment (keeps everything on F drive)
npm run backend:setup

# OR manually:
cd apps/backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ../..
```

### 2. Run Backend

```bash
# From root directory
npm run backend

# OR manually (with venv activated):
cd apps/backend
.\venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend will be available at **http://127.0.0.1:8000**

- Health check: http://127.0.0.1:8000/health
- API docs: http://127.0.0.1:8000/docs

### 3. Build Extension

```bash
# From root directory
npm run build:extension

# OR manually:
cd apps/extension
npm install
npm run build
```

Extension build output: `apps/extension/dist/`

### 4. Load Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select the `apps/extension/dist` folder
5. Click the extension icon in the toolbar, then click **Side panel** to open

### 5. Test the MVP

1. Ensure backend is running (step 2)
2. Open the extension side panel
3. You should see "Backend: Connected ✓" if backend is reachable
4. Type a message in the chat box and click **Send**
5. The backend should echo your message

## Development Workflow

### Windows Batch Scripts (Recommended)

```cmd
menu.bat          # Interactive menu with all options
start.bat         # Auto-cleanup + start backend + build extension
stop.bat          # Stop backend (robust multi-method cleanup)
cleanup.bat       # Emergency fix for "port already in use"
health.bat        # Check if backend is running
rebuild.bat       # Rebuild extension only
test.bat          # Full clean restart
```

### Extension Development Mode

```bash
npm run dev:extension
```

Then load unpacked from `apps/extension/dist` and refresh the extension when you make changes.

### Backend Hot Reload

The `--reload` flag enables hot reload for backend changes.

## ⚠️ Troubleshooting

### "Port 8000 already in use" / Backend Won't Start

This happens when a previous backend process didn't shut down cleanly.

**Solution 1 (Automatic - Recommended):**
```cmd
cleanup.bat    # Finds and kills all processes on port 8000
```

**Solution 2 (Use start.bat):**
```cmd
start.bat      # Now includes auto-cleanup at the beginning
```

**Solution 3 (Manual):**
```cmd
# 1. Find the process ID (PID)
netstat -ano | findstr :8000

# 2. Kill the process (replace 12345 with actual PID)
taskkill /F /PID 12345
```

### Backend Disconnected in Extension

1. Check if backend is running:
   ```cmd
   health.bat
   ```

2. If not running, start it:
   ```cmd
   start.bat
   ```

3. In the extension settings, verify the Backend URL is `http://127.0.0.1:8000`

4. Click "Test Connection" - should show green checkmark

### Extension Not Loading / Not Updating

1. Rebuild the extension:
   ```cmd
   rebuild.bat
   ```

2. Go to `chrome://extensions/`

3. Click the 🔄 **Reload** button on "HMHW Coach MVP"

4. If still not working, **Remove** and **Load unpacked** again from `apps/extension/dist`

### No Data Extracted from Zillow

1. Make sure you're on a Zillow **listing page** (not search results)
   - URL should match: `https://www.zillow.com/homedetails/...`

2. Check the browser console for `[HMHW Extractor]` logs

3. Verify the extension has permissions:
   - Go to `chrome://extensions/`
   - Click **Details** on "HMHW Coach MVP"
   - Check "Site access" includes Zillow

### Cannot Scroll in Extension / Chat Box Missing

This was fixed in the latest version. Make sure to:
```cmd
rebuild.bat
```
Then reload the extension in Chrome.

## API Endpoints

### GET /health
Returns `{ "ok": true }`

### POST /chat
Request:
```json
{
  "message": "Hello",
  "dealId": "optional",
  "activeUrl": "optional",
  "deal": { /* optional Deal object */ },
  "messages": [ /* optional chat history */ ]
}
```

Response:
```json
{
  "assistantMessage": "Response text",
  "suggestedStage": "SOURCING",
  "newTasks": [],
  "stopSigns": []
}
```

### POST /vision
Request:
```json
{
  "dealId": "deal-123",
  "imageUrls": ["https://example.com/image.jpg"]
}
```

Response:
```json
{
  "rehabBucket": "COSMETIC",
  "flags": []
}
```

## Environment Variables (Backend)

Create `apps/backend/.env` for API keys:

```
OPENAI_API_KEY=your_key_here
ANTHROPIC_API_KEY=your_key_here
```

**Never store API keys in the extension!** All LLM calls go through the backend.

## Shared Types

TypeScript types are defined in `packages/shared/src/types.ts` and used by the extension. The backend uses Pydantic models that align with these types (camelCase in JSON).

## Next Steps

- Implement Zillow scraping logic (Section 1)
- Add IndexedDB for local deal storage (Section 2)
- Integrate actual LLM/vision APIs in backend (Section 3)

