<script lang="ts">
  import { loadJSON } from '#lib/data';
  import { loadRoster } from '#lib/dex/roster';
  import type { RosterRow } from '#lib/dex/csv';
  import { collection, saveMon, removeMon, toggleFav, shinyDefault, trainerName } from '#lib/collection/store';
  import { blank, GAMES, METHODS, BALLS, type Mon } from '#lib/collection/types';
  import { buildCollectionCsv, genderRule, readCollectionCsv } from '#lib/collection/io';
  import { MARK_GROUPS, RIBBON_GROUPS } from '#lib/collection/awards';
  import { norm } from '#lib/types';

  let roster = $state<RosterRow[]>([]);
  let gtable = $state<Record<string, string>>({});
  $effect(() => {
    loadRoster().then((r) => (roster = r));
    loadJSON<Record<string, string>>('data/dex_gender.json').then((g) => (gtable = g)).catch(() => {});
  });

  const autofocus = (n: HTMLElement) => { n.focus(); };
  // keep the page behind the dialog from scrolling while it is open
  $effect(() => {
    if (!editing) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  });

  let q = $state('');
  let sort = $state<'recent' | 'dex' | 'name'>('dex');
  let favOnly = $state(false);
  let gameF = $state('');
  let kindF = $state<'' | 'shiny' | 'reg'>('');
  let msg = $state('');
  let editing = $state<Mon | null>(null);
  let sq = $state('');

  const spr = (d: number, shiny = true) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${shiny ? 'shiny/' : ''}${d}.png`;
  const SYM = { M: '♂', F: '♀', N: '' } as const;
  const shown = $derived.by(() => {
    const v = norm(q);
    const l = $collection.filter((m) => (!favOnly || m.fav) && (!gameF || m.game === gameF) && (!kindF || (kindF === 'shiny') === (m.shiny !== false)) && (!v || norm(m.nickname + ' ' + m.species + ' ' + m.notes + ' ' + (m.tag ?? '') + ' ' + (m.mark ?? '') + ' ' + (m.ot ?? '') + ' ' + (m.ribbons ?? []).join(' ')).includes(v)));
    return [...l].sort((a, b) => (sort === 'dex' ? a.dex - b.dex || b.added - a.added : sort === 'name' ? (a.nickname || a.species).localeCompare(b.nickname || b.species) : b.added - a.added));
  });
  const species = $derived.by(() => {
    const v = norm(sq);
    return roster.filter((r) => r.f !== 'f' && (!v || norm(r.n).includes(v) || String(r.d) === sq.trim())).slice(0, 8);
  });
  const rule = $derived(editing && editing.dex ? genderRule(editing.dex, gtable) : 'pick');

  function edit(m: Mon) { editing = { ...m, shiny: m.shiny !== false, mark: m.mark ?? '', ribbons: [...(m.ribbons ?? [])], ot: m.ot ?? '' }; }
  function toggleRibbon(r: string) { if (!editing) return; editing.ribbons = editing.ribbons.includes(r) ? editing.ribbons.filter((x) => x !== r) : [...editing.ribbons, r]; }
  function add() { editing = { ...blank(), shiny: $shinyDefault, ot: $trainerName }; sq = ''; }
  function pick(r: RosterRow) {
    if (!editing) return;
    editing.dex = r.d; editing.species = r.n; editing.form = /^\d+$/.test(r.f) ? r.f : '';
    const g = genderRule(r.d, gtable);
    editing.gender = g === 'pick' ? '' : g;
    sq = '';
  }
  function save() { if (!editing || !editing.dex) return; saveMon(editing); editing = null; }
  function del() { if (editing?.id && confirm(`Remove ${editing.nickname || editing.species} from your collection?`)) { removeMon(editing.id); editing = null; } }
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
    <select bind:value={gameF}><option value="">All games</option>{#each GAMES as g}<option>{g}</option>{/each}</select>
    <label class="ck" style="margin:0"><input type="checkbox" bind:checked={favOnly} /> ★ only</label>
    <label class="ck" style="margin:0" title="Your original-trainer name. New entries start with it as their OT."><span>Trainer name</span> <input type="text" class="tn" bind:value={$trainerName} maxlength="12" placeholder="for OT" /></label>
    <label class="ck" style="margin:0" title="New entries start marked shiny. Turn off if you are logging regular Pokémon."><input type="checkbox" bind:checked={$shinyDefault} /> New ones are shiny</label>
    <span style="flex:1"></span>
    <button class="chip" onclick={download} disabled={!$collection.length}>⬇ Backup (CSV)</button>
    <label class="chip pick">⬆ Import<input type="file" accept=".csv,text/csv" onchange={onFile} hidden /></label>
  </div>
  {#if msg}<div class="note" style="margin:6px 0">{msg}</div>{/if}

  <h2>{shown.length} shown <small>of {$collection.length}</small></h2>
  {#if !$collection.length}
    <div class="empty">Nothing here yet. Press <b>＋ Add a Pokémon</b> to start your collection.</div>
  {/if}
  <div class="grid">
    {#each shown as m (m.id)}
      <div class="mon" role="button" tabindex="0" onclick={() => edit(m)} onkeydown={(e) => e.key === 'Enter' && edit(m)}>
        <button class="star" class:on={m.fav} title="Favorite" onclick={(e) => { e.stopPropagation(); toggleFav(m.id); }}>★</button>
        <img src={spr(m.dex, m.shiny !== false)} alt="" loading="lazy" width="96" height="96" />
        {#if m.shiny !== false}<span class="sh" title="Shiny">✨</span>{/if}
        <b class="nm">{m.nickname || m.species}{#if m.gender && m.gender !== 'N'} <span class="g {m.gender}">{SYM[m.gender]}</span>{/if}</b>
        {#if m.tag}<span class="tg">{m.tag}</span>{/if}{#if m.event}<span class="ev">Event / Not-OT</span>{/if}
        {#if m.mark}<span class="mk" title="Mark">🏷 {m.mark}</span>{/if}{#if m.ribbons?.length}<span class="rb" title={m.ribbons.join(', ')}>🎀 {m.ribbons.length} ribbon{m.ribbons.length === 1 ? '' : 's'}</span>{/if}
        {#if m.nickname}<small>{m.species}{m.form ? ` · form ${m.form}` : ''}</small>{/if}
        <small>{[m.game, m.date].filter(Boolean).join(' · ')}</small>
        {#if m.ot}<small>OT {m.ot}</small>{/if}
      </div>
    {/each}
  </div>
</div>

{#if editing}
  <div class="back" role="presentation" onclick={(e) => e.target === e.currentTarget && (editing = null)}>
    <div class="dlg" role="dialog" aria-modal="true" aria-label="Edit Pokémon">
      <h2 style="margin-top:0">{editing.id ? 'Edit Pokémon' : 'Add a Pokémon'}</h2>
      {#if !editing.dex}
        <input type="text" placeholder="Search a Pokémon by name or dex number…" bind:value={sq} use:autofocus />
        <div class="sl">{#each species as r (r.k)}<button class="sug" onclick={() => pick(r)}><img src={spr(r.d, $shinyDefault)} alt="" width="36" height="36" />{r.n}{r.f && r.f !== 'f' ? ` (form ${r.f})` : ''} <small>#{r.d}</small></button>{/each}</div>
      {:else}
        <div class="who"><img src={spr(editing.dex, editing.shiny)} alt="" width="64" height="64" /><div><b>{editing.species}</b> <small>#{editing.dex}</small>{#if !editing.id}<br /><button class="lnk" onclick={() => { editing!.dex = 0; editing!.species = ''; }}>change</button>{/if}</div></div>
        <label class="ck"><input type="checkbox" bind:checked={editing.shiny} /> ✨ Shiny</label>
        <label class="fld">Nickname<input type="text" bind:value={editing.nickname} placeholder="Optional" maxlength="30" /></label>
        <div class="fld">Gender
          {#if rule === 'N'}<small>Genderless, so only a name applies.</small>
          {:else if rule === 'F' || rule === 'M'}<small>{rule === 'F' ? 'Always female ♀' : 'Always male ♂'}</small>
          {:else}<div class="seg"><button class:on={editing.gender === ''} onclick={() => (editing!.gender = '')}>Not set</button><button class:on={editing.gender === 'M'} onclick={() => (editing!.gender = 'M')}>♂ Male</button><button class:on={editing.gender === 'F'} onclick={() => (editing!.gender = 'F')}>♀ Female</button></div>{/if}
        </div>
        <div class="two">
          <label class="fld">Game caught<select bind:value={editing.game}><option value="">—</option>{#each GAMES as g}<option>{g}</option>{/each}</select></label>
          <label class="fld">Date caught<input type="date" bind:value={editing.date} /></label>
          <label class="fld">How you found it<select bind:value={editing.method}><option value="">—</option>{#each METHODS as g}<option>{g}</option>{/each}</select></label>
          <label class="fld">Ball<select bind:value={editing.ball}><option value="">—</option>{#each BALLS as b}<option>{b}</option>{/each}{#if editing.ball && !BALLS.includes(editing.ball)}<option>{editing.ball}</option>{/if}</select></label>
        </div>
        <label class="fld">Tag <small>(optional, shown in the corner of its dex slot)</small><input type="text" bind:value={editing.tag} placeholder="e.g. SV box, trade" maxlength="12" /></label>
        <label class="ck"><input type="checkbox" bind:checked={editing.event} /> Event / Not-OT (a distribution, gift or trade, not caught by you)</label>
        <label class="fld">OT <small>(original trainer, optional)</small><input type="text" bind:value={editing.ot} maxlength="12" placeholder={$trainerName || 'Set your trainer name above to fill this in automatically'} /></label>
        <label class="fld">Mark <small>(a Pokémon can carry one)</small><select bind:value={editing.mark}><option value="">None</option>{#each MARK_GROUPS as [g, list]}<optgroup label={g}>{#each list as x}<option>{x}</option>{/each}</optgroup>{/each}</select></label>
        <details class="fld rbx"><summary>Ribbons{editing.ribbons.length ? ` (${editing.ribbons.length} selected)` : ''}</summary>
          {#each RIBBON_GROUPS as [g, list]}
            <div class="rg">{g}</div>
            <div class="rl">{#each list as x}<button type="button" class="rbt" class:on={editing.ribbons.includes(x)} aria-pressed={editing.ribbons.includes(x)} onclick={() => toggleRibbon(x)}>{x}</button>{/each}</div>
          {/each}
        </details>
        <label class="fld">Notes<textarea class="notebox" rows="3" bind:value={editing.notes}></textarea></label>
        <label class="ck"><input type="checkbox" bind:checked={editing.fav} /> ★ Favorite</label>
      {/if}
      <div class="act">
        {#if editing.id}<button class="chip danger" onclick={del}>Delete</button>{/if}
        <span style="flex:1"></span>
        <button class="chip" onclick={() => (editing = null)}>Cancel</button>
        <button class="chip prim" disabled={!editing.dex} onclick={save}>Save</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .tools { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-top: 12px; }
  select { padding: 8px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); }
  .pick { cursor: pointer; }
  .prim { background: #3b4a7a; border-color: #5b6cff; }
  .danger { color: #f87171; }
  .empty { margin: 24px 0; padding: 28px; text-align: center; border: 1px dashed var(--line); border-radius: 12px; color: var(--mut); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }
  .mon { position: relative; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 10px 6px; border: 1px solid var(--line); border-radius: 12px; background: var(--panel2); cursor: pointer; text-align: center; }
  .mon:hover { border-color: var(--gold); }
  .tg { position: absolute; top: 6px; right: 8px; max-width: 70%; font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 6px; background: var(--gold); color: #1a1a1a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ev { font-size: 10px; color: var(--muted); border: 1px solid var(--line); border-radius: 6px; padding: 0 5px; }
  .tn { width: 110px; padding: 6px 8px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); font: inherit; }
  .mk, .rb { font-size: 11px; color: var(--mut); }
  .rbx summary { cursor: pointer; color: var(--txt); font-size: 13px; }
  .rg { margin: 10px 0 4px; font-weight: 700; color: var(--txt); }
  .rl { display: flex; flex-wrap: wrap; gap: 4px; }
  .rbt { padding: 3px 8px; border-radius: 99px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); font-size: 11px; cursor: pointer; }
  .rbt.on { background: var(--gold); border-color: var(--gold); color: #1a1a1a; font-weight: 700; }
  .sh { position: absolute; top: 6px; left: 8px; font-size: 13px; }
  .star { position: absolute; top: 4px; right: 6px; background: none; border: 0; color: #475569; font-size: 18px; cursor: pointer; }
  .star.on { color: var(--gold); }
  .nm { font-size: 13px; }
  .g.M { color: #60a5fa; } .g.F { color: #f472b6; }
  small { color: var(--mut); }
  .dlg { overscroll-behavior: contain; }
  .back { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.6); display: grid; place-items: center; z-index: 3000; padding: 12px; }
  .dlg { width: min(520px, 100%); max-height: 92vh; overflow: auto; background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 16px; }
  .fld { display: block; margin: 10px 0; font-size: 12px; color: var(--mut); }
  .fld input, .fld select { display: block; width: 100%; margin-top: 4px; padding: 8px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); font: inherit; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 0 10px; }
  .who { display: flex; gap: 10px; align-items: center; }
  .lnk { background: none; border: 0; color: #7dd3fc; cursor: pointer; padding: 0; font-size: 12px; }
  .sl { margin-top: 8px; }
  .sug { display: flex; align-items: center; gap: 8px; width: 100%; padding: 4px 8px; background: none; border: 0; color: var(--txt); cursor: pointer; text-align: left; font: inherit; }
  .sug:hover { background: #2a3555; }
  .act { display: flex; gap: 8px; margin-top: 14px; }
</style>
