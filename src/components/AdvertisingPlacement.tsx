import { AD_PLAN } from '@/lib/advertising';

// Intentionally invisible until publisher setup and consent are completed.
// Never display a fake ad or load third-party tags without that preparation.
export function AdvertisingPlacement({ placement }: { placement: 'home' | 'game' }) {
  const plan = AD_PLAN[placement];
  if (!AD_PLAN.active || plan.maximum < 1) return null;
  return null;
}