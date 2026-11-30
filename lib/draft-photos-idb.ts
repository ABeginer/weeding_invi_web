"use client";

/**
 * Lưu tạm file ảnh đã nén từ `/tao-thiep` vào IndexedDB để không bị mất
 * khi người dùng chuyển sang Auth0 đăng nhập rồi quay lại `/tao-thiep/luu`.
 */

const DB_NAME = "inviwedd_draft_media_v1";
const STORE_NAME = "photos";
const RECORD_KEY = "current";

export interface StoredDraftPhotos {
  coverFile: File | null;
  albumFiles: File[];
}

function openDraftPhotosDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveDraftPhotos(payload: StoredDraftPhotos): Promise<void> {
  const db = await openDraftPhotosDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(
        {
          coverFile: payload.coverFile ?? null,
          albumFiles: payload.albumFiles ?? [],
          savedAt: Date.now(),
        },
        RECORD_KEY,
      );
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadDraftPhotos(): Promise<StoredDraftPhotos> {
  const db = await openDraftPhotosDb();
  if (!db) return { coverFile: null, albumFiles: [] };
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(RECORD_KEY);
      req.onsuccess = () => {
        db.close();
        const val = req.result as
          | { coverFile?: unknown; albumFiles?: unknown }
          | undefined;
        const coverFile = val?.coverFile instanceof File ? val.coverFile : null;
        const albumFiles = Array.isArray(val?.albumFiles)
          ? val.albumFiles.filter((item): item is File => item instanceof File)
          : [];
        resolve({ coverFile, albumFiles });
      };
      req.onerror = () => {
        db.close();
        resolve({ coverFile: null, albumFiles: [] });
      };
    } catch {
      db.close();
      resolve({ coverFile: null, albumFiles: [] });
    }
  });
}

export async function clearDraftPhotos(): Promise<void> {
  const db = await openDraftPhotosDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(RECORD_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
