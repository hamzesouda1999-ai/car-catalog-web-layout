/**
 * Persists an uploaded 3D model (GLB/GLTF/OBJ) in the browser's IndexedDB
 * so it stays "fixed" in the program and loads automatically on every visit —
 * no file-system access needed.
 */

const DB_NAME = "byd-showroom-3d";
const STORE_NAME = "models";
const KEY = "savedModel";

export interface SavedModel {
  name: string;
  ext: string;
  buffer: ArrayBuffer;
  size: number;
  savedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveModel(file: File): Promise<void> {
  const buffer = await file.arrayBuffer();
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(
      { name: file.name, ext, buffer, size: file.size, savedAt: Date.now() } as SavedModel,
      KEY
    );
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadSavedModel(): Promise<SavedModel | null> {
  try {
    const db = await openDb();
    return await new Promise<SavedModel | null>((resolve, reject) => {
      const req = db
        .transaction(STORE_NAME, "readonly")
        .objectStore(STORE_NAME)
        .get(KEY);
      req.onsuccess = () => resolve((req.result as SavedModel) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteSavedModel(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* storage unavailable — ignore */
  }
}
