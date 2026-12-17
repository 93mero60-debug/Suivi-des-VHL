import { settings } from './settings.svelte';

const cache = new Map<string, Intl.NumberFormat>();
function fmt(currency: string, digits: number) {
  const k = `${currency}/${digits}`;
  let f = cache.get(k);
  if (!f) cache.set(k, (f = new Intl.NumberFormat('fr-FR', { style: 'currency', currency, maximumFractionDigits: digits })));
  return f;
}
const num = new Intl.NumberFormat('fr-FR');

export const money = (n: number) => fmt(settings.data.currency, 0).format(Math.round(n));
export const money2 = (n: number) => fmt(settings.data.currency, 2).format(n);
export const sym = () =>
  fmt(settings.data.currency, 0).formatToParts(0).find((p) => p.type === 'currency')?.value ?? '€';
export const km = (n: number) => `${num.format(Math.round(n))} km`;
export const signed = (n: number) =>
  (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(settings.data.currency, 0).format(Math.abs(Math.round(n)));
export const dateFr = (s: string) =>
  new Date(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
export const today = () => new Date().toISOString().slice(0, 10);
