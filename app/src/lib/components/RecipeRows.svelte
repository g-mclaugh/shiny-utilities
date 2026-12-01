<script lang="ts">
  import Icon from './Icon.svelte';
  import Items from './Items.svelte';
  import type { Recipe } from '#lib/herba';
  let { r, players }: { r: Recipe; players: number } = $props();
  const n = $derived(Math.max(players, r.p0 || 1));
  const split = $derived(r.s?.[n]);
  const agg = $derived.by(() => { const m: Record<string, number> = {}; r.f.map((x) => x[0]).concat(r.c).forEach((x) => (m[x] = (m[x] ?? 0) + 1)); return Object.entries(m); });
</script>

{#if n > 1 && split}
  {#if n > players}<div class="note">needs ≥ {n} players</div>{/if}
  {#each split as p, i}<div class="pline"><b>P{i + 1}</b> <Items names={p.f} extras={p.xf} /><Items names={p.c} extras={p.xc} /></div>{/each}
{:else}
  {#each agg as [nm, c]}<span class="ri"><Icon name={nm} />{nm}{c > 1 ? ` ×${c}` : ''}</span>{/each}
{/if}
