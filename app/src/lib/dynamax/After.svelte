<script lang="ts">
  import MonPicker from './MonPicker.svelte';
  import MonBadge from './MonBadge.svelte';
  import NextBox from './NextBox.svelte';
  import TypeChip from '#lib/components/TypeChip.svelte';
  import { TYPE_LIST, cap } from '#lib/types';
  import { HP_FRAC } from './types';
  import { displayName } from './calc';
  import type { Run } from './run.svelte';
  let { run }: { run: Run } = $props();
  const adv = $derived(run.advisor!);
  const plan = $derived(run.plan());
  const foe = $derived(adv.mon(run.lastFoe));
  const claim = $derived(plan && foe ? adv.adviseSwap(foe.id, run.members, plan, 'claim') : null);
  const sci = $derived(plan && run.scientist ? adv.adviseSwap(run.scientist, run.members, plan, 'scientist') : null);
  const me = $derived(adv.mon(run.me.mon));
  const paths = $derived(me && run.paths.length ? adv.rankPaths(me, HP_FRAC[run.me.hp] || 0.1, run.paths, run.ctx) : []);
  const name = (i: number) => (i === 0 ? 'You' : run.members[i].kind === 'human' ? `Player ${i + 1}` : `CPU ${i + 1}`);
  const idx = (id: string) => run.members.findIndex((m) => m.id === id);
  const nextLabel = $derived(run.battle >= 3 ? 'The final boss is next' : 'The next regular Pokémon');
  function togglePath(t: string) { run.paths = run.paths.includes(t) ? run.paths.filter((x) => x !== t) : [...run.paths, t].slice(0, 4); }
</script>

<section class="dm-card">
  <h3>3 · After the fight</h3>
  <p class="dm-sub">Heal up, decide whether anyone should take what you just beat, deal with a scientist if you meet one, and choose your next path.</p>
  <button type="button" class="dm-btn" onclick={() => run.berry()}>🍓 We found berries (+50% HP)</button>
</section>

{#if foe && claim}
  <section class="dm-card" aria-live="polite">
    <h3>Should someone take {displayName(foe)}?</h3>
    <MonBadge mon={foe} />
    {#if claim.verdict === 'none'}
      <div class="dm-banner no">Nobody on the team is a person with a Pokémon set, so there is nobody to advise.</div>
    {:else if claim.verdict === 'take'}
      <div class="dm-banner go"><b class="big">Yes: {name(idx(claim.top!.member.id))} should take it</b>It beats their {displayName(claim.top!.cur)} by about {Math.round(claim.top!.gain)} points. {claim.top!.why.join(', ')}.</div>
    {:else if claim.verdict === 'maybe'}
      <div class="dm-banner no"><b class="big">Only a small upgrade</b>{name(idx(claim.top!.member.id))} would gain about {Math.round(claim.top!.gain)} points. Take it if you like, or keep what you have.</div>
    {:else}
      <div class="dm-banner no"><b class="big">No, keep what you have</b>Nobody’s current Pokémon is clearly worse for what is coming.</div>
    {/if}
    {#each claim.rows as r (r.member.id)}
      {@const i = idx(r.member.id)}
      <div class="rw">
        <div class="dm-row" style="justify-content:space-between;flex-wrap:nowrap">
          <span><b>{name(i)}</b> <span class="dm-note">{displayName(r.cur)}{r.member.kind === 'cpu' ? ' · CPU decides on its own' : ''}</span></span>
          <span class="dm-pill" class:good={r.gain >= 8 && r.member.kind !== 'cpu'} class:bad={r.gain < 0}>{r.gain >= 0 ? '+' : ''}{Math.round(r.gain)}</span>
        </div>
        {#if r.why.length}<div class="dm-note">{r.why.join(', ')}</div>{/if}
        {#if r.member.kind !== 'cpu'}<button type="button" class="dm-btn sm" style="margin-top:6px" onclick={() => run.swapIn(i, foe.id)}>{i === 0 ? 'I take it' : `${name(i)} takes it`}</button>{/if}
      </div>
    {/each}
    <p class="dm-note">Only one person can claim it. The caught Pokémon arrives with full HP, which counts for a lot when yours is hurt.</p>
  </section>
{/if}

<section class="dm-card" aria-live="polite">
  <h3>Met a scientist?</h3>
  <p class="dm-sub">Enter the Pokémon offered in the trade. The scientist usually offers something good against the final boss.</p>
  <MonPicker advisor={adv} value={run.scientist} onpick={(id) => (run.scientist = id)} placeholder="Offered Pokémon…" />
  {#if sci}
    {#if sci.verdict === 'take' || sci.verdict === 'maybe'}
      <div class="dm-banner go"><b class="big">Swap: {sci.eligible.filter((r) => r.gain >= 6).map((r) => name(idx(r.member.id))).join(', ') || name(idx(sci.top!.member.id))}</b>{sci.verdict === 'take' ? 'The trade is a real upgrade for those who swap.' : 'A small upgrade.'}</div>
    {:else}
      <div class="dm-banner no"><b class="big">Decline the trade</b>Everyone is better off keeping their Pokémon.</div>
    {/if}
    {#each sci.rows as r (r.member.id)}
      {@const i = idx(r.member.id)}
      <div class="rw">
        <div class="dm-row" style="justify-content:space-between;flex-wrap:nowrap">
          <span><b>{name(i)}</b> <span class="dm-note">{displayName(r.cur)}</span></span>
          <span class="dm-pill" class:good={r.gain >= 6} class:bad={r.gain < 0}>{r.gain >= 6 ? 'Swap' : 'Keep'} ({r.gain >= 0 ? '+' : ''}{Math.round(r.gain)})</span>
        </div>
        {#if r.why.length}<div class="dm-note">{r.why.join(', ')}</div>{/if}
        {#if r.member.kind !== 'cpu'}<button type="button" class="dm-btn sm" style="margin-top:6px" onclick={() => run.swapIn(i, run.scientist!)}>{i === 0 ? 'I swapped' : `${name(i)} swapped`}</button>{/if}
      </div>
    {/each}
  {/if}
</section>

<section class="dm-card">
  <h3>Choose the next path</h3>
  <p class="dm-sub">Tap the types of the paths on offer. The best one for your Pokémon comes first.</p>
  <div class="dm-row">
    {#each TYPE_LIST as t}
      <button type="button" class="tb" class:on={run.paths.includes(t)} aria-pressed={run.paths.includes(t)} title={cap(t)} onclick={() => togglePath(t)}><TypeChip {t} /></button>
    {/each}
  </div>
  {#each paths as p, i (p.type)}
    <div class="rw"><div class="dm-row" style="justify-content:space-between"><span class="dm-row" style="gap:6px"><TypeChip t={p.type} />{#if i === 0}<span class="dm-pill good">Best path</span>{/if}</span><span class="dm-note">matchup {Math.round(p.score)}</span></div></div>
  {/each}
  <div style="margin-top:12px"><NextBox advisor={adv} next={run.next} onchange={(n) => (run.next = n)} label={nextLabel} /></div>
  <div style="margin-top:14px"><button type="button" class="dm-btn pri" onclick={() => run.nextBattle()}>{run.battle >= 3 ? 'On to the final boss →' : 'Start the next fight →'}</button></div>
</section>

<style>
  .rw { padding: 8px 10px; border: 1px solid var(--line); border-radius: 10px; margin: 6px 0; background: #121a2c; }
  .tb { all: unset; cursor: pointer; border-radius: 8px; padding: 2px; opacity: 0.55; }
  .tb.on { opacity: 1; outline: 2px solid var(--acc); }
</style>
