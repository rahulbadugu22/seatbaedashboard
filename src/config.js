/**
 * Runtime endpoint configuration for Seatbae Dashboard.
 * Uses Vite env vars in production (Vercel) and falls back cleanly in local dev.
 */
export const API_BASE = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  '/api'
).replace(/\/+$/, '');

export function getDefaultWebsiteUrl() {
  if (import.meta.env.VITE_CUSTOMER_WEBSITE_URL) {
    return import.meta.env.VITE_CUSTOMER_WEBSITE_URL.replace(/\/+$/, '');
  }
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    return `${window.location.protocol}//${window.location.hostname}:5173`;
  }
  return 'https://seatbaeweb.vercel.app';
}
