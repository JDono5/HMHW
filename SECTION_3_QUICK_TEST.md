# Section 3 - Quick Test Guide

## ⚡ Test Real DOM Extraction in 3 Minutes

### Step 1: Reload Extension (30 seconds)

```cmd
# Rebuild if needed
rebuild.bat
```

**In Chrome:**
1. Go to `chrome://extensions/`
2. Find "HMHW Coach MVP"
3. Click **RELOAD** button
4. ✅ Extension reloaded

### Step 2: Capture Real Listing (1 minute)

1. **Navigate to Zillow:**
   - Go to `zillow.com`
   - Search: "homes for sale" + your city
   - Click on ANY listing

2. **Open Side Panel:**
   - Click extension icon
   - ✅ Side panel opens

3. **Capture:**
   - Click "Capture This Listing"
   - Wait ~1-2 seconds
   - ✅ Success message appears

### Step 3: Verify Extracted Data (1 minute)

**Check Deal Title:**
```
BEFORE Section 3: "homedetails" or "Zillow Listing"
AFTER Section 3:  "123 Main St, Austin, TX 78701" ← REAL ADDRESS!
```

**Check Deal Details:**
- ✅ Shows SOURCING badge
- ✅ Shows price (if available): "$450,000"
- ✅ Context pill shows real address

**Check Tasks:**
Click on the deal → Tasks appear:
- ✅ "Call agent: HVAC/roof/water heater ages"
- ✅ "Run Section 8 rent check by ZIP..."
- ✅ Maybe "Confirm ZIP code" if data missing

**Check Console (Optional):**
1. Right-click side panel → Inspect
2. Console tab
3. Look for extraction logs
4. Should show: parsedFields, warnings, etc.

---

## 🎯 What to Expect

### Full Data Extraction:
```
addressFull: "123 Main St, Austin, TX"
city: "Austin"
state: "TX"  
zip: "78701"
price: 450000
beds: 3
baths: 2
sqft: 1500
propertyType: "Single Family"
yearBuilt: 2015
descriptionText: "Beautiful home with..."
factsFeaturesText: "Features: Hardwood floors..."
media: {
  heroImageUrl: "https://photos.zillowstatic.com/...",
  thumbnailUrls: [12 image URLs]
}
```

### Partial Data (Some Listings):
```
addressFull: "123 Main St" ✓
price: undefined (shows "Contact for price")
beds: 3 ✓
baths: 2 ✓
sqft: undefined (not listed)
...
```
**Still works!** Tasks generated for missing fields.

---

## 🧪 Test Different Listing Types

### Test 1: Standard Listing
- Active listing with full details
- ✅ All fields extracted

### Test 2: Coming Soon
- Limited information available
- ✅ Extracts what's available
- ✅ Tasks for missing data

### Test 3: High-End Listing
- "Contact for price"
- ✅ Still captures address/beds/baths
- ✅ Price task generated if missing

### Test 4: Multiple Captures
- Capture 3 different listings
- ✅ Each shows unique address
- ✅ Each has different data
- ✅ Can switch between them

---

## ✅ Success Checklist

After testing:

- [ ] Deal title shows REAL ADDRESS (not "homedetails")
- [ ] Price badge shows if available
- [ ] Context pill shows real address
- [ ] Tasks automatically generated
- [ ] Multiple captures work
- [ ] No crashes or errors
- [ ] Console shows extraction success

**All checked? Section 3 works!** ✅

---

## 🐛 Troubleshooting

### "homedetails" Still Shows

**Cause:** Extension not reloaded
**Fix:** 
1. `chrome://extensions/`
2. Click RELOAD
3. Try again

### No Data Extracted

**Cause:** Permission issue or script injection failed
**Fix:**
1. Check console for errors
2. Verify Zillow URL is a listing page (has `/homedetails/` or `_zpid/`)
3. Reload extension

### "Capturing..." Hangs

**Cause:** Script injection timeout
**Fix:**
1. Close side panel
2. Reopen side panel
3. Try again
4. Check console for errors

### Tasks Not Generated

**Cause:** Deal extraction succeeded but task logic issue
**Fix:** Check console - tasks should always generate

---

## 📊 Compare Before/After

| Feature | Section 2 | Section 3 |
|---------|-----------|-----------|
| Deal Title | "homedetails" | "123 Main St, Austin, TX" |
| Price | undefined | $450,000 |
| Beds/Baths | undefined | 3 bd • 2 ba |
| Tasks | [] | [5+ tasks] |
| Images | [] | [12 URLs] |
| Description | undefined | "Beautiful home..." |

**Massive improvement!** 🎉

---

## 🚀 Next: Test Chat with Real Data

1. Capture a listing
2. Send message: "Tell me about this property"
3. Backend receives FULL deal data
4. Check backend terminal - see all extracted fields!

---

**Ready? Run `rebuild.bat` and test!** 🏠

