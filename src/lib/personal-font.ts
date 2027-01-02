export const MAX_FONT_BYTES = 2 * 1024 * 1024;
export function validateFontFile(file: { name: string; size: number }) {
  if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) throw new Error('Escolha uma fonte TTF, OTF, WOFF ou WOFF2. A extensão correta é .ttf, não .tff.');
  if (file.size === 0 || file.size > MAX_FONT_BYTES) throw new Error('A fonte deve ter até 2 MB e não pode estar vazia.');
}
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('fg-personal-appearance', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('preferences');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('Não foi possível salvar neste dispositivo.'));
  });
}
export async function readPersonalFont(): Promise<File | null> {
  const db = await database();
  try { return await new Promise((resolve, reject) => {
    const request = db.transaction('preferences').objectStore('preferences').get('font');
    request.onsuccess = () => resolve(request.result instanceof File ? request.result : null);
    request.onerror = () => reject(request.error);
  }); } finally { db.close(); }
}
export async function savePersonalFont(file: File | null) {
  const db = await database();
  try { await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('preferences', 'readwrite');
    const store = transaction.objectStore('preferences');
    if (file) store.put(file, 'font'); else store.delete('font');
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  }); } finally { db.close(); }
}
