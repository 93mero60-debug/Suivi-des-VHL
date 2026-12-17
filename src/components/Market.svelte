<script lang="ts">
  import { store } from '../lib/store.svelte';
  import { settings } from '../lib/settings.svelte';
  import { adjustComp, estimateValue } from '../lib/valuation';
  import { money, km, sym, today } from '../lib/format';
  import type { Comparable, Vehicle } from '../lib/types';
  let { vehicle }: { vehicle: Vehicle } = $props();

  let price = $state(''), mileage = $state(''), year = $state(''), note = $state('');
  const comps = $derived(vehicle.comps ?? []);
  const val = $derived(estimateValue(vehicle, [], new Date(), settings.params));
  const vYear = $derived(new Date(vehicle.firstRegistration || vehicle.purchaseDate).getFullYear());

  const slug = (s: string) =>
    s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const links = $derived.by(() => {
    const make = vehicle.brand, model = vehicle.model;
    const k0 = Math.max(0, Math.round((vehicle.currentKm * 0.75) / 5000) * 5000);
    const k1 = Math.round((vehicle.currentKm * 1.25) / 5000 + 1) * 5000;
    const y0 = vYear - 1, y1 = vYear + 1;
    return [
      ['La Centrale', `https://www.lacentrale.fr/listing?makesModelsCommercialNames=${encodeURIComponent(make.toUpperCase() + ':' + model.toUpperCase())}&yearMin=${y0}&yearMax=${y1}&mileageMin=${k0}&mileageMax=${k1}`],
      ['Leboncoin', `https://www.leboncoin.fr/recherche?category=2&text=${encodeURIComponent(make + ' ' + model)}&regdate=${y0}-${y1}&mileage=${k0}-${k1}`],
      ['AutoScout24', `https://www.autoscout24.fr/lst/${slug(make)}/${slug(model)}?fregfrom=${y0}&fregto=${y1}&kmfrom=${k0}&kmto=${k1}&sort=standard&desc=0`]
    ] as const;
  });

  async function add(e: Event) {
    e.preventDefault();
    if (!(+price > 0) || !(+mileage >= 0) || mileage === '') return;
    const c: Comparable = { id: crypto.randomUUID(), price: +price, km: +mileage, year: year ? +year : undefined, note: note.trim() || undefined, date: today() };
    await store.saveComps(vehicle.id!, [...comps, c]);
    price = mileage = year = note = '';
  }
  const remove = (id: string) => store.saveComps(vehicle.id!, comps.filter((c) => c.id !== id));
</script>

<section class="card">
  <div class="row between"><h2>Valeur du marché</h2>
    <span class="chip" class:pos={val.source === 'market'}>{val.source === 'market' ? `${val.count} annonce${val.count > 1 ? 's' : ''}` : 'aucune annonce'}</span></div>
  {#if val.source === 'market'}
    <p class="big" style="margin:8px 0 2px">{money(val.likely)}</p>
    <p class="muted">Fourchette {money(val.low)} – {money(val.high)}{val.count < 3 ? ' · fiabilité faible, ajoutez des annonces (idéal : 5)' : ''}</p>
  {:else}
    <p class="muted" style="margin-top:8px">Relevez quelques annonces de votre modèle pour obtenir la valeur réelle.</p>
  {/if}
</section>

<section class="card" style="margin-top:12px">
  <h2>1. Trouver des annonces comparables</h2>
  <p class="muted" style="margin:6px 0 12px">{vehicle.brand} {vehicle.model}, {vYear - 1}–{vYear + 1}, autour de {km(vehicle.currentKm)}. Ouvrez un site, repérez 3 à 5 annonces proches, puis reportez leur prix et leur km ci-dessous.</p>
  <div class="row" style="flex-wrap:wrap">
    {#each links as [name, href]}<a class="btn ghost sm" {href} target="_blank" rel="noopener noreferrer">{name} ↗</a>{/each}
  </div>
</section>

<form class="card form" style="margin-top:12px" onsubmit={add}>
  <h2>2. Ajouter une annonce</h2>
  <div class="two">
    <label>Prix affiché ({sym()})<input type="number" inputmode="decimal" min="1" bind:value={price} required /></label>
    <label>Kilométrage<input type="number" inputmode="numeric" min="0" bind:value={mileage} required /></label>
  </div>
  <div class="two">
    <label>Année (facultatif)<input type="number" inputmode="numeric" min="1950" max="2100" bind:value={year} placeholder={String(vYear)} /></label>
    <label>Note (facultatif)<input bind:value={note} placeholder="Garage, finition…" /></label>
  </div>
  <button class="btn">Ajouter</button>
</form>

{#if comps.length}
  <ul style="list-style:none;padding:0;display:grid;gap:10px;margin-top:12px">
    {#each comps as c (c.id)}
      <li class="card row between">
        <div>
          <strong>{money(c.price)}</strong> <span class="muted">· {km(c.km)}{c.year ? ` · ${c.year}` : ''}</span>
          <p class="muted">Ramené à votre véhicule : <strong style="color:var(--text)">{money(adjustComp(vehicle, c, settings.params))}</strong>{c.note ? ` · ${c.note}` : ''}</p>
        </div>
        <button class="btn danger sm" onclick={() => remove(c.id)} aria-label="Supprimer l'annonce">✕</button>
      </li>
    {/each}
  </ul>
{/if}
