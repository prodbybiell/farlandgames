import { Eye, Users, ThumbsUp, ThumbsDown } from 'lucide-react';
import { useGameActivity } from '@/lib/game-activity';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/integrations/supabase/client';
import { nextVote } from '@/lib/social';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export function GameActivity({ id, interactive = false }: { id: string; interactive?: boolean }) {
  const activity = useGameActivity();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const vote = useQuery({ queryKey: ['game-vote', id, user?.id], enabled: interactive && !!user, queryFn: async () => {
    if (!user) return 0;
    const { data, error } = await supabase.from('game_votes').select('vote').eq('game_id', id).eq('user_id', user.id).maybeSingle();
    if (error) throw error; return data?.vote ?? 0;
  }});
  const cast = async (chosen: 1 | -1) => {
    if (!user) { toast.error('Entre na conta para votar'); return; }
    setBusy(true);
    try { const { data, error } = await supabase.rpc('vote_game', { _game_id: id, _vote: nextVote(vote.data ?? 0, chosen) }); if (error) throw error;
      qc.setQueryData(['game-vote', id, user.id], data); await qc.invalidateQueries({ queryKey: ['shared-game-activity'] });
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Não foi possível votar'); }
    finally { setBusy(false); }
  };
  const sample = activity.data?.[id];
  return <div className="space-y-1 text-xs text-muted-foreground" data-activity-id={id}>
    <div className="flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
      <span className="flex items-center gap-1" data-count="playing"><Users className="h-3.5 w-3.5" />{sample?.playing.toLocaleString('en-US') ?? '…'} playing</span>
      <span className="flex items-center gap-1" data-count="visits"><Eye className="h-3.5 w-3.5" />{sample?.visits.toLocaleString('en-US') ?? '…'} visits</span>
    </div>
    <div className="flex flex-wrap gap-3 tabular-nums">
      {interactive ? <><Button size="sm" variant={vote.data === 1 ? 'default' : 'ghost'} disabled={busy || (!!user && vote.isPending)} aria-label={vote.data === 1 ? 'Remover like' : 'Like'} aria-pressed={vote.data === 1} onClick={() => void cast(1)}><ThumbsUp />{sample?.likes.toLocaleString('en-US') ?? '…'}</Button><Button size="sm" variant={vote.data === -1 ? 'default' : 'ghost'} disabled={busy || (!!user && vote.isPending)} aria-label={vote.data === -1 ? 'Remover dislike' : 'Dislike'} aria-pressed={vote.data === -1} onClick={() => void cast(-1)}><ThumbsDown />{sample?.dislikes.toLocaleString('en-US') ?? '…'}</Button></> : <>
      <span className="flex items-center gap-1" title="Likes" aria-label={`Likes: ${sample?.likes ?? '…'}`}><ThumbsUp className="h-3.5 w-3.5" />{sample?.likes.toLocaleString('en-US') ?? '…'}</span>
      <span className="flex items-center gap-1" title="Dislikes" aria-label={`Dislikes: ${sample?.dislikes ?? '…'}`}><ThumbsDown className="h-3.5 w-3.5" />{sample?.dislikes.toLocaleString('en-US') ?? '…'}</span>
      </>}
    </div>
  </div>;
}
