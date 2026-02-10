# F Drive Setup - Complete

## ✅ Everything Running from F Drive

All dependencies and build outputs are now on the **F drive** to avoid C drive disk space issues.

### What's on F Drive

```
F:\HMHW\
├── node_modules/                    # Node.js packages
├── apps/
│   ├── extension/
│   │   ├── node_modules/            # Extension dependencies
│   │   └── dist/                    # Build output
│   └── backend/
│       └── venv/                    # Python virtual environment (2GB+)
└── packages/
    └── shared/
        ├── node_modules/            # Shared package dependencies
        └── dist/                    # Compiled types
```

### Python Virtual Environment

**Location:** `F:\HMHW\apps\backend\venv\`

All Python packages are installed here instead of:
- ❌ `C:\Users\jndon\AppData\Roaming\Python\` (old location)
- ✅ `F:\HMHW\apps\backend\venv\` (new location)

**Benefits:**
- No C drive disk space usage
- Isolated from system Python
- Easy to delete/recreate
- Project-specific dependencies

### Current Status

✅ **Backend Running:** http://127.0.0.1:8000
- Using F drive venv Python
- All packages on F drive
- Health endpoint working

✅ **Extension Built:** `apps/extension/dist/`
- manifest.json ✓
- background.js ✓
- sidepanel/ ✓
- assets/ ✓

### Commands (Updated for F Drive)

#### Start Backend
```bash
# From root (uses F drive venv automatically)
npm run backend

# OR manually with venv
cd apps/backend
.\venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

#### Build Extension
```bash
npm run build:extension
```

#### Setup from Scratch
```bash
# Install Node dependencies
npm install

# Create venv and install Python packages on F drive
npm run backend:setup
```

### Disk Space Saved on C Drive

Approximate space saved by using F drive venv:
- **FastAPI + dependencies:** ~50 MB
- **Uvicorn + watchfiles:** ~30 MB
- **Pydantic + pydantic-core:** ~15 MB
- **Other packages:** ~20 MB
- **Total saved:** ~115 MB

Plus room for future LLM packages (openai, anthropic, etc.)

### Next Steps

1. **Load Extension in Chrome:**
   - Go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select `F:\HMHW\apps\extension\dist`

2. **Test the Setup:**
   - Click extension icon → side panel opens
   - Should show "Backend: Connected ✓"
   - Type a message and send
   - Backend should respond

### Troubleshooting

**Backend won't start?**
```bash
cd apps/backend
.\venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload
```

**Extension won't build?**
```bash
# Build shared types first
npm run build:shared
# Then build extension
npm run build:extension
```

**Need to recreate venv?**
```bash
cd apps/backend
Remove-Item -Recurse -Force venv
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### Files Updated for F Drive Setup

- ✅ `.gitignore` - Added `apps/backend/venv/`
- ✅ `package.json` - Updated `backend` and added `backend:setup` scripts
- ✅ `README.md` - Updated setup instructions
- ✅ `QUICK_START.md` - Updated with venv setup
- ✅ `apps/backend/app/main.py` - Fixed Unicode emoji issue

### Verification

Run these commands to verify everything is on F drive:

```powershell
# Check venv location
Get-Item apps\backend\venv | Select-Object FullName

# Check Python executable location
apps\backend\venv\Scripts\python.exe -c "import sys; print(sys.executable)"

# Check installed packages location
apps\backend\venv\Scripts\pip.exe show fastapi | Select-String "Location"
```

All paths should start with `F:\HMHW\`

---

## Summary

✅ Python venv created on F drive  
✅ All packages installed in F:\HMHW\apps\backend\venv\  
✅ Backend running from F drive Python  
✅ Extension built successfully  
✅ No C drive disk space issues  
✅ Ready to load in Chrome  

**Everything is self-contained on the F drive!**

