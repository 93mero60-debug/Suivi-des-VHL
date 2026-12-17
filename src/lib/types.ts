export type VehicleKind = 'voiture' | 'moto' | 'utilitaire' | 'electrique';
export type Condition = 'excellent' | 'bon' | 'moyen' | 'mauvais';
export type EntryKind = 'entretien' | 'reparation' | 'frais';

export interface Attachment {
  name: string;
  type: string;
  blob: Blob;
}

/** Annonce comparable relevée sur le marché. */
export interface Comparable {
  id: string;
  price: number; // prix affiché de l'annonce
  km: number;
  year?: number; // année de mise en circulation de l'annonce
  note?: string;
  date: string; // date de relevé
}

export interface Vehicle {
  id?: number;
  name: string;
  brand: string;
  model: string;
  kind: VehicleKind;
  plate: string;
  firstRegistration: string; // yyyy-mm-dd, mise en circulation
  purchaseDate: string;
  purchasePrice: number;
  purchaseKm: number;
  currentKm: number;
  condition: Condition;
  photo?: Blob;
  soldDate?: string;
  soldPrice?: number;
  comps?: Comparable[];
}

export interface Entry {
  id?: number;
  vehicleId: number;
  kind: EntryKind;
  category: string;
  date: string;
  km: number;
  parts: number;
  labor: number;
  garage: string;
  notes: string;
  attachments: Attachment[];
}

export interface Reminder {
  id?: number;
  vehicleId: number;
  label: string;
  dueDate?: string;
  dueKm?: number;
}

export const CATEGORIES: Record<EntryKind, string[]> = {
  entretien: ['Vidange', 'Pneus', 'Freins', 'Distribution', 'Filtres', 'Batterie', 'Contrôle technique', 'Autre entretien'],
  reparation: ['Moteur', 'Boîte de vitesses', 'Suspension', 'Électricité', 'Carrosserie', 'Climatisation', 'Échappement', 'Autre réparation'],
  frais: ['Assurance', 'Carburant', 'Taxes', 'Parking', 'Péage', 'Autre frais']
};
