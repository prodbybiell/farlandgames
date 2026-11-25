import { usePrefs } from '@/lib/i18n';
import type { Visibility } from '@/lib/community';
import { Label } from '@/components/ui/label';
export function VisibilitySelect({ id, value, onChange, allowHidden = true }: { id: string; value: Visibility; onChange: (value: Visibility) => void; allowHidden?: boolean }) {
  const { t } = usePrefs();
  return <div className="space-y-1"><Label htmlFor={id}>{t('visibility')}</Label><select id={id} value={value} onChange={e => { const v = e.target.value; if (v === 'now' || v === 'next' || v === 'hidden') onChange(v); }} className="h-9 w-full rounded-md border bg-background px-3 text-sm"><option value="now">{t('publishNow')}</option><option value="next">{t('nextUpdate')}</option>{allowHidden && <option value="hidden">{t('hiddenDraft')}</option>}</select></div>;
}