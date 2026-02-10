/**
 * Injector - Handles chrome.scripting.executeScript to run content scripts
 * in the active tab for DOM extraction
 */

import type { ExtractedZillowData } from '../content/zillowExtractor';
import { runZillowDomExtractor } from '../content/zillowExtractor';

/**
 * Extract Zillow listing data from the currently active tab
 * Returns ExtractedZillowData or null if extraction fails
 */
export async function extractZillowDataFromActiveTab(): Promise<ExtractedZillowData | null> {
  try {
    // Get active tab
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tabs || tabs.length === 0 || !tabs[0].id) {
      console.error('[Injector] No active tab found');
      return null;
    }

    const tabId = tabs[0].id;
    console.log('[Injector] Injecting extractor into tab:', tabId);

    // Inject and execute the extractor function
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: runZillowDomExtractor,
    });

    console.log('[Injector] Script execution complete. Results:', results);

    if (!results || results.length === 0) {
      console.error('[Injector] Script execution returned no results');
      return null;
    }

    const result = results[0];
    
    console.log('[Injector] First result:', result);
    
    if (!result.result) {
      console.error('[Injector] Script execution returned no data');
      return null;
    }

    console.log('[Injector] Returning extracted data:', result.result);
    return result.result as ExtractedZillowData;
    
  } catch (error) {
    console.error('Failed to inject content script:', error);
    
    // Check for common permission errors
    if (error instanceof Error) {
      if (error.message.includes('Cannot access')) {
        console.error('Permission denied - make sure host_permissions includes Zillow');
      } else if (error.message.includes('No tab with id')) {
        console.error('Tab closed or invalid');
      }
    }
    
    return null;
  }
}

