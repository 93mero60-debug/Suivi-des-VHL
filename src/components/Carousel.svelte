<script lang="ts">
  import { store } from '../lib/store.svelte';
  import type { Vehicle } from '../lib/types';
  let { onedit }: { onedit: (v: Vehicle) => void } = $props();
  const icon = { voiture: '🚗', moto: '🏍️', utilitaire: '🚐', electrique: '⚡' };
  const url = (b?: Blob) => (b ? URL.createObjectURL(b) : '');
</script>

<div class="rail">
  {#each store.vehicles as v (v.id)}
    {@const on = v.id === store.selected?.id}
    <div class="vcard" class:on onclick={() => (store.selectedId = v.id!)} onkeydown={(e) => e.key === 'Enter' && (store.selectedId = v.id!)} role="button" tabindex="0"
      style={v.photo ? `background-image:linear-gradient(#0000,#000a),url(${url(v.photo)})` : ''}>
      <span class="ic">{icon[v.kind]}</span>
      <strong>{v.name}</strong>
      <span class="sub">{v.brand} {v.model}{v.soldDate ? ' · vendu' : ''}</span>
      {#if on}<button class="edit" onclick={(e) => { e.stopPropagation(); onedit(v); }} aria-label="Modifier">✎</button>{/if}
    </div>
  {/each}
</div>

<style>
  .rail { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 2px 2px 8px; scrollbar-width: none; }
  .rail::-webkit-scrollbar { display: none; }
  .vcard { position: relative; flex: 0 0 200px; height: 118px; scroll-snap-align: start; border-radius: var(--radius); background: var(--surface) center/cover; border: 2px solid var(--line); padding: 14px; display: flex; flex-direction: column; justify-content: flex-end; text-align: left; transition: transform .2s, border-color .2s; cursor: pointer; }
  .vcard.on { border-color: var(--accent); transform: translateY(-2px); }
  .ic { position: absolute; top: 10px; left: 14px; font-size: 1.5rem; }
  .sub { color: var(--muted); font-size: .8rem; }
  .vcard[style*='url'] strong, .vcard[style*='url'] .sub { color: #fff; }
  .edit { position: absolute; top: 8px; right: 8px; width: 32px; height: 32px; border-radius: 50%; background: var(--surface-2); }
</style>
