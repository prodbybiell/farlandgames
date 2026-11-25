import { usePrefs } from '@/lib/i18n';
export function PaidGameBadge({ paid, price }: { paid: boolean; price: number | null }) {
  const { t, lang } = usePrefs();
  if (!paid) return null;
  return <span className="inline-block rounded-md border border-primary/40 bg-accent px-2 py-1 text-xs font-semibold text-accent-foreground">{t('paidGame')}{price !== null ? ` · ${price.toLocaleString(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : ''}</span>;
}