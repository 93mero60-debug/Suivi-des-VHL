<script lang="ts">
  import { onMount } from 'svelte';
  import { store } from './lib/store.svelte';
  import Carousel from './components/Carousel.svelte';
  import Dashboard from './components/Dashboard.svelte';
  import Timeline from './components/Timeline.svelte';
  import Market from './components/Market.svelte';
  import Reminders from './components/Reminders.svelte';
  import VehicleForm from './components/VehicleForm.svelte';
  import EntryForm from './components/EntryForm.svelte';
  import Settings from './components/Settings.svelte';
  import type { Entry, Vehicle } from './lib/types';

  type Tab = 'bilan' | 'marche' | 'historique' | 'rappels';
  let tab = $state<Tab>('bilan');
  let vehicleForm = $state<{ v?: Vehicle } | null>(null);
  let entryForm = $state<{ e?: Entry } | null>(null);
  let settings = $state(false);

  onMount(() => store.load());
  const v = $derived(store.selected);
</script>

<main class="app">
  <header class="row between" style="margin-bottom:16px">
    <h1>Mes véhicules</h1>
    <div class="row">
      <button class="btn ghost sm" onclick={() => (settings = true)} aria-label="Paramètres">⚙︎</button>
      <button class="btn sm" onclick={() => (vehicleForm = {})}>+ Véhicule</button>
    </div>
  </header>

  {#if !store.ready}
    <p class="muted">Chargement…</p>
  {:else if !v}
    <div class="card empty">
      <h2>Aucun véhicule pour l'instant</h2>
      <p class="muted" style="margin:8px 0 18px">Ajoutez votre premier véhicule pour suivre ses coûts et sa valeur.</p>
      <button class="btn" onclick={() => (vehicleForm = {})}>Ajouter un véhicule</button>
    </div>
  {:else}
    <Carousel onedit={(x) => (vehicleForm = { v: x })} />
    <nav class="tabs" style="margin:16px 0">
      <button class:on={tab === 'bilan'} onclick={() => (tab = 'bilan')}>Bilan</button>
      <button class:on={tab === 'marche'} onclick={() => (tab = 'marche')}>Marché</button>
      <button class:on={tab === 'historique'} onclick={() => (tab = 'historique')}>Historique</button>
      <button class:on={tab === 'rappels'} onclick={() => (tab = 'rappels')}>Rappels</button>
    </nav>
    {#if tab === 'bilan'}<Dashboard vehicle={v} ongo={() => (tab = 'marche')} />{/if}
    {#if tab === 'marche'}<Market vehicle={v} />{/if}
    {#if tab === 'historique'}<Timeline vehicle={v} onedit={(e) => (entryForm = { e })} />{/if}
    {#if tab === 'rappels'}<Reminders vehicle={v} />{/if}
    <button class="fab" aria-label="Ajouter une dépense" onclick={() => (entryForm = {})}>+</button>
  {/if}
</main>

{#if vehicleForm}<VehicleForm vehicle={vehicleForm.v} onclose={() => (vehicleForm = null)} />{/if}
{#if entryForm && v}<EntryForm vehicle={v} entry={entryForm.e} onclose={() => (entryForm = null)} />{/if}
{#if settings}<Settings onclose={() => (settings = false)} />{/if}
