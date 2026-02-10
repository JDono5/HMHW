# 🔧 Image Extraction Fix - Testing Guide

## What Was Fixed

Updated the Zillow image extractor with:
- ✅ **Better selectors** for 2026 Zillow page structure
- ✅ **Multiple fallback methods** (gallery, picture elements, all imgs)
- ✅ **Comprehensive debug logging** to see what's happening
- ✅ **Fixed filter** to allow both "zillow" and "zillowstatic" domains
- ✅ **Warnings** if no images found

---

## 🧪 Testing Steps

### 1. Reload Extension
```bash
# In Chrome
1. Go to chrome://extensions/
2. Click reload button on "HMHW Coach MVP"
```

### 2. Clear Old Data (Important!)
The old captures don't have image URLs, so we need fresh ones:

**Option A: Delete old deals**
- Click 🗑️ on each deal in the side panel

**Option B: Clear all storage**
1. DevTools (F12) → Application tab
2. IndexedDB → `hmhw_coach_mvp` → Right-click → Delete
3. Reload extension

### 3. Capture Fresh Deal

1. **Navigate to a Zillow listing** (make sure it has photos!)
   - Example: Search "homes for sale" on Zillow
   - Click any listing with photos

2. **Wait for page to fully load** (see photos on screen)

3. **Open side panel** (click extension icon)

4. **Click "Capture This Listing"**

5. **Watch the Console** (F12 → Console tab):
   - Filter for: `HMHW Extractor`
   - You should see:
     ```
     [HMHW Extractor] Starting image extraction...
     [HMHW Extractor] Selector "picture img" found X images
     [HMHW Extractor] Total unique valid images found: X
     ```

6. **Wait 5-10 seconds** for background image caching

7. **Check the deal list** - you should see a thumbnail!

---

## 🔍 Debugging

### Console Filter
Type in console filter box: `HMHW`

This shows only our logs, filtering out Zillow's noise.

### Expected Console Output
```
[HMHW Extractor] Starting Zillow DOM extraction on: https://...
[HMHW Extractor] Starting image extraction...
[HMHW Extractor] Selector "picture img" found 15 images
[HMHW Extractor] Selector "img[src*="zillowstatic"]" found 20 images
[HMHW Extractor] Total unique valid images found: 12
[HMHW Extractor] Extraction complete. Results: {
  addressFull: "123 Main St",
  price: 385000,
  imageCount: 12,
  ...
}
[ImagePipeline] Starting image caching for deal deal-abc...
[ImagesDB] Upserted image: img_xyz (45000 bytes)
[ImagePipeline] Cached HERO thumbnail: 256x192, 45000 bytes
```

### If Still No Images

**Check 1:** Are images on the Zillow page?
- You should see property photos when viewing the page
- Scroll to make sure lazy-loaded images appear

**Check 2:** Console shows 0 images found?
- Run this in console:
  ```javascript
  document.querySelectorAll('img[src*="zillow"]').length
  ```
- If it returns 0, Zillow changed their structure again

**Check 3:** Try different listing
- Some listings might not have photos
- Try a listing with a photo gallery

---

## ✅ Success Indicators

You'll know it worked when you see:
1. ✅ Console logs showing "X images found"
2. ✅ `[ImagePipeline]` logs showing caching progress
3. ✅ Thumbnail appears in deal list
4. ✅ Close/reopen panel → thumbnail still there

---

## 🚑 If It Still Doesn't Work

Share this in console (with Zillow listing open):

```javascript
// Quick diagnostic
const results = {
  totalImgs: document.querySelectorAll('img').length,
  zillowImgs: document.querySelectorAll('img[src*="zillow"]').length,
  pictureImgs: document.querySelectorAll('picture img').length,
  sampleUrl: document.querySelector('img[src*="zillow"]')?.src || 'none'
};
console.log('Image Diagnostic:', results);
```

Copy the output and share it - this will tell me exactly what selectors to use!

---

## 📸 Expected Result

After capture, your deal list should show:
- Small thumbnail image (48x48px)
- Actual property photo
- No more gray placeholder boxes
- Instant loading after reload

Let's test it! 🚀

