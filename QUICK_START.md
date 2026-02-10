# HMHW Coach - Quick Start Guide

## ⚡ Start Everything (1 Command)

```cmd
start_all.bat
```

This will:
1. ✅ Check Docker Desktop is running
2. ✅ Start Qdrant vector database
3. ✅ Start FastAPI backend
4. ✅ Show instructions for loading Chrome extension

## 🔍 Check Status

```cmd
status.bat
```

Shows you what's running and what's not.

## 🛑 Stop Everything

```cmd
stop_all.bat
```

Stops Qdrant (backend stops when you press Ctrl+C in the backend window).

## 📋 Prerequisites

Before running `start_all.bat` for the first time:

### 1. Install Dependencies

```cmd
npm install
cd apps\backend
pip install -r requirements.txt
cd ..\..
```

### 2. Create .env File

```cmd
cd apps\backend
copy .env.example .env
```

Then edit `.env` and add your OpenAI API key:

```
OPENAI_API_KEY=sk-your-key-here
```

### 3. Install Docker Desktop

Download from: https://www.docker.com/products/docker-desktop/

Start Docker Desktop before running `start_all.bat`.

### 4. Build Extension (First Time)

```cmd
npm run build:extension
```

## 🎯 Full Workflow

### First Time Setup

```cmd
# 1. Install dependencies
npm install
cd apps\backend
pip install -r requirements.txt

# 2. Configure environment
copy .env.example .env
# Edit .env and add OPENAI_API_KEY

# 3. Build extension
cd ..\..
npm run build:extension

# 4. Start Docker Desktop (manual)

# 5. Start everything
start_all.bat
```

### Load Chrome Extension

1. Open Chrome: `chrome://extensions`
2. Enable "Developer mode" (top right toggle)
3. Click "Load unpacked"
4. Navigate to: `F:\HMHW\apps\extension\dist`
5. Click "Select Folder"
6. Open any webpage and click the extension icon

### Daily Use

```cmd
# Start
start_all.bat

# Check status
status.bat

# Stop
stop_all.bat
```

## 🌐 Service URLs

After running `start_all.bat`:

- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/health
- **Qdrant Dashboard**: http://localhost:6333/dashboard
- **RAG Health**: http://localhost:8000/rag/health

## 🧪 Testing

### Test Backend

```cmd
curl http://localhost:8000/health
```

Expected: `{"ok":true,"service":"hmhw_coach_backend","version":"0.1.0"}`

### Test RAG

```cmd
curl http://localhost:8000/rag/health
```

Expected: `{"qdrant_ok":true,...}`

### Test Intent Routing

```cmd
curl -X POST http://localhost:8000/chat ^
  -H "Content-Type: application/json" ^
  -d "{\"message\": \"How do I calculate MAO?\"}"
```

Check response for `debug.intent: "fix_and_flip"`.

### Test Training Mode

```cmd
curl -X POST http://localhost:8000/chat ^
  -H "Content-Type: application/json" ^
  -d "{\"message\": \"Hi, calling about the listing\", \"trainingMode\": true, \"trainingScenario\": \"call_agent\"}"
```

Check response for roleplay message.

## 🔧 Troubleshooting

### "Docker Desktop is not running"

**Fix**: Start Docker Desktop from your Start menu. Wait until it shows "Docker Desktop is running" in the system tray.

### "OPENAI_API_KEY not found"

**Fix**: Edit `apps\backend\.env` and add:
```
OPENAI_API_KEY=sk-your-key-here
```

### "Qdrant failed to start"

**Fix**: 
1. Check Docker Desktop is running
2. Run: `docker ps` to see if container exists
3. Run: `apps\backend\infra\qdrant\stop_qdrant.bat`
4. Run: `start_all.bat` again

### "Backend failed to start"

**Fix**:
1. Check `.env` file exists in `apps\backend`
2. Check OPENAI_API_KEY is set
3. Check Python dependencies: `cd apps\backend && pip install -r requirements.txt`

### Extension not loading

**Fix**:
1. Build extension: `npm run build:extension`
2. Check `apps\extension\dist` folder exists
3. Remove old extension from Chrome, reload new one

## 📚 Documentation

- **Section 10.1**: `apps\backend\docs\SECTION_10_1_INGESTION.md` - Bible ingestion
- **Section 10.2**: `apps\backend\docs\SECTION_10_2_QDRANT.md` - Qdrant setup
- **Section 10.3**: `apps\backend\docs\SECTION_10_3_EMBEDDINGS.md` - Embeddings & RAG
- **Section 10.4**: `apps\backend\docs\SECTION_10_4_CHAT_INTEGRATION.md` - RAG chat
- **Section 10.5**: `apps\backend\docs\SECTION_10_5_ROUTER_SKILLS_TRAINING.md` - Router + Training

## 🎓 RAG + Training Setup (Optional)

If you want to use RAG (Method Bible context) and Training Mode:

### 1. Place Bible Document

Put your DOCX file at:
```
F:\HMHW\bible\finalHMHW_Method_Bible_l.docx
```

### 2. Ingest Bible

```cmd
cd apps\backend
python -m app.scripts.ingest_bible_cli
```

### 3. Generate Embeddings

```cmd
cd apps\backend
python -m app.scripts.ingest_embeddings_cli
```

This will take 5-10 minutes depending on the Bible size.

### 4. Test RAG

```cmd
curl http://localhost:8000/rag/search?q=What+is+EMD
```

Expected: Results with relevant chunks from Method Bible.

### 5. Use Training Mode

In the Chrome extension:
1. Toggle "🎭 Training Mode" on
2. Select scenario (e.g., "Agent Call")
3. Start conversation
4. Say "grade me" to get feedback

---

**You're all set!** 🚀

Run `start_all.bat` and start building deals!
