# Batch Scripts - Quick Reference Card

## 🚀 One Command to Rule Them All

```cmd
start.bat
```
**First startup:** Starts backend + builds extension + opens Chrome

---

## ⚡ Fast Development Loop

### You changed extension code:
```cmd
rebuild.bat
```
Rebuilds extension → Reload in Chrome

### You changed backend code:
*No command needed!* Backend auto-reloads.

### You want a clean restart:
```cmd
test.bat
```
Stops old backend → Rebuilds → Starts fresh

---

## 🛑 Stop Everything

```cmd
stop.bat
```
Kills backend server

---

## 📋 What Each Script Does

| Script | Backend | Extension | Chrome |
|--------|---------|-----------|--------|
| `start.bat` | ✅ Start | ✅ Build | ✅ Open |
| `rebuild.bat` | ⏭️ Keep running | ✅ Build | ❌ |
| `test.bat` | ♻️ Restart | ✅ Build | ✅ Open |
| `stop.bat` | ❌ Stop | ❌ | ❌ |

---

## 💡 Pro Tips

- Backend auto-reloads on code changes (no restart needed!)
- Always reload extension in Chrome after rebuilding
- Check "HMHW Backend" window for server logs
- Backend runs from F drive venv (no C drive space used)

---

**See `BATCH_SCRIPTS.md` for full documentation.**

