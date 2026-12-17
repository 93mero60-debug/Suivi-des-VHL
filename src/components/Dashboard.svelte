<script lang="ts">
  import { store } from '../lib/store.svelte';
  import { settings } from '../lib/settings.svelte';
  import { summarize, series } from '../lib/valuation';
  import { money, money2, signed, km, dateFr } from '../lib/format';
  import Chart from './Chart.svelte';
  import type { Vehicle } from '../lib/types';
  let { vehicle, ongo }: { vehicle: Vehicle; ongo: () => void } = $props();
  const entries = $derived(store.entriesOf(vehicle.id));
  const s = $derived(summarize(vehicle, entries, settings.data.includeRunning, new Date(), settings.params));
  const pts = $derived(series(vehicle, entries, settings.data.includeRunning, new Date(), settings.params));
  const sold = $derived(!!vehicle.soldDate);
</script>

<section class="card hero">
  <p class="muted">{sold ? `Vendu le ${dateFr(vehicle.soldDate!)}` : 'Bénéfice latent estimé'}</p>
  {#if s.known}
    <p class="big" class:pos={s.profit >= 0} class:neg={s.profit < 0}>{signed(s.profit)}</p>
    <p class="muted">
      {sold ? 'Prix de vente' : 'Valeur de revente'} {money(s.resale)} − investi {money(s.invested)}
    </p>
  {:else}
    <p class="big">—</p>
    <p class="muted">Ajoutez des annonces comparables pour estimer la valeur.</p>
  {/if}
</section>

{#if !sold && settings.data.showValuation}
  <section class="card" style="margin-top:12px">
    <div class="row between">
      <h2>Valeur de revente estimée</h2>
      <span class="chip" class:pos={s.value.source === 'market'}>
        {s.value.source === 'market' ? `marché · ${s.value.count} annonce${s.value.count > 1 ? 's' : ''}` : s.value.source === 'model' ? 'approximative' : 'à calibrer'}
      </span>
    </div>
    {#if s.value.source === 'none'}
      <p class="muted" style="margin:10px 0">Aucune annonce ni prix d'achat : impossible d'estimer.</p>
      <button class="btn sm" onclick={ongo}>Relever des annonces</button>
    {:else}
      <p class="big" style="margin:8px 0 4px">{money(s.value.likely)}</p>
      <div class="bar"><span></span><b></b></div>
      <div class="row between muted"><span>Basse {money(s.value.low)}</span><span>Haute {money(s.value.high)}</span></div>
      {#if s.value.source === 'market'}
        <p class="muted" style="margin-top:10px">Médiane des annonces corrigées selon l'écart de km ({km(vehicle.currentKm)}), l'année, l'état et une marge de négociation.</p>
      {:else}
        <p class="muted" style="margin-top:10px">Décote théorique à partir du prix d'achat : indicatif seulement.</p>
        <button class="btn sm" style="margin-top:8px" onclick={ongo}>Affiner avec des annonces</button>
      {/if}
    {/if}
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

{#if settings.data.showChart && pts.length > 1}
<section class="card" style="margin-top:12px">
  <h2 style="margin-bottom:10px">Valeur et investissement</h2>
  <Chart points={pts} />
</section>
{/if}

<style>
  .hero { padding: 24px 20px; background: linear-gradient(160deg, var(--surface), var(--surface-2)); }
  .bar { position: relative; height: 8px; border-radius: 99px; background: var(--surface-2); margin: 6px 0 8px; }
  .bar span { position: absolute; inset: 0; border-radius: 99px; background: linear-gradient(90deg, var(--warn), var(--accent)); }
  .bar b { position: absolute; left: 50%; top: -3px; width: 14px; height: 14px; border-radius: 50%; background: var(--text); transform: translateX(-50%); }
</style>
