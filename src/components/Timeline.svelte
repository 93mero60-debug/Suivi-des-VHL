<script lang="ts">
  import { store } from '../lib/store.svelte';
  import { entryCost } from '../lib/valuation';
  import { money, km, dateFr } from '../lib/format';
  import type { Entry, EntryKind, Vehicle } from '../lib/types';
  let { vehicle, onedit }: { vehicle: Vehicle; onedit: (e: Entry) => void } = $props();
  let filter = $state<EntryKind | 'tout'>('tout');
  const list = $derived(store.entriesOf(vehicle.id).filter((e) => filter === 'tout' || e.kind === filter));
  const label = { entretien: 'Entretien', reparation: 'Réparation', frais: 'Frais' };
</script>

<div class="tabs" style="margin-bottom:12px">
  {#each ['tout', 'entretien', 'reparation', 'frais'] as f}
    <button class:on={filter === f} onclick={() => (filter = f as any)}>{f === 'tout' ? 'Tout' : label[f as EntryKind]}</button>
  {/each}
</div>

{#if list.length === 0}
  <div class="card empty"><p class="muted">Rien ici. Touchez le bouton + pour ajouter une dépense.</p></div>
{:else}
  <ol class="tl">
    {#each list as e (e.id)}
      <li>
        <button class="card item" onclick={() => onedit(e)}>
          <div class="row between">
            <strong>{e.category}</strong><strong>{money(entryCost(e))}</strong>
          </div>
          <div class="row muted" style="gap:8px;flex-wrap:wrap">
            <span class="chip {e.kind}">{label[e.kind]}</span>
            <span>{dateFr(e.date)}</span><span>{km(e.km)}</span>{#if e.garage}<span>· {e.garage}</span>{/if}
            {#if e.attachments.length}<span>📎 {e.attachments.length}</span>{/if}
          </div>
          {#if e.notes}<p class="muted">{e.notes}</p>{/if}
        </button>
      </li>
    {/each}
  </ol>
{/if}

<style>
  .tl { list-style: none; padding: 0; display: grid; gap: 10px; }
  .item { width: 100%; text-align: left; display: grid; gap: 6px; }
</style>
