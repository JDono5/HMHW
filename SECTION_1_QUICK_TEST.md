# Section 1 - Quick Test Guide

## ⚡ 5-Minute Test

### Prerequisites
- ✅ Backend running: `npm run backend`
- ✅ Extension built: `npm run build:extension`
- ✅ Extension loaded in Chrome from `F:\HMHW\apps\extension\dist`

---

## Test 1: Backend Connection (30 seconds)

**Backend Running:**
1. Open side panel → Should show "● Connected" (green)
2. Click ⚙️ → Click "Test Connection"
3. ✅ Should see: "✓ Connection successful!"

**Backend Stopped:**
1. Stop backend (Ctrl+C)
2. Reload side panel
3. ✅ Should show "● Disconnected" (red)
4. ✅ UI still works (no crash)

---

## Test 2: Settings Persistence (1 minute)

1. Open Settings (⚙️)
2. Change URL to `http://127.0.0.1:9999`
3. Click "Save URL"
4. ✅ See: "Backend URL saved successfully!"
5. Close side panel completely
6. Reopen side panel
7. Open Settings
8. ✅ URL should still be `http://127.0.0.1:9999`
9. Change back to `http://127.0.0.1:8000` and save

---

## Test 3: Active URL Display (30 seconds)

1. Navigate to `google.com`
2. Open side panel
3. ✅ Should see: "Active Tab: google.com"
4. Navigate to any Zillow listing
5. ✅ Should see: "Active Tab: zillow.com/..." with blue "Zillow" badge

---

## Test 4: Chat with Context (1 minute)

1. Ensure backend is running
2. Navigate to `zillow.com`
3. Open side panel
4. Type: "What page am I on?"
5. Click Send
6. ✅ Backend responds (check terminal for activeUrl in request)
7. Send another message: "Tell me more"
8. ✅ Should see both messages in transcript

---

## Test 5: Error Handling (1 minute)

1. Stop backend
2. Send a message in chat
3. ✅ Should see: "❌ Network error: ..."
4. ✅ UI doesn't crash
5. ✅ Can still type and interact
6. Start backend
7. Send another message
8. ✅ Works again, shows "● Connected"

---

## Test 6: Multi-Turn Chat (1 minute)

1. Backend running
2. Send: "Hello"
3. Send: "How are you?"
4. Send: "What can you help with?"
5. ✅ Should see 6 messages total (3 user + 3 assistant)
6. ✅ Auto-scrolls to bottom
7. ✅ Each response includes previous context

---

## 🎯 All Tests Pass?

If all 6 tests pass, Section 1 is complete! ✅

### Common Issues

**"● Disconnected" when backend is running:**
- Check backend URL in Settings
- Verify backend is on `http://127.0.0.1:8000`
- Check browser console for CORS errors

**Active URL shows "No active tab":**
- Reload extension
- Check if "tabs" permission is granted
- Try navigating to a different page

**Settings don't persist:**
- Check if "storage" permission is granted
- Check browser console for storage errors
- Try clearing extension storage and setting again

**Chat doesn't send:**
- Check if input is empty
- Check if backend URL is correct
- Look for errors in browser console

---

## 📊 Expected Backend Logs

When you send a chat message, backend terminal should show:

```
INFO:     127.0.0.1:xxxxx - "POST /chat HTTP/1.1" 200 OK
```

The ChatRequest includes:
- `message`: Your message text
- `activeUrl`: Current tab URL (e.g., "https://zillow.com/...")
- `messages`: Array of previous messages

---

## ✅ Success Criteria

- [x] Side panel loads even when backend is offline
- [x] Settings drawer opens and saves URL
- [x] Test Connection button works
- [x] Active URL displays correctly
- [x] Chat transcript maintains history
- [x] Error messages show in chat (not crashes)
- [x] activeUrl is included in ChatRequest
- [x] Multi-turn conversations work

**All criteria met = Section 1 complete!** 🎉

