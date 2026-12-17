import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS, estimateValue, summarize, valueFactor, type ValuationParams } from './valuation';
import type { Entry, Vehicle } from './types';

const base: Vehicle = {
  name: 'Clio', brand: 'Renault', model: 'Clio', kind: 'voiture', plate: 'AA-123-BB',
  firstRegistration: '2018-01-01', purchaseDate: '2020-01-01', purchasePrice: 10000,
  purchaseKm: 40000, currentKm: 40000, condition: 'bon'
};

describe('valuation', () => {
  it('décote avec l’âge', () => {
    expect(valueFactor('voiture', 5, 75000)).toBeLessThan(valueFactor('voiture', 2, 30000));
  });
  it('valeur inchangée le jour de l’achat', () => {
    const v = estimateValue(base, [], new Date('2020-01-01'));
    expect(v.likely).toBe(10000);
  });
  it('perd de la valeur avec le temps et les km', () => {
    const v = { ...base, currentKm: 90000 };
    expect(estimateValue(v, [], new Date('2023-01-01')).likely).toBeLessThan(10000);
  });
  it('fourchette cohérente', () => {
    const v = estimateValue(base, [], new Date('2022-01-01'));
    expect(v.low).toBeLessThan(v.likely);
    expect(v.high).toBeGreaterThan(v.likely);
  });
  it('bénéfice = valeur - investi', () => {
    const e: Entry = { vehicleId: 1, kind: 'reparation', category: 'Moteur', date: '2021-01-01', km: 50000, parts: 400, labor: 200, garage: '', notes: '', attachments: [] };
    const s = summarize(base, [e], false, new Date('2020-01-01'));
    expect(s.invested).toBe(10600);
    expect(s.profit).toBe(s.resale - 10600);
  });
  it('utilise le prix de vente réel si vendu', () => {
    const s = summarize({ ...base, soldDate: '2022-01-01', soldPrice: 8000 }, [], false);
    expect(s.resale).toBe(8000);
    expect(s.profit).toBe(-2000);
  });
  it('respecte les paramètres personnalisés', () => {
    const now = new Date('2023-01-01');
    const harsh: ValuationParams = JSON.parse(JSON.stringify(DEFAULT_PARAMS));
    harsh.kinds.voiture.annualDrop = 0.25;
    expect(estimateValue(base, [], now, harsh).likely).toBeLessThan(estimateValue(base, [], now).likely);
    const poor: ValuationParams = JSON.parse(JSON.stringify(DEFAULT_PARAMS));
    poor.conditions.mauvais = 0.5;
    const bad = { ...base, condition: 'mauvais' as const };
    expect(estimateValue(bad, [], now, poor).likely).toBeLessThan(estimateValue(bad, [], now).likely);
  });
});

describe('marché', () => {
  const v: Vehicle = { ...base, currentKm: 80000, comps: [] };
  const comp = (price: number, km: number) => ({ id: String(price), price, km, date: '2024-01-01' });
  it('sans annonce ni prix : aucune estimation', () => {
    expect(estimateValue({ ...v, purchasePrice: 0 }).source).toBe('none');
  });
  it('utilise la médiane des annonces', () => {
    const e = estimateValue({ ...v, comps: [comp(9000, 80000), comp(10000, 80000), comp(11000, 80000)] });
    expect(e.source).toBe('market');
    expect(e.count).toBe(3);
    expect(e.likely).toBe(Math.round(10000 * (1 - DEFAULT_PARAMS.askingMargin)));
  });
  it('corrige l’écart de km', () => {
    const fewer = estimateValue({ ...v, comps: [comp(10000, 40000)] }).likely;
    const same = estimateValue({ ...v, comps: [comp(10000, 80000)] }).likely;
    expect(fewer).toBeLessThan(same);
  });
  it('ignore le marché si le véhicule est vendu', () => {
    expect(estimateValue({ ...v, soldDate: '2024-01-01', soldPrice: 7000, comps: [comp(20000, 1000)] }).source).toBe('model');
  });
});
