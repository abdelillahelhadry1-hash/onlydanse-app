// App store links for the future OnlyDanse mobile apps.
// Set NEXT_PUBLIC_APP_STORE_URL and/or NEXT_PUBLIC_PLAY_STORE_URL in Vercel
// when the apps are published. Until at least one is set, HAS_APP_LINKS is
// false and every prompt wired to it stays hidden - no dead buttons.
export const APP_STORE_URL = process.env.NEXT_PUBLIC_APP_STORE_URL ?? "";
export const PLAY_STORE_URL = process.env.NEXT_PUBLIC_PLAY_STORE_URL ?? "";
export const HAS_APP_LINKS = Boolean(APP_STORE_URL || PLAY_STORE_URL);
