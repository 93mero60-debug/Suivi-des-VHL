<script lang="ts">
  import { store } from '../lib/store.svelte';
  import { today, sym } from '../lib/format';
  import { settings } from '../lib/settings.svelte';
  import { type Entry, type EntryKind, type Vehicle } from '../lib/types';
  let { vehicle, entry, onclose }: { vehicle: Vehicle; entry?: Entry; onclose: () => void } = $props();

  let f = $state<Entry>(entry ? { ...entry, attachments: [...entry.attachments] } : {
    vehicleId: vehicle.id!, kind: 'entretien', category: settings.data.categories.entretien[0] ?? 'Autre', date: today(),
    km: vehicle.currentKm, parts: 0, labor: 0, garage: '', notes: '', attachments: []
  });

  function setKind(k: EntryKind) {
    f.kind = k;
    const list = settings.categoriesFor(k);
    if (!list.includes(f.category)) f.category = list[0] ?? 'Autre';
  }
  function files(e: Event) {
    for (const file of (e.currentTarget as HTMLInputElement).files ?? [])
      f.attachments.push({ name: file.name, type: file.type, blob: file });
  }
  async function submit(e: Event) {
    e.preventDefault();
    const v = $state.snapshot(f) as Entry;
    v.parts = +v.parts || 0; v.labor = +v.labor || 0; v.km = +v.km || 0;
    await store.saveEntry(v);
    onclose();
  }
  async function remove() {
    if (entry?.id && confirm('Supprimer cette ligne ?')) { await store.deleteEntry(entry.id); onclose(); }
  }
  const kinds: [EntryKind, string][] = [['entretien', 'Entretien'], ['reparation', 'Réparation'], ['frais', 'Frais']];
</script>

<div class="sheet-bg" role="presentation" onclick={onclose}>
  <form class="sheet form" onsubmit={submit} onclick={(e) => e.stopPropagation()} role="dialog" aria-label="Dépense">
    <div class="row between"><h2>{entry ? 'Modifier' : 'Nouvelle dépense'} · {vehicle.name}</h2><button type="button" class="btn ghost sm" onclick={onclose}>Fermer</button></div>
    <div class="tabs">
      {#each kinds as [k, l]}<button type="button" class:on={f.kind === k} onclick={() => setKind(k)}>{l}</button>{/each}
    </div>
    <label>Catégorie<select bind:value={f.category}>{#each settings.categoriesFor(f.kind, entry?.kind === f.kind ? entry.category : undefined) as c}<option>{c}</option>{/each}</select></label>
    <div class="two">
      <label>Pièces ({sym()})<input type="number" inputmode="decimal" min="0" step="0.01" bind:value={f.parts} /></label>
      <label>Main d'œuvre ({sym()})<input type="number" inputmode="decimal" min="0" step="0.01" bind:value={f.labor} /></label>
    </div>
    <div class="two">
      <label>Date<input type="date" bind:value={f.date} required /></label>
      <label>Kilométrage<input type="number" inputmode="numeric" min="0" bind:value={f.km} /></label>
    </div>
    <label>Garage / fournisseur<input bind:value={f.garage} /></label>
    <label>Notes<textarea rows="2" bind:value={f.notes}></textarea></label>
    <label>Factures / photos<input type="file" accept="image/*,application/pdf" multiple onchange={files} /></label>
    {#each f.attachments as a, i}
      <div class="row between muted"><span>📎 {a.name}</span><button type="button" class="btn danger sm" onclick={() => f.attachments.splice(i, 1)}>Retirer</button></div>
    {/each}
    <button class="btn">Enregistrer</button>
    {#if entry}<button type="button" class="btn danger" onclick={remove}>Supprimer</button>{/if}
  </form>
</div>
