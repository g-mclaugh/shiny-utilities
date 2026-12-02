<script lang="ts">
  import { onMount } from 'svelte';
  import Sprite from '#lib/components/Sprite.svelte';
  import LocatorMap from '#lib/components/LocatorMap.svelte';
  import { GALAR_MAP } from '#lib/swsh/zones';
  import MonPeek from '#lib/components/MonPeek.svelte';
  import { wildPlaces } from '#lib/peek';
  import { loadJSON } from '#lib/data';
  import { swGame, swWeather } from '#lib/swsh/store';
  import { label, type Game } from '#lib/swsh/logic';
  import { findSpawns, regionsOf, locationsOf, sectionsFor, weatherLabel, weatherName, hasWeather, levelText, rateText, type WildData } from '#lib/swsh/wild';

  let { onmode }: { onmode: (m: 'wild' | 'dens') => void } = $props();
  let data = $state<WildData | null>(null);
  let failed = $state(false);
  let query = $state('');
  let region = $state('galar');
  let selected = $state<string | null>(null);

  onMount(() => { loadJSON<WildData>('data/swsh_wild.json').then((d) => (data = d), () => (failed = true)); });

  const GAMES: [Game, string][] = [['both', 'Both games'], ['sword', 'Sword'], ['shield', 'Shield']];
  const found = $derived(data ? findSpawns(data, query, $swGame, $swWeather) : []);
  const litRegions = $derived(regionsOf(found));
  const litLocs = $derived(new Set(locationsOf(found)));
  const regionIds = $derived(data ? Object.keys(data.regions) : []);
  const locs = $derived(data ? data.locations.filter((l) => l.region === region) : []);
  const loc = $derived(data?.locations.find((l) => l.id === selected) ?? null);
  /** A location with weather shows one weather at a time (the filter, or its first weather when the filter is "any"). */
  const locWeathers = $derived(loc ? [...new Set(loc.g.map((g) => g.w).filter((w) => w > 0))].sort((a, b) => a - b) : []);
  const eff = $derived(loc && locWeathers.length ? ($swWeather !== null && locWeathers.includes($swWeather) ? $swWeather : $swWeather === null ? locWeathers[0] : $swWeather) : $swWeather);
  const sections = $derived(data && loc ? sectionsFor(data, loc, $swGame, eff) : []);
  const pickRegion = (r: string) => { region = r; selected = null; };
  const pickLoc = (id: string) => { const l = data?.locations.find((x) => x.id === id); if (l) { region = l.region; selected = id; } };
  const both = $derived($swGame === 'both');
  const filterNote = $derived($swGame !== 'both' || $swWeather !== null ? 'current game and weather' : undefined);
  const vname = (v: string) => (v === 'S' ? 'Sword' : 'Shield');
</script>

<div class="view">
  <h2 class="mh">Sword/Shield wild spawns <span class="tag">where and in what weather</span></h2>
  <div class="note">Search a Pokémon to see where it spawns in the wild, with its rate and level, or browse a location. Lists are sorted by the highest rate first, then the highest level. Hover or click a Pokémon to see its dex number, its normal and shiny forms side by side, and where it spawns. The weather filter narrows the lists to one kind of weather. Looking for raid dens? <button type="button" class="lnk" onclick={() => onmode('dens')}>Sword/Shield dens</button>.</div>

  {#if failed}<div class="note" style="margin-top:12px">Could not load the spawn data. Reload the page to try again.</div>
  {:else if !data}<div class="note" style="margin-top:12px">Loading…</div>
  {:else}
  <div class="filters">
    <div class="seg">
      {#each GAMES as [v, t] (v)}<button class:on={$swGame === v} onclick={() => swGame.set(v)}>{t}</button>{/each}
    </div>
    <div class="seg wx" aria-label="Weather">
      <button class:on={$swWeather === null} onclick={() => swWeather.set(null)}>Any weather</button>
      {#each data.weathers.slice(1) as _, i (i)}<button class:on={$swWeather === i + 1} onclick={() => swWeather.set(i + 1)}>{weatherName(data, i + 1)}</button>{/each}
    </div>
  </div>

  <section class="card">
    <input class="search" placeholder="Pokémon name or dex number" bind:value={query} />
    {#if query.trim() && !found.length}<div class="mut">Not found in the wild{$swGame === 'both' ? '' : ' in this game'}{$swWeather ? ` in ${weatherName(data, $swWeather).toLowerCase()} weather` : ''}. It may be a raid den Pokémon, a gift or a Max Lair reward instead.</div>{/if}
    {#each found as f (f.key)}
      <div class="hit">
        <Sprite file={f.mon.file} size={44} shiny={false} />
        <div>
          <MonPeek mon={f.mon} places={() => wildPlaces(data!, f.key, $swGame, $swWeather)} note={filterNote} onplace={pickLoc}><b>{label(f.mon)}</b></MonPeek> <span class="mut">{f.hits.length} spawn{f.hits.length === 1 ? '' : 's'}</span>
          <ul>
            {#each f.hits as h, i (i)}
              <li>
                <button class="lnk" onclick={() => pickLoc(h.loc.id)}>{h.loc.name}</button>{#if h.area && h.area !== 'Main Area'} <span class="mut">({h.area})</span>{/if}
                · {h.method} · <b>{rateText(h.rate)}</b> · Lv {levelText(h.lo, h.hi)} · <span class="mut">{weatherLabel(data, h.loc, h.weathers)}</span>{#if both && h.games !== 'B'} <span class="vtag {h.games === 'S' ? 'sword' : 'shield'}">{vname(h.games)} only</span>{/if}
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
        {#each regionIds as r (r)}<button class:on={region === r} onclick={() => pickRegion(r)}>{data.regions[r]}</button>{/each}
      </div>
      <h3>{data.regions[region]}</h3>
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
      <h3>{loc.name} <span class="tag">{data.regions[loc.region]}</span></h3>
      {#if !hasWeather(loc)}<div class="mut">Weather doesn't change what spawns here.</div>
      {:else}
        <div class="seg wx" aria-label="Weather at this location">
          {#each locWeathers as w (w)}<button class:on={eff === w} onclick={() => swWeather.set(w)}>{weatherName(data, w)}</button>{/each}
        </div>
        {#if eff !== null && !locWeathers.includes(eff)}<div class="mut" style="margin-top:6px">This location has no {weatherName(data, eff).toLowerCase()} weather.</div>{/if}
      {/if}
      {#each sections as s, si (si)}
        <h4>{s.method}{#if s.area && s.area !== 'Main Area'} · {s.area}{/if} <span class="wl">{weatherLabel(data, loc, s.weathers)}</span></h4>
        <table class="mk">
          <thead><tr><th>Pokémon</th><th class="r">Rate</th><th class="r">Level</th></tr></thead>
          <tbody>
            {#each s.entries as e, ei (ei)}
              {@const m = data.mons[e[0]]}
              <tr class:found={found.some((f) => f.key === e[0])}>
                <td><span class="nm"><MonPeek mon={m} places={() => wildPlaces(data!, e[0], $swGame, $swWeather)} note={filterNote} onplace={pickLoc}><Sprite file={m.file} size={32} shiny={false} /> {label(m)}</MonPeek>{#if both && e[4] !== 'B'} <span class="vtag {e[4] === 'S' ? 'sword' : 'shield'}">{vname(e[4])}</span>{/if}</span></td>
                <td class="r">{e[1] === null ? '–' : `${Math.round(e[1] * 100) / 100}%`}</td>
                <td class="r">{levelText(e[2], e[3])}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      {:else}
        <div class="mut">Nothing is listed here for this game{$swWeather ? ' and weather' : ''}.</div>
      {/each}
      {#if sections.some((s) => s.method.startsWith('Special'))}<div class="mut" style="margin-top:8px">Special overworld encounters are the stronger Pokémon that wander the area. They have a fixed level and Serebii lists no rate for them.</div>{/if}
    </section>
  {/if}

  <section class="card">
    <h3>Credits</h3>
    <div class="mut">Spawn tables come from <a href="https://www.serebii.net/pokearth/galar/" target="_blank" rel="noopener">Serebii.net's Galar Pokéarth</a>, which lists them as Sword and Shield spawn rates by weather. Gift Pokémon and static encounters are not included. Pokémon and the map artwork belong to Nintendo, Game Freak and The Pokémon Company.</div>
  </section>
  {/if}
</div>

<style>
  .mh { font-size: 17px; margin: 18px 0 0; text-transform: none; letter-spacing: 0; color: var(--txt); }
  .view > section, .view > .grid { margin-top: 14px; }
  .tag { font-size: 12px; font-weight: 600; color: var(--mut); margin-left: 6px; }
  .filters { display: grid; gap: 8px; margin-top: 12px; }
  .wx { flex-wrap: wrap; }
  .grid { display: grid; grid-template-columns: minmax(240px, 1fr) minmax(280px, 380px); gap: 14px; align-items: start; }
  @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } }
  .card { padding: 14px; }
  .card h3 { margin: 10px 0 8px; font-size: 15px; }
  .card h4 { margin: 14px 0 6px; font-size: 13px; color: var(--mut); }
  .wl { font-weight: 600; color: var(--txt); background: var(--panel2); border-radius: 6px; padding: 1px 6px; margin-left: 4px; }
  .mut { color: var(--mut); font-size: 12px; }
  .search { width: 100%; box-sizing: border-box; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); font: inherit; margin-bottom: 8px; }
  .hit { display: flex; gap: 10px; align-items: flex-start; margin: 8px 0 12px; }
  .hit ul { margin: 4px 0 0; padding-left: 16px; font-size: 12px; display: grid; gap: 3px; }
  .lnk { background: none; border: 0; padding: 0; color: var(--acc); cursor: pointer; font: inherit; text-decoration: underline; }
  .locs { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip.on { background: var(--acc); color: #0b1020; border-color: transparent; font-weight: 700; }
  .chip.lit { border-color: #ffb300; box-shadow: 0 0 0 1px #ffb300 inset; }
  table.mk { width: 100%; border-collapse: collapse; font-size: 13px; }
  .mk th { text-align: left; color: var(--mut); font-size: 11px; font-weight: 600; padding: 4px 6px; }
  .mk td { padding: 2px 6px; border-top: 1px solid var(--line); }
  .mk .r, .mk th.r { text-align: right; }
  .mk tr.found td { background: rgba(255, 213, 74, 0.18); }
  .nm { display: inline-flex; align-items: center; gap: 6px; }
  .view a { color: var(--acc); }
</style>
