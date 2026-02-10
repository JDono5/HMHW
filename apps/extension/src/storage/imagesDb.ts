/**
 * IndexedDB storage layer for image blobs (thumbnails)
 * Stores cached thumbnails for deals to enable offline viewing
 */

import { initDb } from './dealsDb';
import { putItem, deleteItem, getAllItems } from './idb';

const STORE_NAME = 'images';

export type ImageKind = 'HERO' | 'THUMB';

export interface ImageRecord {
  imageId: string;        // Stable key (hash of URL or UUID)
  url: string;            // Original image URL
  kind: ImageKind;        // HERO or THUMB
  contentType: string;    // e.g., image/jpeg, image/png
  width?: number;         // Image dimensions after resize
  height?: number;
  byteSize: number;       // Size in bytes
  createdAt: string;      // ISO timestamp
  blob: Blob;             // The actual image data
}

export interface ImageMeta {
  url: string;
  kind: ImageKind;
  byteSize: number;
  createdAt: string;
}

/**
 * Generate a stable imageId from a URL
 * Uses a simple hash to create a consistent ID
 */
function generateImageId(url: string): string {
  // Simple hash function for URL
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    const char = url.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return `img_${Math.abs(hash).toString(36)}`;
}

/**
 * Insert or update an image in the cache
 */
export async function upsertImage(record: ImageRecord): Promise<void> {
  const db = await initDb();
  await putItem(db, STORE_NAME, record);
  console.log(`[ImagesDB] Upserted image: ${record.imageId} (${record.byteSize} bytes)`);
}

/**
 * Get an image record by URL
 */
export async function getImageByUrl(url: string): Promise<ImageRecord | undefined> {
  const db = await initDb();
  const tx = db.transaction(STORE_NAME, 'readonly');
  const store = tx.objectStore(STORE_NAME);
  const index = store.index('url');
  
  const record = await new Promise<ImageRecord | undefined>((resolve, reject) => {
    const request = index.get(url);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  
  return record;
}

/**
 * Get just the blob for an image by URL (convenience method)
 */
export async function getImageBlobByUrl(url: string): Promise<Blob | undefined> {
  const record = await getImageByUrl(url);
  return record?.blob;
}

/**
 * Delete an image by URL
 */
export async function deleteImageByUrl(url: string): Promise<void> {
  const record = await getImageByUrl(url);
  if (!record) {
    console.warn(`[ImagesDB] Cannot delete non-existent image: ${url}`);
    return;
  }
  
  const db = await initDb();
  await deleteItem(db, STORE_NAME, record.imageId);
  console.log(`[ImagesDB] Deleted image: ${record.imageId}`);
}

/**
 * Get metadata for all images (without blobs for efficiency)
 */
export async function listImagesMeta(): Promise<ImageMeta[]> {
  const db = await initDb();
  const images = await getAllItems<ImageRecord>(db, STORE_NAME);
  
  return images.map(img => ({
    url: img.url,
    kind: img.kind,
    byteSize: img.byteSize,
    createdAt: img.createdAt,
  }));
}

/**
 * Get total cache size in bytes
 */
export async function getTotalCacheSize(): Promise<number> {
  const meta = await listImagesMeta();
  return meta.reduce((sum, img) => sum + img.byteSize, 0);
}

/**
 * Clean up old images if cache exceeds maxTotalBytes
 * Deletes oldest images first (by createdAt)
 */
export async function cleanupImages(maxTotalBytes: number): Promise<void> {
  const db = await initDb();
  const images = await getAllItems<ImageRecord>(db, STORE_NAME);
  
  // Sort by createdAt ascending (oldest first)
  images.sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    return timeA - timeB;
  });
  
  let totalSize = images.reduce((sum, img) => sum + img.byteSize, 0);
  
  if (totalSize <= maxTotalBytes) {
    console.log(`[ImagesDB] Cache size OK: ${totalSize} / ${maxTotalBytes} bytes`);
    return;
  }
  
  console.log(`[ImagesDB] Cache cleanup needed: ${totalSize} / ${maxTotalBytes} bytes`);
  
  // Delete oldest images until we're under budget
  let deletedCount = 0;
  for (const image of images) {
    if (totalSize <= maxTotalBytes) break;
    
    await deleteItem(db, STORE_NAME, image.imageId);
    totalSize -= image.byteSize;
    deletedCount++;
    console.log(`[ImagesDB] Deleted old image: ${image.imageId} (${image.byteSize} bytes)`);
  }
  
  console.log(`[ImagesDB] Cleanup complete: deleted ${deletedCount} images, new size: ${totalSize} bytes`);
}

/**
 * Create an image record from blob and metadata
 */
export function createImageRecord(
  url: string,
  blob: Blob,
  kind: ImageKind,
  dimensions?: { width: number; height: number }
): ImageRecord {
  return {
    imageId: generateImageId(url),
    url,
    kind,
    contentType: blob.type || 'image/jpeg',
    width: dimensions?.width,
    height: dimensions?.height,
    byteSize: blob.size,
    createdAt: new Date().toISOString(),
    blob,
  };
}

/**
 * Clear all cached images (for testing/debugging)
 */
export async function clearAllImages(): Promise<void> {
  const db = await initDb();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  
  await new Promise<void>((resolve, reject) => {
    const request = store.clear();
    request.onsuccess = () => {
      console.log('[ImagesDB] Cleared all images');
      resolve();
    };
    request.onerror = () => reject(request.error);
  });
}

