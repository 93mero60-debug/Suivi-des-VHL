import Dexie, { type Table } from 'dexie';
import type { Entry, Reminder, Vehicle } from './types';

class AppDB extends Dexie {
  vehicles!: Table<Vehicle, number>;
  entries!: Table<Entry, number>;
  reminders!: Table<Reminder, number>;
  constructor() {
    super('suivi-vehicules');
    this.version(1).stores({
      vehicles: '++id',
      entries: '++id, vehicleId, date',
      reminders: '++id, vehicleId'
    });
  }
}
export const db = new AppDB();

const toB64 = (b: Blob) =>
  new Promise<string>((res) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.readAsDataURL(b);
  });
const fromB64 = async (u: string) => (await fetch(u)).blob();

/** Exporte toute la base (pièces jointes incluses) en JSON. */
export async function exportAll(): Promise<string> {
  const vehicles = await Promise.all(
    (await db.vehicles.toArray()).map(async (v) => ({ ...v, photo: v.photo ? await toB64(v.photo) : undefined }))
  );
  const entries = await Promise.all(
    (await db.entries.toArray()).map(async (e) => ({
      ...e,
      attachments: await Promise.all(e.attachments.map(async (a) => ({ ...a, blob: await toB64(a.blob) })))
    }))
  );
  const reminders = await db.reminders.toArray();
  return JSON.stringify({ version: 1, vehicles, entries, reminders });
}

/** Remplace la base par le contenu d'un export. */
export async function importAll(json: string): Promise<void> {
  const d = JSON.parse(json);
  if (!d || !Array.isArray(d.vehicles) || !Array.isArray(d.entries)) throw new Error('Fichier invalide');
  const vehicles = await Promise.all(
    d.vehicles.map(async (v: any) => ({ ...v, photo: v.photo ? await fromB64(v.photo) : undefined }))
  );
  const entries = await Promise.all(
    d.entries.map(async (e: any) => ({
      ...e,
      attachments: await Promise.all((e.attachments ?? []).map(async (a: any) => ({ ...a, blob: await fromB64(a.blob) })))
    }))
  );
  await db.transaction('rw', db.vehicles, db.entries, db.reminders, async () => {
    await Promise.all([db.vehicles.clear(), db.entries.clear(), db.reminders.clear()]);
    await db.vehicles.bulkAdd(vehicles);
    await db.entries.bulkAdd(entries);
    await db.reminders.bulkAdd(d.reminders ?? []);
  });
}
