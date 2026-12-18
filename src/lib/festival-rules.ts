export const CHALLENGE_ENTRY_COST = 15;
export const CHALLENGE_REWARD = 25;
export const CHALLENGE_COUNT = 5;
export const MAX_POLL_OPTIONS = 10;
export const RARITIES = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', mythical: 'Mythical', ultra: 'Ultra', impossible: 'Impossible' } as const;
export const ACHIEVEMENT_ACTIONS = {
  account_created: 'Create an account',
  set_avatar: 'Add a profile photo',
  account_days: 'Days as a member',
  games_played: 'Different games played',
  first_task: 'Daily tasks completed',
  favorites_count: 'Favorite games',
  chat_messages: 'Messages sent in chats',
  game_chat_messages: 'Messages in game chats',
  game_chats_joined: 'Different game chats joined',
  farcoins_balance: 'Farcoins balance reached',
  buy_farcoins: 'Farcoins purchases',
  buy_game: 'Paid games purchased',
  festival_challenge: 'Challenges completed and approved',
  challenge_entries: 'Challenge entries',
  festival_votes: 'Votes in festival polls',
  codes_redeemed: 'Codes redeemed',
  friends_count: 'Friendships formed',
  support_creator: 'Creators supported',
  submissions_sent: 'Games submitted for review',
  submissions_approved: 'Games approved',
  achievements_unlocked: 'Achievements unlocked',
} as const;
export function achievementActionLabel(action: string) {
  return ACHIEVEMENT_ACTIONS[action as keyof typeof ACHIEVEMENT_ACTIONS] ?? action;
}
export function festivalIsActive(f: {active: boolean; starts_at: string; ends_at: string}, now = Date.now()) {
  return f.active && now >= Date.parse(f.starts_at) && now < Date.parse(f.ends_at);
}
export function validPollOptions(options: string[]) {
  const trimmed = options.map(o => o.trim());
  return trimmed.length >= 2 && trimmed.length <= MAX_POLL_OPTIONS && trimmed.every(o => o.length > 0 && o.length <= 200) && new Set(trimmed.map(o => o.toLowerCase())).size === trimmed.length;
}
export function effectivePackage(p: { coins: number; price_cents: number; festival_coins: number | null; festival_price_cents: number | null }, active: boolean) {
  return { coins: active ? p.festival_coins ?? p.coins : p.coins, priceCents: active ? p.festival_price_cents ?? p.price_cents : p.price_cents };
}
export function trailerSource(value: string | null): {kind: 'video' | 'embed' | 'link'; url: string} | null {
  if (!value) return null;
  try {
    const u = new URL(value);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(u.hostname)) {
      const id = u.hostname === 'youtu.be' ? u.pathname.split('/')[1] : u.searchParams.get('v') ?? u.pathname.split('/')[2];
      if (id && /^[\w-]{11}$/.test(id)) {
        const params = new URLSearchParams({
          autoplay: '1',
          mute: '1',
          controls: '0',
          loop: '1',
          playlist: id,
          playsinline: '1',
          rel: '0',
          modestbranding: '1',
          disablekb: '1',
          fs: '0',
          iv_load_policy: '3',
        });
        return { kind: 'embed', url: `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}` };
      }
    }
    if (/\.(mp4|webm|ogg|mov)$/i.test(u.pathname) || u.pathname.includes('/storage/v1/object/')) return {kind:'video',url:u.href};
    return {kind:'link',url:u.href};
  } catch { return null; }
}
