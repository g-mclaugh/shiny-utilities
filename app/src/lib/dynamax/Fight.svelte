<script lang="ts">
  import MonPicker from './MonPicker.svelte';
  import MonBadge from './MonBadge.svelte';
  import HpDots from './HpDots.svelte';
  import QuickFoe from './QuickFoe.svelte';
  import TypeChip from '#lib/components/TypeChip.svelte';
  import { withItem } from './items';
  import { displayName } from './calc';
  import type { Run } from './run.svelte';
  let { run }: { run: Run } = $props();
  const adv = $derived(run.advisor!);
  const base = $derived(adv.mon(run.me.mon));
  const me = $derived(base ? (run.abilitiesOff ? { ...withItem(base, run.me.item), ability: base.ability === 'Imposter' ? 'Imposter' : '' } : withItem(base, run.me.item)) : undefined);
  const foe = $derived(adv.mon(run.foe));
  const final = $derived(run.battle >= 4);
  $effect(() => { if (final && run.target && run.foe !== run.target) run.foe = run.target; });
  const advice = $derived(me && foe ? adv.adviseBattle({
    me, hp: run.me.hp, foe, turn: run.turn, dyn: run.dyn, dynTurn: run.dynTurn,
    allies: run.allies, humans: run.humans, lowestAllyHp: run.lowestAlly,
    pp: run.me.pp, hearts: run.hearts, stages: run.stages, foeStages: run.foeStages,
    dmaxIn: run.dmaxIn, holder: run.name(run.dmx.holder), boss: final ? null : run.boss
  }) : null);
  const call = $derived(advice?.dyn.call);
  // Dynamax this turn? Pre-set to the advice, one tap to flip.
  let dmaxOverride = $state<boolean | null>(null);
  $effect(() => { run.turn; run.battle; dmaxOverride = null; });
  const dmaxOn = $derived(run.dyn === 'available' && (dmaxOverride ?? call === 'now'));
  const asMax = $derived(run.dyn === 'active' || dmaxOn);
  const plan = $derived(run.plan());
  const claim = $derived(plan && foe && !final ? adv.adviseSwap(foe.id, run.members, { ...plan, legendNext: run.battle >= 3, next: {} }, 'claim') : null);
  const pct = (n: number) => (n >= 1 ? 'KO' : `${Math.round(n * 100)}%`);
  const stageText = $derived(Object.entries(run.stages).filter(([, v]) => v).map(([k, v]) => `${k} ${v! > 0 ? '+' : ''}${v}`).join(' · '));
  const foeStageText = $derived(Object.entries(run.foeStages).filter(([, v]) => v).map(([k, v]) => `${k} ${v! > 0 ? '+' : ''}${v}`).join(' · '));
  // about to Dynamax: rank the moves as the Max Moves they will become
  const asMaxAdvice = $derived(advice && me && foe && dmaxOn ? adv.adviseBattle({
    me, hp: run.me.hp, foe, turn: run.turn, dyn: 'active', dynTurn: 1, allies: run.allies, humans: run.humans, lowestAllyHp: run.lowestAlly,
    pp: run.me.pp, hearts: run.hearts, stages: run.stages, foeStages: run.foeStages, boss: final ? null : run.boss
  }) : null);
  const rows = $derived(asMaxAdvice?.rows ?? advice?.rows ?? []);
  const pick = $derived(rows.find((r) => r.pick));
  // when you are about to Dynamax, name the Max Move you'll pick, not the move it comes from
  const headline = $derived(!advice ? '' : dmaxOn && pick ? `Dynamax → ${pick.cat === 'status' ? 'Max Guard' : pick.maxName ?? pick.move}` : advice.headline.replace(/^Use /, ''));
  function used(k: number) { run.useMove(k, dmaxOn); }
  function short(tags: string[]) {
    const t = tags.find((x) => x.startsWith('save PP')) ?? tags.find((x) => x.startsWith('super') || x.startsWith('resisted') || x.startsWith('immune') || x === 'no effect' || x === 'no PP left') ?? tags.find((x) => x.startsWith('you get Dynamax'));
    return t ?? '';
  }
</script>

<section class="dm-card fight">
  {#if !final && !foe}
    <h3>Fight {run.battle}: who is it?</h3>
    <QuickFoe advisor={adv} type={run.next.type ?? null} onpick={(id) => run.setFoe(id)} />
  {:else if foe}
    <div class="dm-row" style="justify-content:space-between;flex-wrap:nowrap">
      <MonBadge mon={foe} size={40} sub={final ? 'Final boss' : foeStageText ? `Foe: ${foeStageText}` : ''} />
      {#if !final}<button type="button" class="dm-btn sm" onclick={() => run.setFoe(null)}>Change</button>{/if}
    </div>
  {/if}

  {#if !me}
    <p class="dm-note" style="margin-top:10px">Set your Pokémon in “Your team” (or take one in step 1) to get advice.</p>
  {:else if advice && foe}
    {@const dm = run.dyn === 'available'}
    <div class="head" class:max={asMax} aria-live="polite">
      <b>{headline}</b>
      {#if advice.notes.length || advice.turnWarning}<div class="dm-note warnline">{[...advice.notes, advice.turnWarning].filter(Boolean).join(' ')}</div>{/if}
      {#if call === 'soon' || call === 'first'}<div class="dm-note warnline">{advice.dyn.text}</div>{/if}
    </div>

    {#if dm}
      <button type="button" class="dmx" class:on={dmaxOn} aria-pressed={dmaxOn} onclick={() => (dmaxOverride = !dmaxOn)}>
        {dmaxOn ? '✓ Dynamaxing this turn' : 'Not Dynamaxing this turn'} <span class="dm-note">(tap to change)</span>
      </button>
    {/if}

    <div class="moves" role="group" aria-label="Tap the move you used">
      {#each rows as r, k (r.move)}
        <button type="button" class="mv" class:pick={r.pick} class:out={r.out} onclick={() => used(k)}>
          <span class="top"><TypeChip t={r.type} />{#if r.pick}<span class="best">BEST</span>{/if}</span>
          <span class="nm">{asMax ? (r.cat === 'status' ? 'Max Guard' : r.maxName ?? r.move) : r.move}</span>
          <span class="sub"><span class:low={r.pp <= 2}>{r.pp}/{r.ppMax} PP</span>{#if short(r.tags)} · {short(r.tags)}{/if}</span>
        </button>
      {/each}
    </div>
    <p class="dm-note" style="margin:4px 0 0">Tap the move you used: it spends PP, moves the turn and the Dynamax meter on. Undo is at the top.</p>

    <div class="hpbox">
      <div class="hrow"><span class="who">You</span><HpDots value={run.me.hp} onchange={(h) => run.setHp(0, h)} /></div>
      {#each run.members.slice(1) as m, j (m.id)}
        {#if m.mon}<div class="hrow"><span class="who">{run.name(j + 1)}</span><HpDots value={m.hp} onchange={(h) => run.setHp(j + 1, h)} label={`${run.name(j + 1)} HP`} /></div>{/if}
      {/each}
      <p class="dm-note" style="margin:2px 0 0">✕ = fainted: costs a heart; it comes back at full HP next turn.</p>
    </div>

    <div class="dm-row acts">
      <button type="button" class="dm-btn sm" onclick={() => run.skipTurn()}>Skip turn (fainted / cheered)</button>
      <button type="button" class="dm-btn sm" onclick={() => run.shockwave()} title="The foe sent out a shockwave that nullified stat changes and abilities">Shockwave hit</button>
      {#if stageText}<span class="dm-note">You: {stageText}</span>{/if}
      {#if run.abilitiesOff}<span class="dm-note">Abilities off</span>{/if}
    </div>

    {#if claim && claim.verdict !== 'none'}
      <div class="dm-note claim">If you win: {claim.verdict === 'take' ? `${run.name(run.members.findIndex((m) => m.id === claim.top!.member.id))} should claim ${displayName(foe)} (+${Math.round(claim.top!.gain)})` : `no need to claim ${displayName(foe)}`}.</div>
    {/if}

    <button type="button" class="dm-btn pri win" onclick={() => run.defeated()}>{final ? 'Boss defeated ✓' : 'Foe defeated ✓'}</button>

    <details class="more">
      <summary>Why, and what {foe.name} can do</summary>
      <div class="dm-banner" class:go={call === 'now' || call === 'first'}><b>Dynamax:</b> {advice.dyn.text}</div>
      {#each advice.rows as r (r.move)}
        <div class="dm-note" style="margin:3px 0"><b>{r.move}</b>{#if r.maxName && r.cat !== 'status'} ({r.maxName}: {r.maxText}){/if} · {r.support ? `${r.label}: ${r.support}` : r.tags.join(' · ')}</div>
      {/each}
      <h3 style="margin-top:10px">{foe.name}’s attacks on you</h3>
      {#each advice.threats as t (t.move)}
        <div class="dm-row th">
          <TypeChip t={t.type} /><b>{t.move}</b>
          <span class="dm-pill" class:bad={t.ofCurrent >= 1} class:warn={t.ofCurrent >= 0.6 && t.ofCurrent < 1}>{t.immune ? 'blocked' : pct(t.ofCurrent)}</span>
          {#if t.spread}<span class="dm-pill warn">whole team</span>{/if}
          {#if t.note?.length}<span class="dm-note">{t.note.join('; ')}</span>{/if}
        </div>
      {/each}
      <p class="dm-note">Opponents are Dynamaxed, so their attacks land as Max Moves. Percentages are of your current HP. {foe.boss ? 'The boss can send out a shockwave that wipes your stat changes and its own drops and switches off most abilities, so setup moves and debuffs count for less.' : ''}</p>
      {#if advice.support.length}
        <h3 style="margin-top:10px">Support worth using</h3>
        {#each advice.support as s (s.move)}<div class="th"><b>{s.move}</b> <span class="dm-note">· {s.why}</span></div>{/each}
      {/if}
    </details>
  {/if}
</section>

<style>
  .head { margin-top: 10px; padding: 10px 12px; border-radius: 12px; border: 1px solid #2f7d4f; background: #12301f; }
  .head.max { border-color: #b4549b; background: #3a1533; }
  .head b { font-size: 20px; display: block; }
  .warnline { color: #fde68a; margin-top: 4px; }
  .dmx { width: 100%; margin-top: 8px; padding: 10px; border-radius: 12px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); font: inherit; font-weight: 700; cursor: pointer; }
  .dmx.on { background: #6d1f5c; border-color: #e64fb0; }
  .moves { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; }
  .mv { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; min-height: 76px; padding: 8px 10px; border-radius: 12px; border: 1px solid var(--line); background: #121a2c; color: var(--txt); font: inherit; text-align: left; cursor: pointer; }
  .mv:active { transform: scale(0.98); }
  .mv.pick { border-color: #34d399; background: #12301f; box-shadow: 0 0 0 1px #34d399 inset; }
  .mv.out { opacity: 0.45; }
  .mv .top { display: flex; gap: 6px; align-items: center; width: 100%; }
  .mv .best { margin-left: auto; font-size: 11px; font-weight: 800; color: #bbf7d0; }
  .mv .nm { font-weight: 700; font-size: 15px; line-height: 1.2; }
  .mv .sub { font-size: 11px; color: var(--mut); }
  .mv .sub .low { color: #fca5a5; font-weight: 700; }
  .hpbox { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--line); }
  .hrow { display: flex; align-items: center; gap: 8px; margin: 4px 0; }
  .who { width: 72px; font-size: 13px; font-weight: 600; }
  .acts { margin-top: 10px; }
  .claim { margin-top: 10px; }
  .win { width: 100%; margin-top: 10px; padding: 12px; font-size: 16px; }
  .more { margin-top: 12px; }
  .more summary { cursor: pointer; color: var(--mut); font-size: 13px; }
  .th { margin: 5px 0; }
</style>
