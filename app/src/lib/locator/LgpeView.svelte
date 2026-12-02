<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import Sprite from '#lib/components/Sprite.svelte';
  import LocatorMap from '#lib/components/LocatorMap.svelte';
  import { kantoMap } from '#lib/lgpe/map';
  import MonPeek from '#lib/components/MonPeek.svelte';
  import { kantoPlaces } from '#lib/peek';
  import { loadJSON } from '#lib/data';
  import { lgVersion } from '#lib/lgpe/store';
  import { findSpecies, areasOf, inVersion, byRateThenLevel, type LgData, type Version } from '#lib/lgpe/logic';

  let data = $state<LgData | null>(null);
  let failed = $state(false);
  let query = $state('');
  let selected = $state('route1');

  onMount(() => { loadJSON<LgData>('data/lgpe_locations.json').then((d) => (data = d), () => (failed = true)); });

  const VERS: [Version, string][] = [['both', 'Both games'], ['P', 'Pikachu'], ['E', 'Eevee']];
  const found = $derived(data ? findSpecies(data, query, $lgVersion) : []);
  const lit = $derived(areasOf(found));
  const area = $derived(data?.areas.find((a) => a.id === selected) ?? null);
  const none = $derived(data?.other.find((a) => a.id === selected) ?? null);
  const pick = (id: string) => (selected = id);
  const hitsFor = (d: number) => (data ? (findSpecies(data, String(d), $lgVersion).find((f) => f.d === d)?.hits ?? []) : []);
  const showAllVer = $derived($lgVersion === 'both');
</script>

<div class="view">
  <h2 class="mh">Let's Go map <span class="tag">where to find each Pokémon in Kanto</span></h2>
  <div class="note">Search a Pokémon to light up the areas where it spawns, or click an area to see everything that spawns there, most common first. Pick your game to hide the other version's exclusives.</div>

  {#if failed}<div class="note" style="margin-top:12px">Could not load the location data. Reload the page to try again.</div>
  {:else if !data}<div class="note" style="margin-top:12px">Loading…</div>
  {:else}
  <div class="seg" style="margin-top:12px">
    {#each VERS as [v, t] (v)}<button class:on={$lgVersion === v} onclick={() => lgVersion.set(v)}>{t}</button>{/each}
  </div>

  <div class="grid">
    <section class="card">
      <input class="search" placeholder="Pokémon name or dex number" bind:value={query} />
      {#if query.trim() && !found.length}<div class="mut" style="margin-top:8px">Not listed as a wild spawn in {$lgVersion === 'both' ? 'either game' : 'this game'}. It may be a gift, trade, evolution or fixed encounter.</div>{/if}
      {#each found as f (f.d)}
        <div class="hit">
          <Sprite file={`${f.d}.png`} size={44} shiny={false} />
          <div>
            <MonPeek mon={{ d: f.d, n: f.n, file: `${f.d}.png` }} places={() => kantoPlaces(f.hits, showAllVer)} note={showAllVer ? undefined : 'this game'} onplace={pick}><b>{f.n}</b></MonPeek>
            <ul>
              {#each f.hits as h, i (i)}
                <li>
                  <button class="lnk" onclick={() => pick(h.area.id)}>{h.area.name}{h.part ? ` (${h.part})` : ''}</button>
                  · {h.kind}{h.mon.r ? ` ${h.mon.r}` : ''} · Lv {h.mon.l}{#if showAllVer && h.mon.v !== 'B'} <span class="vtag {h.mon.v === 'P' ? 'pikachu' : 'eevee'}">{h.mon.v === 'P' ? 'Pikachu only' : 'Eevee only'}</span>{/if}
                </li>
              {/each}
            </ul>
          </div>
        </div>
      {/each}
      <LocatorMap map={kantoMap(data)} region={selected} litRegions={lit} onregion={pick} onloc={pick} />
      <div class="mut" style="margin-top:6px">Gold areas have your search. Hatched roads are Johto and aren't in the game (hover for details). Map image: Serebii.net / Game Freak.</div>
    </section>

    <section class="card">
      {#if area}
        <h3>{area.name}</h3>
        {#each area.parts as p, pi (pi)}
          {#if p.name}<h4>{p.name}</h4>{/if}
          {#each p.groups as g, gi (gi)}
            {@const rows = g.mons.filter((m) => inVersion(m, $lgVersion)).sort(byRateThenLevel)}
            {#if rows.length}
              <div class="lbl">{g.kind}</div>
              <table class="mk">
                <tbody>
                  {#each rows as m, mi (mi)}
                    <tr>
                      <td colspan="1"><MonPeek mon={{ d: m.d, n: m.n, file: `${m.d}.png` }} places={() => kantoPlaces(hitsFor(m.d), showAllVer)} note={showAllVer ? undefined : 'this game'} onplace={pick}><Sprite file={`${m.d}.png`} size={32} shiny={false} /></MonPeek></td>
                      <td>{m.n}{#if showAllVer && m.v !== 'B'} <span class="vtag {m.v === 'P' ? 'pikachu' : 'eevee'}">{m.v === 'P' ? 'Pikachu' : 'Eevee'}</span>{/if}</td>
                      <td class="r">{m.r || 'rare'}</td>
                      <td class="r">Lv {m.l}</td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            {/if}
          {/each}
        {/each}
      {:else if none}
        <h3>{none.name}</h3>
        <div class="mut">{none.town ? 'No wild Pokémon spawn in towns and cities.' : "This place isn't part of Let's Go, so there are no spawns to show."}</div>
      {/if}
    </section>
  </div>

  <section class="card">
    <h3>Good to know</h3>
    <ul class="info">
      <li>Pokémon appear in the overworld, so a "rate" is the share of spawns on that route. Rare spawns have no listed rate and appear much less often; Lures and a high catch combo make them more likely.</li>
      <li>Some Pokémon only spawn in one game. Pick yours above, or leave it on both to see the tags.</li>
      <li>Wild Pokémon that aren't listed (starters, your partner Pokémon, gifts, trades and fixed story encounters) are not in these tables.</li>
      <li>Looking for a shiny? Use the <a href={resolve('/combo', {})}>catch combo</a> page for the odds.</li>
    </ul>
  </section>

  <section class="card">
    <h3>Credits</h3>
    <div class="mut">Spawn tables and the map image come from <a href="https://www.serebii.net/pokearth/kanto/" target="_blank" rel="noopener">Serebii.net's Pokéarth Kanto pages</a>, checked against Serebii's rare spawn and version exclusives pages. Pokémon and the map artwork belong to Nintendo, Game Freak and The Pokémon Company.</div>
  </section>
  {/if}
</div>

<style>
  .mh { font-size: 17px; margin: 18px 0 0; text-transform: none; letter-spacing: 0; color: var(--txt); }
  .view > section { margin-top: 14px; }
  .tag { font-size: 12px; font-weight: 600; color: var(--mut); margin-left: 6px; }
  .grid { display: grid; grid-template-columns: minmax(300px, 1fr) minmax(280px, 1fr); gap: 14px; margin-top: 14px; align-items: start; }
  @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } }
  .card { padding: 14px; }
  .card h3 { margin: 0 0 8px; font-size: 15px; }
  .card h4 { margin: 10px 0 2px; font-size: 13px; color: var(--mut); }
  .mut { color: var(--mut); font-size: 12px; }
  .lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--mut); margin-top: 10px; }
  .search { width: 100%; box-sizing: border-box; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); font: inherit; margin-bottom: 10px; }
  .hit { display: flex; gap: 10px; align-items: flex-start; margin: 8px 0 12px; }
  .hit ul, .info { margin: 4px 0 0; padding-left: 16px; font-size: 12px; display: grid; gap: 4px; }
  .info { font-size: 13px; gap: 6px; }
  .lnk { background: none; border: 0; padding: 0; color: var(--acc); cursor: pointer; font: inherit; text-decoration: underline; }
  .mk { width: 100%; border-collapse: collapse; font-size: 13px; }
  .mk td { padding: 2px 6px; border-bottom: 1px solid #1f2a46; }
  .r { text-align: right; white-space: nowrap; }
  .view a { color: var(--acc); }
</style>
