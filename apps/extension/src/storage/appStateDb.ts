/**
 * IndexedDB storage layer for application state
 * Stores key-value pairs like selectedDealId, settings, etc.
 */

import { initDb } from './dealsDb';
import { getItem, putItem, deleteItem } from './idb';

const STORE_NAME = 'app_state';

interface StateRecord<T = any> {
  key: string;
  value: T;
  updatedAt: string;
}

/**
 * Set a state value by key
 * @param key - The state key (e.g., 'selectedDealId', 'backendUrl')
 * @param value - The value to store (will be JSON serialized)
 */
export async function setState(key: string, value: any): Promise<void> {
  const db = await initDb();
  
  const record: StateRecord = {
    key,
    value,
    updatedAt: new Date().toISOString(),
  };
  
  await putItem(db, STORE_NAME, record);
  console.log(`[AppStateDB] Set state: ${key}`, value);
}

/**
 * Get a state value by key
 * @param key - The state key to retrieve
 * @returns The stored value, or undefined if not found
 */
export async function getState<T = any>(key: string): Promise<T | undefined> {
  const db = await initDb();
  const record = await getItem<StateRecord<T>>(db, STORE_NAME, key);
  
  if (record) {
    console.log(`[AppStateDB] Retrieved state: ${key}`, record.value);
    return record.value;
  }
  
  return undefined;
}

/**
 * Delete a state value by key
 * @param key - The state key to delete
 */
export async function deleteState(key: string): Promise<void> {
  const db = await initDb();
  await deleteItem(db, STORE_NAME, key);
  console.log(`[AppStateDB] Deleted state: ${key}`);
}

/**
 * Common state keys (for type safety and consistency)
 */
export const StateKeys = {
  SELECTED_DEAL_ID: 'selectedDealId',
  BACKEND_URL: 'backendUrl',
  LAST_SYNC: 'lastSync',
} as const;

