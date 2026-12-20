import { supabase } from '@/integrations/supabase/client';

export const MAX_FOLDER_FILES = 500;
export const MAX_FOLDER_BYTES = 500 * 1024 * 1024;

export function normalizeFolderPaths(rawPaths: readonly string[]) {
  const paths = rawPaths.map((path) => path.replace(/\\/g, '/').replace(/^\/+/, '')).filter((path) => path && !path.split('/').some((part) => part === '..' || part.startsWith('.')));
  if (!paths.length || paths.length > MAX_FOLDER_FILES) throw new Error('Choose a folder with 1 to 500 files.');
  const firstParts = paths.map((path) => path.split('/')[0] ?? '');
  const sharedRoot = paths.every((path) => path.includes('/')) && new Set(firstParts).size === 1 ? firstParts[0] : '';
  const normalized = paths.map((path) => sharedRoot ? path.slice(sharedRoot.length + 1) : path).filter(Boolean);
  const entry = normalized.find((path) => path.toLowerCase() === 'index.html');
  if (!entry) throw new Error('The selected folder must contain index.html at its root.');
  return { paths: normalized, entry };
}

export async function uploadGameFolder(files: readonly File[], userId: string) {
  const selected = normalizeFolderPaths(files.map((file) => file.webkitRelativePath || file.name));
  if (files.reduce((total, file) => total + file.size, 0) > MAX_FOLDER_BYTES) throw new Error('The game folder must be no larger than 500 MB.');
  const byOriginalPath = new Map(files.map((file) => [(file.webkitRelativePath || file.name).replace(/\\/g, '/').replace(/^\/+/, ''), file]));
  const folderPath = `${userId}/folders/${crypto.randomUUID()}`;
  const uploaded: string[] = [];
  try {
    for (const path of selected.paths) {
      const originalPath = files.map((file) => file.webkitRelativePath || file.name).find((name) => {
        const normalized = name.replace(/\\/g, '/').replace(/^\/+/, '');
        return normalized === path || normalized.endsWith(`/${path}`);
      });
      const file = originalPath ? byOriginalPath.get(originalPath) : undefined;
      if (!file) throw new Error('A folder file could not be read.');
      const storagePath = `${folderPath}/${path}`;
      const { error } = await supabase.storage.from('game-assets').upload(storagePath, file, { contentType: file.type || undefined, upsert: false });
      if (error) throw error;
      uploaded.push(storagePath);
    }
  } catch (error) {
    if (uploaded.length) await supabase.storage.from('game-assets').remove(uploaded).catch(() => {});
    throw error;
  }
  return { folderPath, entry: selected.entry, sourceUrl: `folder://${encodeURIComponent(selected.entry)}` };
}
