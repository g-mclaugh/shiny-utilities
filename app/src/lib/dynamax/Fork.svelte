<script lang="ts">
  import PathTile from './PathTile.svelte';
  import PathEditor from './PathEditor.svelte';
  import { FORKS, ROW_SIZES, isFilled, type RouteEvent } from './types';
  import type { Run } from './run.svelte';
  import type { Advisor } from './advisor';
  /** one row of the lair (the paths on offer right now), for the Pick and After screens; the Map tab draws the whole lair */
  let { run, f, map, canTake = false, showPre = false }: { run: Run; f: number; map: ReturnType<Advisor['adviseMap']>; canTake?: boolean; showPre?: boolean } = $props();
  const st = $derived(run.route[f]);
  const letters = ['A', 'B', 'C', 'D'];
  const EVENTS: [RouteEvent | null, string, string][] = [[null, '—', 'Nothing'], ['berries', '🍓', 'Berries'], ['scientist', '🧪', 'Scientist'], ['backpacker', '🎒', 'Backpacker']];
  const SLOTS = $derived(Array.from({ length: ROW_SIZES[f] }, (_, i) => i));
  const filled = $derived(st.options.filter(isFilled).length);
  let sel = $state<number | null>(null);
  const bestK = $derived(map && filled > 1 ? map.best.pick[f] ?? -1 : -1);
  const title = $derived(['Before fight 1', 'After fight 1', 'After fight 2', 'After fight 3'][f]);
  const leads = $derived(['leads to fight 1', 'leads to fight 2', 'leads to fight 3', 'leads to the final boss'][f]);
  const preLabel = $derived(f === 0 ? 'Before the path' : `Right after fight ${f}`);
</script>

<div class="fk">
  <div class="dm-row hd"><b>{title}</b><span class="dm-note">{leads}</span></div>
  {#if showPre}
    <div class="pre" role="group" aria-label={`Encounter ${preLabel.toLowerCase()}, before choosing a path`}>
      <span class="dm-note">{preLabel}:</span>
      {#each EVENTS as [ev, icon, label]}
        <button type="button" class="chip" class:on={(st.pre ?? null) === ev} aria-pressed={(st.pre ?? null) === ev} aria-label={label} title={label} onclick={() => (ev ? run.setPre(f, ev) : st.pre && run.setPre(f, st.pre))}>{icon}</button>
      {/each}
    </div>
  {/if}
  <div class="tiles" style={`--n:${ROW_SIZES[f]}`} role="group" aria-label="Paths">
    {#each SLOTS as k (k)}<PathTile {run} {f} {k} {map} selected={sel === k} onclick={() => (sel = sel === k ? null : k)} />{/each}
  </div>
  {#if sel !== null}
    <div style="margin-top:8px"><PathEditor {run} {f} k={sel} {canTake} {bestK} onclose={() => (sel = null)} /></div>
  {:else if canTake && st.chosen == null && (filled > 0 || f === FORKS - 1)}
    <div class="dm-row acts">
      {#each SLOTS as k (k)}{#if (f === FORKS - 1 || isFilled(st.options[k] ?? {})) && run.reachable(f, k)}<button type="button" class="dm-btn take {bestK === k ? 'pri' : ''}" onclick={() => run.take(f, k)}>Take {letters[k]}</button>{/if}{/each}
    </div>
  {:else if canTake && st.chosen != null}
    <div class="dm-row acts"><span class="dm-note">Took path {letters[st.chosen]}.</span><button type="button" class="dm-btn sm" onclick={() => run.untake(f)}>Undo choice</button></div>
  {/if}
</div>

<style>
  .fk { border-top: 1px solid var(--line); padding-top: 10px; margin-top: 12px; }
  .fk:first-of-type { border-top: 0; margin-top: 4px; padding-top: 0; }
  .hd { justify-content: space-between; flex-wrap: nowrap; }
  .pre { display: flex; align-items: center; gap: 4px; margin-top: 6px; flex-wrap: wrap; }
  .chip { all: unset; cursor: pointer; min-width: 34px; height: 30px; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; border-radius: 9px; border: 1px solid var(--line); background: var(--panel2); font-size: 15px; color: var(--mut); }
  .chip.on { background: var(--acc); color: #0b1020; border-color: transparent; }
  .tiles { display: grid; grid-template-columns: repeat(var(--n, 3), minmax(0, 1fr)); gap: 6px; margin-top: 8px; }
  .acts { margin-top: 10px; gap: 6px; }
  .take { flex: 1; padding: 10px; }
</style>
