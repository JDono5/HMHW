/**
 * Capture Pipeline - Handles Zillow listing capture with real DOM extraction
 * Section 2: Creates stub deals; Section 3: Adds real extraction
 */

import type { Deal, DealTask } from '@hmhw/shared';
import { extractZillowDataFromActiveTab } from './injector';

/**
 * Result of capture operation
 */
export interface CaptureResult {
  deal: Deal;
  rawDomText?: string;
  rawJsonBlobs?: any[];
  parsedFields?: Partial<Deal>;
  parserVersion?: string;
  warnings?: string[];
}

/**
 * Simple UUID generator (fallback if crypto.randomUUID not available)
 */
function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  
  // Fallback UUID v4 generator
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Build a stub deal from a Zillow listing URL
 * This creates minimal deal data; real extraction comes in Section 3
 */
export function buildStubDeal(activeUrl: string): Deal {
  const now = new Date().toISOString();
  const dealId = generateUUID();
  
  return {
    dealId,
    source: 'Zillow',
    sourceUrl: activeUrl,
    capturedAt: now,
    stage: 'SOURCING',
    tasks: [],
    stopSigns: [],
    media: {
      thumbnailUrls: [],
    },
    // These will be filled by Section 3 extraction
    addressFull: undefined,
    city: undefined,
    state: undefined,
    zip: undefined,
    price: undefined,
    beds: undefined,
    baths: undefined,
    sqft: undefined,
    propertyType: undefined,
    yearBuilt: undefined,
    descriptionText: undefined,
    daysOnZillow: undefined,
    factsFeaturesText: undefined,
  };
}

/**
 * Capture from active tab (Section 3: with real DOM extraction)
 * Injects content script, extracts data, and creates populated deal
 */
export async function captureFromActiveTab(activeUrl: string): Promise<CaptureResult> {
  console.log('[CapturePipeline] Starting capture for:', activeUrl);
  
  // Build base stub deal
  const deal = buildStubDeal(activeUrl);
  
  const warnings: string[] = [];
  let rawDomText: string | undefined;
  let parsedFields: Partial<Deal> | undefined;
  let parserVersion: string | undefined;

  try {
    // Attempt DOM extraction via content script injection
    console.log('[CapturePipeline] Calling extractZillowDataFromActiveTab...');
    const extractedData = await extractZillowDataFromActiveTab();
    
    console.log('[CapturePipeline] Extraction result:', extractedData);
    
    if (extractedData) {
      console.log('[CapturePipeline] Extracted data fields:', {
        hasAddress: !!extractedData.parsedFields.addressFull,
        hasPrice: !!extractedData.parsedFields.price,
        hasBeds: !!extractedData.parsedFields.beds,
        hasBaths: !!extractedData.parsedFields.baths,
        hasSqft: !!extractedData.parsedFields.sqft,
        imageCount: extractedData.media?.thumbnailUrls?.length || 0,
      });
      
      // Merge extracted fields into deal
      if (extractedData.parsedFields.addressFull) {
        deal.addressFull = extractedData.parsedFields.addressFull;
      }
      if (extractedData.parsedFields.city) {
        deal.city = extractedData.parsedFields.city;
      }
      if (extractedData.parsedFields.state) {
        deal.state = extractedData.parsedFields.state;
      }
      if (extractedData.parsedFields.zip) {
        deal.zip = extractedData.parsedFields.zip;
      }
      if (extractedData.parsedFields.price !== undefined) {
        deal.price = extractedData.parsedFields.price;
      }
      if (extractedData.parsedFields.beds !== undefined) {
        deal.beds = extractedData.parsedFields.beds;
      }
      if (extractedData.parsedFields.baths !== undefined) {
        deal.baths = extractedData.parsedFields.baths;
      }
      if (extractedData.parsedFields.sqft !== undefined) {
        deal.sqft = extractedData.parsedFields.sqft;
      }
      if (extractedData.parsedFields.propertyType) {
        deal.propertyType = extractedData.parsedFields.propertyType;
      }
      if (extractedData.parsedFields.yearBuilt !== undefined) {
        deal.yearBuilt = extractedData.parsedFields.yearBuilt;
      }
      if (extractedData.parsedFields.descriptionText) {
        deal.descriptionText = extractedData.parsedFields.descriptionText;
      }
      if (extractedData.parsedFields.daysOnZillow !== undefined) {
        deal.daysOnZillow = extractedData.parsedFields.daysOnZillow;
      }
      if (extractedData.parsedFields.factsFeaturesText) {
        deal.factsFeaturesText = extractedData.parsedFields.factsFeaturesText;
      }

      // Attach media
      if (extractedData.media) {
        deal.media = {
          heroImageUrl: extractedData.media.heroImageUrl,
          thumbnailUrls: extractedData.media.thumbnailUrls || [],
        };
      }

      // Store extraction metadata
      rawDomText = extractedData.rawDomText;
      parsedFields = extractedData.parsedFields;
      parserVersion = extractedData.parserVersion;
      warnings.push(...(extractedData.warnings || []));
    } else {
      warnings.push('DOM extraction failed - permissions or script injection issue');
    }
  } catch (error) {
    console.error('Capture extraction error:', error);
    warnings.push('Extraction error: ' + (error instanceof Error ? error.message : 'Unknown'));
  }

  // Generate tasks based on what's missing or needs follow-up
  deal.tasks = generateTasksForDeal(deal);

  return {
    deal,
    rawDomText,
    parsedFields,
    parserVersion,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

/**
 * Generate initial task list based on deal data
 */
function generateTasksForDeal(deal: Deal): DealTask[] {
  const tasks: DealTask[] = [];
  let taskId = 1;

  // Missing data tasks
  if (!deal.zip) {
    tasks.push({
      id: `task-${taskId++}`,
      title: 'Confirm ZIP code',
      status: 'OPEN',
      priority: 'HIGH',
    });
  }

  if (!deal.beds) {
    tasks.push({
      id: `task-${taskId++}`,
      title: 'Confirm bedroom count',
      status: 'OPEN',
      priority: 'MED',
    });
  }

  if (!deal.yearBuilt) {
    tasks.push({
      id: `task-${taskId++}`,
      title: 'Confirm year built',
      status: 'OPEN',
      priority: 'LOW',
    });
  }

  // Standard HMHW tasks
  tasks.push({
    id: `task-${taskId++}`,
    title: 'Call agent: HVAC/roof/water heater ages',
    status: 'OPEN',
    priority: 'HIGH',
  });

  if (deal.zip && deal.beds) {
    tasks.push({
      id: `task-${taskId++}`,
      title: `Run Section 8 rent check by ZIP ${deal.zip} + ${deal.beds} beds`,
      status: 'OPEN',
      priority: 'MED',
    });
  } else {
    tasks.push({
      id: `task-${taskId++}`,
      title: 'Run Section 8 rent check (confirm ZIP + beds first)',
      status: 'OPEN',
      priority: 'LOW',
    });
  }

  return tasks;
}

/**
 * Get a short display title for a deal
 */
export function getDealDisplayTitle(deal: Deal): string {
  if (deal.addressFull) {
    return deal.addressFull;
  }
  
  // Try to extract something useful from URL
  try {
    const url = new URL(deal.sourceUrl);
    const pathParts = url.pathname.split('/').filter(Boolean);
    
    // Look for a readable part (not just numbers)
    for (const part of pathParts) {
      if (part.length > 5 && !/^\d+$/.test(part) && !part.includes('_zpid')) {
        // Convert URL slug to readable title
        return part
          .replace(/-/g, ' ')
          .replace(/_/g, ' ')
          .split(' ')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
      }
    }
  } catch {
    // Fall through
  }
  
  return 'Zillow Listing';
}

/**
 * Get a short URL for display
 */
export function getShortSourceUrl(deal: Deal): string {
  try {
    const url = new URL(deal.sourceUrl);
    let path = url.pathname;
    
    if (path.length > 40) {
      path = path.substring(0, 37) + '...';
    }
    
    return url.hostname + path;
  } catch {
    return deal.sourceUrl.substring(0, 50);
  }
}

