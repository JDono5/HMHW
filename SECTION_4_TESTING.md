# Section 4: IndexedDB Persistence - Testing Guide

## 🎯 What Was Implemented

Section 4 adds **IndexedDB persistence** for deals and app state, replacing the previous in-memory-only storage.

### New Features:
1. **Persistent Deal Storage** - Deals survive extension reloads
2. **Selected Deal Persistence** - Remembers which deal you were viewing
3. **Delete Deal Functionality** - Remove deals with a trash icon
4. **Graceful Degradation** - Falls back to in-memory if IndexedDB fails
5. **Auto-Load on Mount** - Automatically loads all deals when side panel opens

### Files Created:
- `apps/extension/src/storage/idb.ts` - Generic IndexedDB helpers
- `apps/extension/src/storage/dealsDb.ts` - Deal-specific CRUD operations
- `apps/extension/src/storage/appStateDb.ts` - App state storage (selectedDealId, etc.)

### Files Modified:
- `apps/extension/src/sidepanel/App.tsx` - Wired in persistence
- `apps/extension/src/sidepanel/components/DealList.tsx` - Added delete handler
- `apps/extension/src/sidepanel/components/DealListItem.tsx` - Added trash icon button

---

## 🧪 Testing Instructions

### Test 1: Deals Persist After Reload ✅

**Steps:**
1. Navigate to a Zillow listing page
2. Open the HMHW Coach side panel
3. Click "Capture This Listing" to capture at least 2 deals from different pages
4. **Close the side panel** (X button in Chrome)
5. **Reopen the side panel** (click extension icon)
6. **Verify:** Both deals should still be visible in the Deals list

**Expected Result:** All captured deals persist and reappear after closing/reopening.

---

### Test 2: Selected Deal Persists ✅

**Steps:**
1. Capture multiple deals (or use existing deals from Test 1)
2. Click on the **second deal** in the list to select it
3. Verify the deal is selected (blue highlight, checkmark)
4. Note the "Context" section at the bottom shows the selected deal
5. **Close and reopen the side panel**
6. **Verify:** The second deal is still selected

**Expected Result:** The selected deal is remembered across sessions.

---

### Test 3: Delete Deal ✅

**Steps:**
1. Ensure you have at least 2 deals in the list
2. Note the currently selected deal
3. Hover over a deal in the list - you should see a 🗑️ trash icon
4. Click the trash icon
5. Confirm the deletion in the popup dialog
6. **Verify:** The deal disappears from the list immediately
7. **Close and reopen the side panel**
8. **Verify:** The deleted deal does not reappear

**Expected Result:** Deleted deals are gone permanently.

---

### Test 4: Delete Selected Deal (Auto-Selection) ✅

**Steps:**
1. Ensure you have at least 2 deals
2. Select the **first deal** (top of the list)
3. Click the trash icon on the first deal
4. Confirm deletion
5. **Verify:** The extension automatically selects the next most recent deal

**Expected Result:** When deleting the selected deal, the next deal is auto-selected.

---

### Test 5: Delete All Deals ✅

**Steps:**
1. Delete all deals one by one using the trash icon
2. **Verify:** The "Deals" section disappears when no deals remain
3. **Verify:** The context section shows "📋 No active deal"
4. Capture a new deal
5. **Verify:** The new deal appears and is auto-selected

**Expected Result:** Extension handles empty state gracefully.

---

### Test 6: Deal List Order (Newest First) ✅

**Steps:**
1. Capture Deal A from Listing 1
2. Wait 5 seconds
3. Capture Deal B from Listing 2
4. **Verify:** Deal B appears at the top of the list (above Deal A)
5. Close and reopen side panel
6. **Verify:** Order is preserved (Deal B still on top)

**Expected Result:** Deals are sorted by capture time, newest first.

---

### Test 7: Database Error Handling (Optional) ⚠️

**Steps:**
1. Open Chrome DevTools (F12) → Console tab
2. Type: `indexedDB.deleteDatabase('hmhw_coach_mvp')` and press Enter
3. **Immediately** try to capture a new deal
4. **Verify:** A warning banner appears: "⚠️ Failed to load deals. Using in-memory storage."
5. **Verify:** Capture still works (in-memory fallback)
6. **Verify:** Deals do NOT persist after reload (expected behavior for fallback)

**Expected Result:** Extension continues to work even if IndexedDB fails.

---

## 🔍 Console Logs to Watch For

Open Chrome DevTools (F12) → Console tab to see debug output:

```
[App] Loading deals from IndexedDB...
[DealsDB] Upgrading database from v0 to v1
[DealsDB] Created "deals" object store with indexes
[DealsDB] Created "app_state" object store
[App] Loaded 2 deals from IndexedDB
[AppStateDB] Retrieved state: selectedDealId "deal-123..."
[DealsDB] Upserted deal: deal-456...
[App] Deal persisted to IndexedDB
[AppStateDB] Set state: selectedDealId "deal-456..."
[DealsDB] Deleted deal: deal-456...
```

---

## ✅ Acceptance Checklist

- [ ] **Test 1:** Capture 2 deals, reload extension → both deals still exist
- [ ] **Test 2:** Selected deal persists after closing and reopening side panel
- [ ] **Test 3:** Delete a deal → it disappears and does not return after reload
- [ ] **Test 4:** List order is newest first (by capturedAt)
- [ ] **Test 5:** No UI crashes if DB fails; show warning and still allow capture

---

## 🐛 Troubleshooting

### Issue: Deals not persisting after reload
**Solution:** 
- Check Console for errors
- Verify IndexedDB is not disabled in Chrome settings
- Try: `chrome://settings/content/all` → search "zillow" → ensure storage is allowed

### Issue: "Failed to load deals" warning
**Solution:**
- This is the fallback mode (in-memory only)
- Check if IndexedDB quota is exceeded: DevTools → Application → Storage
- Clear storage: DevTools → Application → IndexedDB → right-click → Delete

### Issue: Delete button not visible
**Solution:**
- Hover over the deal item to see the trash icon
- It has 50% opacity by default
- Ensure you're using the latest build: `rebuild.bat`

---

## 📊 Database Structure

You can inspect the IndexedDB in Chrome DevTools:

1. Open DevTools (F12)
2. Go to **Application** tab
3. Expand **IndexedDB** → **hmhw_coach_mvp**
4. Click **deals** to see all stored deals
5. Click **app_state** to see stored keys (selectedDealId, etc.)

---

## 🚀 Next Steps After Testing

Once all tests pass, you're ready for:
- **Section 5:** Image blob caching for offline access
- **Section 6:** Real LLM integration (OpenAI/Anthropic)
- **Section 7:** Vision API for property photo analysis
- **Section 8:** Advanced task management and stop sign detection

---

## Quick Rebuild & Test

```bash
# Rebuild extension
rebuild.bat

# Then in Chrome:
# 1. Go to chrome://extensions/
# 2. Click reload button on HMHW Coach MVP
# 3. Close and reopen side panel
# 4. Run tests above
```

Good luck with testing! 🎉

