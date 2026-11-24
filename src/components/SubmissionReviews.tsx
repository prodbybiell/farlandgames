import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { usePrefs } from '@/lib/i18n';
import { Button } from '@/components/ui/button';

export function SubmissionReviews() {
  const { t } = usePrefs();
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const query = useQuery({ queryKey: ['submission-reviews'], queryFn: async () => {
    const { data, error } = await supabase.from('game_submissions').select('*').eq('status', 'pending').order('created_at');
    if (error) throw error;
    return data;
  } });
  const review = async (id: string, approve: boolean) => {
    setBusy(id);
    const { error } = await supabase.rpc('review_game_submission', { _submission_id: id, _approve: approve });
    if (error) toast.error(error.message);
    else { toast.success(t('saved')); await qc.invalidateQueries(); }
    setBusy(null);
  };
  return <section className="space-y-4">
    <h2 className="text-xl font-bold">{t('reviewQueue')}</h2>
    {query.isPending ? <p>{t('loading')}</p> : query.error ? <p role="alert">{query.error.message}</p> : !query.data?.length ? <p className="text-muted-foreground">{t('noPending')}</p> : query.data.map(s => <article key={s.id} className="space-y-3 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">{s.title}</h3><p className="text-sm text-muted-foreground">{t('by')}: {s.author_name}</p></div><span className="text-sm text-cyan">{t('pending')}</span></div>
      {s.thumbnail_url && <img src={s.thumbnail_url} alt={s.title} className="aspect-video w-48 rounded-md object-cover" />}
      <p className="whitespace-pre-line text-sm text-muted-foreground">{s.description}</p>
      <a href={s.source_url} target="_blank" rel="noopener noreferrer" className="block break-all text-sm text-cyan underline">{t('previewGame')}</a>
      <div className="flex flex-wrap gap-2"><Button disabled={busy === s.id} onClick={() => review(s.id, true)}><Check />{t('approve')}</Button><Button variant="outline" disabled={busy === s.id} onClick={() => review(s.id, false)}><X />{t('reject')}</Button></div>
    </article>)}
  </section>;
}