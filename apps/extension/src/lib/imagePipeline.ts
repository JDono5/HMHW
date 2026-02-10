/**
 * Image Pipeline - Fetch, resize, and cache images
 * Handles thumbnail generation and storage in IndexedDB
 */

import type { Deal } from '@hmhw/shared';
import * as imagesDb from '../storage/imagesDb';
import type { ImageKind } from '../storage/imagesDb';

const MAX_THUMBNAIL_DIMENSION = 256;
const MAX_THUMBNAIL_BYTES = 250 * 1024; // 250 KB target
const FALLBACK_THUMBNAIL_DIMENSION = 192;
const MAX_THUMBNAILS_PER_DEAL = 12;
const MAX_TOTAL_CACHE_BYTES = 50 * 1024 * 1024; // 50 MB

export interface CacheResult {
  heroCached: boolean;
  thumbsCached: number;
  warnings: string[];
}

/**
 * Normalize an image URL by removing tracking parameters
 * Keeps the URL stable for caching
 */
export function normalizeImageUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    
    // Remove common tracking parameters
    const trackingParams = ['utm_', 'track', 'ref', '_', 'cache'];
    for (const param of Array.from(urlObj.searchParams.keys())) {
      if (trackingParams.some(prefix => param.startsWith(prefix))) {
        urlObj.searchParams.delete(param);
      }
    }
    
    return urlObj.toString();
  } catch (e) {
    // If URL parsing fails, return as-is
    return url;
  }
}

/**
 * Fetch an image as a blob
 */
export async function fetchImageAsBlob(
  url: string
): Promise<{ blob: Blob; contentType: string; byteSize: number }> {
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'image/*',
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const blob = await response.blob();
    const contentType = response.headers.get('Content-Type') || blob.type || 'image/jpeg';
    
    return {
      blob,
      contentType,
      byteSize: blob.size,
    };
  } catch (error) {
    console.error(`[ImagePipeline] Failed to fetch ${url}:`, error);
    throw error;
  }
}

/**
 * Create a thumbnail from a blob using canvas
 * Maintains aspect ratio
 */
export async function createThumbnail(
  blob: Blob,
  maxDim: number = MAX_THUMBNAIL_DIMENSION
): Promise<{ thumbBlob: Blob; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(blob);
    
    img.onload = () => {
      try {
        // Calculate new dimensions while maintaining aspect ratio
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        
        // Create canvas and resize
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          throw new Error('Failed to get canvas context');
        }
        
        ctx.drawImage(img, 0, 0, width, height);
        
        // Convert to blob
        canvas.toBlob(
          (thumbBlob) => {
            URL.revokeObjectURL(objectUrl);
            
            if (!thumbBlob) {
              reject(new Error('Failed to create thumbnail blob'));
              return;
            }
            
            resolve({ thumbBlob, width, height });
          },
          'image/jpeg',
          0.85 // Quality
        );
      } catch (error) {
        URL.revokeObjectURL(objectUrl);
        reject(error);
      }
    };
    
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image'));
    };
    
    img.src = objectUrl;
  });
}

/**
 * Process and cache a single image
 */
async function cacheImage(
  url: string,
  kind: ImageKind,
  warnings: string[]
): Promise<boolean> {
  try {
    const normalizedUrl = normalizeImageUrl(url);
    
    // Check if already cached
    const existing = await imagesDb.getImageByUrl(normalizedUrl);
    if (existing) {
      console.log(`[ImagePipeline] Image already cached: ${normalizedUrl}`);
      return true;
    }
    
    // Fetch original
    const { blob } = await fetchImageAsBlob(normalizedUrl);
    
    // Create thumbnail
    let { thumbBlob, width, height } = await createThumbnail(blob);
    
    // If thumbnail is too large, retry with smaller dimension
    if (thumbBlob.size > MAX_THUMBNAIL_BYTES) {
      console.log(
        `[ImagePipeline] Thumbnail too large (${thumbBlob.size} bytes), retrying with smaller dimension`
      );
      const retryResult = await createThumbnail(blob, FALLBACK_THUMBNAIL_DIMENSION);
      thumbBlob = retryResult.thumbBlob;
      width = retryResult.width;
      height = retryResult.height;
    }
    
    // Store in IndexedDB
    const record = imagesDb.createImageRecord(normalizedUrl, thumbBlob, kind, {
      width,
      height,
    });
    
    await imagesDb.upsertImage(record);
    
    console.log(
      `[ImagePipeline] Cached ${kind} thumbnail: ${width}x${height}, ${thumbBlob.size} bytes`
    );
    
    return true;
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    warnings.push(`Failed to cache ${kind} image: ${errorMsg}`);
    console.warn(`[ImagePipeline] Failed to cache ${url}:`, error);
    return false;
  }
}

/**
 * Cache all images for a deal
 * Returns statistics about what was cached
 */
export async function cacheDealImages(deal: Deal): Promise<CacheResult> {
  const warnings: string[] = [];
  let heroCached = false;
  let thumbsCached = 0;
  
  console.log(`[ImagePipeline] Starting image caching for deal ${deal.dealId}`);
  
  try {
    // Check if deal has media
    if (!deal.media) {
      console.log('[ImagePipeline] No media found for deal');
      return { heroCached, thumbsCached, warnings };
    }
    
    // Cache hero image
    if (deal.media.heroImageUrl) {
      heroCached = await cacheImage(deal.media.heroImageUrl, 'HERO', warnings);
    }
    
    // Cache thumbnails (up to max)
    const thumbnailUrls = deal.media.thumbnailUrls.slice(0, MAX_THUMBNAILS_PER_DEAL);
    
    for (const url of thumbnailUrls) {
      const cached = await cacheImage(url, 'THUMB', warnings);
      if (cached) thumbsCached++;
    }
    
    // Cleanup if over budget
    await imagesDb.cleanupImages(MAX_TOTAL_CACHE_BYTES);
    
    console.log(
      `[ImagePipeline] Caching complete: hero=${heroCached}, thumbs=${thumbsCached}/${thumbnailUrls.length}`
    );
    
    return {
      heroCached,
      thumbsCached,
      warnings,
    };
  } catch (error) {
    console.error('[ImagePipeline] Image caching failed:', error);
    warnings.push('Image caching failed unexpectedly');
    
    return {
      heroCached,
      thumbsCached,
      warnings,
    };
  }
}

/**
 * Get a cached image as an object URL (for rendering in <img>)
 * Caller is responsible for revoking the URL when done
 */
export async function getCachedImageUrl(url: string): Promise<string | null> {
  try {
    const normalizedUrl = normalizeImageUrl(url);
    const blob = await imagesDb.getImageBlobByUrl(normalizedUrl);
    
    if (!blob) {
      return null;
    }
    
    return URL.createObjectURL(blob);
  } catch (error) {
    console.warn('[ImagePipeline] Failed to get cached image:', error);
    return null;
  }
}

/**
 * Get cache statistics for display
 */
export async function getCacheStats(): Promise<{
  totalImages: number;
  totalBytes: number;
  heroCount: number;
  thumbCount: number;
}> {
  const meta = await imagesDb.listImagesMeta();
  
  return {
    totalImages: meta.length,
    totalBytes: meta.reduce((sum, img) => sum + img.byteSize, 0),
    heroCount: meta.filter(img => img.kind === 'HERO').length,
    thumbCount: meta.filter(img => img.kind === 'THUMB').length,
  };
}

