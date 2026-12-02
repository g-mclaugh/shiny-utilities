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
  import { denPlaces } from '#lib/peek';
  import { loadJSON } from '#lib/data';
  import { asset } from '#lib/config';
  import { swGame } from '#lib/swsh/store';
  import { findDens, densOf, regionsOf, locationsOf, monsIn, gamesFor, label, type DenData, type Game } from '#lib/swsh/logic';

  let data = $state<DenData | null>(null);
  let failed = $state(false);
  let query = $state(takeQuery());
  let region = $state('galar');
  let selected = $state<string | null>(null);
  let pics = $state<Record<string, string[]>>({});

  onMount(() => {
    loadJSON<DenData>('data/swsh_dens.json').then((d) => (data = d), () => (failed = true));
    loadJSON<Record<string, string[]>>('data/swsh_den_pics.json').then((d) => (pics = d), () => {});
  });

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
  /** how many dens each location has, drawn on the map (each den has a red-beam list and a purple-beam list) */
  const badges = $derived(Object.fromEntries((data?.locations ?? []).map((l) => {
    const c = l.dens.filter((d) => d.kind === 'common').length;
    return [l.id, [{ text: String(Math.max(c, l.dens.length - c)), tone: 'plain' as const }]];
  })));
</script>

<LocatorLayout bind:query placeholder="Pokémon name or dex number" selKey={selected} title="Sword/Shield raid dens" tag="which dens spawn which Pokémon" loading={!data} {failed}
  blurb="Search a Pokémon to see every den it can appear in, or browse a location. Each den has a common list (red beam) and a rare list (purple beam), and each list has its own den number. Dens also change with Wild Area events and over time, so treat this as the standard list. The number above each map circle is how many dens that location has; pick a location to see their den numbers and in-game screenshots. Map images: Serebii.net and in-game screenshots, Game Freak.">
  {#snippet options()}
    <div class="seg">
      {#each GAMES as [v, t] (v)}<button class:on={$swGame === v} onclick={() => swGame.set(v)}>{t}</button>{/each}
    </div>
  {/snippet}

  {#snippet results()}
    {#if data}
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
                · Den {h.den.n} · {h.den.kind}{#if both && h.games !== 'both'} <VersionTag v={h.games === 'sword' ? 'sword' : 'shield'} only />{/if}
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
    <LocatorMap map={GALAR_MAP} {region} selectedLoc={selected} {litRegions} {litLocs} {badges} onregion={pickRegion} onloc={pickLoc} />
    <div class="mut">The number above each circle is how many dens that location has. Circles mark zone squares, so they are close but not exact.</div>
    {/if}
  {/snippet}

  {#snippet picker()}
    {#if data}
    <div class="seg">
      {#each data.regions as r (r.id)}<button class:on={region === r.id} onclick={() => pickRegion(r.id)}>{r.name}</button>{/each}
    </div>
    <h3>{regionName}</h3>
    <AreaChips items={locs} selected={selected} lit={litLocs} onselect={(id) => (selected = id)} />
    {/if}
  {/snippet}

  {#snippet detail()}
    {#if data}
    {#if loc}
    <h3>{loc.name} <span class="tag">{regionName}</span></h3>
    {#if pics[loc.id]?.length}
      <h4>Where to look <span class="mut">(in-game screenshots of this location's den spots, from Serebii)</span></h4>
      <div class="pics">
        {#each pics[loc.id] as f, i (f)}
          <figure><img src={asset(`assets/dens/${f}`)} alt="{loc.name}, den spot {i + 1}" loading="lazy" /><figcaption>Spot {i + 1}</figcaption></figure>
        {/each}
      </div>
    {/if}
    {#each loc.dens as d (d.n)}
      <h4>Den {d.n} · {d.kind === 'common' ? 'Common (red beam)' : 'Rare (purple beam)'}</h4>
      <div class="mons">
        {#each monsIn(d, $swGame) as k (k)}
          {@const m = data.mons[k]}
          <div class="mon" class:hit={found.some((f) => f.key === k)}>
            <MonPeek mon={m} places={() => denPlaces(densOf(data!, k, $swGame), $swGame === 'both')} note={$swGame === 'both' ? undefined : 'this game'} onplace={pickLoc}><Sprite file={m.file} size={40} shiny={false} /> {label(m)}</MonPeek>
            <span>{#if both && gamesFor(d, k) !== 'both'} <VersionTag v={gamesFor(d, k) === 'sword' ? 'sword' : 'shield'} />{/if}</span>
          </div>
        {/each}
      </div>
    {/each}
    <div class="mut" style="margin-top:8px">Which star levels each Pokémon appears at is on Serebii's den pages.</div>
    {/if}
    {/if}
  {/snippet}

  {#snippet credits()}
    Den contents come from <a href="https://www.serebii.net/swordshield/maxraidbattledens.shtml" target="_blank" rel="noopener">Serebii.net's Max Raid Battle den list</a>. Pokémon and the map artwork belong to Nintendo, Game Freak and The Pokémon Company.
  {/snippet}
</LocatorLayout>

<style>
  .pics { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; margin-bottom: 6px; }
  .pics figure { margin: 0; } .pics img { width: 100%; border-radius: 8px; display: block; background: var(--panel2); aspect-ratio: 16 / 9; object-fit: cover; }
  .pics figcaption { font-size: 11px; color: var(--mut); text-align: center; }
  .mon { display: flex; align-items: center; gap: 6px; font-size: 12px; border-radius: 8px; padding: 0 4px; }
  .mon.hit { background: rgba(255, 213, 74, 0.18); }
</style>
