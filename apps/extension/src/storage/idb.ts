/**
 * Generic IndexedDB helper utilities
 * Provides promisified wrappers around the IndexedDB API
 */

/**
 * Open an IndexedDB database with the given configuration
 */
export function openDb(
  dbName: string,
  version: number,
  onUpgrade: (db: IDBDatabase, oldVersion: number, newVersion: number) => void
): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, version);

    request.onerror = () => {
      reject(new Error(`Failed to open database: ${request.error?.message}`));
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = request.result;
      const oldVersion = event.oldVersion;
      const newVersion = event.newVersion || version;
      onUpgrade(db, oldVersion, newVersion);
    };
  });
}

/**
 * Generic promisified IDB request wrapper
 */
export function idbRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Generic promisified IDB transaction wrapper
 */
export function idbTransaction(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(new Error('Transaction aborted'));
  });
}

/**
 * Get a single item from an object store by key
 */
export async function getItem<T>(
  db: IDBDatabase,
  storeName: string,
  key: IDBValidKey
): Promise<T | undefined> {
  const tx = db.transaction(storeName, 'readonly');
  const store = tx.objectStore(storeName);
  const result = await idbRequest(store.get(key));
  return result as T | undefined;
}

/**
 * Put a single item into an object store
 */
export async function putItem<T>(
  db: IDBDatabase,
  storeName: string,
  item: T
): Promise<void> {
  const tx = db.transaction(storeName, 'readwrite');
  const store = tx.objectStore(storeName);
  await idbRequest(store.put(item));
  await idbTransaction(tx);
}

/**
 * Delete a single item from an object store by key
 */
export async function deleteItem(
  db: IDBDatabase,
  storeName: string,
  key: IDBValidKey
): Promise<void> {
  const tx = db.transaction(storeName, 'readwrite');
  const store = tx.objectStore(storeName);
  await idbRequest(store.delete(key));
  await idbTransaction(tx);
}

/**
 * Get all items from an object store
 */
export async function getAllItems<T>(
  db: IDBDatabase,
  storeName: string
): Promise<T[]> {
  const tx = db.transaction(storeName, 'readonly');
  const store = tx.objectStore(storeName);
  const result = await idbRequest(store.getAll());
  return result as T[];
}

/**
 * Clear all items from an object store
 */
export async function clearStore(
  db: IDBDatabase,
  storeName: string
): Promise<void> {
  const tx = db.transaction(storeName, 'readwrite');
  const store = tx.objectStore(storeName);
  await idbRequest(store.clear());
  await idbTransaction(tx);
}

