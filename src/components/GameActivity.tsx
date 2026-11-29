import { Eye, Users, ThumbsUp, ThumbsDown } from 'lucide-react';
import { useGameActivity } from '@/lib/game-activity';

export function GameActivity({ id }: { id: string }) {
  const activity = useGameActivity();
  const sample = activity.data?.[id];
  return <div className="space-y-1 text-xs text-muted-foreground" data-activity-id={id}>
    <div className="flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
      <span className="flex items-center gap-1" data-count="playing"><Users className="h-3.5 w-3.5" />{sample?.playing.toLocaleString('en-US') ?? '…'} playing</span>
      <span className="flex items-center gap-1" data-count="visits"><Eye className="h-3.5 w-3.5" />{sample?.visits.toLocaleString('en-US') ?? '…'} visits</span>
    </div>
    <div className="flex flex-wrap gap-3 tabular-nums">
      <span className="flex items-center gap-1" title="Likes" aria-label={`Likes: ${sample?.likes ?? '…'}`}><ThumbsUp className="h-3.5 w-3.5" />{sample?.likes.toLocaleString('en-US') ?? '…'}</span>
      <span className="flex items-center gap-1" title="Dislikes" aria-label={`Dislikes: ${sample?.dislikes ?? '…'}`}><ThumbsDown className="h-3.5 w-3.5" />{sample?.dislikes.toLocaleString('en-US') ?? '…'}</span>
    </div>
  </div>;
}
