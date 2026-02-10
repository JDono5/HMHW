/**
 * Tab Context Helper - Gets active tab URL for context
 */

/**
 * Get the URL of the currently active tab
 * Returns undefined if permissions are missing or no active tab
 */
export async function getActiveTabUrl(): Promise<string | undefined> {
  try {
    // Query for the active tab in the current window
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (tabs.length === 0) {
      console.warn('No active tab found');
      return undefined;
    }
    
    const activeTab = tabs[0];
    
    // Check if we have access to the URL
    if (!activeTab.url) {
      console.warn('Active tab URL not accessible (may need permissions)');
      return undefined;
    }
    
    return activeTab.url;
  } catch (error) {
    console.error('Failed to get active tab URL:', error);
    return undefined;
  }
}

/**
 * Format URL for display (trim to reasonable length)
 */
export function formatUrlForDisplay(url: string | undefined, maxLength: number = 50): string {
  if (!url) {
    return 'No active tab';
  }
  
  try {
    const urlObj = new URL(url);
    const displayUrl = `${urlObj.hostname}${urlObj.pathname}`;
    
    if (displayUrl.length <= maxLength) {
      return displayUrl;
    }
    
    return displayUrl.substring(0, maxLength - 3) + '...';
  } catch {
    // Invalid URL, just truncate
    if (url.length <= maxLength) {
      return url;
    }
    return url.substring(0, maxLength - 3) + '...';
  }
}

/**
 * Check if URL is any Zillow domain (broad check)
 */
export function isZillowUrl(url: string | undefined): boolean {
  if (!url) return false;
  
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.includes('zillow.com');
  } catch {
    return false;
  }
}

/**
 * Check if URL is a Zillow listing page (specific check for capture)
 * Returns true for actual listing pages, false for search/profile/generic pages
 */
export function isZillowListingUrl(url: string | undefined): boolean {
  if (!url) return false;
  
  try {
    const urlObj = new URL(url);
    
    // Must be zillow.com domain
    if (!urlObj.hostname.includes('zillow.com')) {
      return false;
    }
    
    const path = urlObj.pathname.toLowerCase();
    
    // Listing patterns we want to capture:
    // - /homedetails/...
    // - /homes/..._rb/ (sometimes used for listings)
    // - /b/... (some listing pages)
    // - Paths with _zpid/ (Zillow property ID)
    
    const listingPatterns = [
      '/homedetails/',
      '_zpid/',
      '/b/',
    ];
    
    // Check if path matches any listing pattern
    const matchesPattern = listingPatterns.some(pattern => path.includes(pattern));
    
    if (matchesPattern) {
      // Additional check: should have numbers (property IDs are numeric)
      // This helps filter out generic category pages like /b/
      const hasNumbers = /\d{5,}/.test(path); // At least 5 digits (property IDs)
      return hasNumbers;
    }
    
    // Special case: /homes/.../ with long numeric ID
    if (path.includes('/homes/') && /\d{8,}/.test(path)) {
      return true;
    }
    
    return false;
  } catch {
    return false;
  }
}

