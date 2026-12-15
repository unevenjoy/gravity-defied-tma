// Cloudflare Worker that stores the canonical progress checkpoint (D1).
// Filled after `wrangler deploy`. The site still works offline or without it.
export const PROGRESS_API_URL = 'https://gravity-defied-api.unevenjoy.workers.dev';
