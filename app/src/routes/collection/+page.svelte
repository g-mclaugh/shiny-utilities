<script lang="ts">
  import Sprite from '#lib/components/Sprite.svelte';
  import MonPeek from '#lib/components/MonPeek.svelte';
  import { dexMon } from '#lib/peek';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { collection, saveMon, toggleFav, shinyDefault, trainerName, newMon } from '#lib/collection/store';
  import { GAMES, HOME, LOCATION_GROUPS, locationGame, type Mon } from '#lib/collection/types';
  import { buildCollectionCsv, readCollectionCsv } from '#lib/collection/io';
  import MonEditor from '#lib/collection/MonEditor.svelte';
  import { norm } from '#lib/types';

  let q = $state('');
  let sort = $state<'recent' | 'dex' | 'name'>('dex');
  let favOnly = $state(false);
  let gameF = $state('');
  let locF = $state('');
  let kindF = $state<'' | 'shiny' | 'reg'>('');
  let msg = $state('');
  let editing = $state<Mon | null>(null);
  let clearing = $state(false);

  const SYM = { M: '♂', F: '♀', N: '' } as const;
  const shown = $derived.by(() => {
    const v = norm(q);
    const l = $collection.filter((m) => (!favOnly || m.fav) && (!gameF || m.game === gameF) && (!locF || (locF === HOME ? locationGame(m.location ?? '') === 'home' : (m.location ?? '') === locF)) && (!kindF || (kindF === 'shiny') === (m.shiny !== false)) && (!v || norm(m.nickname + ' ' + m.species + ' ' + m.notes + ' ' + (m.tag ?? '') + ' ' + (m.mark ?? '') + ' ' + (m.ot ?? '') + ' ' + (m.ribbons ?? []).join(' ')).includes(v)));
    return [...l].sort((a, b) => (sort === 'dex' ? a.dex - b.dex || b.added - a.added : sort === 'name' ? (a.nickname || a.species).localeCompare(b.nickname || b.species) : b.added - a.added));
  });

  function edit(m: Mon) { editing = { ...m, shiny: m.shiny !== false, mark: m.mark ?? '', ribbons: [...(m.ribbons ?? [])], ot: m.ot ?? '', location: m.location ?? '' }; }
  function add() { editing = newMon({ shiny: $shinyDefault, ot: $trainerName }); }
  // "?add=<dex>&form=<n>&shiny=0" (used by the dex when it runs outside the My dex page) opens the form on a chosen Pokémon
  $effect(() => {
    const u = page.url.searchParams, d = +(u.get('add') ?? 0);
    // the hunt tracker also passes game, method, date and notes for a shiny it just found
    if (!d || editing) return;
    editing = newMon({ dex: d, species: u.get('n') ?? '', form: u.get('form') ?? '', gender: (u.get('g') ?? '') as Mon['gender'], shiny: u.get('shiny') !== '0', ot: $trainerName, game: u.get('game') ?? '', location: u.get('loc') ?? '', method: u.get('method') ?? '', date: u.get('date') ?? '', notes: u.get('notes') ?? '' });
    // consume the prefill so closing or saving the form doesn't reopen it
    goto(resolve('/collection', {}), { replace: true, reset: false });
  });
  function clearAll() { collection.set([]); clearing = false; msg = 'Your collection is empty.'; }
  function save() { if (!editing || !editing.dex) return; saveMon(editing); editing = null; }
  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buildCollectionCsv($collection)], { type: 'text/csv;charset=utf-8' }));
    a.download = `collection-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(a.href);
  }
  async function onFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement, f = input.files?.[0];
    if (!f) return;
    const r = readCollectionCsv(await f.text());
    input.value = '';
    if ('error' in r) { msg = r.error; return; }
    const have = new Set($collection.map((m) => `${m.dex}|${m.nickname}|${m.date}|${m.game}`));
    const fresh = r.list.filter((m) => !have.has(`${m.dex}|${m.nickname}|${m.date}|${m.game}`));
    collection.update((l) => [...fresh, ...l]);
    msg = `Added ${fresh.length} Pokémon${r.list.length - fresh.length ? ` (${r.list.length - fresh.length} already in your collection, skipped)` : ''}.`;
  }
</script>

<svelte:head><title>My collection · Shiny Utilities</title></svelte:head>

<div class="page">
  <h1 style="font-size:20px">My collection</h1>
  <div class="note">Your own showcase, separate from the living dex: keep duplicates, shiny and regular Pokémon, events, nicknames, and anything outside the official dex. Stored <b>only in this browser</b>; use the backup button to keep a copy.</div>

  <div class="card tools">
    <button class="chip prim" onclick={add}>＋ Add a Pokémon</button>
    <input type="text" placeholder="Search nickname, species, notes…" bind:value={q} style="max-width:260px" />
    <select bind:value={sort}><option value="recent">Newest first</option><option value="dex">Dex number</option><option value="name">Name</option></select>
    <select bind:value={kindF} aria-label="Shiny or regular"><option value="">Shiny + regular</option><option value="shiny">✨ Shiny only</option><option value="reg">Regular only</option></select>
    <select bind:value={gameF} aria-label="Game caught in"><option value="">Caught in: any game</option>{#each GAMES as g}<option>{g}</option>{/each}</select>
    <select bind:value={locF} aria-label="Currently stored in"><option value="">Stored in: anywhere</option><option value={HOME}>{HOME}</option>{#each LOCATION_GROUPS as g (g.label)}<optgroup label={g.label}>{#each g.versions as v (v)}<option>{v}</option>{/each}</optgroup>{/each}</select>
    <label class="ck" style="margin:0"><input type="checkbox" bind:checked={favOnly} /> ★ only</label>
    <label class="ck" style="margin:0" title="Your original-trainer name. New entries start with it as their OT."><span>Trainer name</span> <input type="text" class="tn" bind:value={$trainerName} maxlength="12" placeholder="for OT" /></label>
    <label class="ck" style="margin:0" title="New entries start marked shiny. Turn off if you are logging regular Pokémon."><input type="checkbox" bind:checked={$shinyDefault} /> New ones are shiny</label>
    <span style="flex:1"></span>
    <button class="chip" onclick={download} disabled={!$collection.length}>⬇ Backup (CSV)</button>
    <label class="chip pick">⬆ Import<input type="file" accept=".csv,text/csv" onchange={onFile} hidden /></label>
    <button class="chip bad" onclick={() => (clearing = true)} disabled={!$collection.length}>🗑 Clear collection</button>
  </div>
  {#if clearing}
    <div class="card clr" role="alertdialog" aria-label="Clear your collection?">
      <b>Delete all {$collection.length} Pokémon from your collection?</b>
      <div class="note">This can't be undone. Download a backup first if you might want them back (you can re-import it later). Your dex and hunts are not touched.</div>
      <div class="row">
        <button class="chip" onclick={download}>⬇ Backup (CSV) first</button>
        <button class="chip bad" onclick={clearAll}>Yes, delete everything</button>
        <button class="chip" onclick={() => (clearing = false)}>Cancel</button>
      </div>
    </div>
  {/if}
  {#if msg}<div class="note" style="margin:6px 0">{msg}</div>{/if}

  <h2>{shown.length} shown <small>of {$collection.length}</small></h2>
  {#if !$collection.length}
    <div class="empty">Nothing here yet. Press <b>＋ Add a Pokémon</b> to start your collection.</div>
  {/if}
  <div class="grid">
    {#each shown as m (m.id)}
      <div class="mon" role="button" tabindex="0" onclick={() => edit(m)} onkeydown={(e) => e.key === 'Enter' && edit(m)}>
        <button class="star" class:on={m.fav} title="Favorite" onclick={(e) => { e.stopPropagation(); toggleFav(m.id); }}>★</button>
        <MonPeek mon={dexMon(m.dex, m.species)}><Sprite file="{m.dex}.png" shiny={m.shiny !== false} size={96} /></MonPeek>
        {#if m.shiny !== false}<span class="sh" title="Shiny">✨</span>{/if}
        <b class="nm">{m.nickname || m.species}{#if m.gender && m.gender !== 'N'} <span class="g {m.gender}">{SYM[m.gender]}</span>{/if}</b>
        {#if m.tag}<span class="tg">{m.tag}</span>{/if}{#if m.event}<span class="ev">Event / Not-OT</span>{/if}
        {#if m.mark}<span class="mk" title="Mark">🏷 {m.mark}</span>{/if}{#if m.ribbons?.length}<span class="rb" title={m.ribbons.join(', ')}>🎀 {m.ribbons.length} ribbon{m.ribbons.length === 1 ? '' : 's'}</span>{/if}
        {#if m.nickname}<small>{m.species}{m.form ? ` · form ${m.form}` : ''}</small>{/if}
        <small>{[m.game, m.date].filter(Boolean).join(' · ')}</small>
        {#if m.location && m.location !== HOME}<small>In {m.location}</small>{/if}
        {#if m.ot}<small>OT {m.ot}</small>{/if}
      </div>
    {/each}
  </div>
</div>

{#if editing}
  <MonEditor bind:mon={editing} onsave={save} onclose={() => (editing = null)} />
{/if}

<style>
  .tools { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-top: 12px; }
  select { padding: 8px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); }
  .pick { cursor: pointer; }
  .prim { background: #3b4a7a; border-color: #5b6cff; }
  .danger, .bad { color: #f87171; }
  .bad:not(:disabled):hover { border-color: #f87171; }
  .clr { margin-top: 10px; border-color: #7f1d1d; background: #2a1010; display: grid; gap: 8px; }
  .clr .row { display: flex; gap: 8px; flex-wrap: wrap; }
  .empty { margin: 24px 0; padding: 28px; text-align: center; border: 1px dashed var(--line); border-radius: 12px; color: var(--mut); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }
  .mon { position: relative; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 10px 6px; border: 1px solid var(--line); border-radius: 12px; background: var(--panel2); cursor: pointer; text-align: center; }
  .mon:hover { border-color: var(--gold); }
  .tg { position: absolute; top: 6px; right: 8px; max-width: 70%; font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 6px; background: var(--gold); color: #1a1a1a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ev { font-size: 10px; color: var(--muted); border: 1px solid var(--line); border-radius: 6px; padding: 0 5px; }
  .tn { width: 110px; padding: 6px 8px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); font: inherit; }
  .mk, .rb { font-size: 11px; color: var(--mut); }
  .sh { position: absolute; top: 6px; left: 8px; font-size: 13px; }
  .star { position: absolute; top: 4px; right: 6px; background: none; border: 0; color: #475569; font-size: 18px; cursor: pointer; }
  .star.on { color: var(--gold); }
  .nm { font-size: 13px; }
  .g.M { color: #60a5fa; } .g.F { color: #f472b6; }
  small { color: var(--mut); }
</style>
