import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Copy, UserPlus, Check, X, Users } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { useRewardAction } from '@/lib/festivals';
import { usePrefs } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CallButton } from '@/components/VoiceCalls';
import { FriendChat } from '@/components/FriendChat';
import { useFriends, useSocialUpdates } from '@/lib/social';

export function FriendsPanel({ targetUsername }: { targetUsername?: string }) {
  const { user, profile } = useAuth();
  const { run, busy } = useRewardAction();
  const { t } = usePrefs();
  const [username, setUsername] = useState('');
  const friendships = useFriends();
  useSocialUpdates(['friendships']);
  const accepted = friendships.data?.filter(f => f.status === 'accepted' && f.friend);
  if (!user) return <Button asChild variant="outline"><Link to="/auth">{t('Log in to add friends')}</Link></Button>;
  if (targetUsername) {
    const relation = friendships.data?.find(f => f.friend?.username.toLowerCase() === targetUsername.toLowerCase());
    return <div className="flex flex-wrap gap-2">{!relation ? <Button disabled={busy || friendships.isPending} onClick={() => void run(() => supabase.rpc('request_friendship', { _username: targetUsername }), t('Friend request sent'))}><UserPlus />{t('Add friend')}</Button> : <><span className="self-center text-sm">{relation.status === 'accepted' ? t('Friends') : relation.recipient_id === user.id ? t('Request received') : t('Request sent')}</span>{relation.status === 'pending' && relation.recipient_id === user.id && <Button disabled={busy} onClick={() => void run(() => supabase.rpc('respond_friendship', { _friendship_id: relation.id, _accept: true }), t('Friendship accepted'))}><Check />{t('Accept')}</Button>}<Button disabled={busy} variant="outline" onClick={() => { if (confirm(t('Remove this request or friendship?'))) void run(() => supabase.rpc('respond_friendship', { _friendship_id: relation.id, _accept: false }), t('Removed')); }}><X />{relation.status === 'accepted' ? t('Remove friend') : t('Cancel request')}</Button></>}</div>;
  }
  return <section className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-xl font-bold"><Users className="h-5 w-5 text-primary" />{t('Friends')}</h2>{profile && <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(`${window.location.origin}/profile/${encodeURIComponent(profile.username)}`).then(() => toast.success(t('Profile link copied'))).catch(() => toast.error(t('Could not copy the link')))}><Copy />{t('Copy friendship link')}</Button>}</div><div className="flex flex-wrap gap-2">{accepted?.map(f => f.friend && <FriendChat key={f.id} friendId={f.friend.user_id} username={f.friend.username} />)}</div><form className="max-w-lg space-y-2" onSubmit={e => { e.preventDefault(); void run(() => supabase.rpc('request_friendship', { _username: username }), t('Request sent')).then(ok => { if (ok) setUsername(''); }); }}><Label htmlFor="friend-username">{t('username')}</Label><div className="flex flex-wrap gap-2"><Input id="friend-username" className="min-w-0 flex-1" required minLength={2} maxLength={50} value={username} onChange={e => setUsername(e.target.value)} /><Button disabled={busy}><UserPlus />{t('Add')}</Button></div></form>{friendships.isPending ? <p>{t('Loading friends…')}</p> : !friendships.data?.length ? <p className="text-sm text-muted-foreground">{t('No friend requests or friendships yet.')}</p> : friendships.data.map(f => <div key={f.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3"><div>{f.friend ? <Link to="/profile/$username" params={{ username: f.friend.username }} className="break-words font-semibold hover:text-primary">{f.friend.username}</Link> : <span>{t('Profile unavailable')}</span>}<p className="text-xs text-muted-foreground">{f.status === 'accepted' ? t('Friends') : f.recipient_id === user.id ? t('Request received') : t('Request sent')}</p></div><div className="flex gap-2">{f.status === 'accepted' && f.friend && <CallButton friendId={f.friend.user_id} />}{f.status === 'pending' && f.recipient_id === user.id && <Button size="sm" disabled={busy} onClick={() => void run(() => supabase.rpc('respond_friendship', { _friendship_id: f.id, _accept: true }), t('Friendship accepted'))}><Check />{t('Accept')}</Button>}<Button size="icon" variant="outline" disabled={busy} aria-label={t('Remove friendship or request')} onClick={() => { if (confirm(t('Remove this request or friendship?'))) void run(() => supabase.rpc('respond_friendship', { _friendship_id: f.id, _accept: false }), t('Removed')); }}><X className="h-4 w-4" /></Button></div></div>)}</section>;
}
