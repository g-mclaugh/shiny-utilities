<script lang="ts">
  import MonPicker from './MonPicker.svelte';
  import MonBadge from './MonBadge.svelte';
  import TypeChip from '#lib/components/TypeChip.svelte';
  import { TYPE_LIST as ALL_TYPES } from '#lib/types';
  import { FORKS, isFilled, type RouteEvent, type RouteOption } from './types';
  import type { Run } from './run.svelte';
  import type { Advisor } from './advisor';
  let { run, f, map, canTake = false }: { run: Run; f: number; map: ReturnType<Advisor['adviseMap']>; canTake?: boolean } = $props();
  const adv = $derived(run.advisor!);
  const st = $derived(run.route[f]);
  const toBoss = $derived(f === FORKS - 1);
  const letters = ['A', 'B', 'C'];
  // alphabetical, so a type is quick to find at a glance
  const TYPE_LIST = [...ALL_TYPES].sort();
  const EVENTS: [RouteEvent | null, string, string][] = [[null, '—', 'Nothing'], ['berries', '🍓', 'Berries'], ['scientist', '🧪', 'Scientist'], ['backpacker', '🎒', 'Backpacker']];
  // two paths are the usual case, so two rows are always ready to fill in
  const rows = $derived<RouteOption[]>(st.options.length >= 2 ? st.options : [...st.options, ...Array(2 - st.options.length).fill({ mon: null, type: null, event: null })]);
  const filled = $derived(st.options.filter(isFilled).length);
  let species = $state<number | null>(null);
  function through(k: number) {
    if (!map) return null;
    const c = map.combos.find((x) => x.pick[f] === k);
    return c ? { score: c.score, survive: c.survive } : null;
  }
  const bestK = $derived(map && filled > 1 ? map.best.pick[f] ?? -1 : -1);
  const title = $derived(['Before fight 1', 'After fight 1', 'After fight 2', 'After fight 3'][f]);
  const leads = $derived(['leads to fight 1', 'leads to fight 2', 'leads to fight 3', 'leads to the final boss'][f]);
</script>

<div class="fk">
  <div class="dm-row" style="justify-content:space-between;flex-wrap:nowrap"><b>{title}</b><span class="dm-note">{leads}</span></div>
  {#each rows as o, k (k)}
    {@const t = k < st.options.length && isFilled(o) ? through(k) : null}
    <div class="op" class:taken={st.chosen === k} class:best={st.chosen == null && bestK === k}>
      <div class="dm-row" style="justify-content:space-between;flex-wrap:nowrap">
        <span class="dm-row" style="gap:6px"><b>{letters[k]}</b>
          {#if st.chosen === k}<span class="dm-pill good">Taken</span>{:else if st.chosen == null && bestK === k}<span class="dm-pill good">Best</span>{/if}
          {#if t && filled > 1 && st.chosen == null}<span class="dm-pill">{Math.round(t.score)}</span>{/if}
          {#if o.type && !toBoss}<TypeChip t={o.type} icon />{/if}
          {#if o.mon}{@const m = adv.mon(o.mon)}{#if m}<span class="dm-note">{m.name}</span>{/if}{/if}
        </span>
        {#if k < st.options.length && (isFilled(o) || st.options.length > 2)}<button type="button" class="dm-btn sm" aria-label={`Clear path ${letters[k]}`} onclick={() => run.removeOption(f, k)}>✕</button>{/if}
      </div>
      {#if !toBoss && !o.type && !o.mon}
        <div class="types" role="group" aria-label={`Path ${letters[k]} type`}>
          {#each TYPE_LIST as ty (ty)}<button type="button" class="tb" onclick={() => run.setOption(f, k, { type: ty as never })} aria-label={ty}><TypeChip t={ty} icon /></button>{/each}
        </div>
      {/if}
      <div class="dm-row ev" role="group" aria-label={`Path ${letters[k]} encounter`}>
        {#each EVENTS as [ev, icon, label]}
          <button type="button" class="dm-btn sm" class:on={k < st.options.length && (o.event ?? null) === ev && isFilled(o)} aria-label={label} title={label} onclick={() => run.setOption(f, k, { event: ev })}>{icon}{#if ev}<span class="lbl"> {label}</span>{/if}</button>
        {/each}
        {#if !toBoss}<button type="button" class="dm-btn sm" onclick={() => (species = species === k ? null : k)}>{o.mon ? 'Species ✓' : 'Species…'}</button>{/if}
      </div>
      {#if species === k && !toBoss}
        <div style="margin-top:6px">
          {#if o.mon && adv.mon(o.mon)}<MonBadge mon={adv.mon(o.mon)!} size={34} />{/if}
          <MonPicker advisor={adv} value={o.mon ?? null} onpick={(id) => { run.setOption(f, k, { mon: id, type: id ? (adv.mon(id)?.types[0] ?? o.type) : o.type }); species = null; }} placeholder="Species, if you can tell…" />
        </div>
      {/if}
      {#if canTake && k < st.options.length && isFilled(o) && st.chosen == null}
        <button type="button" class="dm-btn take {bestK === k ? 'pri' : ''}" onclick={() => run.take(f, k)}>Take {letters[k]}</button>
      {:else if canTake && st.chosen === k}
        <button type="button" class="dm-btn sm" style="margin-top:6px" onclick={() => run.untake(f)}>Undo choice</button>
      {/if}
    </div>
  {/each}
  {#if st.options.length < 3}
    <button type="button" class="dm-btn sm" style="margin-top:6px" onclick={() => { while (st.options.length < 2) run.addOption(f); run.addOption(f); }}>+ Third path</button>
  {/if}
</div>

<style>
  .fk { border-top: 1px solid var(--line); padding-top: 10px; margin-top: 12px; }
  .fk:first-of-type { border-top: 0; margin-top: 4px; padding-top: 0; }
  .op { padding: 8px 10px; border: 1px solid var(--line); border-radius: 10px; margin: 8px 0 0; background: #121a2c; }
  .op.best { border-color: #2f7d4f; }
  .op.taken { border-color: var(--acc); }
  .types { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin-top: 6px; }
  .tb { all: unset; cursor: pointer; border-radius: 99px; display: flex; }
  .tb :global(.tchip) { flex: 1; padding-top: 5px; padding-bottom: 5px; }
  .tb:active { outline: 2px solid var(--acc); }
  .ev { margin-top: 6px; gap: 4px; }
  .take { width: 100%; margin-top: 8px; padding: 10px; }
  @media (max-width: 420px) { .lbl { display: none; } }
</style>
