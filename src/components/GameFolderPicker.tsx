import { useState } from 'react';
import { FolderUp } from 'lucide-react';
import { usePrefs } from '@/lib/i18n';
import { normalizeFolderPaths } from '@/lib/game-folder';
import { Label } from '@/components/ui/label';

const directoryAttributes = { webkitdirectory: '', directory: '' } as Record<string, string>;

export function GameFolderPicker({ id, files, onChange, hasExistingFolder = false }: { id: string; files: File[]; onChange: (files: File[]) => void; hasExistingFolder?: boolean }) {
  const { t } = usePrefs();
  const [error, setError] = useState('');
  const select = (selected: File[]) => {
    try {
      normalizeFolderPaths(selected.map((file) => file.webkitRelativePath || file.name));
      setError('');
      onChange(selected);
    } catch (cause) {
      onChange([]);
      setError(cause instanceof Error ? cause.message : t('folderUploadError'));
    }
  };
  return <div className="space-y-2">
    <Label htmlFor={id}>{t('gameFolder')}</Label>
    <label htmlFor={id} className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed bg-background p-5 text-sm hover:bg-accent"><FolderUp className="h-5 w-5" />{t('chooseGameFolder')}</label>
    <input id={id} type="file" className="sr-only" {...directoryAttributes} onChange={(event) => select(Array.from(event.target.files ?? []))} />
    {files.length > 0 && <p className="text-sm text-muted-foreground">{t('folderFilesSelected', { count: files.length })}</p>}
    {!files.length && hasExistingFolder && <p className="text-sm text-muted-foreground">{t('existingFolderKept')}</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <p className="text-xs text-muted-foreground">{t('folderUploadHint')}</p>
  </div>;
}
