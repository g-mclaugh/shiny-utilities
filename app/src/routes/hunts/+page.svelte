<script lang="ts">
  import MonPeek from '#lib/components/MonPeek.svelte';
  import { dexMon, homeSrc } from '#lib/peek';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import OddsControls from '#lib/components/OddsControls.svelte';
  import { hunts, addHunt, addCount, setCount, setNotes, finishHunt, reopenHunt, removeHunt } from '#lib/hunts/store';
  import { newHunt, collectionPrefill, totals, applicable } from '#lib/hunts/logic';
  import { GAME_ODDS, gameOdds, type Hunt } from '#lib/hunts/types';
  import { charm } from '#lib/stores';
  import { oddsFor, rollsFor, fmtN, fmtPct, progress, type OddsInput } from '#lib/odds';
  import { loadRoster } from '#lib/dex/roster';
  import type { RosterRow } from '#lib/dex/csv';
  import { norm } from '#lib/types';

  const spr = (d: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${d}.png`;

  // --- starting a hunt ---
  let roster = $state<RosterRow[]>([]);
  $effect(() => { loadRoster().then((r) => (roster = r)); });
  let creating = $state(false);
  let sq = $state('');
  let pickedRow = $state<RosterRow | null>(null);
  let game = $state('sv');
  let odds = $state<OddsInput>({});
  const matches = $derived.by(() => {
    const v = norm(sq);
    return v ? roster.filter((r) => r.f !== 'f' && (norm(r.n).includes(v) || String(r.d) === sq.trim())).slice(0, 8) : [];
  });
  function openForm() { odds = { charm: $charm }; pickedRow = null; sq = ''; creating = true; }
  // "/hunts?new=1&game=swsh&masuda=1&charm=1" (from the breeding planner) opens the form with that game and those boosts already set
  $effect(() => {
    const u = page.url.searchParams;
    if (u.get('new') !== '1' || creating) return;
    const g = u.get('game') ?? '';
    openForm();
    if (GAME_ODDS.some((x) => x.id === g)) game = g;
    odds = { charm: u.get('charm') === '1' || $charm, masuda: u.get('masuda') === '1' };
    goto(resolve('/hunts', {}), { replace: true, reset: false });
  });
  function start() {
    if (!pickedRow) return;
    addHunt(newHunt({ dex: pickedRow.d, species: pickedRow.n, form: /^\d+$/.test(pickedRow.f) ? pickedRow.f : '', game, odds: applicable(odds, game) }));
    creating = false;
  }

  // --- the list ---
  const active = $derived($hunts.filter((h) => !h.ended));
  const past = $derived($hunts.filter((h) => h.ended));
  const sum = $derived(totals($hunts));
  const od = (h: Hunt) => oddsFor(h.odds);
  const unit = (h: Hunt) => (h.odds.masuda ? 'eggs' : 'encounters');
  const day = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

  function found(h: Hunt) {
    const q = collectionPrefill(h);
    finishHunt(h.id, 'found');
    goto(`${resolve('/collection', {})}?${q}`);
  }
  function exact(h: Hunt, e: Event) { setCount(h.id, +(e.currentTarget as HTMLInputElement).value || 0); }
  function del(h: Hunt) { if (confirm(`Delete the ${h.species} hunt and its count?`)) removeHunt(h.id); }
</script>

<svelte:head><title>Hunt tracker · Shiny Utilities</title></svelte:head>

<div class="page">
  <h1 style="font-size:20px">Hunt tracker</h1>
  <div class="note">Count your encounters, see how lucky or unlucky you've been, and log the shiny to <a href={resolve('/collection', {})}>My collection</a> when you find it. Hunts are stored <b>only in this browser</b>.</div>

  <div class="strip">
    <div><b>{fmtN(sum.hunts)}</b><small>hunts</small></div>
    <div><b>{fmtN(sum.found)}</b><small>shinies found</small></div>
    <div><b>{fmtN(sum.encounters)}</b><small>total encounters</small></div>
    <div><b>{sum.avgToFind ? fmtN(sum.avgToFind) : '–'}</b><small>average to find</small></div>
  </div>

  {#if !creating}
    <button class="chip prim" onclick={openForm}>＋ Start a hunt</button>
  {:else}
    <section class="card form">
      <h2 style="margin-top:0">New hunt</h2>
      {#if !pickedRow}
        <input type="text" placeholder="Search a Pokémon by name or dex number…" bind:value={sq} />
        <div class="sl">{#each matches as r (r.k)}<button class="sug" onclick={() => { pickedRow = r; sq = ''; }}><img src={spr(r.d)} alt="" width="36" height="36" />{r.n}{r.f && r.f !== 'f' ? ` (form ${r.f})` : ''} <small>#{r.d}</small></button>{/each}</div>
      {:else}
        <div class="who"><img src={spr(pickedRow.d)} alt="" width="56" height="56" /><b>{pickedRow.n}</b> <small>#{pickedRow.d}</small> <button class="lnk" onclick={() => (pickedRow = null)}>change</button></div>
        <h2>Game</h2>
        <div class="seg">{#each GAME_ODDS as g}<button type="button" class:on={game === g.id} onclick={() => (game = g.id)}>{g.label}</button>{/each}</div>
        <h2>Boosts</h2>
        <OddsControls {game} bind:odds />
        <div class="odds"><span class="big">1 in {fmtN(oddsFor(applicable(odds, game)).one)}</span> <small>({rollsFor(applicable(odds, game))} rolls)</small></div>
        <div class="row"><button class="chip prim" onclick={start}>Start hunting</button><button class="chip" onclick={() => (creating = false)}>Cancel</button></div>
      {/if}
      {#if !pickedRow}<div class="row"><button class="chip" onclick={() => (creating = false)}>Cancel</button></div>{/if}
    </section>
  {/if}

  {#if active.length}<h2>Hunting now</h2>{/if}
  {#each active as h (h.id)}
    {@const o = od(h)}
    {@const pr = progress(h.count, o.p)}
    <section class="card hunt">
      <div class="top">
        <MonPeek mon={dexMon(h.dex, h.species)} src={homeSrc}><img src={spr(h.dex)} alt="" width="72" height="72" /></MonPeek>
        <div class="who2">
          <b class="nm">{h.species}</b> <small>#{h.dex} · {gameOdds(h.game).label} · started {day(h.started)}</small>
          <div class="note">1 in {fmtN(o.one)} per {h.odds.masuda ? 'egg' : 'encounter'} · 50% by {fmtN(o.half)}, 90% by {fmtN(o.ninety)}</div>
        </div>
        <div class="cnt"><b>{fmtN(h.count)}</b><small>{unit(h)}</small></div>
      </div>
      <div class="bar" title="Chance you'd have found one by now"><span style="width:{Math.min(100, pr.found * 100)}%"></span></div>
      <div class="note">{fmtPct(pr.found)} chance you'd have found one by now · {fmtPct(pr.unlucky)} chance of still having none</div>
      <div class="row">
        <button class="chip" onclick={() => addCount(h.id, -1)} aria-label="Subtract one">−1</button>
        <button class="chip prim" onclick={() => addCount(h.id, 1)}>+1</button>
        <button class="chip" onclick={() => addCount(h.id, 5)}>+5</button>
        <button class="chip" onclick={() => addCount(h.id, 10)}>+10</button>
        <button class="chip" onclick={() => addCount(h.id, 100)}>+100</button>
        <label class="set">Set <input type="number" min="0" value={h.count} onchange={(e) => exact(h, e)} /></label>
      </div>
      <input type="text" class="nt" placeholder="Notes (spot, method, reset trick…)" value={h.notes} onchange={(e) => setNotes(h.id, e.currentTarget.value)} />
      <div class="row">
        <button class="chip gold" onclick={() => found(h)}>✨ Found it!</button>
        <button class="chip" onclick={() => finishHunt(h.id, 'gave-up')}>Give up</button>
        <button class="chip" onclick={() => del(h)}>Delete</button>
      </div>
    </section>
  {/each}
  {#if !active.length && !creating}<div class="note" style="margin-top:12px">No hunts running. Start one to begin counting.</div>{/if}

  {#if past.length}
    <h2>Finished hunts</h2>
    {#each past as h (h.id)}
      <div class="card past">
        <MonPeek mon={dexMon(h.dex, h.species)} src={homeSrc}><img src={spr(h.dex)} alt="" width="40" height="40" /></MonPeek>
        <div class="grow"><b>{h.species}</b> <small>{h.result === 'found' ? '✨ found' : 'gave up'} · {day(h.ended)} · {gameOdds(h.game).label}</small>
          <div class="note">{fmtN(h.count)} {unit(h)} (1 in {fmtN(od(h).one)} odds){h.notes ? ` · ${h.notes}` : ''}</div></div>
        <button class="chip" onclick={() => reopenHunt(h.id)}>Reopen</button>
        <button class="chip" onclick={() => del(h)}>Delete</button>
      </div>
    {/each}
  {/if}
</div>

<style>
  .page { padding: 18px; max-width: 860px; margin: 0 auto; }
  .note :global(a) { color: var(--acc); }
  .strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 12px 0; }
  .strip div { background: var(--panel2); border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; display: grid; }
  .strip b { font-size: 20px; color: var(--gold); }
  @media (max-width: 560px) { .strip { grid-template-columns: repeat(2, 1fr); } }
  .card { padding: 14px; margin-top: 10px; }
  .form input[type='text'] { width: 100%; }
  .sl { display: grid; gap: 2px; margin-top: 6px; }
  .sug { display: flex; align-items: center; gap: 8px; padding: 4px 8px; border: 0; background: transparent; color: var(--txt); cursor: pointer; text-align: left; font: inherit; border-radius: 8px; }
  .sug:hover { background: #2a3555; }
  .who { display: flex; align-items: center; gap: 8px; }
  .lnk { background: none; border: 0; color: var(--acc); cursor: pointer; text-decoration: underline; font: inherit; }
  .row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 10px; }
  .prim { background: var(--acc); color: #0b1020; border-color: transparent; font-weight: 700; }
  .gold { background: linear-gradient(135deg, #f59e0b, #facc15); color: #1b1400; border-color: transparent; font-weight: 700; }
  .top { display: flex; align-items: center; gap: 12px; }
  .who2 { flex: 1; min-width: 0; }
  .nm { font-size: 17px; }
  .cnt { text-align: right; display: grid; }
  .cnt b { font-size: 30px; color: var(--gold); line-height: 1; }
  .bar { height: 8px; background: #10192e; border: 1px solid var(--line); border-radius: 999px; overflow: hidden; margin: 10px 0 4px; }
  .bar span { display: block; height: 100%; background: linear-gradient(90deg, #7c9cff, #facc15); }
  .set { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; color: var(--mut); font-size: 12px; }
  .set input { width: 90px; padding: 6px 8px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); font: inherit; }
  .nt { margin-top: 10px; width: 100%; }
  .past { display: flex; align-items: center; gap: 10px; }
  .grow { flex: 1; min-width: 0; }
</style>
