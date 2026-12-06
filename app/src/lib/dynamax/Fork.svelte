<script lang="ts">
  import MonPicker from './MonPicker.svelte';
  import { TYPE_LIST, cap } from '#lib/types';
  import { isFilled, type RouteEvent } from './types';
  import type { Run } from './run.svelte';
  import type { Advisor } from './advisor';
  let { run, f, map, canTake = false }: { run: Run; f: number; map: ReturnType<Advisor['adviseMap']>; canTake?: boolean } = $props();
  const adv = $derived(run.advisor!);
  const st = $derived(run.route[f]);
  const toBoss = $derived(f === 2);
  const letters = ['A', 'B', 'C'];
  const EVENTS: [RouteEvent | null, string][] = [[null, 'Nothing'], ['berries', '🍓 Berries'], ['scientist', '🧪 Scientist'], ['backpacker', '🎒 Backpacker']];
  const stepIx = $derived(map ? (run.fightDone || run.battle >= 4 ? 0 : 1) + (f - map.from) : -1);
  const filled = $derived(st.options.filter(isFilled).length);
  /** the best route that goes through option k, with the fight that follows it */
  function through(k: number) {
    if (!map) return null;
    const c = map.combos.find((x) => x.pick[f] === k);
    return c ? { score: c.score, step: c.steps[stepIx] } : null;
  }
  const bestK = $derived(map ? map.best.pick[f] ?? -1 : -1);
  const note = (k: number) => {
    const t = through(k)?.step;
    if (!t) return '';
    const ev = st.options[k].event;
    const pre = ev === 'berries' ? 'Berries heal the team 50%. ' : ev === 'scientist' ? 'A trade should help against the boss. ' : ev === 'backpacker' ? 'A held item gives a small lift. ' : '';
    return `${pre}Your team rates ${Math.round(t.strength)} out of 100 for ${t.foe}.`;
  };
  const title = $derived(['After fight 1', 'After fight 2', 'After fight 3'][f]);
  const leads = $derived(['leads to fight 2', 'leads to fight 3', 'leads to the final boss'][f]);
</script>

<div class="fk">
  <div class="dm-row" style="justify-content:space-between;flex-wrap:nowrap"><b>{title}</b><span class="dm-note">{leads}</span></div>
  {#each st.options as o, k (k)}
    {@const t = through(k)}
    <div class="op" class:taken={st.chosen === k} class:best={filled > 1 && st.chosen == null && bestK === k}>
      <div class="dm-row" style="justify-content:space-between;flex-wrap:nowrap">
        <span class="dm-row" style="gap:6px"><b>Path {letters[k]}</b>
          {#if st.chosen === k}<span class="dm-pill good">Taken</span>{:else if filled > 1 && st.chosen == null && bestK === k}<span class="dm-pill good">Best</span>{/if}
          {#if t && filled > 1 && st.chosen == null}<span class="dm-pill">{Math.round(t.score)}</span>{/if}
        </span>
        <button type="button" class="dm-btn sm" aria-label={`Remove path ${letters[k]}`} onclick={() => run.removeOption(f, k)}>✕</button>
      </div>
      {#if !toBoss}
        <div class="dm-row" style="margin-top:6px">
          <select aria-label={`Path ${letters[k]} type`} value={o.type ?? ''} disabled={!!o.mon} onchange={(e) => run.setOption(f, k, { type: ((e.currentTarget as HTMLSelectElement).value || null) as never })}>
            <option value="">Type not shown</option>
            {#each TYPE_LIST as ty}<option value={ty}>{cap(ty)}</option>{/each}
          </select>
        </div>
        <div style="margin-top:6px"><MonPicker advisor={adv} value={o.mon ?? null} onpick={(id) => run.setOption(f, k, { mon: id, type: id ? null : o.type })} placeholder="Species, if shown…" /></div>
      {/if}
      <div class="dm-row" style="margin-top:6px;gap:4px">
        {#each EVENTS as [ev, label]}
          <button type="button" class="dm-btn sm" class:on={(o.event ?? null) === ev} aria-pressed={(o.event ?? null) === ev} onclick={() => run.setOption(f, k, { event: ev })}>{label}</button>
        {/each}
      </div>
      {#if filled > 1 && note(k)}<div class="dm-note" style="margin-top:6px">{note(k)}</div>{/if}
      {#if canTake && isFilled(o) && st.chosen == null}
        <button type="button" class="dm-btn sm {bestK === k && filled > 1 ? 'pri' : ''}" style="margin-top:8px" onclick={() => run.take(f, k)}>Take path {letters[k]}</button>
      {:else if canTake && st.chosen === k}
        <button type="button" class="dm-btn sm" style="margin-top:8px" onclick={() => run.untake(f)}>Undo</button>
      {/if}
    </div>
  {/each}
  {#if st.options.length < 3}
    <button type="button" class="dm-btn sm" style="margin-top:8px" onclick={() => run.addOption(f)}>+ Add a path{st.options.length ? '' : ' (up to 3)'}</button>
  {/if}
</div>

<style>
  .fk { border-top: 1px solid var(--line); padding-top: 10px; margin-top: 12px; }
  .fk:first-of-type { border-top: 0; margin-top: 4px; padding-top: 0; }
  .op { padding: 10px; border: 1px solid var(--line); border-radius: 10px; margin: 8px 0 0; background: #121a2c; }
  .op.best { border-color: #2f7d4f; }
  .op.taken { border-color: var(--acc); }
  select { font-size: 16px; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--line); background: #10192e; color: var(--txt); max-width: 100%; }
</style>
