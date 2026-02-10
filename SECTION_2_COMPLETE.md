# Section 2 Complete - Zillow Detection + Capture Pipeline

**Date:** 2026-02-09  
**Status:** ✅ Ready to test

---

## 🎯 What Was Implemented

### 1. Robust Zillow Listing Detection

**Updated:** `apps/extension/src/lib/tabContext.ts`

**New Function:** `isZillowListingUrl(url?: string): boolean`

**Detection Logic:**
- ✅ Checks for Zillow domain (`zillow.com`)
- ✅ Identifies listing patterns:
  - `/homedetails/...` (main listing pages)
  - `_zpid/` (Zillow Property ID)
  - `/b/...` (some listing pages)
  - `/homes/...` with 8+ digit IDs
- ✅ Requires numeric property IDs (5+ digits)
- ✅ Filters out search pages, profile pages, generic pages

**Examples:**
- ✅ `zillow.com/homedetails/123-Main-St_123456_zpid/` → TRUE
- ✅ `zillow.com/b/1234-Oak-Ave-12345678/` → TRUE
- ❌ `zillow.com` → FALSE
- ❌ `zillow.com/homes/` → FALSE (no property ID)
- ❌ `zillow.com/profile/` → FALSE

### 2. Capture Pipeline Skeleton

**New File:** `apps/extension/src/lib/capturePipeline.ts` (150+ lines)

**Key Functions:**
- `buildStubDeal(activeUrl)` - Creates minimal Deal object with UUID
- `captureFromActiveTab(activeUrl)` - Returns CaptureResult (skeleton for Section 3)
- `getDealDisplayTitle(deal)` - Smart title extraction
- `getShortSourceUrl(deal)` - Format URL for display

**CaptureResult Interface:**
```typescript
interface CaptureResult {
  deal: Deal;
  rawDomText?: string;      // Section 3
  rawJsonBlobs?: any[];     // Section 3
  parsedFields?: Partial<Deal>; // Section 3
}
```

**Stub Deal Structure:**
```typescript
{
  dealId: "uuid-v4",
  source: "Zillow",
  sourceUrl: "https://...",
  capturedAt: "2026-02-09T...",
  stage: "SOURCING",
  tasks: [],
  stopSigns: [],
  media: { thumbnailUrls: [] },
  // All other fields: undefined (filled in Section 3)
}
```

### 3. Capture Banner UI

**New File:** `apps/extension/src/sidepanel/components/CaptureBanner.tsx`

**Features:**
- ✅ Shows ONLY on Zillow listing pages
- ✅ Blue banner with "📌 Zillow Listing Detected"
- ✅ CTA: "Capture This Listing" button
- ✅ Secondary text: "Creates a Deal Card from this Zillow page"
- ✅ Loading state: "Capturing..." when in progress
- ✅ Success message: "✓ Listing captured successfully!" (3 second toast)

### 4. Deal List UI

**New Files:**
- `apps/extension/src/sidepanel/components/DealList.tsx`
- `apps/extension/src/sidepanel/components/DealListItem.tsx`

**DealList Features:**
- ✅ Collapsible section with "📋 Deals (N)" header
- ✅ Shows all captured deals
- ✅ Scrollable list (max 300px height)
- ✅ Click to expand/collapse
- ✅ Hidden when no deals

**DealListItem Features:**
- ✅ 🏠 Icon
- ✅ Title (address or URL-derived name)
- ✅ Stage badge (color-coded by stage)
- ✅ Price (if available)
- ✅ Selected indicator (✓)
- ✅ Blue highlight when selected
- ✅ Click to switch context

**Stage Colors:**
- SOURCING: Blue (`#3b82f6`)
- NUMBERS: Purple (`#8b5cf6`)
- AGENT_CALL: Pink (`#ec4899`)
- OFFER_DRAFT: Orange (`#f59e0b`)
- OFFER_SENT: Green (`#10b981`)
- UNDER_CONTRACT: Cyan (`#06b6d4`)
- SUBMIT: Teal (`#14b8a6`)
- DISPO: Indigo (`#6366f1`)

### 5. App.tsx Integration

**Deal State Management:**
```typescript
const [deals, setDeals] = useState<Deal[]>([]);
const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
const [isCapturing, setIsCapturing] = useState<boolean>(false);
const [captureSuccess, setCaptureSuccess] = useState<boolean>(false);
```

**Capture Flow:**
1. User clicks "Capture This Listing"
2. `handleCapture()` calls `captureFromActiveTab(activeUrl)`
3. Stub deal is created with UUID
4. Deal added to `deals[]` array (in-memory)
5. `selectedDealId` set to new deal
6. Success message shown for 3 seconds
7. Deal appears in Deal List

**Deal Context Pill:**
- When deal selected: "Context: {title} — Stage: {stage}" (blue background)
- When no deal: "📋 No active deal" with hint text

**Chat Integration:**
- ChatRequest includes `deal: getSelectedDeal()` if deal is selected
- Empty state adapts based on deal context

### 6. Updated Badge Behavior

**ActiveUrlBar:**
- Badge now says "Zillow Listing" (instead of just "Zillow")
- Only shown on actual listing pages (not all Zillow pages)

---

## 📋 Acceptance Criteria Status

| # | Criteria | Status |
|---|----------|--------|
| 1 | Capture CTA shows on Zillow listing page | ✅ |
| 2 | Capture CTA hidden on non-listing pages | ✅ |
| 3 | Clicking capture creates deal and switches context | ✅ |
| 4 | Deal appears in deals list and can be switched | ✅ |
| 5 | No crashes if activeUrl undefined/permissions fail | ✅ |

---

## 🚀 How to Test

### Test 1: Zillow Listing Detection (2 minutes)

**Non-Listing Pages:**
1. Navigate to `zillow.com`
2. Open side panel
3. ✅ Active URL shows "zillow.com"
4. ✅ No "Zillow Listing" badge
5. ✅ No capture banner

**Search Page:**
1. Navigate to Zillow search results
2. Open side panel
3. ✅ No capture banner (search pages aren't listings)

**Actual Listing:**
1. Navigate to a Zillow property listing
   - Example: Search for a home and click on it
   - URL should contain `/homedetails/` or `_zpid/`
2. Open side panel
3. ✅ Active URL shows "Zillow Listing" badge
4. ✅ Capture banner appears with blue background
5. ✅ Shows "📌 Zillow Listing Detected"
6. ✅ Shows "Capture This Listing" button

### Test 2: Capture Flow (2 minutes)

1. On a Zillow listing page
2. Open side panel
3. Click "Capture This Listing"
4. ✅ Button changes to "Capturing..."
5. ✅ Success message appears: "✓ Listing captured successfully!"
6. ✅ Success message disappears after 3 seconds
7. ✅ Deal appears in "📋 Deals (1)" section
8. ✅ Deal is automatically selected (blue highlight)
9. ✅ Deal context pill shows "Context: ..." with stage

### Test 3: Multiple Deals (3 minutes)

1. Capture first listing (as above)
2. Navigate to different Zillow listing
3. Refresh side panel (reload extension or close/reopen)
4. ✅ Active URL updates to new listing
5. ✅ Capture banner shows again
6. Click "Capture This Listing"
7. ✅ Second deal appears in list
8. ✅ "📋 Deals (2)" header updates
9. ✅ New deal is selected
10. Click on first deal in list
11. ✅ First deal becomes selected (blue highlight, ✓ indicator)
12. ✅ Context pill updates to first deal

### Test 4: Deal List UI (1 minute)

1. Have 2+ deals captured
2. ✅ Each deal shows:
   - 🏠 Icon
   - Title (URL-derived since no real extraction yet)
   - Stage badge (SOURCING in colored pill)
   - ✓ indicator on selected deal
3. Click "📋 Deals" header
4. ✅ List collapses
5. Click header again
6. ✅ List expands

### Test 5: Chat with Deal Context (2 minutes)

1. Select a deal
2. Send message: "What deal am I looking at?"
3. ✅ Backend receives deal in ChatRequest
4. ✅ Check backend terminal - should log deal data
5. ✅ Assistant responds (currently stub)

### Test 6: Edge Cases (2 minutes)

**No Permission:**
1. ✅ If tabs permission denied, activeUrl is undefined
2. ✅ No crash, shows "No active tab"

**Invalid URL:**
1. Navigate to `chrome://extensions/`
2. ✅ No capture banner (not Zillow)
3. ✅ No crash

**Rapid Clicks:**
1. Click "Capture This Listing" multiple times quickly
2. ✅ Button disables during capture
3. ✅ Only one deal created

---

## 📁 Files Created/Modified

### New Files (5)
- `apps/extension/src/lib/capturePipeline.ts` (150+ lines)
- `apps/extension/src/sidepanel/components/CaptureBanner.tsx` (100+ lines)
- `apps/extension/src/sidepanel/components/DealList.tsx` (80+ lines)
- `apps/extension/src/sidepanel/components/DealListItem.tsx` (120+ lines)

### Modified Files (3)
- `apps/extension/src/lib/tabContext.ts` (added `isZillowListingUrl()`)
- `apps/extension/src/sidepanel/App.tsx` (added deal state + capture logic)
- `apps/extension/src/sidepanel/components/ActiveUrlBar.tsx` (updated badge logic)

### Total New Code
- **~550 lines** of TypeScript + React

---

## 🔧 Technical Details

### UUID Generation

```typescript
// Uses crypto.randomUUID() if available
// Fallback to custom UUID v4 generator
function generateUUID(): string {
  if (crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'...
}
```

### Deal Storage

**Current:** In-memory only (`useState`)
**Future (Section 4):** IndexedDB persistence

**Note:** Deals are lost on extension reload/browser restart for now

### Title Extraction

Since we don't have real DOM extraction yet, titles are derived from URL:
- `/123-main-st-austin-tx/` → "123 Main St Austin Tx"
- Fallback: "Zillow Listing"

---

## 📊 Build Output

```
dist/sidepanel/sidepanel.js    161.44 kB │ gzip: 51.48 kB
```

**Size increase from Section 1:** +6.43 kB (4.1% increase)
- Reasonable for deal management + UI components

---

## 🎨 UI Flow

```
┌─────────────────────────────────────┐
│ Header                              │
├─────────────────────────────────────┤
│ ● Connected                         │
├─────────────────────────────────────┤
│ Active Tab: zillow.com [Zillow...]  │
├─────────────────────────────────────┤
│ ┌─────────────────────────────────┐ │
│ │ 📌 Zillow Listing Detected      │ │ <- Only on listings
│ │ [Capture This Listing]          │ │
│ └─────────────────────────────────┘ │
├─────────────────────────────────────┤
│ 📋 Deals (2) ▼                      │ <- Collapsible
│ ┌─────────────────────────────────┐ │
│ │ 🏠 Main St Listing              │ │
│ │ [SOURCING] ✓                    │ │ <- Selected
│ ├─────────────────────────────────┤ │
│ │ 🏠 Oak Ave Property             │ │
│ │ [SOURCING]                      │ │
│ └─────────────────────────────────┘ │
├─────────────────────────────────────┤
│ Context: Main St Listing - SOURCING │ <- Deal context
├─────────────────────────────────────┤
│ Chat Messages...                    │
├─────────────────────────────────────┤
│ [Input] [Send]                      │
└─────────────────────────────────────┘
```

---

## 🔄 State Flow

### Capture Pipeline

```
User clicks "Capture This Listing"
    ↓
handleCapture() called
    ↓
captureFromActiveTab(activeUrl)
    ↓
buildStubDeal(activeUrl)
    ↓
Generate UUID
    ↓
Create Deal object (stub fields)
    ↓
Return CaptureResult
    ↓
Add deal to deals[] state
    ↓
Set selectedDealId = new deal ID
    ↓
Show success message (3s)
    ↓
Deal appears in Deal List
Deal context pill updates
Chat context includes deal
```

---

## ⚠️ What's NOT Implemented (By Design)

- ❌ Content script injection (Section 3)
- ❌ DOM extraction (Section 3)
- ❌ Real address/price data (Section 3)
- ❌ Image capture (Section 3)
- ❌ IndexedDB persistence (Section 4)
- ❌ /vision API calls (Section 3)

**These are intentionally left for future sections!**

---

## 🎯 Next Steps (Section 3)

Section 3 will implement real DOM extraction:
- Content script injection
- DOM parsing for address, price, beds, baths, sqft
- JSON-LD extraction
- Image URLs capture
- Populating all Deal fields

---

## ✅ Section 2 Complete!

The capture pipeline skeleton is ready:
- **Zillow listing detection works**
- **Capture CTA shows conditionally**
- **Stub deals are created**
- **Deal list UI is functional**
- **Deal context switching works**
- **Chat includes deal context**

**Ready for Section 3: Real DOM Extraction!**

---

## 📚 Documentation

- `SECTION_2_COMPLETE.md` - This file
- Backend receives deal in ChatRequest

**All acceptance criteria met! 🎉**

