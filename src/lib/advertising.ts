// Publisher monetization, not paid acquisition. No third-party tag runs yet.
// Activation requires verified publisher/slot IDs and consent preparation.
export const AD_PLAN = {
  home: { maximum: 1, location: 'after-catalog' },
  game: { maximum: 1, location: 'after-description' },
  popups: false,
  interruptPlayer: false,
  active: false,
} as const;