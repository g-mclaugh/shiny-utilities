<script lang="ts">
  import { onMount } from 'svelte';
  import Sprite from '#lib/components/Sprite.svelte';
  import LocatorMap from '#lib/components/LocatorMap.svelte';
  import { GALAR_MAP } from '#lib/swsh/zones';
  import MonPeek from '#lib/components/MonPeek.svelte';
  import { denPlaces } from '#lib/peek';
  import { loadJSON } from '#lib/data';
  import { swGame } from '#lib/swsh/store';
  import { findDens, densOf, regionsOf, locationsOf, monsIn, gamesFor, label, type DenData, type Game } from '#lib/swsh/logic';

  let { onmode }: { onmode: (m: 'wild' | 'dens') => void } = $props();
  let data = $state<DenData | null>(null);
  let failed = $state(false);
  let query = $state('');
  let region = $state('galar');
  let selected = $state<string | null>(null);

  onMount(() => { loadJSON<DenData>('data/swsh_dens.json').then((d) => (data = d), () => (failed = true)); });

  const GAMES: [Game, string][] = [['both', 'Both games'], ['sword', 'Sword'], ['shield', 'Shield']];
  const found = $derived(data ? findDens(data, query, $swGame) : []);
  const litRegions = $derived(regionsOf(found));
  const litLocs = $derived(new Set(locationsOf(found)));
  const locs = $derived(data ? data.locations.filter((l) => l.region === region) : []);
  const loc = $derived(data?.locations.find((l) => l.id === selected) ?? null);
  const regionName = $derived(data?.regions.find((r) => r.id === region)?.name ?? '');
  const pickRegion = (r: string) => { region = r; selected = null; };
  const pickLoc = (id: string) => { const l = data?.locations.find((x) => x.id === id); if (l) { region = l.region; selected = id; } };
  const both = $derived($swGame === 'both');
</script>

<div class="view">
  <h2 class="mh">Sword/Shield raid dens <span class="tag">which dens spawn which Pokémon</span></h2>
  <div class="note">Search a Pokémon to see every den it can appear in, or browse a location. Each location has a common den (red beam) and a rare den (purple beam). Dens also change with Wild Area events and over time, so treat this as the standard list. Looking for wild Pokémon and weather? <button type="button" class="lnk" onclick={() => onmode('wild')}>Sword/Shield wild spawns</button>.</div>

  {#if failed}<div class="note" style="margin-top:12px">Could not load the den data. Reload the page to try again.</div>
  {:else if !data}<div class="note" style="margin-top:12px">Loading…</div>
  {:else}
  <div class="seg" style="margin-top:12px">
    {#each GAMES as [v, t] (v)}<button class:on={$swGame === v} onclick={() => swGame.set(v)}>{t}</button>{/each}
  </div>

  <section class="card">
    <input class="search" placeholder="Pokémon name or dex number" bind:value={query} />
    {#if query.trim() && !found.length}<div class="mut">Not in any den{$swGame === 'both' ? '' : ' in this game'}. It may be a wild spawn, a gift or a Dynamax Adventures reward instead.</div>{/if}
    {#each found as f (f.key)}
      <div class="hit">
        <Sprite file={f.mon.file} size={44} shiny={false} />
        <div>
          <MonPeek mon={f.mon} places={() => denPlaces(densOf(data!, f.key, $swGame), $swGame === 'both')} note={$swGame === 'both' ? undefined : 'this game'} onplace={pickLoc}><b>{label(f.mon)}</b></MonPeek> <span class="mut">{f.hits.length} den{f.hits.length === 1 ? '' : 's'}</span>
          <ul>
            {#each f.hits as h (`${h.loc.id}-${h.den.n}`)}
              <li>
                <button class="lnk" onclick={() => pickLoc(h.loc.id)}>{h.loc.name}</button>
                · Den {h.den.n} · {h.den.kind}{#if both && h.games !== 'both'} <span class="vtag {h.games}">{h.games === 'sword' ? 'Sword only' : 'Shield only'}</span>{/if}
              </li>
            {/each}
          </ul>
        </div>
      </div>
    {/each}
  </section>

  <div class="grid">
    <section class="card">
      <div class="seg">
        {#each data.regions as r (r.id)}<button class:on={region === r.id} onclick={() => pickRegion(r.id)}>{r.name}</button>{/each}
      </div>
      <h3>{regionName}</h3>
      <div class="locs">
        {#each locs as l (l.id)}
          <button class="chip" class:on={selected === l.id} class:lit={litLocs.has(l.id)} onclick={() => (selected = l.id)}>{l.name}</button>
        {/each}
      </div>
    </section>
    <section class="card">
      <LocatorMap map={GALAR_MAP} {region} selectedLoc={selected} {litRegions} {litLocs} onregion={pickRegion} onloc={pickLoc} />
      <div class="mut" style="margin-top:6px">The circles on the zoomed maps mark the zone squares on the in-game map, so they are close but not exact. Map images: Serebii.net and in-game screenshots, Game Freak.</div>
    </section>
  </div>

  {#if loc}
    <section class="card">
      <h3>{loc.name} <span class="tag">{regionName}</span></h3>
      {#each loc.dens as d (d.n)}
        <h4>Den {d.n} · {d.kind === 'common' ? 'Common (red beam)' : 'Rare (purple beam)'}</h4>
        <div class="mons">
          {#each monsIn(d, $swGame) as k (k)}
            {@const m = data.mons[k]}
            <div class="mon" class:hit={found.some((f) => f.key === k)}>
              <MonPeek mon={m} places={() => denPlaces(densOf(data!, k, $swGame), $swGame === 'both')} note={$swGame === 'both' ? undefined : 'this game'} onplace={pickLoc}><Sprite file={m.file} size={40} shiny={false} /> {label(m)}</MonPeek>
              <span>{#if both && gamesFor(d, k) !== 'both'} <span class="vtag {gamesFor(d, k)}">{gamesFor(d, k) === 'sword' ? 'Sword' : 'Shield'}</span>{/if}</span>
            </div>
          {/each}
        </div>
      {/each}
      <div class="mut" style="margin-top:8px">Which star levels each Pokémon appears at is on Serebii's den pages.</div>
    </section>
  {/if}

  <section class="card">
    <h3>Credits</h3>
    <div class="mut">Den contents come from <a href="https://www.serebii.net/swordshield/maxraidbattledens.shtml" target="_blank" rel="noopener">Serebii.net's Max Raid Battle den list</a>. Pokémon and the map artwork belong to Nintendo, Game Freak and The Pokémon Company.</div>
  </section>
  {/if}
</div>

<style>
  .mh { font-size: 17px; margin: 18px 0 0; text-transform: none; letter-spacing: 0; color: var(--txt); }
  .view > section, .view > .grid { margin-top: 14px; }
  .tag { font-size: 12px; font-weight: 600; color: var(--mut); margin-left: 6px; }
  .grid { display: grid; grid-template-columns: minmax(240px, 1fr) minmax(280px, 380px); gap: 14px; align-items: start; }
  @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } }
  .card { padding: 14px; }
  .card h3 { margin: 10px 0 8px; font-size: 15px; }
  .card h4 { margin: 12px 0 6px; font-size: 13px; color: var(--mut); }
  .mut { color: var(--mut); font-size: 12px; }
  .search { width: 100%; box-sizing: border-box; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); font: inherit; margin-bottom: 8px; }
  .hit { display: flex; gap: 10px; align-items: flex-start; margin: 8px 0 12px; }
  .hit ul { margin: 4px 0 0; padding-left: 16px; font-size: 12px; display: grid; gap: 3px; }
  .lnk { background: none; border: 0; padding: 0; color: var(--acc); cursor: pointer; font: inherit; text-decoration: underline; }
  .locs { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip.on { background: var(--acc); color: #0b1020; border-color: transparent; font-weight: 700; }
  .chip.lit { border-color: #ffb300; box-shadow: 0 0 0 1px #ffb300 inset; }
  .mons { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 4px 8px; }
  .mon { display: flex; align-items: center; gap: 6px; font-size: 12px; border-radius: 8px; padding: 0 4px; }
  .mon.hit { background: rgba(255, 213, 74, 0.18); }
  .view a { color: var(--acc); }
</style>
