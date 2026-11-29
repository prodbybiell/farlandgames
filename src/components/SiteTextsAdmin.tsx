import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Save, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { LANGS, TEXT_KEYS, baseText, usePrefs, type Lang, type TKey } from '@/lib/i18n';
import { useSiteTexts } from '@/lib/site-texts';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function SiteTextsAdmin() {
  const { t, lang: currentLang } = usePrefs();
  const qc = useQueryClient();
  const texts = useSiteTexts();
  const [lang, setLang] = useState<Lang>(currentLang);
  const [key, setKey] = useState<TKey>('chat');
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const value = draft ?? texts.data?.[`${lang}:${key}`] ?? baseText(lang, key);
  const save = async (reset: boolean) => {
    setBusy(true);
    try {
      const { error } = reset ? await supabase.from('site_texts').delete().eq('text_key', key).eq('lang', lang) : await supabase.from('site_texts').upsert({ text_key: key, lang, content: value.trim() });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ['site-texts'] });
      setDraft(null);
      toast.success(t('saved'));
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };
  return <section className="space-y-4 border-b pb-6">
    <h2 className="text-xl font-bold">{t('siteTexts')}</h2>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2"><Label htmlFor="text-language">{t('language')}</Label><Select value={lang} onValueChange={v => { if (v in LANGS) { setLang(v as Lang); setDraft(null); } }}><SelectTrigger id="text-language"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(LANGS).map(([id, name]) => <SelectItem key={id} value={id}>{name}</SelectItem>)}</SelectContent></Select></div>
      <div className="space-y-2"><Label htmlFor="text-key">{t('textField')}</Label><Select value={key} onValueChange={v => { if (TEXT_KEYS.includes(v as TKey)) { setKey(v as TKey); setDraft(null); } }}><SelectTrigger id="text-key"><SelectValue /></SelectTrigger><SelectContent>{TEXT_KEYS.map(id => <SelectItem key={id} value={id}>{baseText(lang, id)}</SelectItem>)}</SelectContent></Select></div>
    </div>
    <Textarea aria-label={t('textContent')} rows={3} maxLength={2000} value={value} onChange={e => setDraft(e.target.value)} />
    <div className="flex flex-wrap gap-2"><Button disabled={busy || !value.trim()} onClick={() => void save(false)}><Save />{t('save')}</Button><Button variant="outline" disabled={busy} onClick={() => void save(true)}><RotateCcw />{t('restoreText')}</Button></div>
  </section>;
}