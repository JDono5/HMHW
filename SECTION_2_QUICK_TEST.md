# Section 2 - Quick Test Guide

## ⚡ 5-Minute Test

### Prerequisites
- ✅ Extension reloaded in Chrome
- ✅ Backend running (optional for this section)

---

## Test 1: Detection (30 seconds)

**Go to Zillow homepage:**
1. Navigate to `zillow.com`
2. Open side panel
3. ✅ No capture banner

**Go to Zillow listing:**
1. Search for any property
2. Click on a listing (URL will have `/homedetails/` or `_zpid/`)
3. Open side panel
4. ✅ See blue "📌 Zillow Listing Detected" banner
5. ✅ See "Capture This Listing" button

---

## Test 2: Capture (1 minute)

1. On Zillow listing page with side panel open
2. Click "Capture This Listing"
3. ✅ Button changes to "Capturing..."
4. ✅ Green success message appears
5. ✅ "📋 Deals (1)" section appears
6. ✅ Deal shows in list with SOURCING badge
7. ✅ Context pill shows "Context: ... — Stage: SOURCING"

---

## Test 3: Multiple Deals (1 minute)

1. Navigate to different Zillow listing
2. Reload side panel (close and reopen)
3. ✅ Capture banner appears again
4. Click "Capture This Listing"
5. ✅ "📋 Deals (2)" updates
6. ✅ Second deal appears
7. ✅ Second deal is selected (blue highlight)
8. Click first deal in list
9. ✅ Context switches to first deal

---

## Test 4: Deal List (30 seconds)

1. With 2+ deals
2. Click "📋 Deals (2)" header
3. ✅ List collapses
4. Click again
5. ✅ List expands
6. Verify each deal shows:
   - ✅ 🏠 Icon
   - ✅ Title (URL-derived)
   - ✅ SOURCING badge (blue)
   - ✅ ✓ on selected deal

---

## Test 5: Context Switching (1 minute)

1. Have 2+ deals captured
2. Select Deal #1
3. ✅ Context pill updates
4. Send chat: "What deal?"
5. ✅ Backend receives deal #1 data
6. Select Deal #2
7. ✅ Context pill updates
8. Send chat: "What deal?"
9. ✅ Backend receives deal #2 data

---

## Test 6: Edge Cases (1 minute)

**Non-Zillow page:**
1. Go to `google.com`
2. ✅ No capture banner
3. ✅ No crashes

**Zillow search (not listing):**
1. Go to Zillow search results page
2. ✅ No capture banner (correctly detects not a listing)

**Multiple clicks:**
1. Click "Capture This Listing"
2. Click again quickly
3. ✅ Button disabled during capture
4. ✅ Only one deal created

---

## ✅ Success Checklist

After testing, verify:

- [ ] Capture banner shows ONLY on Zillow listings
- [ ] Capture creates new deal
- [ ] Deal appears in Deal List
- [ ] Deal is automatically selected
- [ ] Context pill updates
- [ ] Can switch between deals
- [ ] Deal List collapses/expands
- [ ] No crashes on any page
- [ ] Backend receives deal in ChatRequest

**All checked? Section 2 complete!** 🎉

---

## 🐛 Troubleshooting

### Banner doesn't appear on listing
- Check URL contains `/homedetails/` or `_zpid/`
- URL must have 5+ digit property ID
- Reload side panel

### Deal doesn't appear after capture
- Check browser console for errors
- Verify capture completed (success message)
- Check Deals section (may be collapsed)

### Can't switch deals
- Click directly on deal item (not badge)
- Verify blue highlight moves
- Check context pill updates

### Deals disappear after reload
- **Expected behavior!** Deals are in-memory only
- IndexedDB persistence comes in Section 4
- Deals lost on extension reload

---

## 📊 What to Check in Backend

When you send a chat message with a deal selected, backend logs should show:

```
POST /chat HTTP/1.1
```

ChatRequest body includes:
```json
{
  "message": "...",
  "activeUrl": "https://zillow.com/...",
  "deal": {
    "dealId": "uuid...",
    "source": "Zillow",
    "sourceUrl": "https://...",
    "stage": "SOURCING",
    ...
  },
  "messages": [...]
}
```

**The deal object is sent to backend!** ✓

---

## 🎯 Key Behaviors

### Capture Banner Visibility

| Page Type | URL Pattern | Banner? |
|-----------|-------------|---------|
| Homepage | `zillow.com` | ❌ |
| Search | `zillow.com/homes/...` (no ID) | ❌ |
| Listing | `zillow.com/homedetails/.../123456_zpid/` | ✅ |
| Listing | `zillow.com/b/.../12345678/` | ✅ |
| Profile | `zillow.com/profile/...` | ❌ |

### Deal State

- **Storage:** In-memory (`useState`)
- **Persistence:** None (lost on reload)
- **Limit:** Unlimited (no cap)
- **Selection:** Auto-select on capture

### Context Integration

- Deal sent in ChatRequest to backend
- Context pill shows selected deal
- Empty state adapts based on deal

---

**Happy testing!** 🧪

