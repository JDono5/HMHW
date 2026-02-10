# How to Reload & Test the Extension

## 🔄 Step-by-Step Reload Guide

### Step 1: Open Chrome Extensions Page

**Method 1:**
- Type `chrome://extensions/` in address bar
- Press Enter

**Method 2:**
- Click ⋮ (three dots) → Extensions → Manage Extensions

### Step 2: Find HMHW Coach MVP

Look for the extension card that says:
```
HMHW Coach MVP
AI-powered real estate deal analysis assistant
```

### Step 3: Click Reload Button

- Find the circular arrow icon (🔄) on the extension card
- Click it
- Extension will reload with new code

### Step 4: Open Side Panel

**Method 1:**
- Click the extension icon in Chrome toolbar (top right)
- Side panel opens on the right side

**Method 2:**
- Right-click extension icon → "Open side panel"

---

## 🎯 What to Expect After Reload

### You Should See:

1. **Header**
   - "HMHW Coach MVP" title
   - ⚙️ Settings icon (top right)

2. **Connection Status Bar**
   - "Backend: ● Connected" (green) if backend is running
   - "Backend: ● Disconnected" (red) if backend is down
   - Last check timestamp

3. **Active URL Bar**
   - "Active Tab: [current page URL]"
   - Blue "Zillow" badge if on Zillow

4. **Deal Context Pill**
   - "📋 No active deal"
   - "Capture a Zillow listing to get started"

5. **Chat Area**
   - Welcome message if no messages
   - Previous messages if you've chatted before

6. **Input Area**
   - Text input box
   - "Send" button

---

## ✅ Quick Verification

After reloading, verify these work:

### 1. Settings (10 seconds)
- Click ⚙️ icon
- Drawer slides in from right
- Shows backend URL
- Has "Save URL" and "Test Connection" buttons
- Click outside to close

### 2. Connection Status (5 seconds)
- Should show current connection state
- Green "● Connected" if backend running
- Red "● Disconnected" if backend down

### 3. Active URL (5 seconds)
- Should show current tab URL
- Navigate to different page
- Reload side panel
- URL should update

### 4. Chat (10 seconds)
- Type "Hello"
- Press Enter or click Send
- Should see your message
- Should see assistant response
- Should see "● Connected" status

---

## 🐛 Troubleshooting

### Extension Won't Reload
- Try removing and re-adding:
  1. Click "Remove" on extension
  2. Click "Load unpacked"
  3. Select `F:\HMHW\apps\extension\dist`

### Side Panel Won't Open
- Check if extension is enabled
- Try clicking extension icon again
- Check browser console for errors (F12)

### Shows "● Disconnected" When Backend is Running
- Open Settings (⚙️)
- Verify URL is `http://127.0.0.1:8000`
- Click "Test Connection"
- Check error message

### Active URL Shows "No active tab"
- Reload extension
- Navigate to a different page
- Reload side panel

### Chat Won't Send
- Check if backend is running
- Check connection status
- Look for errors in browser console
- Verify backend URL in settings

---

## 🔍 Browser Console

To see detailed logs:

1. Open side panel
2. Right-click anywhere in side panel
3. Click "Inspect"
4. DevTools opens
5. Click "Console" tab

**Useful for debugging:**
- Network errors
- Storage errors
- Permission issues
- JavaScript errors

---

## 📊 Backend Terminal

When you send a chat message, backend should log:

```
INFO:     127.0.0.1:xxxxx - "POST /chat HTTP/1.1" 200 OK
```

If you see errors, check:
- Backend is running on correct port (8000)
- No CORS errors
- Request body is valid JSON

---

## ✅ Success Checklist

After reload, verify:

- [ ] Extension appears in Chrome
- [ ] Side panel opens
- [ ] Shows connection status
- [ ] Shows active URL
- [ ] Settings drawer works
- [ ] Test Connection works
- [ ] Chat sends messages
- [ ] Chat receives responses
- [ ] No errors in console

**All checked? You're ready to use Section 1!** 🎉

---

## 🚀 Next: Test Section 1 Features

See `SECTION_1_QUICK_TEST.md` for detailed test scenarios.

**Happy testing!** 🧪

