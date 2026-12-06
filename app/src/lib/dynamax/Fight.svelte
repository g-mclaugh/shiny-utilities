<script lang="ts">
  import MonPicker from './MonPicker.svelte';
  import MonBadge from './MonBadge.svelte';
  import HpChips from './HpChips.svelte';
  import TypeChip from '#lib/components/TypeChip.svelte';
  import { withItem } from './items';
  import type { Run } from './run.svelte';
  let { run }: { run: Run } = $props();
  const adv = $derived(run.advisor!);
  const base = $derived(adv.mon(run.me.mon));
  const me = $derived(base ? withItem(base, run.me.item) : undefined);
  const foe = $derived(adv.mon(run.foe));
  const final = $derived(run.battle >= 4);
  $effect(() => { if (final && run.target && run.foe !== run.target) run.foe = run.target; });
  const advice = $derived(me && foe ? adv.adviseBattle({
    me, hp: run.me.hp, foe, turn: run.turn, dyn: run.dyn, dynTurn: run.dynTurn,
    allies: run.allies, humans: run.humans, lowestAllyHp: run.lowestAlly
  }) : null);
  const call = $derived(advice?.dyn.call);
  const pct = (n: number) => (n >= 1 ? 'knocks you out' : `${Math.round(n * 100)}% of your HP`);
</script>

<section class="dm-card">
  <h3>2 · {final ? 'Final boss' : `Fight ${run.battle} of 3`}</h3>
  {#if !final}
    <p class="dm-sub">Pick the Pokémon you are facing once the fight starts.</p>
    <MonPicker advisor={adv} value={run.foe} onpick={(id) => (run.foe = id)} placeholder="Opponent…" />
  {:else if foe}
    <MonBadge mon={foe} size={52} sub="The final boss you chose at the start" />
  {/if}

  {#if !me}
    <p class="dm-note" style="margin-top:10px">Set your Pokémon in “Your team” (or take one in step 1) to get advice.</p>
  {:else}
    <div class="you">
      <div class="dm-note" style="margin-bottom:4px">Your Pokémon</div>
      <MonBadge mon={me} sub={run.me.item ? `Holding ${run.me.item}` : ''} />
      <div style="margin-top:8px"><HpChips value={run.me.hp} onchange={(h) => run.setHp(0, h)} /></div>
    </div>

    <div class="dm-row ctl">
      <span><b>Turn {run.turn}</b> of 10</span>
      <button type="button" class="dm-btn sm" onclick={() => (run.turn = Math.max(1, run.turn - 1))} aria-label="Previous turn">−</button>
      <button type="button" class="dm-btn sm pri" onclick={() => run.nextTurn()}>Next turn</button>
      {#if run.members.length > 1 && run.dyn !== 'active'}
        <span class="dm-row" style="gap:4px;margin-left:auto" role="group" aria-label="Who can Dynamax this fight">
          <span class="dm-note">Dynamax:</span>
          <button type="button" class="dm-btn sm" class:on={run.dyn === 'available'} aria-pressed={run.dyn === 'available'} onclick={() => (run.dyn = 'available')}>Me</button>
          <button type="button" class="dm-btn sm" class:on={run.dyn === 'unavailable'} aria-pressed={run.dyn === 'unavailable'} onclick={() => (run.dyn = 'unavailable')}>Someone else</button>
        </span>
      {/if}
    </div>
  {/if}
</section>

{#if advice && me && foe}
  <section class="dm-card" aria-live="polite">
    <div class="dm-banner go"><b class="big">{advice.headline}</b><span class="dm-note">vs {foe.name} · turn {run.turn}</span></div>
    {#each advice.notes as n}<div class="dm-banner no">{n}</div>{/each}
    {#if advice.turnWarning}<div class="dm-banner no">{advice.turnWarning}</div>{/if}

    <div class="dm-banner" class:go={call === 'now' || call === 'first'} class:no={call === 'na'}>
      <b>Dynamax:</b> {advice.dyn.text}
      {#if run.dyn === 'available' && (call === 'now' || call === 'first')}
        <div style="margin-top:8px"><button type="button" class="dm-btn sm" onclick={() => run.startDynamax()}>I Dynamaxed</button></div>
      {/if}
    </div>

    <h3 style="margin-top:14px">{run.dyn === 'active' ? 'Your Max Moves' : 'Your moves'}</h3>
    {#each advice.rows as r (r.move)}
      <div class="mv" class:pick={r.pick}>
        <div class="dm-row" style="justify-content:space-between;flex-wrap:nowrap">
          <span class="dm-row" style="gap:6px;min-width:0"><TypeChip t={r.type} /><b>{run.dyn === 'active' && r.maxName ? r.maxName : r.move}</b>{#if run.dyn === 'active' && r.maxName}<span class="dm-note">({r.move})</span>{/if}</span>
          {#if r.pick}<span class="dm-pill good">Best</span>{/if}
        </div>
        <div class="dm-bar" style="margin:6px 0 4px"><i style="width:{Math.round(r.score * 100)}%"></i></div>
        <div class="dm-note">
          {#if r.support}{r.label}: {r.support}{:else}{r.tags.join(' · ')}{/if}
          {#if run.dyn !== 'active' && r.maxName && !r.support} <span> · Dynamax: {r.maxName}, {r.maxText}</span>{/if}
        </div>
      </div>
    {/each}

    <h3 style="margin-top:14px">What {foe.name} can do to you</h3>
    {#each advice.threats as t (t.move)}
      <div class="dm-row th">
        <TypeChip t={t.type} /><b>{t.move}</b>
        <span class="dm-pill" class:bad={t.ofCurrent >= 1} class:warn={t.ofCurrent >= 0.6 && t.ofCurrent < 1}>{t.immune ? 'blocked' : pct(t.ofCurrent)}</span>
        {#if t.spread}<span class="dm-pill warn">hits the whole team</span>{/if}
        {#if t.mult >= 2}<span class="dm-note">super effective</span>{/if}
      </div>
    {/each}
    <p class="dm-note">Opponents are Dynamaxed, so their attacks land as Max Moves. Percentages are of your current HP.</p>

    {#if advice.support.length}
      <h3 style="margin-top:14px">Support worth using</h3>
      {#each advice.support as s (s.move)}<div class="th"><b>{s.move}</b> <span class="dm-note">· {s.why}</span></div>{/each}
    {/if}

    <div style="margin-top:14px"><button type="button" class="dm-btn pri" onclick={() => run.defeated()}>{final ? 'Boss defeated' : 'Foe defeated'} →</button></div>
  </section>
{/if}

<style>
  .you { margin-top: 12px; }
  .ctl { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--line); }
  .mv { padding: 8px 10px; border: 1px solid var(--line); border-radius: 10px; margin: 6px 0; background: #121a2c; }
  .mv.pick { border-color: #2f7d4f; background: #12301f; }
  .th { margin: 5px 0; }
</style>
