# HMHW Coach Backend

FastAPI backend for the HMHW Coach Chrome Extension with OpenAI integration.

## Features

- ✅ RESTful API with FastAPI
- ✅ OpenAI GPT integration for deal coaching
- ✅ Structured JSON responses with next actions
- ✅ CORS enabled for Chrome extension
- ✅ Environment-based configuration
- ✅ Development mode with debug info

## Prerequisites

- Python 3.9+
- OpenAI API key

## Setup

### 1. Install Dependencies

```bash
# Create virtual environment (if not exists)
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### 2. Configure Environment

```bash
# Copy example env file
copy .env.example .env

# Edit .env and add your OpenAI API key:
OPENAI_API_KEY=sk-proj-...
```

### 3. Run Development Server

**Option 1: Using batch script (Windows)**
```bash
run_dev.bat
```

**Option 2: Manual**
```bash
venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
```

Server will start at: **http://127.0.0.1:8001**

## API Endpoints

### GET /health
Health check endpoint

**Response:**
```json
{
  "ok": true,
  "service": "hmhw_coach_backend",
  "version": "0.1.0"
}
```

### POST /chat
Main chat endpoint with OpenAI integration

**Request:**
```json
{
  "message": "What should I do next?",
  "activeUrl": "https://zillow.com/...",
  "deal": {
    "addressFull": "123 Main St",
    "price": 250000,
    "beds": 3,
    "baths": 2,
    "stage": "SOURCING"
  },
  "messages": [
    {"role": "user", "content": "Previous message"},
    {"role": "assistant", "content": "Previous response"}
  ]
}
```

**Response:**
```json
{
  "assistantMessage": "Based on your deal, here's what to do next...",
  "mode": "coach",
  "nextActions": [
    {
      "id": "action-1",
      "label": "Call agent about HVAC age",
      "intent": "call_agent_script",
      "priority": "HIGH",
      "payload": {"topic": "HVAC"}
    }
  ],
  "dealPatch": {
    "stage": "NUMBERS"
  },
  "warnings": [],
  "debug": {
    "missing_fields": ["zip", "yearBuilt"],
    "model": "gpt-4o"
  }
}
```

### POST /vision
Vision analysis endpoint (not yet implemented)

Returns 501 error until Section 7 is implemented.

## Security

- ✅ API key stored **only** in backend `.env` file
- ✅ Never exposed to Chrome extension
- ✅ `store=False` in OpenAI calls (data not retained)
- ✅ CORS configured for extension origin

## Configuration

Edit `.env` file:

```bash
# Required
OPENAI_API_KEY=your-key-here

# Optional
OPENAI_MODEL=gpt-4o         # Default model
DEV_MODE=true               # Show debug info
ALLOWED_ORIGINS=*           # CORS origins
```

## Development

### Project Structure

```
app/
  __init__.py           # Package init
  main.py               # FastAPI app & routes
  models.py             # Pydantic models
  settings.py           # Configuration
  openai_client.py      # OpenAI API wrapper
  prompts.py            # Prompt engineering

requirements.txt        # Python dependencies
.env                    # Environment variables (not in git)
.env.example            # Example env file
run_dev.bat             # Development server script
```

### Adding New Features

1. Add Pydantic models to `models.py`
2. Add business logic to appropriate module
3. Add route to `main.py`
4. Update this README

## Troubleshooting

### "OPENAI_API_KEY not configured"

Make sure:
1. `.env` file exists in `apps/backend/`
2. Contains: `OPENAI_API_KEY=sk-proj-...`
3. Backend is restarted after adding key

### Port 8001 already in use

Kill existing process:
```bash
# Find process
netstat -ano | findstr :8001

# Kill process (replace PID)
taskkill /F /PID <PID>
```

### CORS errors

Check `ALLOWED_ORIGINS` in `.env`:
- Development: `*` (allow all)
- Production: Specific origins only

## API Documentation

Once server is running, visit:
- Swagger UI: http://127.0.0.1:8001/docs
- ReDoc: http://127.0.0.1:8001/redoc

---

**Remember:** Keep your OpenAI API key secure and never commit it to git!
