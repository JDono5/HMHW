# ✅ Batch Scripts Created!

## 🎯 What Was Added

Created 5 batch scripts for ultra-fast development and testing:

### 📋 Scripts

1. **`start.bat`** - Full startup
   - Starts backend server (F drive venv)
   - Builds extension
   - Opens Chrome extensions page
   - Use: First startup of the day

2. **`rebuild.bat`** - Quick rebuild
   - Rebuilds extension only
   - Keeps backend running
   - Use: After changing extension code

3. **`test.bat`** - Full test cycle
   - Stops old backend processes
   - Rebuilds extension
   - Starts fresh backend
   - Opens Chrome
   - Use: Clean restart for testing

4. **`stop.bat`** - Stop backend
   - Kills backend server process
   - Use: End of day cleanup

5. **`menu.bat`** - Interactive menu
   - Shows menu with all options
   - Type number to choose command
   - Use: If you forget the script names

### 📚 Documentation

- **`BATCH_SCRIPTS.md`** - Full documentation
- **`SCRIPTS_QUICK_REF.md`** - Quick reference card
- **`QUICK_START.md`** - Updated with batch script info

---

## 🚀 Quick Start

### Morning Startup
```cmd
start.bat
```

Wait for build → In Chrome: Click RELOAD → Open side panel → Test!

### During Development

**Changed extension:**
```cmd
rebuild.bat
```
Then reload extension in Chrome

**Changed backend:**
No command needed! Auto-reloads.

**Want fresh start:**
```cmd
test.bat
```

### End of Day
```cmd
stop.bat
```

---

## 💡 Pro Tips

### Ultra-Fast Iteration (Section 3)

1. Make changes to extension code
2. Run: `rebuild.bat`
3. Reload extension in Chrome (F5 or click Reload button)
4. Test immediately

**Time saved:** ~30 seconds per iteration!

### Backend Auto-Reload

Backend has `--reload` flag, so any changes to Python files automatically restart the server. Just wait ~1 second!

### Multiple Terminal Check

If you run `start.bat` multiple times, you'll get multiple backend instances on port 8000. Use `stop.bat` to clean up.

### Menu for Beginners

If you forget the script names:
```cmd
menu.bat
```
Shows interactive menu!

---

## 📊 Comparison

### Before (Manual)
1. Open terminal
2. `cd apps\backend`
3. `.\venv\Scripts\activate`
4. `python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000`
5. Open new terminal
6. `npm run build:extension`
7. Open Chrome
8. Navigate to extensions page
9. Click reload

**Time: ~2-3 minutes**

### After (Batch Script)
1. `start.bat`

**Time: ~30 seconds** ⚡

---

## 🎯 What Each Script Does

| Script | Backend | Extension | Chrome | Time |
|--------|---------|-----------|--------|------|
| `start.bat` | ✅ Start | ✅ Build | ✅ Open | ~30s |
| `rebuild.bat` | ⏭️ Running | ✅ Build | ❌ | ~10s |
| `test.bat` | ♻️ Restart | ✅ Build | ✅ Open | ~35s |
| `stop.bat` | ❌ Stop | ❌ | ❌ | ~1s |
| `menu.bat` | 📋 Choose | 📋 Choose | 📋 Choose | n/a |

---

## 🔍 What Happens Under the Hood

### `start.bat`
```batch
1. Check we're in project root
2. Start backend in new window with title "HMHW Backend"
3. Wait 2 seconds
4. Run npm run build:extension
5. Open chrome://extensions/
6. Show success message
```

### `rebuild.bat`
```batch
1. Run npm run build:extension
2. Check for errors
3. Show build complete message
```

### `test.bat`
```batch
1. Kill all processes with title "HMHW Backend"
2. Wait 1 second
3. Build extension
4. Start new backend
5. Wait 2 seconds
6. Open Chrome
```

### `stop.bat`
```batch
1. Find windows with title "HMHW Backend"
2. Kill all matching processes
3. Show result
```

---

## 🛠️ Customization

### Change Backend Port

Edit `start.bat` and `test.bat`:
```batch
REM Change 8000 to your preferred port
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Add Pre-build Commands

Edit `rebuild.bat` before the build:
```batch
REM Add your commands here
call npm run lint
call npm run build:extension
```

### Auto-open Zillow

Edit `start.bat` at the end:
```batch
start chrome://extensions/
start https://www.zillow.com/homes/for_sale/
```

---

## ✅ Ready for Section 3!

With these batch scripts, you can now:
- ✅ Start everything instantly
- ✅ Rebuild in seconds
- ✅ Test changes rapidly
- ✅ Clean up easily

**Perfect for fast iteration during Section 3 development!**

---

## 🎉 Try It Now!

1. Open Command Prompt in project root
2. Run: `start.bat`
3. Wait ~30 seconds
4. In Chrome: Find "HMHW Coach MVP" → Click RELOAD
5. Click extension icon → Side panel opens
6. Navigate to Zillow listing → See capture banner
7. Test features!

**That's it! 🚀**

---

**See `BATCH_SCRIPTS.md` for full documentation.**

