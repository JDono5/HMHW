/**
 * Vision pipeline - orchestrates photo analysis via backend /vision endpoint
 */

import type { Deal } from '@hmhw/shared';
import type { VisionRequest, VisionResponse } from '@hmhw/shared';
import { getImageByUrl } from '../storage/imagesDb';
import { blobToBase64 } from './base64';
import { sendVision } from './backendClient';

export interface VisionImage {
  contentType: string;
  dataBase64: string;
  url: string; // Keep for mapping back to imageIndex
}

export interface VisionResult {
  rehabBucket: 'COSMETIC' | 'LIGHT' | 'MODERATE' | 'HEAVY';
  flags: Array<{
    category: string;
    severity: 'LOW' | 'MED' | 'HIGH';
    confidence: 'LOW' | 'MED' | 'HIGH';
    evidence: string;
    imageUrl?: string; // Mapped from imageIndex
  }>;
  warnings: string[];
  analyzedAt: string;
}

/**
 * Gather cached thumbnail blobs for a deal (up to 12)
 * @param deal - The deal to gather thumbnails for
 * @returns Array of vision images with base64 data
 */
export async function gatherCachedThumbnails(deal: Deal): Promise<VisionImage[]> {
  const thumbnailUrls = deal.media?.thumbnailUrls || [];
  
  if (thumbnailUrls.length === 0) {
    console.warn('[VisionPipeline] No thumbnail URLs found on deal');
    return [];
  }
  
  const maxThumbnails = Math.min(thumbnailUrls.length, 12);
  const visionImages: VisionImage[] = [];
  
  console.log(`[VisionPipeline] Gathering up to ${maxThumbnails} cached thumbnails...`);
  
  for (let i = 0; i < maxThumbnails; i++) {
    const url = thumbnailUrls[i];
    
    try {
      // Get cached image record from IndexedDB
      const imageRecord = await getImageByUrl(url);
      
      if (!imageRecord) {
        console.warn(`[VisionPipeline] No cached blob for thumbnail ${i}: ${url}`);
        continue;
      }
      
      // Convert blob to base64
      const base64 = await blobToBase64(imageRecord.blob);
      
      visionImages.push({
        contentType: imageRecord.contentType,
        dataBase64: base64,
        url: url, // Keep for mapping back
      });
      
      console.log(`[VisionPipeline] Added thumbnail ${i}: ${imageRecord.byteSize} bytes`);
    } catch (error) {
      console.error(`[VisionPipeline] Failed to process thumbnail ${i}:`, error);
      // Continue with other thumbnails
    }
  }
  
  console.log(`[VisionPipeline] Gathered ${visionImages.length} thumbnails`);
  
  return visionImages;
}

/**
 * Analyze deal photos using the backend /vision endpoint
 * @param deal - The deal to analyze
 * @returns Vision result with rehab bucket and flags
 */
export async function analyzeDealPhotos(deal: Deal): Promise<VisionResult> {
  console.log(`[VisionPipeline] Analyzing photos for deal ${deal.dealId}...`);
  
  // Gather cached thumbnails
  const visionImages = await gatherCachedThumbnails(deal);
  
  if (visionImages.length === 0) {
    throw new Error('No cached thumbnails available. Please re-cache images first.');
  }
  
  // Prepare request
  const addressHint = deal.addressFull || 
                      `${deal.city}, ${deal.state} ${deal.zip}` || 
                      undefined;
  
  const request: VisionRequest = {
    dealId: deal.dealId,
    images: visionImages.map(img => ({
      contentType: img.contentType,
      dataBase64: img.dataBase64,
    })),
    addressHint,
  };
  
  console.log(`[VisionPipeline] Sending ${request.images.length} images to backend...`);
  
  // Call backend
  const response: VisionResponse = await sendVision(request);
  
  console.log(`[VisionPipeline] Received response: ${response.rehabBucket}, ${response.flags.length} flags`);
  
  // Map imageIndex to actual thumbnail URLs
  const mappedFlags = response.flags.map(flag => {
    const flagWithUrl: VisionResult['flags'][0] = {
      category: flag.category,
      severity: flag.severity,
      confidence: flag.confidence,
      evidence: flag.evidence,
    };
    
    // Map imageIndex to the original URL if provided
    if (flag.imageIndex !== undefined && flag.imageIndex >= 0 && flag.imageIndex < visionImages.length) {
      flagWithUrl.imageUrl = visionImages[flag.imageIndex].url;
    }
    
    return flagWithUrl;
  });
  
  return {
    rehabBucket: response.rehabBucket,
    flags: mappedFlags,
    warnings: response.warnings || [],
    analyzedAt: new Date().toISOString(),
  };
}
