import { Link } from '@tanstack/react-router';
import { BadgeCheck, Crown, Shield, ShieldCheck, Sparkles, User as UserIcon } from 'lucide-react';
import { DEFAULT_ROLE_CONFIGS, useRoleConfigs, type AppRole } from '@/lib/roles';
import { useVerification } from '@/lib/verification';

const ROLE_ICON: Record<AppRole, typeof UserIcon> = {
  user: UserIcon,
  mod: ShieldCheck,
  content_creator: Sparkles,
  admin: Shield,
  owner: Crown,
};

export function RoleBadge({ role, className = '' }: { role: AppRole; className?: string }) {
  const configs = useRoleConfigs();
  const cfg = configs.data?.[role] ?? DEFAULT_ROLE_CONFIGS[role];
  const Icon = ROLE_ICON[role];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold tracking-wide ${className}`}
      style={{ color: cfg.color, backgroundColor: cfg.badge_bg }}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {cfg.label}
    </span>
  );
}

export function UserIdentity({
  username,
  role,
  link = true,
}: {
  username: string;
  role: AppRole;
  link?: boolean;
}) {
  const configs = useRoleConfigs();
  const verified = useVerification(username);
  const cfg = configs.data?.[role] ?? DEFAULT_ROLE_CONFIGS[role];
  const nameEl = (
    <span className="break-all text-sm font-semibold" style={role !== 'user' ? { color: cfg.color } : undefined}>
      {username}
    </span>
  );
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {link ? (
        <Link to="/profile/$username" params={{ username }} className="hover:underline">
          {nameEl}
        </Link>
      ) : (
        nameEl
      )}
      {verified.data && <BadgeCheck className="h-4 w-4 shrink-0 fill-verified text-verified-foreground" aria-label="Verificado" role="img"><title>Verificado</title></BadgeCheck>}
      <span className="text-xs text-muted-foreground" aria-hidden="true">—</span>
      <RoleBadge role={role} />
    </span>
  );
}

export function UserAvatar({
  username,
  avatarUrl,
  size = 'md',
}: {
  username: string;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims = size === 'sm' ? 'h-7 w-7 text-xs' : size === 'lg' ? 'h-20 w-20 text-2xl' : 'h-10 w-10 text-sm';
  const initial = (username.trim()[0] ?? '?').toUpperCase();
  if (avatarUrl) {
    return <img src={avatarUrl} alt={username} className={`${dims} shrink-0 rounded-full object-cover ring-1 ring-border`} />;
  }
  return (
    <div className={`${dims} flex shrink-0 items-center justify-center rounded-full bg-accent font-display font-bold text-accent-foreground ring-1 ring-border`}>
      {initial}
    </div>
  );
}