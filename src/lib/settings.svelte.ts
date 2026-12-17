import { DEFAULT_PARAMS, type ValuationParams } from './valuation';
import { CATEGORIES, type EntryKind, type VehicleKind, type Condition } from './types';

export type Theme = 'auto' | 'light' | 'dark';
export type Accent = 'green' | 'blue' | 'orange' | 'violet';
export type Currency = 'EUR' | 'USD' | 'GBP' | 'CHF';

export interface Settings {
  theme: Theme;
  accent: Accent;
  currency: Currency;
  /** Inclure assurance, carburant, taxes… dans le total investi. */
  includeRunning: boolean;
  showValuation: boolean;
  showChart: boolean;
  showCostPerKm: boolean;
  /** Un rappel passe en « Bientôt » à moins de X jours / X km. */
  reminderDays: number;
  reminderKm: number;
  defaultKind: VehicleKind;
  defaultCondition: Condition;
  categories: Record<EntryKind, string[]>;
  valuation: ValuationParams;
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

export const DEFAULT_SETTINGS: Settings = {
  theme: 'auto',
  accent: 'green',
  currency: 'EUR',
  includeRunning: false,
  showValuation: true,
  showChart: true,
  showCostPerKm: true,
  reminderDays: 30,
  reminderKm: 1000,
  defaultKind: 'voiture',
  defaultCondition: 'bon',
  categories: clone(CATEGORIES),
  valuation: clone(DEFAULT_PARAMS)
};

const KEY = 'suivi-vehicules:settings';

function isObj(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object' && !Array.isArray(x);
}
/** Fusionne les valeurs enregistrées sur les valeurs par défaut (nouvelles options incluses). */
function merge<T>(base: T, over: unknown): T {
  if (!isObj(base) || !isObj(over)) return (over === undefined || typeof over !== typeof base ? base : over) as T;
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(base)) out[k] = merge((base as any)[k], over[k]);
  return out as T;
}

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return merge(clone(DEFAULT_SETTINGS), JSON.parse(raw));
  } catch { /* valeurs par défaut */ }
  return clone(DEFAULT_SETTINGS);
}

class SettingsStore {
  data = $state<Settings>(load());

  get params(): ValuationParams { return this.data.valuation; }

  reset() { this.data = clone(DEFAULT_SETTINGS); }
  resetValuation() { this.data.valuation = clone(DEFAULT_PARAMS); }
  resetCategories() { this.data.categories = clone(CATEGORIES); }

  /** Catégories proposées, en conservant celle d'une ligne existante même si elle a été retirée. */
  categoriesFor(kind: EntryKind, current?: string): string[] {
    const list = this.data.categories[kind];
    return current && !list.includes(current) ? [...list, current] : list;
  }
}

export const settings = new SettingsStore();

// Enregistrement automatique + application du thème.
$effect.root(() => {
  $effect(() => {
    localStorage.setItem(KEY, JSON.stringify($state.snapshot(settings.data)));
  });
  $effect(() => {
    document.documentElement.dataset.theme = settings.data.theme;
    document.documentElement.dataset.accent = settings.data.accent;
  });
});
