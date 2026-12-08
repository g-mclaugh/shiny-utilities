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
  const EVS: [RouteEvent | null, string, string][] = [[null, '—', 'Nothing'], ['berries', '🍓', 'Berries'], ['scientist', '🧪', 'Scientist'], ['backpacker', '🎒', 'Backpacker']];
  // the selector on each line is a vertical stack of four buttons, at the middle of the line; a selector that would land on top of another is nudged sideways
  const CW = 30;
  let W = $state(340);
  const H = $derived(lines.length ? 132 : 36);
  const spots = $derived.by(() => {
    const placed: number[] = [];
    return lines.map((l) => {
      let cx = (((x(l.k, a) + x(l.j, b)) / 2) / 100) * W;
      for (let n = 0; n < 6 && placed.some((p) => Math.abs(p - cx) < CW); n++) cx += CW + 2;
      placed.push(cx);
      return { x: Math.min(W - CW / 2, cx), y: H / 2 };
    });
  });
</script>

<div class="gap" style={`height:${H}px`} bind:clientWidth={W}>
  <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
    {#each lines as l (l.k + '-' + l.j)}
      <!-- the lower row is at the bottom of the gap, the upper row at the top -->
      <line class={cls(l)} x1={x(l.k, a)} y1="60" x2={x(l.j, b)} y2="0" vector-effect="non-scaling-stroke" />
    {/each}
  </svg>
  {#each lines as l, i (l.k + '-' + l.j)}
    <div class="ed {cls(l)}" style={`left:${spots[i]?.x ?? 0}px;top:${spots[i]?.y ?? 0}px`} role="group" aria-label="Encounter on this path">
      {#each EVS as [ev, icon, name]}
        <button type="button" class:on={l.ev === ev} aria-pressed={l.ev === ev} aria-label={name} title={name} onclick={() => run.setEdge(f, l.k, l.j, ev)}>{icon}</button>
      {/each}
    </div>
  {/each}
</div>

<style>
  .gap { position: relative; margin: 2px 0; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  line { stroke: #3b4a73; stroke-width: 2; }
  line.fixed { stroke: #3b4a73; }
  line.best { stroke: #34d399; }
  line.open { stroke: #8aa4ff; }
  line.taken { stroke: var(--acc); stroke-width: 3; }
  line.off { stroke: #222c47; stroke-dasharray: 3 3; }
  .ed { position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; gap: 1px; padding: 1px; border-radius: 9px; background: #0f1626; border: 1px solid var(--line); z-index: 1; }
  .ed.off { opacity: 0.45; }
  .ed button { all: unset; cursor: pointer; box-sizing: border-box; width: 26px; height: 24px; display: inline-flex; align-items: center; justify-content: center; border-radius: 7px; font-size: 13px; color: var(--mut); }
  .ed button.on { background: var(--acc); color: #0b1020; }
  .ed button:first-child.on { background: #26324f; color: var(--txt); }
</style>
