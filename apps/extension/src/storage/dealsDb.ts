/**
 * IndexedDB storage layer for Deal objects
 * Provides CRUD operations for persisting deals
 */

import type { Deal } from '@hmhw/shared';
import { openDb, getItem, putItem, deleteItem, getAllItems } from './idb';

const DB_NAME = 'hmhw_coach_mvp';
const DB_VERSION = 2; // Bumped for images store
const STORE_NAME = 'deals';

let dbInstance: IDBDatabase | null = null;

/**
 * Initialize and open the IndexedDB database
 * Creates object stores and indexes on first run
 */
export async function initDb(): Promise<IDBDatabase> {
  if (dbInstance) {
    return dbInstance;
  }

  dbInstance = await openDb(DB_NAME, DB_VERSION, (db, oldVersion, newVersion) => {
    console.log(`[DealsDB] Upgrading database from v${oldVersion} to v${newVersion}`);

    // Version 1: Create deals and app_state stores
    if (oldVersion < 1) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const dealsStore = db.createObjectStore(STORE_NAME, { keyPath: 'dealId' });
        
        // Create indexes for efficient querying
        dealsStore.createIndex('capturedAt', 'capturedAt', { unique: false });
        dealsStore.createIndex('stage', 'stage', { unique: false });
        
        console.log(`[DealsDB] Created "${STORE_NAME}" object store with indexes`);
      }

      // Create app_state object store
      if (!db.objectStoreNames.contains('app_state')) {
        db.createObjectStore('app_state', { keyPath: 'key' });
        console.log('[DealsDB] Created "app_state" object store');
      }
    }

    // Version 2: Create images store
    if (oldVersion < 2) {
      if (!db.objectStoreNames.contains('images')) {
        const imagesStore = db.createObjectStore('images', { keyPath: 'imageId' });
        
        // Create indexes
        imagesStore.createIndex('url', 'url', { unique: true });
        imagesStore.createIndex('kind', 'kind', { unique: false });
        imagesStore.createIndex('createdAt', 'createdAt', { unique: false });
        
        console.log('[DealsDB] Created "images" object store with indexes');
      }
    }
  });

  return dbInstance;
}

/**
 * Insert or update a deal in the database
 */
export async function upsertDeal(deal: Deal): Promise<void> {
  const db = await initDb();
  await putItem(db, STORE_NAME, deal);
  console.log(`[DealsDB] Upserted deal: ${deal.dealId}`);
}

/**
 * Get a single deal by ID
 */
export async function getDeal(dealId: string): Promise<Deal | undefined> {
  const db = await initDb();
  const deal = await getItem<Deal>(db, STORE_NAME, dealId);
  return deal;
}

/**
 * List all deals, sorted by capturedAt descending (newest first)
 */
export async function listDeals(): Promise<Deal[]> {
  const db = await initDb();
  const deals = await getAllItems<Deal>(db, STORE_NAME);
  
  // Sort by capturedAt descending (newest first)
  deals.sort((a, b) => {
    const timeA = new Date(a.capturedAt).getTime();
    const timeB = new Date(b.capturedAt).getTime();
    return timeB - timeA;
  });
  
  return deals;
}

/**
 * Delete a deal by ID
 */
export async function deleteDeal(dealId: string): Promise<void> {
  const db = await initDb();
  await deleteItem(db, STORE_NAME, dealId);
  console.log(`[DealsDB] Deleted deal: ${dealId}`);
}

/**
 * Bulk upsert multiple deals (useful for migrations or batch imports)
 */
export async function bulkUpsertDeals(deals: Deal[]): Promise<void> {
  const db = await initDb();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  
  for (const deal of deals) {
    store.put(deal);
  }
  
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => {
      console.log(`[DealsDB] Bulk upserted ${deals.length} deals`);
      resolve();
    };
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(new Error('Transaction aborted'));
  });
}

/**
 * Update a deal with a partial patch
 * Merges the patch shallowly into the existing deal
 * Arrays are replaced unless explicitly provided
 */
export async function updateDeal(
  dealId: string,
  patch: Partial<Deal>
): Promise<Deal | undefined> {
  const db = await initDb();
  const existing = await getItem<Deal>(db, STORE_NAME, dealId);
  
  if (!existing) {
    console.warn(`[DealsDB] Cannot update non-existent deal: ${dealId}`);
    return undefined;
  }
  
  // Shallow merge
  const updated: Deal = {
    ...existing,
    ...patch,
    dealId: existing.dealId, // Ensure ID doesn't change
  };
  
  await putItem(db, STORE_NAME, updated);
  console.log(`[DealsDB] Updated deal: ${dealId}`);
  
  return updated;
}

/**
 * Get deals by stage (useful for filtering)
 */
export async function getDealsByStage(stage: Deal['stage']): Promise<Deal[]> {
  const db = await initDb();
  const tx = db.transaction(STORE_NAME, 'readonly');
  const store = tx.objectStore(STORE_NAME);
  const index = store.index('stage');
  
  const deals = await new Promise<Deal[]>((resolve, reject) => {
    const request = index.getAll(stage);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  
  // Sort by capturedAt descending
  deals.sort((a, b) => {
    const timeA = new Date(a.capturedAt).getTime();
    const timeB = new Date(b.capturedAt).getTime();
    return timeB - timeA;
  });
  
  return deals;
}

/**
 * Close the database connection
 * Useful for cleanup or testing
 */
export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
    console.log('[DealsDB] Database connection closed');
  }
}

