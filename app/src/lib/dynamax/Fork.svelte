<script lang="ts">
  import MonPicker from './MonPicker.svelte';
  import MonBadge from './MonBadge.svelte';
  import QuickFoe from './QuickFoe.svelte';
  import Sprite from '#lib/components/Sprite.svelte';
  import { TYPE_LIST as ALL_TYPES, TCOL } from '#lib/types';
  import { asset } from '#lib/config';
  import { displayName } from './calc';
  import { FORKS, ROW_SIZES, isFilled, spriteFile, type RouteEvent } from './types';
  import type { Run } from './run.svelte';
  import type { Advisor } from './advisor';
  let { run, f, map, canTake = false, showPre = true }: { run: Run; f: number; map: ReturnType<Advisor['adviseMap']>; canTake?: boolean; showPre?: boolean } = $props();
  const adv = $derived(run.advisor!);
  const st = $derived(run.route[f]);
  const toBoss = $derived(f === FORKS - 1);
  const letters = ['A', 'B', 'C', 'D'];
  // alphabetical, so a type is quick to find at a glance
  const TYPE_LIST = [...ALL_TYPES].sort();
  const EVENTS: [RouteEvent | null, string, string][] = [[null, '—', 'Nothing'], ['berries', '🍓', 'Berries'], ['scientist', '🧪', 'Scientist'], ['backpacker', '🎒', 'Backpacker']];
  const EV_ICON = { berries: '🍓', scientist: '🧪', backpacker: '🎒' } as const;
  /** the lair is 2 - 4 - 4 - 1: this many paths in this row */
  const SLOTS = $derived(Array.from({ length: ROW_SIZES[f] }, (_, i) => i));
  const next = $derived(f < FORKS - 2 ? ROW_SIZES[f + 1] : 0);
  const filled = $derived(st.options.filter(isFilled).length);
  /** the path whose editor is open */
  let sel = $state<number | null>(null);
  const opt = (k: number) => st.options[k] ?? { mon: null, type: null, event: null };
  function through(k: number) {
    if (!map) return null;
    const c = map.combos.find((x) => x.pick[f] === k);
    return c ? { score: c.score, survive: c.survive } : null;
  }
  const bestK = $derived(map && filled > 1 ? map.best.pick[f] ?? -1 : -1);
  const title = $derived(['Before fight 1', 'After fight 1', 'After fight 2', 'After fight 3'][f]);
  const leads = $derived(['leads to fight 1', 'leads to fight 2', 'leads to fight 3', 'leads to the final boss'][f]);
  const preLabel = $derived(f === 0 ? 'Before the path' : `Right after fight ${f}`);
  function pickSpecies(k: number, id: string | null) {
    const o = opt(k);
    const m = adv.mon(id);
    run.setOption(f, k, { mon: id, type: id ? (o.type ?? m?.types[0] ?? null) : o.type });
  }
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
    {#each SLOTS as k (k)}
      {@const o = opt(k)}
      {@const m = adv.mon(o.mon)}
      {@const has = isFilled(o)}
      {@const t = has ? through(k) : null}
      <button type="button" class="tile" class:sel={sel === k} class:taken={st.chosen === k} class:best={st.chosen == null && bestK === k} class:empty={!has} class:ghost={!run.reachable(f, k)}
        style={o.type ? `--tc:${TCOL[o.type]}` : ''} aria-pressed={sel === k} aria-label={`Path ${letters[k]}${o.type ? ', ' + o.type : ''}${m ? ', ' + displayName(m) : ''}`} onclick={() => (sel = sel === k ? null : k)}>
        <span class="top"><b class="ltr">{letters[k]}</b>
          {#if st.chosen === k}<i class="tag taken">TAKEN</i>{:else if st.chosen == null && bestK === k}<i class="tag best">BEST</i>{:else if t && filled > 1 && st.chosen == null}<i class="tag">{Math.round(t.score)}</i>{/if}
        </span>
        <span class="body">
          {#if m}<Sprite file={spriteFile(m)} size={46} shiny={false} /><span class="nm">{m.name}</span>
          {:else if o.type && !toBoss}<img src={asset(`types/${o.type.toLowerCase()}.png`)} alt="" width="34" height="34" /><span class="nm">{o.type}</span>
          {:else if toBoss && o.event}<span class="big">{EV_ICON[o.event]}</span>
          {:else}<span class="big q">{has ? '' : '+'}</span><span class="nm dim">{toBoss ? 'encounter?' : 'type?'}</span>{/if}
        </span>
        <span class="ev">{o.event ? EV_ICON[o.event] : ''}</span>
      </button>
    {/each}
  </div>

  {#if sel !== null}
    {@const k = sel}
    {@const o = opt(k)}
    <div class="editor">
      <div class="dm-row" style="justify-content:space-between;flex-wrap:nowrap"><b>Path {letters[k]}</b><button type="button" class="dm-btn sm" onclick={() => (sel = null)}>Done</button></div>
      {#if !toBoss}
        <div class="dm-note lab">Type</div>
        <div class="types" role="group" aria-label={`Path ${letters[k]} type`}>
          {#each TYPE_LIST as ty (ty)}
            <button type="button" class="tb" class:on={o.type === ty} aria-pressed={o.type === ty} style={`--tc:${TCOL[ty]}`} aria-label={ty} onclick={() => run.setOption(f, k, { type: o.type === ty ? null : (ty as never) })}><img src={asset(`types/${ty.toLowerCase()}.png`)} alt="" width="18" height="18" /><span>{ty.slice(0, 3)}</span></button>
          {/each}
        </div>
      {/if}
      {#if next}
        <div class="dm-note lab">Leads to <span>(1 to 3 paths of the next row)</span></div>
        <div class="dm-row" style="gap:4px" role="group" aria-label={`Path ${letters[k]} leads to`}>
          {#each Array(next) as _, j}
            {@const t = run.route[f + 1]?.options[j]}
            <button type="button" class="dm-btn sm" class:on={(o.links ?? []).includes(j)} aria-pressed={(o.links ?? []).includes(j)} onclick={() => run.toggleLink(f, k, j)}>{letters[j]}{t?.type ? ' ' : ''}{#if t?.type}<img class="li" src={asset(`types/${t.type.toLowerCase()}.png`)} alt={t.type} width="14" height="14" />{/if}</button>
          {/each}
        </div>
      {/if}
      <div class="dm-note lab">Encounter on this path</div>
      <div class="dm-row" style="gap:4px" role="group" aria-label={`Path ${letters[k]} encounter`}>
        {#each EVENTS as [ev, icon, label]}
          <button type="button" class="dm-btn sm" class:on={(o.event ?? null) === ev && (ev !== null || isFilled(o))} aria-label={label} onclick={() => run.setOption(f, k, { event: ev })}>{icon}{#if ev} {label}{/if}</button>
        {/each}
      </div>
      {#if !toBoss}
        <div class="dm-note lab">Species <span>(once you can tell)</span></div>
        {#if o.mon && adv.mon(o.mon)}
          <div class="dm-row" style="justify-content:space-between;flex-wrap:nowrap"><MonBadge mon={adv.mon(o.mon)!} size={36} /><button type="button" class="dm-btn sm" onclick={() => pickSpecies(k, null)}>Change</button></div>
        {:else if o.type}
          <QuickFoe advisor={adv} type={o.type} onpick={(id) => pickSpecies(k, id)} />
        {:else}
          <MonPicker advisor={adv} value={null} onpick={(id) => id && pickSpecies(k, id)} placeholder="Species, if you can tell…" />
        {/if}
      {/if}
      <div class="dm-row acts">
        {#if canTake && isFilled(o) && st.chosen == null && run.reachable(f, k)}
          <button type="button" class="dm-btn take {bestK === k ? 'pri' : ''}" onclick={() => { run.take(f, k); sel = null; }}>Take {letters[k]}</button>
        {:else if canTake && st.chosen === k}
          <button type="button" class="dm-btn" onclick={() => run.untake(f)}>Undo choice</button>
        {/if}
        {#if isFilled(o)}<button type="button" class="dm-btn sm" onclick={() => run.clearOption(f, k)}>Clear {letters[k]}</button>{/if}
      </div>
    </div>
  {:else if canTake && st.chosen == null && filled > 0}
    <div class="dm-row acts">
      {#each SLOTS as k (k)}{#if isFilled(opt(k)) && run.reachable(f, k)}<button type="button" class="dm-btn take {bestK === k ? 'pri' : ''}" onclick={() => run.take(f, k)}>Take {letters[k]}</button>{/if}{/each}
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
  .tile { all: unset; cursor: pointer; box-sizing: border-box; position: relative; display: flex; flex-direction: column; gap: 2px; min-height: 96px; padding: 5px 4px 8px; border-radius: 12px; border: 2px solid var(--line); background: linear-gradient(160deg, color-mix(in srgb, var(--tc, #26324f) 38%, #0f1626) 0%, #0f1626 78%); }
  .tile.empty { background: #121a2c; border-style: dashed; }
  .tile.ghost { opacity: 0.4; }
  .li { vertical-align: middle; max-width: none; }
  .tile.best { border-color: #2f7d4f; }
  .tile.taken { border-color: var(--acc); }
  .tile.sel { box-shadow: 0 0 0 2px #fff inset; }
  .top { display: flex; justify-content: space-between; align-items: center; min-height: 18px; }
  .ltr { font-size: 12px; width: 18px; height: 18px; border-radius: 50%; background: #0b1020aa; display: inline-flex; align-items: center; justify-content: center; }
  .tag { font-style: normal; font-size: 10px; font-weight: 800; padding: 1px 5px; border-radius: 6px; background: #26324f; color: var(--txt); }
  .tag.best { background: #14532d; color: #bbf7d0; }
  .tag.taken { background: var(--acc); color: #0b1020; }
  .body { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-width: 0; }
  .body img { max-width: none; }
  .nm { font-size: 12px; font-weight: 700; text-align: center; line-height: 1.1; max-width: 100%; overflow-wrap: anywhere; }
  .nm.dim { color: var(--mut); font-weight: 600; }
  .big { font-size: 28px; line-height: 1; }
  .big.q { color: var(--mut); }
  .ev { position: absolute; right: 5px; bottom: 4px; font-size: 16px; line-height: 1; }
  .editor { margin-top: 8px; padding: 10px; border: 1px solid var(--line); border-radius: 12px; background: #121a2c; }
  .lab { margin: 8px 0 4px; font-weight: 700; }
  .lab span { font-weight: 400; }
  .types { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 4px; }
  .tb { all: unset; cursor: pointer; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 4px 0 3px; border-radius: 9px; background: color-mix(in srgb, var(--tc) 55%, #0f1626); font-size: 10px; font-weight: 700; color: #fff; }
  .tb img { max-width: none; }
  .tb.on { outline: 2px solid #fff; }
  .acts { margin-top: 10px; gap: 6px; }
  .take { flex: 1; padding: 10px; }
</style>
