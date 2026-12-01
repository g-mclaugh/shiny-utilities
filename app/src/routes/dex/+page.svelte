<script lang="ts">
  import { loadRoster } from '#lib/dex/roster';
  import { buildCsv, collected, readBackup, stat, describe, type RosterRow } from '#lib/dex/csv';
  import { dexCodes, useDex } from '#lib/dex/stores';
  import Toggle from '#lib/components/Toggle.svelte';

  let roster = $state<RosterRow[]>([]);
  let q = $state('');
  let filter = $state<'all' | 'have' | 'pend' | 'miss'>('all');
  let showForms = $state(false);
  let msg = $state('');
  let loadErr = $state('');
  $effect(() => { loadRoster().then((r) => (roster = r)).catch((e) => (loadErr = String(e))); });

  const base = $derived(roster.filter((r) => r.f !== 'f' && (showForms || r.f === '')));
  const counts = $derived.by(() => { let have = 0, pend = 0; for (const r of base) { const s = stat($dexCodes[r.k]).k; if (s === 'have') have++; else if (s === 'pend') pend++; } return { have, pend, total: base.length }; });
  const rows = $derived.by(() => {
    const v = q.trim().toLowerCase();
    return base.filter((r) => {
      const k = stat($dexCodes[r.k]).k;
      return (filter === 'all' || filter === k) && (!v || r.n.toLowerCase().includes(v) || String(r.d) === v);
    });
  });
  const spr = (d: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${d}.png`;

  function toggle(r: RosterRow) {
    dexCodes.update((c) => { const n = { ...c }; if (collected(n[r.k])) delete n[r.k]; else n[r.k] = '0'; return n; });
  }
  async function onFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement, f = input.files?.[0];
    if (!f) return;
    const res = readBackup(await f.text(), new Set(roster.map((r) => r.k)));
    if ('error' in res) { msg = res.error; return; }
    dexCodes.set(res.codes);
    msg = `Imported ${res.known} Pokémon${res.unknown ? ` (${res.unknown} not recognised, ignored)` : ''}. Stored only in this browser.`;
    input.value = '';
  }
  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buildCsv(roster, $dexCodes)], { type: 'text/csv;charset=utf-8' }));
    const d = new Date(), p = (n: number) => String(n).padStart(2, '0');
    a.download = `shiny-dex-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  function clearAll() { if (confirm('Remove your dex from this browser? Download a backup first if you want to keep it.')) { dexCodes.set({}); msg = 'Dex cleared from this browser.'; } }
</script>

<svelte:head><title>My dex · Shiny Utilities</title></svelte:head>

<div class="page">
  <h1 style="font-size:20px">My shiny dex</h1>
  <div class="note">Your dex is stored <b>only in this browser</b>. Nothing is uploaded and the site starts empty for everyone. Back it up with the CSV button; the file works with the standalone dex tracker too. Original sheet by AustinJohnPlays.</div>

  <div class="card tools">
    <button class="chip" onclick={download}>⬇ Download backup (CSV)</button>
    <label class="chip pick">⬆ Import backup…<input type="file" accept=".csv,text/csv" onchange={onFile} hidden /></label>
    <button class="chip" onclick={clearAll}>Clear</button>
    {#if msg}<span class="note">{msg}</span>{/if}
  </div>
  <div style="max-width:420px;margin-top:8px"><Toggle on={$useDex} label="Use my dex in the hunting tools" sub="Mark Pokémon you already own in the isolation hunter and outbreak finder" onclick={() => useDex.update((v) => !v)} /></div>

  <h2>Collection <small>{counts.have} complete{counts.pend ? ` · ${counts.pend} in progress` : ''} · {counts.total} total</small></h2>
  <div class="bar"><span style="width:{counts.total ? (counts.have / counts.total) * 100 : 0}%"></span></div>
  <div class="ctl">
    <input type="text" placeholder="Search name or dex number…" bind:value={q} />
    <div class="seg">{#each [['all', 'All'], ['have', 'Collected'], ['pend', 'In progress'], ['miss', 'Missing']] as [v, l]}<button class:on={filter === v} onclick={() => (filter = v as typeof filter)}>{l}</button>{/each}</div>
    <label class="ck"><input type="checkbox" bind:checked={showForms} /> Include alternate forms</label>
  </div>
  {#if loadErr}<div class="note">{loadErr}</div>{/if}
  <div class="grid">
    {#each rows as r (r.k)}
      {@const s = stat($dexCodes[r.k])}
      <button class="cell" class:have={s.k === 'have'} class:pend={s.k === 'pend'} onclick={() => toggle(r)} title="{r.n} · {describe(s)} (click to toggle)">
        <img src={spr(r.d)} alt="" loading="lazy" width="56" height="56" />
        <span class="nm">{r.n}{r.f ? ` ·${r.f}` : ''}</span>
        <small>#{r.d}{s.k === 'pend' ? ` · ${s.code}` : ''}</small>
      </button>
    {/each}
  </div>
</div>

<style>
  .tools { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-top: 12px; }
  .pick { cursor: pointer; }
  .bar { height: 8px; border-radius: 4px; background: #1b2540; overflow: hidden; margin: 4px 0 10px; }
  .bar span { display: block; height: 100%; background: var(--gold); }
  .ctl { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-bottom: 10px; }
  .ctl input[type='text'] { max-width: 260px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 6px; }
  .cell { display: flex; flex-direction: column; align-items: center; padding: 6px 4px; border: 1px solid var(--line); border-radius: 10px; background: var(--panel2); color: var(--txt); cursor: pointer; opacity: 0.45; font: inherit; }
  .cell:hover { opacity: 0.8; border-color: #44537e; }
  .cell.have { opacity: 1; border-color: var(--gold); background: #2a2410; }
  .cell.pend { opacity: 0.9; border-color: #fb923c; }
  .nm { font-size: 12px; font-weight: 700; text-align: center; }
  small { color: var(--mut); }
</style>
