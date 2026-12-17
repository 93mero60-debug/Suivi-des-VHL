<script lang="ts">
  import { store } from '../lib/store.svelte';
  import { settings } from '../lib/settings.svelte';
  import { summarize, series } from '../lib/valuation';
  import { money, money2, signed, km, dateFr } from '../lib/format';
  import Chart from './Chart.svelte';
  import type { Vehicle } from '../lib/types';
  let { vehicle }: { vehicle: Vehicle } = $props();
  const entries = $derived(store.entriesOf(vehicle.id));
  const s = $derived(summarize(vehicle, entries, settings.data.includeRunning, new Date(), settings.params));
  const pts = $derived(series(vehicle, entries, settings.data.includeRunning, new Date(), settings.params));
  const sold = $derived(!!vehicle.soldDate);
</script>

<section class="card hero">
  <p class="muted">{sold ? `Vendu le ${dateFr(vehicle.soldDate!)}` : 'Bénéfice latent estimé'}</p>
  <p class="big" class:pos={s.profit >= 0} class:neg={s.profit < 0}>{signed(s.profit)}</p>
  <p class="muted">
    {sold ? 'Prix de vente' : 'Valeur de revente'} {money(s.resale)} − investi {money(s.invested)}
  </p>
</section>

{#if !sold && settings.data.showValuation}
  <section class="card" style="margin-top:12px">
    <div class="row between">
      <h2>Valeur de revente estimée</h2>
      <span class="chip">calculée</span>
    </div>
    <p class="big" style="margin:8px 0 4px">{money(s.value.likely)}</p>
    <div class="range"><div class="bar"><span style="left:{0}%;right:{0}%"></span><b></b></div></div>
    <div class="row between muted"><span>Basse {money(s.value.low)}</span><span>Haute {money(s.value.high)}</span></div>
    <p class="muted" style="margin-top:10px">
      Modèle de décote selon l'âge, le kilométrage ({km(vehicle.currentKm)}), le type et l'état ; ce n'est pas une cote officielle.
    </p>
  </section>
{/if}

<section class="grid k" style="margin-top:12px">
  <div class="card stat"><p class="muted">Prix d'achat</p><p class="v">{money(s.purchase)}</p><p class="muted">{dateFr(vehicle.purchaseDate)}</p></div>
  <div class="card stat"><p class="muted">Entretien</p><p class="v">{money(s.maintenance)}</p></div>
  <div class="card stat"><p class="muted">Réparations</p><p class="v">{money(s.repairs)}</p></div>
  <div class="card stat"><p class="muted">Frais courants</p><p class="v">{money(s.running)}</p>
    <label class="row" style="margin-top:6px;gap:8px"><input type="checkbox" style="width:auto" bind:checked={settings.data.includeRunning} />inclure</label>
  </div>
  <div class="card stat"><p class="muted">Km parcourus</p><p class="v">{km(s.km)}</p></div>
  {#if settings.data.showCostPerKm}<div class="card stat"><p class="muted">Coût / km</p><p class="v">{s.costPerKm == null ? '—' : money2(s.costPerKm)}</p><p class="muted">achat − revente</p></div>{/if}
</section>

{#if settings.data.showChart}
<section class="card" style="margin-top:12px">
  <h2 style="margin-bottom:10px">Valeur et investissement</h2>
  <Chart points={pts} />
</section>
{/if}

<style>
  .hero { padding: 24px 20px; background: linear-gradient(160deg, var(--surface), var(--surface-2)); }
  .bar { position: relative; height: 8px; border-radius: 99px; background: var(--surface-2); margin: 6px 0 8px; }
  .bar span { position: absolute; top: 0; bottom: 0; border-radius: 99px; background: linear-gradient(90deg, var(--warn), var(--accent)); }
  .bar b { position: absolute; left: 50%; top: -3px; width: 14px; height: 14px; border-radius: 50%; background: var(--text); transform: translateX(-50%); }
</style>
