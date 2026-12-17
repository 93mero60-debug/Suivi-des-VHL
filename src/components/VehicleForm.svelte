<script lang="ts">
  import { store } from '../lib/store.svelte';
  import { today, sym } from '../lib/format';
  import { settings } from '../lib/settings.svelte';
  import type { Vehicle } from '../lib/types';
  let { vehicle, onclose }: { vehicle?: Vehicle; onclose: () => void } = $props();

  const init: Vehicle = vehicle ?? {
    name: '', brand: '', model: '', kind: settings.data.defaultKind, plate: '', firstRegistration: '',
    purchaseDate: today(), purchasePrice: 0, purchaseKm: 0, currentKm: 0, condition: settings.data.defaultCondition
  };
  let f = $state<Vehicle>({ ...init });
  let sold = $state(!!init.soldDate);

  async function submit(e: Event) {
    e.preventDefault();
    const v = { ...$state.snapshot(f) } as Vehicle;
    v.purchasePrice = +v.purchasePrice || 0;
    v.purchaseKm = +v.purchaseKm || 0;
    v.currentKm = Math.max(+v.currentKm || 0, v.purchaseKm);
    if (!v.firstRegistration) v.firstRegistration = v.purchaseDate;
    if (!sold) { delete v.soldDate; delete v.soldPrice; } else v.soldPrice = +(v.soldPrice ?? 0);
    if (!v.name.trim()) v.name = `${v.brand} ${v.model}`.trim() || 'Véhicule';
    await store.saveVehicle(v);
    onclose();
  }
  async function remove() {
    if (vehicle?.id && confirm('Supprimer ce véhicule et tout son historique ?')) {
      await store.deleteVehicle(vehicle.id);
      onclose();
    }
  }
  function photo(e: Event) {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    if (file) f.photo = file;
  }
</script>

<div class="sheet-bg" role="presentation" onclick={onclose}>
  <form class="sheet form" onsubmit={submit} onclick={(e) => e.stopPropagation()} role="dialog" aria-label="Véhicule">
    <div class="row between"><h2>{vehicle ? 'Modifier' : 'Nouveau véhicule'}</h2><button type="button" class="btn ghost sm" onclick={onclose}>Fermer</button></div>
    <label>Nom<input bind:value={f.name} placeholder="Ex. La Clio de Papa" /></label>
    <div class="two">
      <label>Marque<input bind:value={f.brand} required /></label>
      <label>Modèle<input bind:value={f.model} required /></label>
    </div>
    <div class="two">
      <label>Type<select bind:value={f.kind}><option value="voiture">Voiture</option><option value="moto">Moto</option><option value="utilitaire">Utilitaire</option><option value="electrique">Électrique</option></select></label>
      <label>Immatriculation<input bind:value={f.plate} placeholder="AA-123-BB" /></label>
    </div>
    <div class="two">
      <label>Mise en circulation<input type="date" bind:value={f.firstRegistration} /></label>
      <label>État actuel<select bind:value={f.condition}><option value="excellent">Excellent</option><option value="bon">Bon</option><option value="moyen">Moyen</option><option value="mauvais">Mauvais</option></select></label>
    </div>
    <div class="two">
      <label>Date d'achat<input type="date" bind:value={f.purchaseDate} required /></label>
      <label>Prix d'achat ({sym()})<input type="number" inputmode="decimal" min="0" bind:value={f.purchasePrice} required /></label>
    </div>
    <div class="two">
      <label>Km à l'achat<input type="number" inputmode="numeric" min="0" bind:value={f.purchaseKm} /></label>
      <label>Km actuel<input type="number" inputmode="numeric" min="0" bind:value={f.currentKm} /></label>
    </div>
    <label>Photo<input type="file" accept="image/*" onchange={photo} /></label>
    <label class="row" style="gap:10px"><input type="checkbox" style="width:auto" bind:checked={sold} />Véhicule vendu</label>
    {#if sold}
      <div class="two">
        <label>Date de vente<input type="date" bind:value={f.soldDate} required /></label>
        <label>Prix de vente ({sym()})<input type="number" inputmode="decimal" min="0" bind:value={f.soldPrice} required /></label>
      </div>
    {/if}
    <button class="btn">Enregistrer</button>
    {#if vehicle}<button type="button" class="btn danger" onclick={remove}>Supprimer ce véhicule</button>{/if}
  </form>
</div>
