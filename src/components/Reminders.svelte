<script lang="ts">
  import { store } from '../lib/store.svelte';
  import { settings } from '../lib/settings.svelte';
  import { dateFr, km } from '../lib/format';
  import type { Vehicle } from '../lib/types';
  let { vehicle }: { vehicle: Vehicle } = $props();
  let label = $state(''), dueDate = $state(''), dueKm = $state('');
  const list = $derived(store.remindersOf(vehicle.id));
  function status(r: { dueDate?: string; dueKm?: number }) {
    const byDate = r.dueDate ? (new Date(r.dueDate).getTime() - Date.now()) / 86400000 : Infinity;
    const byKm = r.dueKm ? r.dueKm - vehicle.currentKm : Infinity;
    if (byDate < 0 || byKm < 0) return 'late';
    if (byDate < settings.data.reminderDays || byKm < settings.data.reminderKm) return 'soon';
    return 'ok';
  }
  async function add() {
    if (!label.trim() || (!dueDate && !dueKm)) return;
    await store.saveReminder({ vehicleId: vehicle.id!, label: label.trim(), dueDate: dueDate || undefined, dueKm: dueKm ? +dueKm : undefined });
    label = dueDate = dueKm = '';
  }
</script>

<form class="card form" onsubmit={(e) => { e.preventDefault(); add(); }}>
  <label>Nouveau rappel<input bind:value={label} placeholder="Ex. Vidange, contrôle technique…" /></label>
  <div class="two">
    <label>Avant le<input type="date" bind:value={dueDate} /></label>
    <label>Ou à (km)<input type="number" inputmode="numeric" bind:value={dueKm} placeholder={String(vehicle.currentKm + 10000)} /></label>
  </div>
  <button class="btn">Ajouter le rappel</button>
</form>

<ul style="list-style:none;padding:0;display:grid;gap:10px;margin-top:12px">
  {#each list as r (r.id)}
    {@const st = status(r)}
    <li class="card row between">
      <div>
        <strong>{r.label}</strong>
        <p class="muted">{[r.dueDate && dateFr(r.dueDate), r.dueKm && km(r.dueKm)].filter(Boolean).join(' · ')}</p>
      </div>
      <div class="row">
        <span class="chip" class:neg={st === 'late'} style={st === 'soon' ? 'color:var(--warn)' : st === 'ok' ? 'color:var(--pos)' : ''}>{st === 'late' ? 'En retard' : st === 'soon' ? 'Bientôt' : 'OK'}</span>
        <button class="btn danger sm" onclick={() => store.deleteReminder(r.id!)} aria-label="Supprimer">✕</button>
      </div>
    </li>
  {/each}
</ul>
