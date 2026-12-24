const DB_NAME = 'klicqq-local';
const STORE_NAME = 'projects';
const MEDIA_STORE = 'mediaSessions';

let databasePromise;
function database() {
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 2);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(MEDIA_STORE)) db.createObjectStore(MEDIA_STORE, { keyPath: 'id' });
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => {
          request.result.close();
          databasePromise = undefined;
        };
        resolve(request.result);
      };
      request.onblocked = () => console.warn('Klicqq storage upgrade is waiting for another open tab to close.');
      request.onerror = () => reject(request.error);
    });
  }
  return databasePromise;
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function migrateOldProjects(db) {
  const marker = localStorage.getItem('klicqq-idb-migrated');
  if (marker) return;
  let oldProjects = [];
  try {
    const parsed = JSON.parse(localStorage.getItem('klicqq-projects') || '[]');
    oldProjects = Array.isArray(parsed) ? parsed : [];
  } catch {}
  const oldCurrent = localStorage.getItem('klicqq-current');
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  for (const project of oldProjects) {
    if (project?.id && project?.data) store.put(project);
  }
  if (oldCurrent && !oldProjects.some(project => project?.data === oldCurrent)) {
    try {
      const project = JSON.parse(oldCurrent);
      const id = crypto.randomUUID();
      const existingName = oldProjects.find(entry => entry?.name === project.name)?.name;
      store.put({ id, name: existingName ? `${existingName} (recovered)` : (project.name || 'Recovered design'), updated: Date.now(), data: oldCurrent });
    } catch {}
  }
  await new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Storage migration aborted'));
  });
  localStorage.removeItem('klicqq-projects');
  localStorage.removeItem('klicqq-current');
  localStorage.setItem('klicqq-idb-migrated', '1');
}

async function backendRequest(url, options = {}) {
  const response = await fetch(url, { credentials: 'same-origin', ...options, headers: {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}),
  } });
  if (!response.ok) throw new Error('Klicqq server project sync is unavailable.');
  return response.json();
}

async function syncProjects(localProjects) {
  const local = localProjects.filter(project => project?.id);
  if (!window.KlicqqIdentity?.session()?.email) return local.filter(project => !project.deletedAt).sort((a, b) => b.updated - a.updated);
  try {
    const response = await backendRequest('/api/projects');
    const remote = Array.isArray(response.projects) ? response.projects : [];
    const merged = new Map(remote.map(project => [project.id, project]));
    for (const project of local) {
      const serverCopy = merged.get(project.id);
      if (!serverCopy || Number(project.updated || 0) > Number(serverCopy.updated || 0)) {
        merged.set(project.id, project);
        await backendRequest('/api/projects', { method: 'PUT', body: JSON.stringify({ project }) });
      }
    }
    const db = await database(), tx = db.transaction(STORE_NAME, 'readwrite'), store = tx.objectStore(STORE_NAME);
    for (const project of remote) {
      const localCopy = local.find(item => item.id === project.id);
      if (!localCopy || Number(project.updated || 0) > Number(localCopy.updated || 0)) store.put(project);
    }
    await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error); });
    return [...merged.values()].filter(project => !project.deletedAt).sort((a, b) => b.updated - a.updated);
  } catch {
    return local.filter(project => !project.deletedAt).sort((a, b) => b.updated - a.updated);
  }
}

async function syncProject(project) {
  if (!window.KlicqqIdentity?.session()?.email || !project?.id) return;
  try { await backendRequest('/api/projects', { method: 'PUT', body: JSON.stringify({ project }) }); } catch {}
}

export async function listProjects() {
  const db = await database();
  await migrateOldProjects(db);
  const tx = db.transaction(STORE_NAME, 'readonly');
  const result = await requestResult(tx.objectStore(STORE_NAME).getAll());
  return syncProjects(result);
}

export async function listTrash() {
  await listProjects();
  const db = await database();
  await migrateOldProjects(db);
  const tx = db.transaction(STORE_NAME, 'readonly');
  return (await requestResult(tx.objectStore(STORE_NAME).getAll())).filter(project => project.deletedAt).sort((a,b) => b.deletedAt-a.deletedAt);
}

export async function trashProject(id) {
  const db = await database();
  await migrateOldProjects(db);
  const tx = db.transaction(STORE_NAME, 'readwrite'), store = tx.objectStore(STORE_NAME), project = await requestResult(store.get(id));
  if (project) { project.deletedAt = Date.now(); store.put(project); }
  await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error); });
  if (project) await syncProject(project);
}

export async function restoreProject(id) {
  const db = await database();
  await migrateOldProjects(db);
  const tx = db.transaction(STORE_NAME, 'readwrite'), store = tx.objectStore(STORE_NAME), project = await requestResult(store.get(id));
  if (project) { delete project.deletedAt; store.put(project); }
  await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error); });
  if (project) await syncProject(project);
}

export async function saveProject(project) {
  const db = await database();
  await migrateOldProjects(db);
  const tx = db.transaction(STORE_NAME, 'readwrite');
  tx.objectStore(STORE_NAME).put(project);
  await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error || new Error('Project save aborted')); });
  await syncProject(project);
}

export async function deleteProject(id) {
  const db = await database();
  await migrateOldProjects(db);
  const tx = db.transaction(STORE_NAME, 'readwrite');
  tx.objectStore(STORE_NAME).delete(id);
  await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error || new Error('Project delete aborted')); });
  if (window.KlicqqIdentity?.session()?.email) { try { await backendRequest('/api/projects/' + encodeURIComponent(id), { method: 'DELETE' }); } catch {} }
}

export async function saveMediaSession(session) {
  const db = await database();
  const tx = db.transaction(MEDIA_STORE, 'readwrite');
  tx.objectStore(MEDIA_STORE).put(session);
  await new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Media session save aborted'));
  });
}

export async function loadMediaSession(id) {
  const db = await database();
  const tx = db.transaction(MEDIA_STORE, 'readonly');
  return requestResult(tx.objectStore(MEDIA_STORE).get(id));
}
