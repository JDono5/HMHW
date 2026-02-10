# Debug Guide for Address Extraction

## What I Changed

I've added extensive debug logging to the Zillow extractor and updated the address selectors to include modern Zillow patterns (2026).

### New Address Selectors Added:
1. `h1[data-testid="hdp-address-wrapper"]` - Modern Zillow pattern
2. `h1[class*="StyledHeading"]` - Styled components pattern
3. `h1.Text-c11n-8-107-0__sc-aiai24-0` - Current class naming
4. `header h1` and `main h1` - Generic fallbacks

### URL-Based Fallback:
If all DOM selectors fail, the extractor now parses the address from the URL:
- Example: `/homedetails/123-Main-St-Austin-TX-78701/12345_zpid/`
- Converts to: `123 Main St Austin TX 78701`

### Debug Logging Added:
- URL being extracted
- Which selectors matched
- What text was found
- Final extraction results with warnings

## How to Test

1. **Reload the extension** in Chrome:
   - Go to `chrome://extensions/`
   - Click the reload icon on the "HMHW Coach MVP" extension

2. **Navigate to a Zillow listing** (or refresh if already there)

3. **Open Chrome DevTools**:
   - Press F12 or Ctrl+Shift+I
   - Go to the "Console" tab
   - **IMPORTANT**: Clear the console to see only new logs

4. **Click "Capture This Listing"** in the side panel

5. **Look for debug output** in the console:
   ```
   [HMHW Extractor] Starting Zillow DOM extraction on: https://...
   [HMHW Extractor] Searching for address with selectors: [...]
   [HMHW Extractor] Selector "..." matched: ...
   [HMHW Extractor] Found address: 123 Main St
   [HMHW Extractor] Extraction complete. Results: {...}
   ```

## Expected Behavior

With the URL fallback, you should now see:
- **Deal title** should show an actual address (even if it's from the URL)
- **Console logs** showing which extraction method worked
- **Warnings** if DOM extraction failed but URL fallback succeeded

## What to Look For

1. **If address is now showing correctly:**
   - ✅ Success! The URL fallback is working
   - Check console to see if it says "Address extracted from URL"
   - We can then investigate why DOM extraction failed

2. **If address is still "homedetails":**
   - Share the console output (especially the `[HMHW Extractor]` logs)
   - Share the Zillow URL you're testing on
   - We'll investigate further

3. **If you don't see ANY `[HMHW Extractor]` logs:**
   - The content script might not be injecting
   - Check for permission errors in console

## Quick Test Command

Rebuild and reload quickly:
```bash
rebuild.bat
```

Then reload the extension in Chrome and try capturing again.

## What to Share With Me

If it's still not working, please share:
1. The full console output (copy/paste the `[HMHW Extractor]` logs)
2. The Zillow URL you're testing on
3. A screenshot of the deal list showing the title

This will help me diagnose the exact issue and provide a targeted fix.


