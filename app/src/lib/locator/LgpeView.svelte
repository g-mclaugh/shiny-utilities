<script lang="ts">
  import SearchBox from './SearchBox.svelte';
  import AreaChips from './AreaChips.svelte';
  import LocatorLayout from './LocatorLayout.svelte';
  import { takeQuery } from './games';
  import VersionTag from './VersionTag.svelte';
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
  let query = $state(takeQuery());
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

<LocatorLayout title="Let's Go map" tag="where to find each Pokémon in Kanto" loading={!data} {failed}
  blurb="Search a Pokémon to light up the areas where it spawns, or click an area to see everything that spawns there, most common first. Pick your game to hide the other version's exclusives.">
  {#snippet options()}
    <div class="seg">
      {#each VERS as [v, t] (v)}<button class:on={$lgVersion === v} onclick={() => lgVersion.set(v)}>{t}</button>{/each}
    </div>
  {/snippet}

  {#snippet search()}
    <SearchBox bind:value={query} placeholder="Pokémon name or dex number" />
    {#if query.trim() && !found.length}<div class="mut">Not listed as a wild spawn in {$lgVersion === 'both' ? 'either game' : 'this game'}. It may be a gift, trade, evolution or fixed encounter.</div>{/if}
    {#each found as f (f.d)}
      <div class="hit">
        <Sprite file={`${f.d}.png`} size={44} shiny={false} />
        <div>
          <MonPeek mon={{ d: f.d, n: f.n, file: `${f.d}.png` }} places={() => kantoPlaces(f.hits, showAllVer)} note={showAllVer ? undefined : 'this game'} onplace={pick}><b>{f.n}</b></MonPeek>
          <ul>
            {#each f.hits as h, i (i)}
              <li>
                <button class="lnk" onclick={() => pick(h.area.id)}>{h.area.name}{h.part ? ` (${h.part})` : ''}</button>
                · {h.kind}{h.mon.r ? ` ${h.mon.r}` : ''} · Lv {h.mon.l}{#if showAllVer && h.mon.v !== 'B'} <VersionTag v={h.mon.v === 'P' ? 'pikachu' : 'eevee'} only />{/if}
              </li>
            {/each}
          </ul>
        </div>
      </div>
    {/each}
  {/snippet}

  {#snippet map()}
    <LocatorMap map={kantoMap(data!)} region={selected} litRegions={lit} onregion={pick} onloc={pick} />
    <div class="mut" style="margin-top:6px">Gold areas have your search. Hatched roads are Johto and aren't in the game (hover for details). Map image: Serebii.net / Game Freak.</div>
  {/snippet}

  {#snippet picker()}
    <h3>Areas</h3>
    <AreaChips items={data!.areas.map((a) => ({ id: a.id, name: a.name }))} selected={selected} lit={new Set(lit)} onselect={pick} />
  {/snippet}

  {#snippet detail()}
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
                    <td>{m.n}{#if showAllVer && m.v !== 'B'} <VersionTag v={m.v === 'P' ? 'pikachu' : 'eevee'} />{/if}</td>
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
  {/snippet}

  {#snippet more()}
    <section class="card">
      <h3>Good to know</h3>
      <ul class="info">
        <li>Pokémon appear in the overworld, so a "rate" is the share of spawns on that route. Rare spawns have no listed rate and appear much less often; Lures and a high catch combo make them more likely.</li>
        <li>Some Pokémon only spawn in one game. Pick yours above, or leave it on both to see the tags.</li>
        <li>Wild Pokémon that aren't listed (starters, your partner Pokémon, gifts, trades and fixed story encounters) are not in these tables.</li>
        <li>Looking for a shiny? Use the <a href={resolve('/combo', {})}>catch combo</a> page for the odds.</li>
      </ul>
    </section>
  {/snippet}

  {#snippet credits()}
    Spawn tables and the map image come from <a href="https://www.serebii.net/pokearth/kanto/" target="_blank" rel="noopener">Serebii.net's Pokéarth Kanto pages</a>, checked against Serebii's rare spawn and version exclusives pages.
  {/snippet}
</LocatorLayout>

<style>
  .lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--mut); margin-top: 10px; }
  .info { margin: 0; padding-left: 18px; font-size: 13px; display: grid; gap: 6px; }
</style>
