import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Clock, Coins, Settings } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { useFarcoins } from '@/lib/farcoins';
import { usePrefs } from '@/lib/i18n';
import { signAvatarUrl, type AppRole } from '@/lib/roles';
import { UserAvatar, UserIdentity } from '@/components/RoleBadge';
import { GameGrid } from '@/components/GameCard';
import { Button } from '@/components/ui/button';
import { FriendsPanel } from '@/components/FriendsPanel';
import { AchievementsPanel } from '@/components/AchievementsPanel';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { TradesPanel } from '@/components/TradesPanel';

export const Route = createFileRoute('/profile/$username')({
  head: () => ({
    meta: [
      { property: 'og:type', content: 'profile' },
      { name: 'twitter:card', content: 'summary' },
      { title: 'Profile — FarlandGames' },
      { name: 'description', content: 'View player profile, role badge, and recent games on FarlandGames.' },
      { property: 'og:title', content: 'Profile — FarlandGames' },
      { property: 'og:description', content: 'View player profile, role badge, and recent games on FarlandGames.' },
    ],
  }),
  component: PublicProfilePage,
});

function PublicProfilePage() {
  const { username } = Route.useParams();
  const { t, lang } = usePrefs();
  const { user } = useAuth();
  const balance = useFarcoins();

  const profileQuery = useQuery({
    queryKey: ['public-profile', username.toLowerCase()],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, username, avatar_path, created_at')
        .ilike('username', username)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const [roleRes, avatarUrl] = await Promise.all([
        supabase.rpc('get_public_roles', { _user_ids: [data.user_id] }),
        signAvatarUrl(data.avatar_path),
      ]);
      const role: AppRole = roleRes.data?.[0]?.role ?? 'user';
      return { ...data, role, avatarUrl };
    },
  });

  const profile = profileQuery.data;
  const isOwn = !!user && !!profile && user.id === profile.user_id;

  const recentQuery = useQuery({
    queryKey: ['profile-recent', profile?.user_id],
    enabled: !!profile?.user_id,
    queryFn: async () => {
      if (!profile) return [];
      const { data, error } = await supabase.rpc('get_profile_recent_games', { _user_id: profile.user_id });
      if (error) throw error;
      return data ?? [];
    },
  });

  if (profileQuery.isPending) return <p className="text-muted-foreground">{t('loading')}</p>;
  if (!profile) return <p className="text-lg font-semibold">{t('profileNotFound')}</p>;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-card p-6 ring-1 ring-border">
        <div className="flex flex-wrap items-center gap-5">
          <UserAvatar username={profile.username} avatarUrl={profile.avatarUrl} size="lg" />
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold">
              <UserIdentity username={profile.username} role={profile.role} link={false} />
            </h1>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              {t('memberSince')}: {new Date(profile.created_at).toLocaleDateString(lang)}
            </p>
            {isOwn && (
              <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Coins className="h-4 w-4 text-primary" />
                {(balance.data ?? 0).toLocaleString(lang)} Farcoins
                <span className="text-xs font-normal text-muted-foreground">({t('privateBalance')})</span>
              </p>
            )}
          </div>
        </div>
        {isOwn && (
          <Button asChild variant="outline">
            <Link to="/settings">
              <Settings className="h-4 w-4" />
              {t('accountSettings')}
            </Link>
          </Button>
        )}
      </section>

      {!isOwn && <FriendsPanel targetUsername={profile.username} />}
      {isOwn && <Tabs defaultValue="friends" className="space-y-4"><TabsList><TabsTrigger value="friends">Amigos</TabsTrigger><TabsTrigger value="trades">Trocas</TabsTrigger><TabsTrigger value="achievements">Conquistas</TabsTrigger></TabsList><TabsContent value="friends"><FriendsPanel /></TabsContent><TabsContent value="trades"><TradesPanel /></TabsContent><TabsContent value="achievements"><AchievementsPanel /></TabsContent></Tabs>}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Clock className="h-5 w-5 text-primary" />
          {t('recent')}
        </h2>
        {recentQuery.isPending ? (
          <p className="text-muted-foreground">{t('loading')}</p>
        ) : recentQuery.data?.length ? (
          <GameGrid games={recentQuery.data} />
        ) : (
          <p className="rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
            {t('noRecent')}
          </p>
        )}
      </section>
    </div>
  );
}