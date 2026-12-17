<script lang="ts">
  import { exportAll, importAll } from '../lib/db';
  import { store } from '../lib/store.svelte';
  import { settings, type Accent, type Currency, type Theme } from '../lib/settings.svelte';
  import type { Condition, EntryKind, VehicleKind } from '../lib/types';
  import { estimateValue } from '../lib/valuation';
  import { money } from '../lib/format';
  let { onclose }: { onclose: () => void } = $props();
  let msg = $state('');
  const d = settings.data;

  const themes: [Theme, string][] = [['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']];
  const accents: [Accent, string, string][] = [['green', 'Vert', '#4ade80'], ['blue', 'Bleu', '#60a5fa'], ['orange', 'Orange', '#fb923c'], ['violet', 'Violet', '#a78bfa']];
  const currencies: Currency[] = ['EUR', 'USD', 'GBP', 'CHF'];
  const kinds: [VehicleKind, string][] = [['voiture', 'Voiture'], ['moto', 'Moto'], ['utilitaire', 'Utilitaire'], ['electrique', 'Électrique']];
  const conds: [Condition, string][] = [['excellent', 'Excellent'], ['bon', 'Bon'], ['moyen', 'Moyen'], ['mauvais', 'Mauvais']];
  const entryKinds: [EntryKind, string][] = [['entretien', 'Entretien'], ['reparation', 'Réparation'], ['frais', 'Frais courants']];

  /** Champ numérique borné ; `scale` 100 pour afficher une fraction en %. */
  function num(e: Event, set: (v: number) => void, min: number, max: number, scale = 1) {
    const raw = (e.currentTarget as HTMLInputElement).value;
    if (raw === '' || Number.isNaN(+raw)) return;
    set(Math.min(max, Math.max(min, +raw)) / scale);
  }
  const pct = (x: number) => +(x * 100).toFixed(1);

  // Aperçu : une voiture de 5 ans, 75 000 km, achetée {money(15000)} il y a 2 ans.
  const preview = $derived.by(() => {
    const now = new Date();
    const iso = (y: number) => new Date(now.getFullYear() - y, now.getMonth(), 1).toISOString().slice(0, 10);
    return estimateValue(
      { name: '', brand: '', model: '', kind: 'voiture', plate: '', firstRegistration: iso(5), purchaseDate: iso(2),
        purchasePrice: 15000, purchaseKm: 40000, currentKm: 75000, condition: 'bon' },
      [], now, settings.params
    );
  });

  let newCat = $state<Record<EntryKind, string>>({ entretien: '', reparation: '', frais: '' });
  function addCat(k: EntryKind) {
    const c = newCat[k].trim();
    if (c && !d.categories[k].includes(c)) d.categories[k].push(c);
    newCat[k] = '';
  }

  async function doExport() {
    const blob = new Blob([await exportAll()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `suivi-vehicules-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    msg = 'Sauvegarde téléchargée.';
  }
  async function doImport(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !confirm('Remplacer toutes les données actuelles par cette sauvegarde ?')) { input.value = ''; return; }
    try { await importAll(await file.text()); await store.load(); msg = 'Données restaurées.'; }
    catch { msg = 'Fichier invalide, rien n’a été modifié.'; }
    input.value = '';
  }
  async function wipe() {
    if (confirm('Effacer TOUS les véhicules et leur historique ? Pensez à exporter une sauvegarde avant.')) {
      await store.wipe();
      msg = 'Toutes les données ont été effacées.';
    }
  }
</script>

<div class="sheet-bg" role="presentation" onclick={onclose}>
  <div class="sheet form" onclick={(e) => e.stopPropagation()} onkeydown={(e) => e.key === 'Escape' && onclose()} role="dialog" tabindex="-1" aria-label="Paramètres">
    <div class="row between"><h2>Paramètres</h2><button class="btn ghost sm" onclick={onclose}>Fermer</button></div>

    <section class="sec">
      <h3>Apparence</h3>
      <div class="seg">{#each themes as [v, l]}<button class:on={d.theme === v} onclick={() => (d.theme = v)}>{l}</button>{/each}</div>
      <div class="seg">{#each accents as [v, l, c]}<button class:on={d.accent === v} onclick={() => (d.accent = v)}><i class="dot" style="background:{c}"></i>{l}</button>{/each}</div>
    </section>

    <section class="sec">
      <h3>Général</h3>
      <label>Devise
        <select bind:value={d.currency}>{#each currencies as c}<option>{c}</option>{/each}</select>
      </label>
      <label class="switch">Inclure les frais courants dans le total investi<input type="checkbox" bind:checked={d.includeRunning} /></label>
      <div class="two">
        <label>Type par défaut<select bind:value={d.defaultKind}>{#each kinds as [v, l]}<option value={v}>{l}</option>{/each}</select></label>
        <label>État par défaut<select bind:value={d.defaultCondition}>{#each conds as [v, l]}<option value={v}>{l}</option>{/each}</select></label>
      </div>
    </section>

    <section class="sec">
      <h3>Affichage du bilan</h3>
      <label class="switch">Valeur de revente estimée<input type="checkbox" bind:checked={d.showValuation} /></label>
      <label class="switch">Coût au km<input type="checkbox" bind:checked={d.showCostPerKm} /></label>
      <label class="switch">Graphique<input type="checkbox" bind:checked={d.showChart} /></label>
    </section>

    <section class="sec">
      <h3>Rappels</h3>
      <p class="muted">Un rappel passe en « Bientôt » quand l'échéance approche.</p>
      <div class="two">
        <label>Préavis (jours)<input type="number" inputmode="numeric" min="0" max="365" value={d.reminderDays} oninput={(e) => num(e, (v) => (d.reminderDays = v), 0, 365)} /></label>
        <label>Préavis (km)<input type="number" inputmode="numeric" min="0" max="20000" value={d.reminderKm} oninput={(e) => num(e, (v) => (d.reminderKm = v), 0, 20000)} /></label>
      </div>
    </section>

    <section class="sec">
      <h3>Estimation de la valeur</h3>
      <p class="muted">La valeur réelle vient des annonces saisies (onglet Marché). Les réglages ci-dessous servent à corriger les annonces et à l'estimation approximative.</p>
      <p class="muted">Réglez le modèle de décote d'après les annonces que vous observez. Exemple : voiture de 5 ans, 75 000 km, achetée {money(15000)} il y a 2 ans → <strong>{money(preview.likely)}</strong> ({money(preview.low)} – {money(preview.high)}).</p>
      {#each kinds as [k, l]}
        {@const o = d.valuation.kinds[k]}
        <strong>{l}</strong>
        <div class="three">
          <label>1re année (%)<input type="number" step="0.5" min="0" max="60" value={pct(o.firstYearDrop)} oninput={(e) => num(e, (v) => (o.firstYearDrop = v), 0, 60, 100)} /></label>
          <label>Ensuite / an (%)<input type="number" step="0.5" min="0" max="40" value={pct(o.annualDrop)} oninput={(e) => num(e, (v) => (o.annualDrop = v), 0, 40, 100)} /></label>
          <label>Km / an<input type="number" step="500" min="1000" max="60000" value={o.kmPerYear} oninput={(e) => num(e, (v) => (o.kmPerYear = v), 1000, 60000)} /></label>
        </div>
      {/each}
      <strong>Coefficient selon l'état</strong>
      <div class="two">
        {#each conds as [c, l]}
          <label>{l}<input type="number" step="0.01" min="0.3" max="1.3" bind:value={d.valuation.conditions[c]} /></label>
        {/each}
      </div>
      <div class="two">
        <label>Perte / 10 000 km en trop (%)<input type="number" step="0.5" min="0" max="15" value={pct(d.valuation.kmPenaltyPer10k)} oninput={(e) => num(e, (v) => (d.valuation.kmPenaltyPer10k = v), 0, 15, 100)} /></label>
        <label>Marge de négociation (%)<input type="number" step="0.5" min="0" max="25" value={pct(d.valuation.askingMargin)} oninput={(e) => num(e, (v) => (d.valuation.askingMargin = v), 0, 25, 100)} /></label>
        <label>Bonus entretien max (%)<input type="number" step="0.5" min="0" max="15" value={pct(d.valuation.maintenanceBonusMax)} oninput={(e) => num(e, (v) => (d.valuation.maintenanceBonusMax = v), 0, 15, 100)} /></label>
      </div>
      <button class="btn ghost sm" onclick={() => confirm('Rétablir les réglages d’estimation par défaut ?') && settings.resetValuation()}>Rétablir les valeurs par défaut</button>
    </section>

    <section class="sec">
      <h3>Catégories de dépenses</h3>
      {#each entryKinds as [k, l]}
        <strong>{l}</strong>
        <div class="pills">
          {#each d.categories[k] as c, i (c)}
            <span class="pill">{c}<button aria-label="Retirer {c}" onclick={() => d.categories[k].splice(i, 1)}>✕</button></span>
          {/each}
        </div>
        <form class="row" onsubmit={(e) => { e.preventDefault(); addCat(k); }}>
          <input placeholder="Nouvelle catégorie" bind:value={newCat[k]} />
          <button class="btn sm">Ajouter</button>
        </form>
      {/each}
      <button class="btn ghost sm" onclick={() => settings.resetCategories()}>Rétablir les catégories</button>
      <p class="muted">Retirer une catégorie ne modifie pas les dépenses déjà saisies.</p>
    </section>

    <section class="sec">
      <h3>Données</h3>
      <p class="muted">Tout reste sur cet appareil. Exportez régulièrement : c'est votre seule sauvegarde.</p>
      <button class="btn" onclick={doExport}>Exporter une sauvegarde</button>
      <label>Restaurer une sauvegarde<input type="file" accept="application/json" onchange={doImport} /></label>
      <button class="btn danger" onclick={wipe}>Effacer toutes les données</button>
      {#if msg}<p class="pos">{msg}</p>{/if}
    </section>

    <button class="btn ghost" onclick={() => confirm('Rétablir tous les paramètres ? Vos données ne sont pas touchées.') && settings.reset()}>Rétablir tous les paramètres</button>
  </div>
</div>
