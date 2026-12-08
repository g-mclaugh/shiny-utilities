<script lang="ts">
  import MonPicker from './MonPicker.svelte';
  import MonBadge from './MonBadge.svelte';
  import QuickFoe from './QuickFoe.svelte';
  import { TYPE_LIST as ALL_TYPES, TCOL } from '#lib/types';
  import { asset } from '#lib/config';
  import { FORKS, ROW_SIZES, isFilled, type RouteEvent } from './types';
  import type { Run } from './run.svelte';
  let { run, f, k, canTake = false, bestK = -1, onclose }: { run: Run; f: number; k: number; canTake?: boolean; bestK?: number; onclose: () => void } = $props();
  const adv = $derived(run.advisor!);
  const st = $derived(run.route[f]);
  const o = $derived(st.options[k] ?? { mon: null, type: null, event: null });
  const toBoss = $derived(f === FORKS - 1);
  const letters = ['A', 'B', 'C', 'D'];
  const TYPE_LIST = [...ALL_TYPES].sort();
  const EVENTS: [RouteEvent | null, string, string][] = [[null, '—', 'Nothing'], ['berries', '🍓', 'Berries'], ['scientist', '🧪', 'Scientist'], ['backpacker', '🎒', 'Backpacker']];
  // only the first two rows branch into the next row: every path of the last regular row leads to the boss
  const next = $derived(f < FORKS - 2 ? ROW_SIZES[f + 1] : 0);
  function pickSpecies(id: string | null) {
    const m = adv.mon(id);
    run.setOption(f, k, { mon: id, type: id ? (o.type ?? m?.types[0] ?? null) : o.type });
  }
  let species = $state(false);
  const linkTargets = $derived(f === FORKS - 2 ? [0] : (o.links ?? []));
</script>

<div class="editor">
  <div class="dm-row" style="justify-content:space-between;flex-wrap:nowrap"><b>{toBoss ? 'Path to the boss' : `Row ${f + 1}, path ${letters[k]}`}</b><button type="button" class="dm-btn sm" onclick={onclose}>Done</button></div>
  {#if !toBoss}
    <div class="types" role="group" aria-label="Type">
      {#each TYPE_LIST as ty (ty)}
        <button type="button" class="tb" class:on={o.type === ty} aria-pressed={o.type === ty} style={`--tc:${TCOL[ty]}`} aria-label={ty} onclick={() => run.setOption(f, k, { type: o.type === ty ? null : (ty as never) })}><img src={asset(`types/${ty.toLowerCase()}.png`)} alt="" width="18" height="18" /><span>{ty.slice(0, 3)}</span></button>
      {/each}
    </div>
  {/if}
  {#if f === 0}
    <div class="dm-note lab">Encounter on the way in</div>
    <div class="dm-row" style="gap:4px" role="group" aria-label="Encounter">
      {#each EVENTS as [ev, icon, label]}
        <button type="button" class="dm-btn sm" class:on={(o.event ?? null) === ev && (ev !== null || isFilled(o))} aria-label={label} onclick={() => run.setOption(f, k, { event: ev })}>{icon}{#if ev} {label}{/if}</button>
      {/each}
    </div>
  {:else if f < FORKS - 1}
    <div class="dm-note lab">Encounter on each path from here <span>(also tap the path on the map)</span></div>
    {#each linkTargets as j}
      <div class="dm-row" style="gap:4px;margin-bottom:4px" role="group" aria-label={`Encounter on the way to ${f === FORKS - 2 ? 'the boss' : letters[j]}`}>
        <span class="dm-note" style="min-width:48px">→ {f === FORKS - 2 ? 'Boss' : letters[j]}{#if f !== FORKS - 2 && run.route[f + 1]?.options[j]?.type} <img class="li" src={asset(`types/${run.route[f + 1].options[j].type!.toLowerCase()}.png`)} alt="" width="14" height="14" />{/if}</span>
        {#each EVENTS as [ev, icon, label]}
          <button type="button" class="dm-btn sm" class:on={(o.linkEvents?.[j] ?? null) === ev} aria-label={label} onclick={() => run.setEdge(f, k, j, ev)}>{icon}</button>
        {/each}
      </div>
    {:else}
      <p class="dm-note" style="margin:0">Choose which paths above this one leads to first.</p>
    {/each}
  {/if}
  {#if next}
    <div class="dm-note lab">Leads up to <span>(1 to 3 paths in the row above)</span></div>
    <div class="dm-row" style="gap:4px" role="group" aria-label="Leads to">
      {#each Array(next) as _, j}
        {@const t = run.route[f + 1]?.options[j]}
        <button type="button" class="dm-btn sm" class:on={(o.links ?? []).includes(j)} aria-pressed={(o.links ?? []).includes(j)} onclick={() => run.toggleLink(f, k, j)}>{letters[j]}{#if t?.type} <img class="li" src={asset(`types/${t.type.toLowerCase()}.png`)} alt={t.type} width="14" height="14" />{/if}</button>
      {/each}
    </div>
  {/if}
  {#if !toBoss}
    <div class="dm-row" style="margin-top:8px;justify-content:space-between">
      <span class="dm-note"><b>Species</b> (once you can tell)</span>
      {#if o.mon}<button type="button" class="dm-btn sm" onclick={() => pickSpecies(null)}>Change</button>{:else}<button type="button" class="dm-btn sm" onclick={() => (species = !species)}>{species ? 'Hide' : 'Set…'}</button>{/if}
    </div>
    {#if o.mon && adv.mon(o.mon)}
      <MonBadge mon={adv.mon(o.mon)!} size={34} />
    {:else if species}
      {#if o.type}<QuickFoe advisor={adv} type={o.type} onpick={(id) => pickSpecies(id)} />{:else}<MonPicker advisor={adv} value={null} onpick={(id) => id && pickSpecies(id)} placeholder="Species, if you can tell…" />{/if}
    {/if}
  {/if}
  <div class="dm-row acts">
    {#if canTake && (isFilled(o) || toBoss) && st.chosen == null && run.reachable(f, k)}
      <button type="button" class="dm-btn take {bestK === k ? 'pri' : ''}" onclick={() => { run.take(f, k); onclose(); }}>Take {letters[k]}</button>
    {:else if canTake && st.chosen === k}
      <button type="button" class="dm-btn" onclick={() => run.untake(f)}>Undo choice</button>
    {/if}
    {#if isFilled(o)}<button type="button" class="dm-btn sm" onclick={() => run.clearOption(f, k)}>Clear {letters[k]}</button>{/if}
  </div>
</div>

<style>
  .editor { padding: 10px; border: 1px solid var(--line); border-radius: 12px; background: #121a2c; }
  .lab { margin: 8px 0 4px; font-weight: 700; }
  .lab span { font-weight: 400; }
  .li { vertical-align: middle; max-width: none; }
  .types { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 4px; margin-top: 6px; }
  .tb { all: unset; cursor: pointer; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 4px 0 3px; border-radius: 9px; background: color-mix(in srgb, var(--tc) 55%, #0f1626); font-size: 10px; font-weight: 700; color: #fff; }
  .tb img { max-width: none; }
  .tb.on { outline: 2px solid #fff; }
  .acts { margin-top: 10px; gap: 6px; }
  .take { flex: 1; padding: 10px; }
</style>
