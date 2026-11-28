export type FarcoinPackage = {
  id: string;
  coins: number;
  priceEur: number;
  priceLabel: string;
  bonusLabel?: string;
  popular?: boolean;
  providerPriceId: string | null;
};

export const ILLUSTRATIVE_FARCOIN_PACKAGES: FarcoinPackage[] = [
  { id: 'fc-500', coins: 500, priceEur: 0.99, priceLabel: '€0,99', providerPriceId: null },
  { id: 'fc-1200', coins: 1200, priceEur: 1.99, priceLabel: '€1,99', bonusLabel: '+20% extra', providerPriceId: null },
  { id: 'fc-3500', coins: 3500, priceEur: 4.99, priceLabel: '€4,99', bonusLabel: '+40% extra', popular: true, providerPriceId: null },
  { id: 'fc-8000', coins: 8000, priceEur: 9.99, priceLabel: '€9,99', bonusLabel: '+60% extra', providerPriceId: null },
];