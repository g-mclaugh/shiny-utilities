<script lang="ts">
  import { ROW_SIZES, type RouteEvent } from './types';
  import type { Run } from './run.svelte';
  import type { Advisor } from './advisor';
  /**
   * The space between two rows of the lair (drawn bottom to top, like the game): lines from each path of the lower row up to
   * the paths it leads to, and the slot for an encounter met right after that fight, before the next path is chosen.
   * `f` is the lower row (-1 = the start, below the first row); the row above is f + 1.
   */
  let { run, f, map }: { run: Run; f: number; map: ReturnType<Advisor['adviseMap']> } = $props();
  const a = $derived(f < 0 ? 1 : ROW_SIZES[f]);
  const b = $derived(ROW_SIZES[f + 1]);
  const upper = $derived(f + 1); // the fork whose paths are above this gap; its pre-path encounter sits in the gap
  const st = $derived(f >= 0 ? run.route[f] : null);
  const x = (i: number, n: number) => ((i + 0.5) / n) * 100;
  const best = $derived(map && f >= 0 && map.best.pick[f] >= 0 ? [map.best.pick[f], map.best.pick[f + 1]] : null);
  const lines = $derived.by(() => {
    if (f < 0) return Array.from({ length: b }, (_, j) => ({ k: 0, j, kind: 'fixed' }));
    if (f >= 2) return Array.from({ length: a }, (_, k) => ({ k, j: 0, kind: 'fixed' }));
    return Array.from({ length: a }, (_, k) => (st!.options[k]?.links ?? []).map((j) => ({ k, j, kind: 'link' }))).flat();
  });
  const cls = (l: { k: number; j: number; kind: string }) => {
    if (l.kind === 'fixed' || !st) return 'fixed';
    return st.chosen === l.k && run.route[f + 1]?.chosen === l.j ? 'taken' : st.chosen === l.k ? 'open' : st.chosen != null ? 'off' : best && best[0] === l.k && best[1] === l.j ? 'best' : '';
  };
  const EVENTS: [RouteEvent | null, string, string][] = [[null, '—', 'Nothing'], ['berries', '🍓', 'Berries'], ['scientist', '🧪', 'Scientist'], ['backpacker', '🎒', 'Backpacker']];
  const label = $derived(upper === 0 ? 'Before the first path' : `Right after fight ${upper}`);
  const pre = $derived(run.route[upper]?.pre ?? null);
</script>

<div class="gap">
  <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
    {#each lines as l (l.k + '-' + l.j)}
      <!-- the lower row is at the bottom of the gap, the upper row at the top -->
      <line class={cls(l)} x1={x(l.k, a)} y1="60" x2={x(l.j, b)} y2="0" vector-effect="non-scaling-stroke" />
    {/each}
  </svg>
  <div class="pre" role="group" aria-label={`Encounter ${label.toLowerCase()}, before choosing a path`}>
    <span class="lb">{label}</span>
    {#each EVENTS as [ev, icon, name]}
      <button type="button" class="chip" class:on={pre === ev} aria-pressed={pre === ev} aria-label={name} title={name} onclick={() => (ev ? run.setPre(upper, ev) : pre && run.setPre(upper, pre))}>{icon}</button>
    {/each}
  </div>
</div>

<style>
  .gap { position: relative; height: 78px; margin: 2px 0; }
  svg { position: absolute; inset: 2px 0; width: 100%; height: calc(100% - 4px); }
  line { stroke: #3b4a73; stroke-width: 2; }
  line.fixed { stroke: #26324f; stroke-dasharray: 3 3; }
  line.best { stroke: #34d399; }
  line.open { stroke: #8aa4ff; }
  line.taken { stroke: var(--acc); stroke-width: 3; }
  line.off { stroke: #222c47; stroke-dasharray: 3 3; }
  .pre { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: flex; align-items: center; gap: 3px; padding: 3px 6px; border-radius: 99px; background: #0f1626ee; border: 1px solid var(--line); white-space: nowrap; }
  .lb { font-size: 10px; font-weight: 700; color: var(--mut); margin-right: 2px; }
  .chip { all: unset; cursor: pointer; min-width: 26px; height: 24px; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; border-radius: 8px; background: var(--panel2); font-size: 13px; color: var(--mut); }
  .chip.on { background: var(--acc); color: #0b1020; }
</style>
