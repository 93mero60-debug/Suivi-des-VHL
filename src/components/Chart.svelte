<script lang="ts">
  import type { Point } from '../lib/valuation';
  import { money } from '../lib/format';
  let { points }: { points: Point[] } = $props();
  const W = 600, H = 200, P = 8;
  const geo = $derived.by(() => {
    const ys = points.flatMap((p) => [p.value, p.invested]);
    const max = Math.max(1, ...ys), min = Math.min(0, ...ys);
    const t0 = points[0].t, t1 = points[points.length - 1].t || t0 + 1;
    const x = (t: number) => P + ((t - t0) / (t1 - t0 || 1)) * (W - 2 * P);
    const y = (v: number) => H - P - ((v - min) / (max - min || 1)) * (H - 2 * P);
    const path = (k: 'value' | 'invested') => points.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p[k]).toFixed(1)}`).join(' ');
    const last = points[points.length - 1];
    const area = `${path('value')} L${x(last.t)},${H - P} L${x(points[0].t)},${H - P} Z`;
    return { v: path('value'), i: path('invested'), area, max };
  });
</script>

<svg viewBox="0 0 {W} {H}" role="img" aria-label="Évolution de la valeur estimée et du total investi">
  <defs>
    <linearGradient id="g" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="var(--accent)" stop-opacity=".35" /><stop offset="1" stop-color="var(--accent)" stop-opacity="0" />
    </linearGradient>
  </defs>
  <path d={geo.area} fill="url(#g)" />
  <path d={geo.i} fill="none" stroke="var(--warn)" stroke-width="2.5" stroke-dasharray="6 5" stroke-linecap="round" />
  <path d={geo.v} fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
</svg>
<div class="row legend muted">
  <span><i style="background:var(--accent)"></i>Valeur estimée</span>
  <span><i style="background:var(--warn)"></i>Total investi · max {money(geo.max)}</span>
</div>

<style>
  svg { width: 100%; height: auto; display: block; }
  .legend { gap: 18px; flex-wrap: wrap; margin-top: 8px; }
  i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; }
</style>
