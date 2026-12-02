<script lang="ts">
  import SearchBox from './SearchBox.svelte';
  import LocatorLayout from './LocatorLayout.svelte';
  import LocatorMap from '#lib/components/LocatorMap.svelte';
  import { GU_MAP, ROOM_COUNT } from '#lib/bdsp/map';
  import { takeQuery } from './games';
  import AreaChips from './AreaChips.svelte';
  import VersionTag from './VersionTag.svelte';
  import { onMount } from 'svelte';
  import Sprite from '#lib/components/Sprite.svelte';
  import MonPeek from '#lib/components/MonPeek.svelte';
  import { dexMon } from '#lib/peek';
  import { loadJSON } from '#lib/data';
  import { findSpecies, groupHits, range, verTag, isCavern, STAGE_LABEL, VERSIONS, type GuData, type Ver } from '#lib/bdsp/logic';

  let data = $state<GuData | null>(null);
  let failed = $state(false);
  let query = $state(takeQuery());
  let hideaway = $state('Spacious Cave');
  let ver = $state<Ver | 'both'>('both');

  onMount(() => { loadJSON<GuData>('data/bdsp_gu.json').then((d) => (data = d), () => (failed = true)); });

  const found = $derived(data ? groupHits(findSpecies(data, query)) : []);
  const names = $derived(data ? Object.keys(data.hideaways) : []);
  const cls = (v: Ver): 'bd' | 'sp' => (v === 'BD' ? 'bd' : 'sp');
  const shown = $derived(ver === 'both' ? (['BD', 'SP'] as Ver[]) : [ver]);
  const lit = $derived(new Set(found.flatMap((f) => [...f.places.keys()])));
</script>

<LocatorLayout title="Brilliant Diamond / Shining Pearl" tag="Grand Underground hideaways" loading={!data} {failed}
  blurb="Every hideaway has its own spawn list, and more Pokémon join it as you progress. The unlock stages below follow Serebii's labels. Search a Pokémon to light up the rooms it can appear in, or pick a room or hideaway. Percentages are only published for rare spawns; other stages list the level range.">
  {#snippet options()}
    <div class="seg">
      <button class:on={ver === 'both'} onclick={() => (ver = 'both')}>Both games</button>
      {#each VERSIONS as v (v.id)}<button class:on={ver === v.id} onclick={() => (ver = v.id)}>{v.name}</button>{/each}
    </div>
  {/snippet}

  {#snippet search()}
    <SearchBox bind:value={query} placeholder="Species name or dex number" />
    {#if query.trim() && !found.length}<div class="mut">No hideaway lists that species.</div>{/if}
    {#each found as f (f.mon.d)}
      <div class="hit">
        <Sprite file="{f.mon.d}.png" size={44} shiny={false} />
        <div>
          <MonPeek mon={dexMon(f.mon.d, f.mon.n)}><b>{f.mon.n}</b></MonPeek>
          <ul>
            {#each [...f.places] as [h, stages] (h)}
              <li>
                <button class="lnk" onclick={() => (hideaway = h)}>{h}</button>
                {#each [...stages] as [st, x] (st)}
                  <span class="mut">· {STAGE_LABEL[st] ?? st}, Lv {range(x.l)}{x.r !== null ? `, ${x.r}%` : ''}{#if verTag(x.ver)}<VersionTag v={cls(verTag(x.ver) as Ver)} />{/if}</span>
                {/each}
              </li>
            {/each}
          </ul>
        </div>
      </div>
    {/each}
  {/snippet}

  {#snippet map()}
    <LocatorMap map={GU_MAP} region={hideaway} litRegions={[...lit]} onregion={(h) => (hideaway = h)} onloc={(h) => (hideaway = h)} />
    <div class="mut" style="margin-top:6px">Each square is a hideaway room; every room of the same type has the same spawns. Gold squares have your search. Map image: Game Freak / The Pokémon Company, via Serebii.net. Squares were matched to the in-game icons.</div>
  {/snippet}

  {#snippet picker()}
    <h3>Hideaways</h3>
    <AreaChips items={names.map((h) => ({ id: h, name: `${h} (${ROOM_COUNT[h] ?? 0})` }))} selected={hideaway} {lit} onselect={(h) => (hideaway = h)} />
    <div class="mut" style="margin-top:6px">The number is how many rooms of that type are on the map.</div>
  {/snippet}

  {#snippet detail()}
    {#if data}
      <h3>{hideaway} <span class="tag">{isCavern(hideaway) ? 'cavern' : 'cave'} · {ROOM_COUNT[hideaway] ?? 0} {(ROOM_COUNT[hideaway] ?? 0) === 1 ? 'room' : 'rooms'}</span></h3>
      {#each data.stages as st (st)}
        {#each shown as v (v)}
          {@const mons = data.hideaways[hideaway][v][st] ?? []}
          {#if mons.length}
            <h4>{STAGE_LABEL[st] ?? st}{#if ver === 'both'}<VersionTag v={cls(v)} />{/if}</h4>
            <table class="mk">
              <thead><tr><th></th><th>Pokémon</th><th class="r">Level</th><th class="r">Rate</th></tr></thead>
              <tbody>
                {#each mons as m (m.d)}
                  <tr class:hl={query.trim() && found.some((f) => f.mon.d === m.d)}>
                    <td><MonPeek mon={dexMon(m.d, m.n)}><Sprite file="{m.d}.png" size={32} shiny={false} /></MonPeek></td>
                    <td>{m.n}</td><td class="r">{range(m.l)}</td><td class="r">{m.r !== null ? `${m.r}%` : '—'}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
          {/if}
        {/each}
      {/each}
    {/if}
  {/snippet}

  {#snippet credits()}
    Spawn lists and levels: <a href="{data?.source ?? 'https://www.serebii.net/pokearth/sinnoh/grandunderground.shtml'}" target="_blank" rel="noopener">Serebii.net's Grand Underground page</a>. These lists come from that one source and are not yet cross-checked against a second.
    Map image: Game Freak / The Pokémon Company, via Serebii.net.
  {/snippet}
</LocatorLayout>

<style>
  .hit ul { margin: 4px 0 0; }
</style>
