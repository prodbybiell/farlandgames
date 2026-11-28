import { createFileRoute, Link } from '@tanstack/react-router';
import { Coins, CreditCard, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/lib/auth';
import { useFarcoins } from '@/lib/farcoins';
import { usePrefs } from '@/lib/i18n';
import { ILLUSTRATIVE_FARCOIN_PACKAGES, type FarcoinPackage } from '@/lib/farcoin-packages';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/buy-farcoins')({
  head: () => ({
    meta: [
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { title: 'Buy Farcoins — FarlandGames' },
      { name: 'description', content: 'Purchase Farcoins packages to unlock paid games on FarlandGames.' },
      { property: 'og:title', content: 'Buy Farcoins — FarlandGames' },
      { property: 'og:description', content: 'Purchase Farcoins packages to unlock paid games on FarlandGames.' },
    ],
  }),
  component: BuyFarcoinsPage,
});

function BuyFarcoinsPage() {
  const { t, lang } = usePrefs();
  const { user } = useAuth();
  const balance = useFarcoins();

  const handleBuy = (pkg: FarcoinPackage) => {
    if (!user) {
      toast.info(t('signInToBuy'));
      return;
    }
    if (!pkg.providerPriceId) {
      toast.info(t('checkoutNotConnected'));
      return;
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-6">
        <div className="space-y-2">
          <h1 className="flex items-center gap-2 font-display text-3xl font-extrabold">
            <Coins className="h-8 w-8 text-primary" />
            {t('buyFarcoins')}
          </h1>
          <p className="max-w-2xl text-muted-foreground">{t('buyFarcoinsSubtitle')}</p>
        </div>
        {user && (
          <div className="rounded-xl border bg-card px-4 py-3 text-right">
            <p className="text-xs text-muted-foreground">{t('currentBalance')}</p>
            <p className="mt-1 flex items-center justify-end gap-1.5 text-xl font-bold">
              <Coins className="h-5 w-5 text-primary" />
              {(balance.data ?? 0).toLocaleString(lang)} Farcoins
            </p>
          </div>
        )}
      </header>

      <p className="rounded-xl border border-dashed bg-card/70 px-4 py-3 text-sm text-muted-foreground">
        {t('packagesIllustrativeNote')}
      </p>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {ILLUSTRATIVE_FARCOIN_PACKAGES.map((pkg) => (
          <article
            key={pkg.id}
            className={`flex flex-col justify-between rounded-2xl bg-card p-6 ring-1 transition ${
              pkg.popular ? 'ring-2 ring-primary shadow-glow' : 'ring-border'
            }`}
          >
            <div className="space-y-3">
              <div className="flex min-h-6 items-center justify-between gap-2">
                {pkg.popular ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-bold text-primary">
                    <Sparkles className="h-3 w-3" />
                    {t('mostPopular')}
                  </span>
                ) : <span />}
                {pkg.bonusLabel && (
                  <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                    {pkg.bonusLabel}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Coins className="h-6 w-6 text-primary" />
                <h2 className="font-display text-2xl font-extrabold">{pkg.coins.toLocaleString(lang)}</h2>
              </div>
              <p className="text-sm text-muted-foreground">Farcoins</p>
              <p className="pt-2 font-display text-3xl font-bold text-foreground">{pkg.priceLabel}</p>
            </div>
            <div className="mt-6">
              {user ? (
                <Button
                  className="w-full"
                  variant={pkg.popular ? 'default' : 'outline'}
                  onClick={() => handleBuy(pkg)}
                >
                  <CreditCard className="h-4 w-4" />
                  {t('buyPackage')}
                </Button>
              ) : (
                <Button asChild className="w-full" variant="outline">
                  <Link to="/auth">{t('signInToBuy')}</Link>
                </Button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}