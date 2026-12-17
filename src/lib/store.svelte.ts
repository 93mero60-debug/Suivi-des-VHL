import { db } from './db';
import type { Entry, Reminder, Vehicle } from './types';

class Store {
  vehicles = $state<Vehicle[]>([]);
  entries = $state<Entry[]>([]);
  reminders = $state<Reminder[]>([]);
  selectedId = $state<number | null>(null);
  ready = $state(false);

  get selected(): Vehicle | undefined {
    return this.vehicles.find((v) => v.id === this.selectedId) ?? this.vehicles[0];
  }
  entriesOf(id?: number) {
    return this.entries.filter((e) => e.vehicleId === id).sort((a, b) => b.date.localeCompare(a.date));
  }
  remindersOf(id?: number) {
    return this.reminders.filter((r) => r.vehicleId === id);
  }

  async load() {
    this.vehicles = await db.vehicles.toArray();
    this.entries = await db.entries.toArray();
    this.reminders = await db.reminders.toArray();
    if (this.selectedId == null || !this.vehicles.some((v) => v.id === this.selectedId)) {
      this.selectedId = this.vehicles[0]?.id ?? null;
    }
    this.ready = true;
  }

  async wipe() {
    await Promise.all([db.vehicles.clear(), db.entries.clear(), db.reminders.clear()]);
    this.selectedId = null;
    await this.load();
  }
  async saveVehicle(v: Vehicle) {
    const id = v.id ? (await db.vehicles.put(v), v.id) : await db.vehicles.add(v);
    this.selectedId = id;
    await this.load();
  }
  async saveComps(vehicleId: number, comps: Vehicle['comps']) {
    await db.vehicles.update(vehicleId, { comps: $state.snapshot(comps) });
    await this.load();
  }
  async deleteVehicle(id: number) {
    await db.entries.where('vehicleId').equals(id).delete();
    await db.reminders.where('vehicleId').equals(id).delete();
    await db.vehicles.delete(id);
    this.selectedId = null;
    await this.load();
  }
  async saveEntry(e: Entry) {
    await db.entries.put(e);
    const v = this.vehicles.find((x) => x.id === e.vehicleId);
    if (v && e.km > v.currentKm) await db.vehicles.update(v.id!, { currentKm: e.km });
    await this.load();
  }
  async deleteEntry(id: number) {
    await db.entries.delete(id);
    await this.load();
  }
  async saveReminder(r: Reminder) {
    await db.reminders.put(r);
    await this.load();
  }
  async deleteReminder(id: number) {
    await db.reminders.delete(id);
    await this.load();
  }
}
export const store = new Store();
