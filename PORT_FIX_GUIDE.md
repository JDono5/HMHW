# Port Conflict Prevention Guide

## What Happened?

The backend server (running on port 8000) didn't shut down properly, creating "zombie" processes that prevented new instances from starting. This caused the "port already in use" error.

## How We Fixed It (No Admin Required!)

### 1. **Auto-Cleanup in start.bat**
Every time you run `start.bat`, it now automatically:
- Scans for processes using port 8000
- Terminates them gracefully
- Starts a fresh backend instance

```batch
# Auto-cleanup code in start.bat
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8000 ^| findstr LISTENING') do (
    taskkill /F /PID %%a
)
```

### 2. **Robust stop.bat**
Updated to use 3 methods to ensure clean shutdown:
1. Kill by window title (`HMHW-Backend-Server`)
2. Kill by port (find PID using netstat)
3. Kill uvicorn processes

### 3. **Emergency cleanup.bat**
New dedicated script for fixing port conflicts:
```cmd
cleanup.bat   # Interactive cleanup utility
```

### 4. **Health Check**
New `health.bat` script to verify backend status:
```cmd
health.bat    # Check if backend is running
```

## How to Use

### Normal Workflow
```cmd
menu.bat      # Choose option 1 (start.bat)
              # Auto-cleanup runs automatically
```

### If Port Error Occurs
```cmd
cleanup.bat   # Emergency cleanup
start.bat     # Start fresh
```

### Check Backend Status
```cmd
health.bat    # Verify backend is running
```

## Why This Works Without Admin

These commands work without admin rights because:

1. **`netstat -ano`** - Read port information (no admin needed)
2. **`taskkill /F /PID <id>`** - Kill processes you own (no admin needed)
3. **Window title matching** - Works for processes started by you

The key is that you **own** these processes, so Windows allows you to terminate them without elevation.

## Prevention Tips

1. **Always use stop.bat** before closing terminal windows
2. **Use start.bat** (includes auto-cleanup)
3. **Don't manually close backend windows** - use Ctrl+C or stop.bat
4. **If in doubt, run cleanup.bat** before starting

## Technical Details

### Process Tracking
- Backend window is now named `HMHW-Backend-Server` (consistent)
- Scripts track by both window title AND port number
- Multiple fallback methods ensure cleanup succeeds

### Port Detection
```batch
# Find all PIDs listening on port 8000
netstat -ano | findstr :8000 | findstr LISTENING
# Returns: TCP    127.0.0.1:8000    0.0.0.0:0    LISTENING    PID
```

### Graceful Termination
```batch
taskkill /F /PID <pid>
# /F = Force terminate
# No admin needed if you own the process
```

## Updated Scripts Summary

| Script | Purpose | Auto-Cleanup |
|--------|---------|--------------|
| `start.bat` | Start everything | ✅ Yes |
| `stop.bat` | Stop backend | N/A |
| `cleanup.bat` | Emergency fix | ✅ Yes |
| `health.bat` | Check status | N/A |
| `menu.bat` | Interactive menu | Via options |
| `test.bat` | Clean restart | ✅ Yes (via stop) |
| `rebuild.bat` | Extension only | N/A |

## NPM Scripts Updated

```json
{
  "backend:stop": "Kill processes on port 8000",
  "backend:health": "Check backend health endpoint"
}
```

## This Should Never Happen Again

The combination of:
1. Auto-cleanup in `start.bat`
2. Robust multi-method `stop.bat`
3. Emergency `cleanup.bat`
4. Consistent window naming

...ensures port conflicts are automatically prevented and easily fixed without admin rights.

## Quick Reference

**Port conflict? Run this:**
```cmd
cleanup.bat
start.bat
```

**Normal startup:**
```cmd
start.bat    # Just works now!
```

**Clean shutdown:**
```cmd
stop.bat     # Use before closing anything
```
