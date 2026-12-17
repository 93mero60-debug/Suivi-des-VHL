import type { Condition, Entry, Vehicle, VehicleKind } from './types';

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
  maintenanceBonusMax: 0.04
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

export interface Valuation {
  low: number;
  likely: number;
  high: number;
}

/**
 * Estime la valeur actuelle en rapportant le prix d'achat à la courbe de décote :
 * valeur = prix d'achat × facteur(maintenant) / facteur(à l'achat).
 */
export function estimateValue(
  v: Vehicle, entries: Entry[] = [], now: Date = new Date(), p: ValuationParams = DEFAULT_PARAMS
): Valuation {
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
  const out: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = start + (span * i) / steps;
    const d = new Date(t);
    const kmAt = v.purchaseKm + (Math.max(v.currentKm, v.purchaseKm) - v.purchaseKm) * (i / steps);
    const upTo = entries.filter((e) => new Date(e.date).getTime() <= t);
    const val = estimateValue({ ...v, currentKm: kmAt, soldDate: undefined }, upTo, d, p).likely;
    const spent = upTo
      .filter((e) => includeRunning || e.kind !== 'frais')
      .reduce((s, e) => s + entryCost(e), 0);
    out.push({ t, value: val, invested: v.purchasePrice + spent });
  }
  return out;
}
