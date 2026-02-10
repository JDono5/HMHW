/**
 * Zillow DOM Extractor v2 - Runs in the context of a Zillow listing page
 * Uses DOM selectors + __NEXT_DATA__ fallback for robustness
 */

import type { Deal } from '@hmhw/shared';

export interface ExtractedZillowData {
  parsedFields: Partial<Deal>;
  media: {
    heroImageUrl?: string;
    thumbnailUrls: string[];
  };
  rawDomText: string;
  parserVersion: string;
  warnings: string[];
}

/**
 * Main extraction function - ALL HELPERS MUST BE INSIDE FOR chrome.scripting.executeScript
 */
export async function runZillowDomExtractor(): Promise<ExtractedZillowData> {
  console.log('[HMHW Extractor] ========== FUNCTION STARTED ==========');
  const warnings: string[] = [];
  const parsedFields: Partial<any> = {};
  
  // ===== ALL HELPER FUNCTIONS MUST BE DEFINED INSIDE =====
  
  /**
   * Wait for any of the given selectors to appear in the DOM
   */
  async function waitForAny(
    selectors: string[],
    timeoutMs: number = 2500,
    intervalMs: number = 150
  ): Promise<boolean> {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeoutMs) {
      for (const selector of selectors) {
        try {
          if (document.querySelector(selector)) {
            return true;
          }
        } catch (e) {
          // Invalid selector, skip
        }
      }
      
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    }
    
    return false;
  }

  /**
   * Parse __NEXT_DATA__ script tag (Next.js embedded state)
   */
  function parseNextData(): any | null {
    try {
      const script = document.querySelector('script#__NEXT_DATA__[type="application/json"]');
      if (!script || !script.textContent) {
        return null;
      }
      
      return JSON.parse(script.textContent);
    } catch (e) {
      return null;
    }
  }

  /**
   * Deep search for first object matching predicate
   */
  function deepFindFirst(
    obj: any,
    predicate: (val: any, key?: string) => boolean,
    maxDepth: number = 10,
    _depth: number = 0,
    _visited: Set<any> = new Set()
  ): any {
    if (_depth > maxDepth || obj === null || obj === undefined) return null;
    if (_visited.has(obj)) return null; // Avoid circular refs
    
    if (typeof obj === 'object') {
      _visited.add(obj);
      
      // Check current object
      if (predicate(obj)) return obj;
      
      // Search children
      for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
          const val = obj[key];
          if (predicate(val, key)) return val;
          
          const found = deepFindFirst(val, predicate, maxDepth, _depth + 1, _visited);
          if (found) return found;
        }
      }
    }
    
    return null;
  }

  /**
   * Extract a number field by searching for possible key names
   */
  function extractNumberField(obj: any, possibleKeys: string[]): number | undefined {
    const lowerKeys = possibleKeys.map(k => k.toLowerCase());
    
    const found = deepFindFirst(obj, (val, key) => {
      if (!key) return false;
      const lowerKey = key.toLowerCase();
      return lowerKeys.some(k => lowerKey.includes(k)) && typeof val === 'number' && val > 0;
    });
    
    return found;
  }

  /**
   * Extract property type from Next.js data
   */
  function extractPropertyType(obj: any): string | undefined {
    // Map of Zillow property type codes to readable names
    const propertyTypeMap: Record<string, string> = {
      'sfh': 'Single Family Home',
      'condo': 'Condo',
      'townhouse': 'Townhouse',
      'apt': 'Apartment',
      'multi': 'Multi-Family',
      'lot': 'Lot/Land',
      'mfh': 'Multi-Family Home',
    };
    
    const types = ['single family', 'townhouse', 'condo', 'multi-family', 'manufactured', 'apartment', 'lot', 'single-family'];
    
    const found = deepFindFirst(obj, (val, key) => {
      if (typeof val !== 'string') return false;
      const lower = val.toLowerCase();
      
      // Skip non-property-type values and long strings (queries)
      if (lower === 'desktop' || lower === 'mobile' || lower === 'tablet' || val.length > 100) return false;
      
      // Check for property type code (proptp key)
      if (key && key.toLowerCase() === 'proptp' && val.length < 10) {
        return true;
      }
      
      const hasType = types.some(t => lower.includes(t));
      const hasTypeKey = key ? (key.toLowerCase().includes('type') || key.toLowerCase().includes('hometype')) : false;
      return hasType || (hasTypeKey && val.length < 50); // Property types are usually short
    });
    
    if (typeof found === 'string' && found.toLowerCase() !== 'desktop') {
      // Convert property type code to readable name
      const lowerFound = found.toLowerCase();
      return propertyTypeMap[lowerFound] || found;
    }
    
    return undefined;
  }

  function isValidImageUrl(url: string): boolean {
    if (!url || url.length < 10) return false;
    const lower = url.toLowerCase();
    return (lower.includes('.jpg') || 
            lower.includes('.jpeg') || 
            lower.includes('.png') || 
            lower.includes('.webp')) &&
           !lower.includes('icon') &&
           !lower.includes('logo') &&
           !lower.includes('avatar') &&
           !lower.includes('sprite') &&
           !lower.includes('placeholder');
  }
  
  // Helper functions for DOM extraction
  function textFromSelectors(selectors: string[]): string | undefined {
    for (const selector of selectors) {
      try {
        const elements = document.querySelectorAll(selector);
        for (const el of elements) {
          const text = el.textContent?.trim();
          if (text && text.length > 0) return text;
        }
      } catch (e) {}
    }
    return undefined;
  }

  function numberFromText(text: string | undefined): number | undefined {
    if (!text) return undefined;
    const cleaned = text.replace(/[$,]/g, '').trim();
    const num = parseFloat(cleaned);
    return isNaN(num) ? undefined : num;
  }

  function parseBedsBathsSqft(text: string): { beds?: number; baths?: number; sqft?: number } {
    const result: { beds?: number; baths?: number; sqft?: number } = {};
    
    const bedsMatch = text.match(/(\d+)\s*b(ed|d)/i);
    if (bedsMatch) result.beds = parseInt(bedsMatch[1]);
    
    const bathsMatch = text.match(/([\d.]+)\s*ba/i);
    if (bathsMatch) result.baths = parseFloat(bathsMatch[1]);
    
    const sqftMatch = text.match(/([\d,]+)\s*sq/i);
    if (sqftMatch) result.sqft = numberFromText(sqftMatch[1]);
    
    return result;
  }

  // Wait for page hydration
  const hydrated = await waitForAny([
    '[data-test="property-price"]',
    '[data-testid="price"]',
    'span[data-testid="bed-bath-item"]',
    'h1[data-testid="hdp-address-wrapper"]',
    'h1',
  ], 3000); // Wait up to 3 seconds
  
  if (!hydrated) {
    warnings.push('Hydration wait timed out');
  }

  // === EXTRACT ADDRESS ===
  const addressSelectors = [
    'h1[data-testid="hdp-address-wrapper"]',
    'h1[class*="StyledHeading"]',
    '[data-test="property-address"]',
    'h1.ds-address',
    'header h1',
    'main h1',
  ];
  
  const addressText = textFromSelectors(addressSelectors);
  if (addressText) {
    parsedFields.addressFull = addressText;
    
    // Parse city, state, ZIP from address
    // Try format with commas: "123 Main St, Austin, TX 78701"
    if (addressText.includes(',')) {
      const addressParts = addressText.split(',').map(p => p.trim());
      if (addressParts.length >= 3) {
        parsedFields.city = addressParts[addressParts.length - 2];
        
        const lastPart = addressParts[addressParts.length - 1];
        const stateZipMatch = lastPart.match(/([A-Z]{2})\s+(\d{5})/);
        if (stateZipMatch) {
          parsedFields.state = stateZipMatch[1];
          parsedFields.zip = stateZipMatch[2];
        }
      }
    } else {
      // Try format without commas: "123 Main St Round Rock TX 78681"
      // Extract ZIP (5 digits at end)
      const zipMatch = addressText.match(/\b(\d{5})$/);
      if (zipMatch) parsedFields.zip = zipMatch[1];
      
      // Extract State (2 capital letters before ZIP)
      const stateMatch = addressText.match(/\b([A-Z]{2})\s+\d{5}$/);
      if (stateMatch) parsedFields.state = stateMatch[1];
      
      // City: Everything after street suffix and before state
      // Common street suffixes
      const streetSuffixes = ['St', 'Street', 'Ln', 'Lane', 'Ave', 'Avenue', 'Rd', 'Road', 'Dr', 'Drive', 
                              'Ct', 'Court', 'Cir', 'Circle', 'Way', 'Blvd', 'Boulevard', 'Pkwy', 'Parkway',
                              'Pl', 'Place', 'Trl', 'Trail', 'Ter', 'Terrace'];
      
      if (stateMatch) {
        // Remove state and ZIP from end
        const beforeStateZip = addressText.substring(0, addressText.lastIndexOf(stateMatch[1])).trim();
        
        // Find last street suffix
        let cityStartIndex = -1;
        for (const suffix of streetSuffixes) {
          const regex = new RegExp(`\\b${suffix}\\b`, 'i');
          const match = beforeStateZip.match(regex);
          if (match && match.index !== undefined) {
            const endOfSuffix = match.index + match[0].length;
            if (endOfSuffix > cityStartIndex) {
              cityStartIndex = endOfSuffix;
            }
          }
        }
        
        if (cityStartIndex > 0) {
          // City is everything after the street suffix
          const cityText = beforeStateZip.substring(cityStartIndex).trim();
          if (cityText.length > 0) {
            parsedFields.city = cityText;
          }
        }
      }
    }
  } else {
    // Fallback: URL
    const urlMatch = window.location.pathname.match(/\/homedetails\/([^/]+)/);
    if (urlMatch) {
      parsedFields.addressFull = urlMatch[1].replace(/-/g, ' ').replace(/_/g, ' ').trim();
      warnings.push('Address extracted from URL');
    }
  }

  // === EXTRACT PRICE ===
  const priceSelectors = [
    '[data-test="property-price"]',
    'span[data-testid="price"]',
    '[class*="Text-c11n"][class*="headline"]',
    'h2 span',
  ];
  const priceText = textFromSelectors(priceSelectors);
  const price = numberFromText(priceText);
  if (price) parsedFields.price = price;

  // === EXTRACT BEDS/BATHS/SQFT ===
  const factsSelectors = [
    'span[data-testid="bed-bath-item"]',
    '[data-test="bed-bath-sqft"]',
    '[data-testid="bed-bath-beyond"]',
    '[class*="StyledPropertyCardHomeDetailsList"]',
  ];
  
  const factsText = textFromSelectors(factsSelectors);
  if (factsText) {
    const parsed = parseBedsBathsSqft(factsText);
    if (parsed.beds !== undefined) parsedFields.beds = parsed.beds;
    if (parsed.baths !== undefined) parsedFields.baths = parsed.baths;
    if (parsed.sqft !== undefined) parsedFields.sqft = parsed.sqft;
  }

  // === PARSE __NEXT_DATA__ FALLBACK ===
  const nextData = parseNextData();
  
  if (!nextData) {
    warnings.push('NEXT_DATA missing');
  } else {
    // Try to extract missing fields from Next.js state
    if (parsedFields.beds === undefined) {
      const beds = extractNumberField(nextData, ['bedroom', 'beds', 'bedrooms']);
      if (beds) parsedFields.beds = beds;
    }
    
    if (parsedFields.baths === undefined) {
      const baths = extractNumberField(nextData, ['bathroom', 'baths', 'bathrooms']);
      if (baths) parsedFields.baths = baths;
    }
    
    if (parsedFields.sqft === undefined) {
      const sqft = extractNumberField(nextData, ['livingarea', 'sqft', 'squarefeet', 'livingareavalue']);
      if (sqft) parsedFields.sqft = sqft;
    }
    
    if (!parsedFields.yearBuilt) {
      const year = extractNumberField(nextData, ['yearbuilt', 'built', 'year']);
      if (year && year > 1800 && year < 2030) parsedFields.yearBuilt = year;
    }
    
    if (!parsedFields.propertyType) {
      const propType = extractPropertyType(nextData);
      if (propType) parsedFields.propertyType = propType;
    }
    
    // Extract city, state, ZIP from __NEXT_DATA__
    if (!parsedFields.city) {
      const city = deepFindFirst(nextData, (val, key) => {
        if (!key) return false;
        const lowerKey = key.toLowerCase();
        // Must be exactly 'city' key and a reasonable string (not a JSON object)
        return lowerKey === 'city' && typeof val === 'string' && val.length > 1 && val.length < 50 && !val.includes('{');
      });
      if (city && typeof city === 'string') {
        // Replace underscores with spaces
        parsedFields.city = city.replace(/_/g, ' ');
      }
    }
    
    if (!parsedFields.state) {
      const state = deepFindFirst(nextData, (val, key) => {
        if (!key) return false;
        const lowerKey = key.toLowerCase();
        // Must be exactly 'state' key and exactly 2 uppercase letters
        return lowerKey === 'state' && typeof val === 'string' && /^[A-Z]{2}$/.test(val);
      });
      if (state && typeof state === 'string') parsedFields.state = state;
    }
    
    if (!parsedFields.zip) {
      const zip = deepFindFirst(nextData, (val, key) => {
        if (!key) return false;
        const lowerKey = key.toLowerCase();
        // Must be zip/zipcode key and exactly 5 digits
        return (lowerKey === 'zip' || lowerKey === 'zipcode' || lowerKey === 'postalcode') && 
               (typeof val === 'string' || typeof val === 'number') && 
               /^\d{5}$/.test(String(val));
      });
      if (zip) parsedFields.zip = String(zip);
    }
    
    // Extract days on Zillow
    if (!parsedFields.daysOnZillow) {
      const days = extractNumberField(nextData, ['daysonzillow', 'timeonzillow', 'daysonsale']);
      if (days && days >= 0) parsedFields.daysOnZillow = days;
    }
  }

  // === EXTRACT PROPERTY TYPE (DOM fallback) ===
  if (!parsedFields.propertyType) {
    const typeText = textFromSelectors([
      '[data-test="property-type"]',
      '[data-testid="property-type"]',
      '.ds-home-type',
    ]);
    if (typeText) parsedFields.propertyType = typeText;
  }

  // === EXTRACT YEAR BUILT (DOM fallback) ===
  if (!parsedFields.yearBuilt) {
    const yearSelectors = [
      '[data-test="year-built"]',
      '[data-testid="year-built"]',
    ];
    
    // Also look in facts section for "Built in YYYY"
    const factsElements = document.querySelectorAll('[data-test="home-facts"] span, .ds-home-facts span');
    for (const el of factsElements) {
      const text = el.textContent || '';
      if (text.toLowerCase().includes('built')) {
        const yearMatch = text.match(/\b(19\d{2}|20\d{2})\b/);
        if (yearMatch) {
          parsedFields.yearBuilt = parseInt(yearMatch[1]);
          break;
        }
      }
    }
    
    if (!parsedFields.yearBuilt) {
      const yearText = textFromSelectors(yearSelectors);
      if (yearText) {
        const yearMatch = yearText.match(/\d{4}/);
        if (yearMatch) parsedFields.yearBuilt = parseInt(yearMatch[0]);
      }
    }
  }
  
  // === EXTRACT DAYS ON ZILLOW ===
  if (!parsedFields.daysOnZillow) {
    // Look for "Time on Zillow" or "Days on Zillow"
    const timeElements = document.querySelectorAll('span, div, p');
    for (const el of timeElements) {
      const text = el.textContent || '';
      const lowerText = text.toLowerCase();
      
      if (lowerText.includes('time on zillow') || lowerText.includes('days on zillow')) {
        // Extract number of days
        const daysMatch = text.match(/(\d+)\s*day/i);
        if (daysMatch) {
          parsedFields.daysOnZillow = parseInt(daysMatch[1]);
          break;
        }
      }
    }
  }

  // === EXTRACT DESCRIPTION ===
  const descriptionSelectors = [
    '[data-test="description-text"]',
    '[data-testid="description"]',
    '.ds-overview-section',
  ];
  const description = textFromSelectors(descriptionSelectors);
  if (description && description.length > 50) {
    parsedFields.descriptionText = description;
  }

  // === EXTRACT FACTS & FEATURES ===
  const factsContainer = document.querySelector('[data-test="home-facts"]') ||
                         document.querySelector('.ds-home-facts');
  
  let factsFeaturesText = '';
  if (factsContainer) {
    factsFeaturesText = factsContainer.textContent?.trim() || '';
  }
  
  if (factsFeaturesText.length > 100) {
    parsedFields.factsFeaturesText = factsFeaturesText;
  }

  // === EXTRACT IMAGES ===
  const imageUrls: string[] = [];
  
  const gallerySelectors = [
    'picture img',
    '[class*="MediaGallery"] img',
    'img[src*="zillowstatic.com"]',
    'img[src*="photos.zillowstatic"]',
  ];
  
  for (const selector of gallerySelectors) {
    const imgs = document.querySelectorAll(selector);
    imgs.forEach(img => {
      const src = (img as HTMLImageElement).src || img.getAttribute('data-src');
      if (src && isValidImageUrl(src)) imageUrls.push(src);
    });
  }
  
  const imgElements = document.querySelectorAll('img');
  imgElements.forEach(img => {
    const src = img.src || img.getAttribute('data-src');
    if (src && isValidImageUrl(src)) imageUrls.push(src);
    
    const srcset = img.srcset || img.getAttribute('data-srcset');
    if (srcset) {
      const urls = srcset.split(',').map(s => s.trim().split(' ')[0]);
      urls.forEach(url => {
        if (isValidImageUrl(url)) imageUrls.push(url);
      });
    }
  });

  const uniqueImageUrls = Array.from(new Set(imageUrls))
    .filter(url => isValidImageUrl(url) && (url.includes('zillow') || url.includes('zillowstatic')))
    .slice(0, 12);

  if (uniqueImageUrls.length === 0) {
    warnings.push('No property images found');
  }

  const heroImageUrl = uniqueImageUrls[0];
  const thumbnailUrls = uniqueImageUrls;

  // === BUILD RAW DOM TEXT ===
  const sections: string[] = [];
  if (parsedFields.addressFull) sections.push(`ADDRESS: ${parsedFields.addressFull}`);
  if (parsedFields.price) sections.push(`PRICE: $${parsedFields.price.toLocaleString()}`);
  if (parsedFields.beds) sections.push(`BEDS: ${parsedFields.beds}`);
  if (parsedFields.baths) sections.push(`BATHS: ${parsedFields.baths}`);
  if (parsedFields.sqft) sections.push(`SQFT: ${parsedFields.sqft}`);
  if (description) sections.push(`DESCRIPTION: ${description.substring(0, 500)}`);
  
  const rawDomText = sections.join('\n\n');

  // Add warnings for missing critical fields
  if (!parsedFields.beds && !parsedFields.baths && !parsedFields.sqft) {
    warnings.push('Beds/Baths/Sqft not found');
  }

  // Final concise log
  console.log('[HMHW Extractor] Parsed fields:', {
    price: parsedFields.price,
    beds: parsedFields.beds,
    baths: parsedFields.baths,
    sqft: parsedFields.sqft,
    yearBuilt: parsedFields.yearBuilt,
    propertyType: parsedFields.propertyType,
    imageCount: uniqueImageUrls.length,
    warnings: warnings,
  });

  const result = {
    parsedFields,
    media: {
      heroImageUrl,
      thumbnailUrls,
    },
    rawDomText,
    parserVersion: 'dom_v2',
    warnings,
  };

  console.log('[HMHW Extractor] ========== RETURNING RESULT ==========', result);
  return result;
}
