# HMHW Coach MVP - Batch Scripts

Quick start scripts for Windows to speed up development and testing.

## 📁 Available Scripts

### `start.bat` - Full Startup
**Use:** First startup of the day or fresh start

**What it does:**
1. Starts backend server in new window (F drive venv)
2. Builds extension to `dist/`
3. Opens Chrome extensions page

**Run:**
```cmd
start.bat
```

Then in Chrome: Click RELOAD on extension → Open side panel

---

### `rebuild.bat` - Quick Rebuild
**Use:** After making changes to extension code

**What it does:**
1. Rebuilds extension only
2. Keeps backend running

**Run:**
```cmd
rebuild.bat
```

Then in Chrome: Click RELOAD on extension

---

### `test.bat` - Full Test Cycle
**Use:** Clean restart for testing (stops old processes)

**What it does:**
1. Stops old backend processes
2. Rebuilds extension
3. Starts fresh backend
4. Opens Chrome extensions page

**Run:**
```cmd
test.bat
```

Perfect for testing after making changes to both frontend and backend.

---

### `stop.bat` - Stop Backend
**Use:** When you want to stop the backend server

**What it does:**
1. Kills backend process

**Run:**
```cmd
stop.bat
```

---

## 🚀 Typical Workflow

### Morning Startup
```cmd
start.bat
```
Wait for build → Reload extension in Chrome → Start testing

### During Development

**Changed extension code:**
```cmd
rebuild.bat
```
Reload extension in Chrome

**Changed backend code:**
- No action needed! Backend auto-reloads (`--reload` flag)
- Just wait ~1 second for reload

**Changed both or want fresh start:**
```cmd
test.bat
```

### End of Day
```cmd
stop.bat
```
Or just close the "HMHW Backend" terminal window

---

## 🎯 Quick Reference

| Task | Command | Reload Extension? |
|------|---------|-------------------|
| First startup | `start.bat` | Yes |
| Changed extension | `rebuild.bat` | Yes |
| Changed backend | (none) | No |
| Clean restart | `test.bat` | Yes |
| Stop backend | `stop.bat` | No |

---

## 💡 Tips

**Backend auto-reload:**
Backend has `--reload` flag, so changes to Python files automatically restart the server. No need to manually restart!

**Extension reload:**
After rebuilding, always click RELOAD in Chrome extensions page. The side panel will automatically refresh.

**Check backend logs:**
Backend runs in a separate window titled "HMHW Backend". Check it for errors or request logs.

**Multiple instances:**
If you run `start.bat` multiple times, you'll get multiple backend instances. Use `stop.bat` first if unsure.

**Build errors:**
If build fails, the script will pause and show the error. Fix it and run again.

---

## 🐛 Troubleshooting

**Backend won't start:**
- Check if port 8000 is already in use
- Run `stop.bat` to kill old processes
- Check venv exists: `apps\backend\venv\`

**Extension won't build:**
- Check for TypeScript errors
- Run `npm install` if dependencies missing
- Check `apps\extension\src\` files

**Chrome won't open:**
- Script tries to open `chrome://extensions/`
- If it doesn't work, manually navigate there

**Backend window closes immediately:**
- Check Python is installed
- Check venv is created: `apps\backend\venv\`
- Run `npm run backend:setup` to recreate venv

---

## ⚡ One-Line Testing

For ultra-fast testing during Section 3:

```cmd
test.bat && timeout /t 5
```

This will:
1. Stop old backend
2. Rebuild everything
3. Start fresh backend
4. Open Chrome
5. Wait 5 seconds for you to reload extension

Then you can immediately test your latest changes!

---

**Happy testing!** 🚀

