<script lang="ts">
  import LocatorLayout from './LocatorLayout.svelte';
  import { takeQuery } from './games';
  import AreaChips from './AreaChips.svelte';
  import VersionTag from './VersionTag.svelte';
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

  let data = $state<WildData | null>(null);
  let failed = $state(false);
  let query = $state(takeQuery());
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
</script>

<LocatorLayout bind:query placeholder="Pokémon name or dex number" selKey={selected} title="Sword/Shield wild spawns" tag="where and in what weather" loading={!data} {failed}
  blurb="Search a Pokémon to see where it spawns in the wild, with its rate and level, or browse a location. Lists are sorted by the highest rate first, then the highest level. Hover a Pokémon to see its dex number, its normal and shiny forms side by side, and where it spawns. The weather filter narrows the lists to one kind of weather.">
  {#snippet options()}
    <div class="seg">
      {#each GAMES as [v, t] (v)}<button class:on={$swGame === v} onclick={() => swGame.set(v)}>{t}</button>{/each}
    </div>
    <select class="wxsel" aria-label="Weather" value={$swWeather ?? ''} onchange={(e) => swWeather.set(e.currentTarget.value === '' ? null : +e.currentTarget.value)}>
      <option value="">Any weather</option>
      {#each data!.weathers.slice(1) as _, i (i)}<option value={i + 1}>{weatherName(data!, i + 1)}</option>{/each}
    </select>
  {/snippet}

  {#snippet results()}
    {#if data}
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
                · {h.method} · <b>{rateText(h.rate)}</b> · Lv {levelText(h.lo, h.hi)} · <span class="mut">{weatherLabel(data, h.loc, h.weathers)}</span>{#if both && h.games !== 'B'} <VersionTag v={h.games === 'S' ? 'sword' : 'shield'} only />{/if}
              </li>
            {/each}
          </ul>
        </div>
      </div>
    {/each}
    {/if}
  {/snippet}

  {#snippet map()}
    {#if data}
    <LocatorMap map={GALAR_MAP} {region} selectedLoc={selected} {litRegions} {litLocs} onregion={pickRegion} onloc={pickLoc} />
    <div class="mut" style="margin-top:6px">The circles on the zoomed maps mark the zone squares on the in-game map, so they are close but not exact. Map images: Serebii.net and in-game screenshots, Game Freak.</div>
    {/if}
  {/snippet}

  {#snippet picker()}
    {#if data}
    <div class="seg">
      {#each regionIds as r (r)}<button class:on={region === r} onclick={() => pickRegion(r)}>{data.regions[r]}</button>{/each}
    </div>
    <h3>{data.regions[region]}</h3>
    <AreaChips items={locs} selected={selected} lit={litLocs} onselect={(id) => (selected = id)} />
    {/if}
  {/snippet}

  {#snippet detail()}
    {#if data}
    {#if loc}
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
              <td><span class="nm"><MonPeek mon={m} places={() => wildPlaces(data!, e[0], $swGame, $swWeather)} note={filterNote} onplace={pickLoc}><Sprite file={m.file} size={32} shiny={false} /> {label(m)}</MonPeek>{#if both && e[4] !== 'B'} <VersionTag v={e[4] === 'S' ? 'sword' : 'shield'} />{/if}</span></td>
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
    {/if}
    {/if}
  {/snippet}

  {#snippet credits()}
    Spawn tables come from <a href="https://www.serebii.net/pokearth/galar/" target="_blank" rel="noopener">Serebii.net's Galar Pokéarth</a>, which lists them as Sword and Shield spawn rates by weather. Gift Pokémon and static encounters are not included. Pokémon and the map artwork belong to Nintendo, Game Freak and The Pokémon Company.
  {/snippet}
</LocatorLayout>

<style>
  .wx { flex-wrap: wrap; }
  .wxsel { font: inherit; font-weight: 700; color: var(--txt); background: var(--panel2); border: 1px solid var(--line); border-radius: 12px; padding: 8px 10px; cursor: pointer; }
  .wl { font-weight: 600; color: var(--txt); background: var(--panel2); border-radius: 6px; padding: 1px 6px; margin-left: 4px; }
  .mk tr.found td { background: rgba(255, 213, 74, 0.18); }
  .nm { display: inline-flex; align-items: center; gap: 6px; }
</style>
