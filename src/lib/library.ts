import type { CV } from "./builder-model";

export type SavedCv = {
  id: string;
  email: string;
  title: string;
  targetRole: string;
  template: CV["template"];
  language: CV["cvLanguage"];
  updatedAt: number;
  cv: CV;
};

export type VideoProfile = {
  email: string;
  name: string;
  mime: string;
  updatedAt: number;
  blob: Blob;
};

export function savedCvRecord(email: string, cv: CV, title: string, id = crypto.randomUUID()): SavedCv {
  return {
    id,
    email: email.toLowerCase(),
    title: title.trim() || cv.fullName.trim() || "Untitled CV",
    targetRole: cv.targetRole || cv.headline,
    template: cv.template,
    language: cv.cvLanguage,
    updatedAt: Date.now(),
    cv,
  };
}

function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("cv-gulf-library", 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("cvs")) db.createObjectStore("cvs", { keyPath: "id" });
      if (!db.objectStoreNames.contains("videos")) db.createObjectStore("videos", { keyPath: "email" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function requestToPromise<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function listSavedCvs(email: string) {
  const db = await database();
  const rows = await requestToPromise(db.transaction("cvs").objectStore("cvs").getAll() as IDBRequest<SavedCv[]>);
  return rows.filter((row) => row.email === email.toLowerCase()).sort((a, b) => b.updatedAt - a.updatedAt);
}

async function syncLibrary(rows: SavedCv[]) {
  await fetch("/api/auth/library", {
    method: "PUT",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      items: rows.map(({ id, email, title, targetRole, template, language, updatedAt, cv }) => ({ id, email, title, targetRole, template, language, updatedAt, cv })),
    }),
  });
}

export async function upsertSavedCv(record: SavedCv) {
  const db = await database();
  await requestToPromise(db.transaction("cvs", "readwrite").objectStore("cvs").put(record));
  const rows = await listSavedCvs(record.email);
  try {
    await syncLibrary(rows);
  } catch {
    /* The browser copy is already stored. */
  }
  return rows;
}

export async function deleteSavedCv(email: string, id: string) {
  const db = await database();
  await requestToPromise(db.transaction("cvs", "readwrite").objectStore("cvs").delete(id));
  const rows = await listSavedCvs(email);
  try {
    await syncLibrary(rows);
  } catch {
    /* The browser copy is already stored. */
  }
  return rows;
}

/**
 * Developer hook: video profiles stay in this browser.
 * To move them to private object storage, upload `profile.blob` from saveVideo
 * and store only the object key beside the account. Do not send the file to the page as a public URL.
 */
export async function saveVideo(profile: VideoProfile) {
  if (profile.blob.size > 50 * 1024 * 1024) throw new Error("Please use a video under 50 MB.");
  const db = await database();
  await requestToPromise(db.transaction("videos", "readwrite").objectStore("videos").put({ ...profile, email: profile.email.toLowerCase() }));
}

export async function readVideo(email: string) {
  const db = await database();
  const row = await requestToPromise(db.transaction("videos").objectStore("videos").get(email.toLowerCase()) as IDBRequest<VideoProfile | undefined>);
  return row ?? null;
}

export async function deleteVideo(email: string) {
  const db = await database();
  await requestToPromise(db.transaction("videos", "readwrite").objectStore("videos").delete(email.toLowerCase()));
}
