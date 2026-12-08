<script lang="ts">
  import { ROW_SIZES, type RouteEvent } from './types';
  import type { Run } from './run.svelte';
  import type { Advisor } from './advisor';
  /**
   * The space between two rows of the lair (drawn bottom to top, like the game): a line for each connection from a path of the lower
   * row up to a path above it, with a button on the line for the encounter on that connection (tap: none, berries, scientist, backpacker).
   * `f` is the lower row (-1 = the start, below the first row); the row above is f + 1.
   */
  let { run, f, map }: { run: Run; f: number; map: ReturnType<Advisor['adviseMap']> } = $props();
  const a = $derived(f < 0 ? 1 : ROW_SIZES[f]);
  const b = $derived(ROW_SIZES[f + 1]);
  const st = $derived(f >= 0 ? run.route[f] : null);
  const x = (i: number, n: number) => ((i + 0.5) / n) * 100;
  const best = $derived(map && f >= 0 && map.best.pick[f] >= 0 ? [map.best.pick[f], map.best.pick[f + 1]] : null);
  type L = { k: number; j: number; kind: 'fixed' | 'link'; ev: RouteEvent | null };
  const lines = $derived.by((): L[] => {
    if (f < 0) return Array.from({ length: b }, (_, j) => ({ k: 0, j, kind: 'fixed' as const, ev: run.route[0].options[j]?.event ?? null }));
    if (f >= 2) return Array.from({ length: a }, (_, k) => ({ k, j: 0, kind: 'fixed' as const, ev: st!.options[k]?.linkEvents?.[0] ?? null }));
    return Array.from({ length: a }, (_, k) => (st!.options[k]?.links ?? []).map((j) => ({ k, j, kind: 'link' as const, ev: st!.options[k]?.linkEvents?.[j] ?? null }))).flat();
  });
  const cls = (l: L) => {
    if (l.kind === 'fixed' || !st) return 'fixed';
    return st.chosen === l.k && run.route[f + 1]?.chosen === l.j ? 'taken' : st.chosen === l.k ? 'open' : st.chosen != null ? 'off' : best && best[0] === l.k && best[1] === l.j ? 'best' : '';
  };
  const ICON = { berries: '🍓', scientist: '🧪', backpacker: '🎒' } as const;
  const T = 0.42; // how far up its line the button sits, so lines crossing each other keep separate buttons
  const px = (l: L) => x(l.k, a) + T * (x(l.j, b) - x(l.k, a));
  const NAMES = { berries: 'Berries', scientist: 'Scientist', backpacker: 'Backpacker' } as const;
</script>

<div class="gap">
  <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
    {#each lines as l (l.k + '-' + l.j)}
      <!-- the lower row is at the bottom of the gap, the upper row at the top -->
      <line class={cls(l)} x1={x(l.k, a)} y1="60" x2={x(l.j, b)} y2="0" vector-effect="non-scaling-stroke" />
    {/each}
  </svg>
  {#each lines as l (l.k + '-' + l.j)}
    <button type="button" class="ed {cls(l)}" class:has={!!l.ev} style={`left:${px(l)}%;top:${(1 - T) * 100}%`} aria-label={`Encounter on this path: ${l.ev ? NAMES[l.ev] : 'none'}. Tap to change`} onclick={() => run.cycleEdge(f, l.k, l.j)}>{l.ev ? ICON[l.ev] : '＋'}</button>
  {/each}
</div>

<style>
  .gap { position: relative; height: 84px; margin: 2px 0; }
  svg { position: absolute; inset: 2px 0; width: 100%; height: calc(100% - 4px); }
  line { stroke: #3b4a73; stroke-width: 2; }
  line.fixed { stroke: #3b4a73; }
  line.best { stroke: #34d399; }
  line.open { stroke: #8aa4ff; }
  line.taken { stroke: var(--acc); stroke-width: 3; }
  line.off { stroke: #222c47; stroke-dasharray: 3 3; }
  .ed { all: unset; cursor: pointer; position: absolute; transform: translate(-50%, -50%); width: 26px; height: 26px; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; background: #0f1626; border: 1px solid var(--line); font-size: 13px; color: var(--mut); z-index: 1; }
  .ed.has { background: var(--acc); border-color: transparent; color: #0b1020; }
  .ed.off { opacity: 0.4; }
</style>
