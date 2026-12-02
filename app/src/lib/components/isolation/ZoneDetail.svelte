<script lang="ts">
  import { cap, norm, TCOL } from '#lib/types';
  import { charm, openPlanner, herbaStock, players } from '#lib/stores';
  import { persisted } from '#lib/persist';
  import { oddsFor, fmtN } from '#lib/odds';
  import { afford, hasStock, normalizeSolved, pk, rcost } from '#lib/herba';
  import { CLSNAME } from '#lib/isolation/static';
  import { comps, habitat } from '#lib/isolation/engine';
  import type { IsoController } from '#lib/isolation/controller.svelte';
  import Sprite from '../Sprite.svelte';
  import MonPeek from '#lib/components/MonPeek.svelte';
  import { svMon } from '#lib/peek';
  import TypeChip from '../TypeChip.svelte';
  import Icon from '../Icon.svelte';
  import Items from '../Items.svelte';
  import RecipeRows from '../RecipeRows.svelte';

  let { ctl, cur }: { ctl: IsoController; cur: Record<string, { where: string; src?: string }> } = $props();
  const notes = persisted<Record<string, string>>('sv_notes', {});
  const z = $derived(ctl.sel);
  const ctx = $derived(ctl.ctx);
  const S = $derived(ctl.app.species);
  const solved = $derived(normalizeSolved(ctl.app.solved));
  const nk0 = $derived(ctl.target ? norm(S[ctl.target.keys[0]].name) : '');
  const tn = $derived(ctl.target ? cap(S[ctl.target.keys[0]].name) : '');
  const type = $derived(ctl.type);
  const info = $derived(z?.info ?? null);
  const known = $derived(!!info?.share.known);
  const tot = $derived(info ? (known ? info.pool.reduce((a, p) => a + (p.w ?? 0), 0) : info.pool.length) : 1);
  const wOf = (p: { w: number | null }) => (known ? (p.w ?? 0) : 1);
  const isT = (k: string) => !!ctl.target?.keys.includes(k);
  const guide = $derived((ctl.app.guide[nk0] ?? []).filter((x) => x.where && x.method === 'Isolate'));
  const rec = $derived(ctl.app.recipes[type] ?? []);
  const os = $derived(ctl.app.osplit[type]);
  const n = $derived(Math.max($players, os?.p0 || 1));
  const pl = $derived(os?.split[n]);
  const fills = $derived(agg(rec.filter((r) => !/Herba/.test(r))));
  const herba = $derived(agg(rec.filter((r) => /Herba/.test(r))));
  const mine = $derived(pk(rec.filter((r) => /Herba/.test(r)).map((r) => r.split(' ')[0]).join('+')));
  const alts = $derived(Object.entries(solved[type] ?? {}).filter(([k]) => k !== mine).map(([k, r]) => ({ k, r, ok: !hasStock($herbaStock) || afford(k, $herbaStock) })).sort((a, b) => Number(b.ok) - Number(a.ok) || rcost(a.r) - rcost(b.r)));
  const a = $derived(oddsFor({ charm: $charm, sparkling: true }));
  const b = $derived(oddsFor({ charm: $charm }));
  const hab = $derived(ctx && z ? [...habitat(ctl.app, ctx, ctl.region)].map((c) => CLSNAME[c]).join(', ') : '');
  const grp = $derived(info?.g ? `${info.g.page}${info.g.section && !/Pok/.test(info.g.section) ? ' › ' + info.g.section : ''} · ${info.g.biome}` : '');
  const cs = $derived(ctx && info ? comps(ctl.app, ctx, info) : []);
  let copied = $state('');

  function agg(l: string[]): [string, number][] { const m: Record<string, number> = {}; l.forEach((x) => (m[x] = (m[x] ?? 0) + 1)); return Object.entries(m); }
  function setNote(v: string) { notes.update((m) => { const c = { ...m }; if (v.trim()) c[nk0] = v; else delete c[nk0]; return c; }); }
  async function copyNotes() { try { await navigator.clipboard.writeText(JSON.stringify($notes, null, 2)); copied = 'Copied ✓'; } catch { copied = 'Copy failed'; } }
</script>

{#if !z || !info || !ctl.target}
  <div class="note">Pick a Pokémon, then click a numbered zone on the map or in the list.</div>
{:else}
  <h1><span class="znum" style="display:inline-flex;vertical-align:middle;width:26px;height:26px;font-size:13px">{z.n}</span> {tn} · {ctl.app.pages[z.area]}{#if z.confArea < 0.5} <small>(approx. area)</small>{/if}</h1>
  <span class="badge {z.tier === 'iso' ? 'iso' : 'near'}">{z.tier === 'iso' ? 'Isolated' : `Not isolated · ${info.comp} competitor${info.comp > 1 ? 's' : ''}`}</span> <span class="badge shared">{cap(type)} Encounter</span>
  {#if z.tier === 'iso'}
    <div class="stat ok"><b>✔ Fully isolated</b><div class="note">With {cap(type)} Encounter Power, {tn} is the only Pokémon that can spawn in this zone.</div></div>
  {:else}
    <div class="stat warn"><b>⚠ Not fully isolated</b><div class="note">{cap(type)} Encounter Power also lets these Pokémon spawn here, so only about <b>{Math.round(info.share.frac * 100)}%</b> of {cap(type)} spawns here would be {tn}{known ? '' : ' (weights estimated)'}:</div>
      <div style="margin-top:6px">{#each [...info.pool].sort((x, y) => Number(isT(y.k)) - Number(isT(x.k))) as p (p.k)}<span class="ing fill" class:me={isT(p.k)}><MonPeek mon={svMon(S[p.k])}><Sprite file={S[p.k].shiny} size={28} />{cap(S[p.k].name)}</MonPeek> · {Math.round((wOf(p) / tot) * 100)}%</span>{/each}</div></div>
  {/if}
  <div class="dir"><b>Where to stand</b><div style="margin-top:4px">Inside the <b>{z.tier === 'iso' ? 'gold' : 'orange'} shaded area</b> on the map ({z.pct.toFixed(1)}% of the region), at least the safety margin away from its white outline. Terrain: {hab}.</div></div>

  <h2>Spot notes</h2>
  {#if cur[nk0]}<div class="stat ok" style="margin-top:0"><b>Curated</b><div class="note" style="color:var(--txt)">{cur[nk0].where}</div><div class="note">{cur[nk0].src ?? ''}</div></div>{/if}
  <textarea class="notebox" rows="3" placeholder="Your own spot notes for {tn} (saved in this browser)…" value={$notes[nk0] ?? ''} oninput={(e) => setNote(e.currentTarget.value)}></textarea>
  <div class="note"><button class="chip" style="padding:3px 8px;font-size:12px" onclick={copyNotes}>{copied || 'Copy my notes (JSON)'}</button></div>
  <details style="margin-top:6px"><summary class="note">Community sheet directions ({guide.length})</summary>
    {#each guide as x}<div style="margin-top:4px">{x.where} <span class="note">· {x.sandwich || ''} · sheet {x.src}/{x.tab}</span></div>
    {:else}<div class="note">No written directions in the community sheets for this Pokémon.</div>{/each}
  </details>

  <h2>{cap(type)}-type pool this sandwich forces</h2>
  <div class="pool">{#each info.pool as p (p.k)}<div class="seg2" style="flex:{wOf(p)};background:{isT(p.k) ? '#fbbf24' : TCOL[type] + '66'}" title={cap(S[p.k].name)}>{#if wOf(p) / tot > 0.12}<Sprite file={S[p.k].shiny} size={30} />{/if}</div>{/each}</div>
  <table class="pt"><tbody>{#each info.pool as p (p.k)}<tr class:me={isT(p.k)}><td><MonPeek mon={svMon(S[p.k])}><Sprite file={S[p.k].shiny} size={36} /></MonPeek></td><td><b>{cap(S[p.k].name)}</b>{#if isT(p.k)} <small>(target)</small>{/if}</td><td>{#each S[p.k].types as t}<TypeChip {t} />{' '}{/each}</td><td class="r">{Math.round((wOf(p) / tot) * 100)}%</td></tr>{/each}</tbody></table>
  {#if info.other.length}<div class="note">Won't spawn with {cap(type)} Encounter: {info.other.map((o) => cap(S[o.k].name)).join(', ')}</div>{/if}
  {#if z.tier !== 'iso' && cs.length}<div class="note" style="margin-top:4px">Competitors here: {cs.map((c) => `${c.name} (${c.pct}%)`).join(', ')}</div>{/if}

  <h2>Sandwich</h2>
  <button class="bigbtn" onclick={() => openPlanner(type)}><span>🧮</span><span><b>Open Herba planner</b><small>Plan sandwiches from your Herba Mystica stock · saves automatically</small></span><span class="arr">›</span></button>
  <div class="odds" style="margin:0 0 6px">✨ <span class="big">1 in {fmtN(a.one)}</span> with Sparkling Power Lv.3{$charm ? ' + Shiny Charm' : ''} · 50% by ~{fmtN(a.half)} encounters, 90% by ~{fmtN(a.ninety)} <br />Without the sandwich: 1 in {fmtN(b.one)}</div>
  <div class="card">
    {#if n > 1 && pl}
      {#if n > $players}<div class="note" style="margin:6px 0">This recipe needs at least {n} players.</div>{/if}
      <div class="plc">{#each pl as p, i}<div class="pcard"><div class="ph">Player {i + 1}</div>
        <div class="prow"><span class="lbl">Fillings <small>({p.f.length}/6)</small></span><div class="items"><Items names={p.f} extras={p.xf} /></div></div>
        <div class="prow"><span class="lbl">Condiments <small>({p.c.length}/4)</small></span><div class="items"><Items names={p.c} extras={p.xc} /></div></div></div>{/each}</div>
      {@render xnote()}
    {:else}
      <table class="sw"><thead><tr><th colspan="2">Ingredient</th><th>Kind</th><th class="r">Qty</th></tr></thead><tbody>
        {#each fills as [nm, c]}<tr><td class="ci"><Icon name={nm} /></td><td>{nm}</td><td><span class="k">Filling</span></td><td class="r">{c}</td></tr>{/each}
        {#each herba as [nm, c]}<tr><td class="ci"><Icon name={nm} /></td><td><b>{nm}</b></td><td><span class="k h">Herba</span></td><td class="r">{c}</td></tr>{/each}</tbody></table>
    {/if}
    <table class="sw pw"><thead><tr><th>Meal power</th><th>Type</th><th class="r">Level</th></tr></thead><tbody>
      {#each ['✨ Sparkling', '🎯 Encounter', '🏅 Title'] as nm}<tr><td>{nm}</td><td><TypeChip t={type} /></td><td class="r">3</td></tr>{/each}</tbody></table>
    {#if alts.length}
      <details style="margin-top:10px"><summary><b>Other Herba combinations ({alts.length})</b> <span class="note">{hasStock($herbaStock) ? 'dimmed = beyond your stock' : 'when you run low on one kind'}</span></summary>
        <div class="note" style="margin-top:6px">Add these (plus bread):</div>
        <div class="altlist">{#each alts as { k, r, ok }, ix (k)}
          <div class="altitem" style={ok ? '' : 'opacity:.4'}><div class="althead"><span class="num">{ix + 1}</span>{#each k.split('+') as h, hi}{#if hi}<span class="plus">+</span>{/if}<span class="hp"><Icon name="{h} Herba Mystica" />{h}</span>{/each}</div>
            <div class="altbody"><RecipeRows {r} players={$players} />{#if !ok}<div class="note">not enough Herba in your stock</div>{/if}</div></div>{/each}</div>
        {#if $players > 1}{@render xnote()}{/if}
        <div class="note" style="margin-top:6px">Computed with the sandwich simulator's formulas (my port reproduces all 18 official recipes and 272 community recipes) — each gives Sparkling, Encounter and Title Lv.3 of this type. "×N" = how many of that ingredient. Use the Herba planner (button above) to plan Herba across several types.</div>
      </details>
    {/if}
    <div class="note" style="margin-top:6px">Recipe from pokemon.com (one filling + 2 Herba Mystica). Sparkling activates only with 2+ Herba.</div>
  </div>
  {#if z.fell}<div class="note" style="margin-top:8px">⚠ This zone is smaller than your safety margin — there is little room to stand clear of its edge.</div>{/if}
  <div class="note" style="margin-top:10px"><b>Predicted, not verified.</b> Zone = Serebii spawn cell where the {cap(type)} pool is only {tn}, clipped to terrain where it lives{info.matched ? ', with time-of-day weights' : ''}. Table: {#if info.g}{grp} <small>({Math.round((info.t.j ?? 0) * 100)}% match)</small>{:else}not matched to a specific Bulbapedia table → weights estimated equal{ctl.time !== 'any' ? '; time of day uses region-wide spawn times, so a Pokémon that is only absent at this hour in some spots may still be counted as a competitor' : ''}{/if}</div>
{/if}

{#snippet xnote()}<div class="note" style="margin-top:4px"><i class="xi">extra</i> = doesn't change the meal powers; it's only there because every player must add at least 1 filling and 1 condiment.</div>{/snippet}
