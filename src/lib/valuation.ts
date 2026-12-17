import type { Comparable, Condition, Entry, Vehicle, VehicleKind } from './types';

export interface KindParams {
  /** Décote la 1re année (fraction, ex. 0.18 = −18 %). */
  firstYearDrop: number;
  /** Décote annuelle ensuite. */
  annualDrop: number;
  /** Kilométrage annuel moyen attendu. */
  kmPerYear: number;
}

export interface ValuationParams {
  kinds: Record<VehicleKind, KindParams>;
  /** Coefficient de valeur selon l'état (1 = bon). */
  conditions: Record<Condition, number>;
  /** Perte de valeur par tranche de 10 000 km au-dessus de la moyenne (fraction). */
  kmPenaltyPer10k: number;
  /** Bonus maximal pour un entretien bien documenté (fraction). */
  maintenanceBonusMax: number;
  /** Écart entre prix d'annonce et prix réellement obtenu (négociation), fraction. */
  askingMargin: number;
}

export const DEFAULT_PARAMS: ValuationParams = {
  kinds: {
    voiture: { firstYearDrop: 0.18, annualDrop: 0.09, kmPerYear: 15000 },
    utilitaire: { firstYearDrop: 0.15, annualDrop: 0.08, kmPerYear: 20000 },
    moto: { firstYearDrop: 0.14, annualDrop: 0.07, kmPerYear: 6000 },
    electrique: { firstYearDrop: 0.2, annualDrop: 0.12, kmPerYear: 13000 }
  },
  conditions: { excellent: 1.05, bon: 1, moyen: 0.92, mauvais: 0.8 },
  kmPenaltyPer10k: 0.03,
  maintenanceBonusMax: 0.04,
  askingMargin: 0.05
};

const MS_YEAR = 365.25 * 24 * 3600 * 1000;

export function ageInYears(from: string, to: Date | string): number {
  const a = new Date(from).getTime();
  const b = new Date(to).getTime();
  return Math.max(0, (b - a) / MS_YEAR);
}

/** Facteur de valeur (1 = neuf) pour un âge et un kilométrage donnés. */
export function valueFactor(kind: VehicleKind, age: number, km: number, p: ValuationParams = DEFAULT_PARAMS): number {
  const { firstYearDrop: first, annualDrop: annual, kmPerYear } = p.kinds[kind];
  const ageFactor = age <= 1 ? 1 - first * age : (1 - first) * Math.pow(1 - annual, age - 1);
  const expectedKm = kmPerYear * age;
  const kmFactor = Math.min(1.15, Math.max(0.6, 1 - (p.kmPenaltyPer10k / 10000) * (km - expectedKm)));
  return Math.max(0.01, ageFactor) * kmFactor;
}

export type ValueSource = 'market' | 'model' | 'none';

export interface Valuation {
  low: number;
  likely: number;
  high: number;
  /** market = annonces saisies ; model = décote théorique ; none = pas assez d'informations. */
  source: ValueSource;
  /** Nombre d'annonces utilisées (source market). */
  count: number;
}

type Range = { low: number; likely: number; high: number };

/** Prix d'une annonce ramené à votre véhicule : km, année, état et marge de négociation. */
export function adjustComp(v: Vehicle, c: Comparable, p: ValuationParams = DEFAULT_PARAMS): number {
  const kmFactor = Math.min(1.4, Math.max(0.6, 1 + (p.kmPenaltyPer10k * (c.km - v.currentKm)) / 10000));
  let yearFactor = 1;
  if (c.year && v.firstRegistration) {
    const dy = c.year - new Date(v.firstRegistration).getFullYear();
    yearFactor = Math.min(1.5, Math.max(0.6, Math.pow(1 - p.kinds[v.kind].annualDrop, dy)));
  }
  const cond = p.conditions[v.condition] / (p.conditions.bon || 1);
  return c.price * kmFactor * yearFactor * (1 - p.askingMargin) * cond;
}

function quantile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/** Valeur réelle du marché : médiane des annonces corrigées. */
export function marketValue(v: Vehicle, comps: Comparable[], p: ValuationParams = DEFAULT_PARAMS): Range | null {
  const adj = comps.filter((c) => c.price > 0).map((c) => adjustComp(v, c, p)).sort((a, b) => a - b);
  if (!adj.length) return null;
  const likely = quantile(adj, 0.5);
  let low: number, high: number;
  if (adj.length >= 4) { low = quantile(adj, 0.25); high = quantile(adj, 0.75); }
  else if (adj.length >= 2) { low = adj[0]; high = adj[adj.length - 1]; }
  else { low = likely * 0.9; high = likely * 1.1; }
  return { low: Math.round(low), likely: Math.round(likely), high: Math.round(high) };
}

/**
 * Estime la valeur actuelle en rapportant le prix d'achat à la courbe de décote :
 * valeur = prix d'achat × facteur(maintenant) / facteur(à l'achat).
 */
export function estimateValue(
  v: Vehicle, entries: Entry[] = [], now: Date = new Date(), p: ValuationParams = DEFAULT_PARAMS
): Valuation {
  if (!v.soldDate && v.comps?.length) {
    const m = marketValue(v, v.comps, p);
    if (m) return { ...m, source: 'market', count: v.comps.filter((c) => c.price > 0).length };
  }
  if (!(v.purchasePrice > 0)) return { low: 0, likely: 0, high: 0, source: 'none', count: 0 };
  return { ...modelValue(v, entries, now, p), source: 'model', count: 0 };
}

export function modelValue(
  v: Vehicle, entries: Entry[] = [], now: Date = new Date(), p: ValuationParams = DEFAULT_PARAMS
): Range {
  const asOf = v.soldDate ? new Date(v.soldDate) : now;
  const ageAtPurchase = ageInYears(v.firstRegistration, v.purchaseDate);
  const ageNow = ageInYears(v.firstRegistration, asOf);
  const kmNow = Math.max(v.currentKm, v.purchaseKm);

  const fPurchase = valueFactor(v.kind, ageAtPurchase, v.purchaseKm, p);
  const fNow = valueFactor(v.kind, ageNow, kmNow, p);
  let likely = v.purchasePrice * (fNow / fPurchase);

  likely *= p.conditions[v.condition] / (p.conditions.bon || 1);

  // Un historique d'entretien documenté rassure l'acheteur.
  const maint = entries.filter((e) => e.kind === 'entretien').length;
  const bonus = Math.min(p.maintenanceBonusMax, (maint / Math.max(1, ageNow)) * 0.01);
  likely *= 1 + bonus;

  likely = Math.max(0, likely);
  // La fourchette s'élargit avec l'âge (plus d'incertitude).
  const spread = Math.min(0.2, 0.07 + ageNow * 0.008);
  return {
    low: Math.round(likely * (1 - spread)),
    likely: Math.round(likely),
    high: Math.round(likely * (1 + spread))
  };
}

export const entryCost = (e: Entry) => (e.parts || 0) + (e.labor || 0);

export interface Summary {
  purchase: number;
  maintenance: number;
  repairs: number;
  running: number;
  invested: number; // achat + entretien + réparations (+ frais si demandé)
  value: Valuation;
  resale: number; // prix de vente réel si vendu, sinon valeur estimée
  profit: number;
  km: number;
  /** false si aucune estimation n'est possible (ni annonces, ni prix d'achat) et que le véhicule n'est pas vendu. */
  known: boolean;
  /** Coût de possession par km : (investi − valeur de revente) / km parcourus. */
  costPerKm: number | null;
}

export function summarize(
  v: Vehicle, entries: Entry[], includeRunning: boolean, now = new Date(), p: ValuationParams = DEFAULT_PARAMS
): Summary {
  const sum = (k: Entry['kind']) =>
    entries.filter((e) => e.kind === k).reduce((s, e) => s + entryCost(e), 0);
  const maintenance = sum('entretien');
  const repairs = sum('reparation');
  const running = sum('frais');
  const invested = v.purchasePrice + maintenance + repairs + (includeRunning ? running : 0);
  const value = estimateValue(v, entries, now, p);
  const resale = v.soldPrice ?? value.likely;
  const km = Math.max(0, Math.max(v.currentKm, ...entries.map((e) => e.km), 0) - v.purchaseKm);
  return {
    purchase: v.purchasePrice,
    maintenance,
    repairs,
    running,
    invested,
    value,
    resale,
    known: v.soldPrice != null || value.source !== 'none',
    profit: resale - invested,
    km,
    costPerKm: km > 0 ? (invested - resale) / km : null
  };
}

export interface Point { t: number; value: number; invested: number }

/** Série mensuelle valeur estimée / total investi, du jour d'achat à aujourd'hui (ou à la vente). */
export function series(
  v: Vehicle, entries: Entry[], includeRunning: boolean, now = new Date(), p: ValuationParams = DEFAULT_PARAMS
): Point[] {
  const start = new Date(v.purchaseDate).getTime();
  const end = (v.soldDate ? new Date(v.soldDate) : now).getTime();
  const span = Math.max(1, end - start);
  const steps = Math.min(48, Math.max(2, Math.round(span / (30.44 * 86400000))));
  if (!(v.purchasePrice > 0)) return [];
  const live = estimateValue({ ...v, soldDate: undefined, soldPrice: undefined }, entries, now, p);
  const modelNow = modelValue({ ...v, soldDate: undefined }, entries, now, p).likely;
  // Quand on a des annonces, la courbe théorique est ramenée progressivement à la valeur du marché.
  const ratio = live.source === 'market' && modelNow > 0 ? live.likely / modelNow : 1;
  const out: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = start + (span * i) / steps;
    const d = new Date(t);
    const kmAt = v.purchaseKm + (Math.max(v.currentKm, v.purchaseKm) - v.purchaseKm) * (i / steps);
    const upTo = entries.filter((e) => new Date(e.date).getTime() <= t);
    const val = Math.round(modelValue({ ...v, currentKm: kmAt, soldDate: undefined }, upTo, d, p).likely * (1 + (ratio - 1) * (i / steps)));
    const spent = upTo
      .filter((e) => includeRunning || e.kind !== 'frais')
      .reduce((s, e) => s + entryCost(e), 0);
    out.push({ t, value: val, invested: v.purchasePrice + spent });
  }
  return out;
}
