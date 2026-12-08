<script lang="ts">
  import { ROW_SIZES } from './types';
  import type { Run } from './run.svelte';
  import type { Advisor } from './advisor';
  /** the lines between row `f` and row `f + 1` of the lair, drawn from each path's links */
  let { run, f, map }: { run: Run; f: number; map: ReturnType<Advisor['adviseMap']> } = $props();
  const a = $derived(ROW_SIZES[f]);
  const b = $derived(ROW_SIZES[f + 1]);
  const st = $derived(run.route[f]);
  const x = (i: number, n: number) => ((i + 0.5) / n) * 100;
  const best = $derived(map && map.best.pick[f] >= 0 ? [map.best.pick[f], map.best.pick[f + 1]] : null);
  const lines = $derived(
    Array.from({ length: a }, (_, k) => (st.options[k]?.links ?? []).map((j) => ({ k, j }))).flat()
  );
  const state = (l: { k: number; j: number }) =>
    st.chosen === l.k && run.route[f + 1]?.chosen === l.j ? 'taken' : st.chosen === l.k ? 'open' : st.chosen != null ? 'off' : best && best[0] === l.k && best[1] === l.j ? 'best' : '';
</script>

<svg class="lk" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
  {#each lines as l (l.k + '-' + l.j)}
    <line class={state(l)} x1={x(l.k, a)} y1="0" x2={x(l.j, b)} y2="24" vector-effect="non-scaling-stroke" />
  {/each}
</svg>

<style>
  .lk { display: block; width: 100%; height: 26px; margin-top: 2px; }
  line { stroke: #3b4a73; stroke-width: 2; }
  line.best { stroke: #34d399; }
  line.open { stroke: #8aa4ff; }
  line.taken { stroke: var(--acc); stroke-width: 3; }
  line.off { stroke: #222c47; stroke-dasharray: 3 3; }
</style>
