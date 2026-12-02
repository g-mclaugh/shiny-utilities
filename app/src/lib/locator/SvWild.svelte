<script lang="ts">
  import SearchBox from './SearchBox.svelte';
  import LocatorLayout from './LocatorLayout.svelte';
  import LocatorMap from '#lib/components/LocatorMap.svelte';
  import AreaChips from './AreaChips.svelte';
  import VersionTag from './VersionTag.svelte';
  import { takeQuery } from './games';
  import { onMount } from 'svelte';
  import Sprite from '#lib/components/Sprite.svelte';
  import MonPeek from '#lib/components/MonPeek.svelte';
  import { dexMon } from '#lib/peek';
  import { loadJSON } from '#lib/data';
  import {
    SV_REGIONS, speciesIndex, findDex, litCells, areasWith, areasOf, buildMap, cellKey, cellRows, summarise, biomeList, rowHasBiome, rowOn, dexOf,
    whereText, timesText, levelText, type SvData, type SvRegion, type SvVer, type Cell
  } from '#lib/sv/logic';

  let data = $state<SvData | null>(null);
  let forms = $state<Record<string, string>>({});
  let failed = $state(false);
  let query = $state(takeQuery());
  let region = $state<SvRegion>('paldea');
  let area = $state<string | null>(null);
  let ver = $state<SvVer>('both');
  /** a single map cell picked on the map (null: show the whole area) */
  let cell = $state<Cell | null>(null);
  let scope = $state<'cell' | 'area'>('cell');
  let biome = $state<string | null>(null);

  onMount(() => {
    loadJSON<SvData>('data/sv_cells.json').then((d) => (data = d), () => (failed = true));
    loadJSON<Record<string, string>>('data/sv_forms.json').then((f) => (forms = f), () => {});
  });

  const reg = $derived(SV_REGIONS.find((r) => r.id === region)!);
  const index = $derived(data ? speciesIndex(data) : new Map<number, string>());
  const wanted = $derived(findDex(index, query));
  const lit = $derived(data ? litCells(data, region, wanted, ver) : new Set<string>());
  const areas = $derived(data ? areasOf(data, region) : new Map<string, Cell[]>());
  const litAreas = $derived(new Set(data ? areasWith(data, region, wanted, ver) : []));
  const spec = $derived(data ? buildMap(data, region, ver) : null);
  const selected = $derived(new Set((area ? areas.get(area) ?? [] : []).map(cellKey)));
  const byCell = $derived(!!cell && scope === 'cell');
  /** the listings shown: one cell's, or every cell of the area summed up */
  const cellList = $derived(cell && byCell ? cellRows(cell, ver) : []);
  const summary = $derived(area && !byCell ? summarise(areas.get(area) ?? [], ver) : null);
  const biomes = $derived(biomeList(byCell ? cellList : (areas.get(area ?? '') ?? []).flatMap((c) => cellRows(c, ver))));
  const biomeNow = $derived(biome !== null && biomes.includes(biome) ? biome : null);
  const shownCell = $derived(biomeNow ? cellList.filter((r) => rowHasBiome(r, biomeNow)) : cellList);
  const shownArea = $derived(summary ? (biomeNow ? summary.mons.filter((m) => m.biomes.includes(biomeNow)) : summary.mons) : []);

  /** Where the searched species spawns, in every region (one line per species and region). */
  const hits = $derived.by(() => {
    if (!data || !wanted.size) return [];
    return [...wanted].sort((a, b) => a - b).slice(0, 12).map((d) => ({
      dex: d, name: index.get(d) ?? '',
      where: SV_REGIONS.map((r) => ({ region: r.id, areas: areasWith(data!, r.id, new Set([d]), ver) })).filter((w) => w.areas.length)
    }));
  });
  const rn = (id: SvRegion) => SV_REGIONS.find((r) => r.id === id)!.name;
  const pick = (r: SvRegion, a: string | null) => { region = r; area = a; cell = null; biome = null; };
  const onCell = (id: string) => { const c = data?.[region].cells.find((x) => cellKey(x) === id); if (c) { area = c[2]; cell = c; biome = null; } };
  const file = (key: string) => forms[key] ?? `${parseInt(key, 10)}.png`;
  const verTag = (v: number): 'scarlet' | 'violet' | null => (ver !== 'both' || v === 0 ? null : v === 1 ? 'scarlet' : 'violet');
  const isHit = (dex: number) => !!query.trim() && wanted.has(dex);
  const VK = ['', 'scarlet', 'violet'] as const;
</script>

<LocatorLayout wide title="Scarlet / Violet wild spawns" tag="Paldea, the Teal Mask and the Indigo Disk" loading={!data} {failed}
  blurb="Search a Pokémon to light up the map cells where it can spawn, or pick an area. Each cell is a block of the map with its own spawn list from Serebii, so click a cell to see exactly what spawns there; the area view adds up all of its cells.">
  {#snippet options()}
    <div class="seg" aria-label="Region">
      {#each SV_REGIONS as r (r.id)}<button class:on={region === r.id} onclick={() => pick(r.id, null)}>{r.name}</button>{/each}
    </div>
    <div class="seg" aria-label="Version">
      <button class:on={ver === 'both'} onclick={() => (ver = 'both')}>Both games</button>
      <button class:on={ver === 'scarlet'} onclick={() => (ver = 'scarlet')}>Scarlet</button>
      <button class:on={ver === 'violet'} onclick={() => (ver = 'violet')}>Violet</button>
    </div>
  {/snippet}

  {#snippet search()}
    <SearchBox bind:value={query} placeholder="Species name or dex number" />
    {#if query.trim() && !hits.length}<div class="mut">No wild spawns found for that name.</div>{/if}
    <div class="scroll hits">
    {#each hits as h (h.dex)}
      <div class="hit">
        <Sprite file="{h.dex}.png" size={44} shiny={false} />
        <div>
          <MonPeek mon={dexMon(h.dex, h.name)}><b>{h.name}</b></MonPeek>
          {#if !h.where.length}<div class="mut">Not a wild spawn in this version.</div>{/if}
          <ul>
            {#each h.where as w (w.region)}
              <li><span class="mut">{rn(w.region)}:</span>
                {#each w.areas as a, i (a)}{i ? ', ' : ' '}<button class="lnk" onclick={() => pick(w.region, a)}>{a}</button>{/each}
              </li>
            {/each}
          </ul>
        </div>
      </div>
    {/each}
    </div>
  {/snippet}

  {#snippet map()}
    {#if spec}
      <LocatorMap map={spec} pan region="" current={byCell && cell ? cellKey(cell) : null} {selected} litRegions={[...lit]} onregion={onCell} onloc={() => {}} />
      <div class="mut" style="margin-top:6px">Each cell is a block of the map. Gold cells have your search; the area you picked is outlined and the cell you are viewing is pink. Greyed cells have nothing for the chosen version. Map: <a href="https://www.serebii.net" target="_blank" rel="noopener">Serebii.net</a>.</div>
    {/if}
  {/snippet}

  {#snippet picker()}
    <h3>Areas in {reg.name}</h3>
    <AreaChips items={[...areas.keys()].map((n) => ({ id: n, name: n }))} selected={area} lit={litAreas} onselect={(n) => { area = n; cell = null; biome = null; }} />
  {/snippet}

  {#snippet detail()}
    {#if area}
      <h3>{area} <span class="tag">{areas.get(area)?.length ?? 0} map cells</span></h3>
      {#if cell}
        <div class="seg" aria-label="Scope">
          <button class:on={scope === 'cell'} onclick={() => (scope = 'cell')}>This cell</button>
          <button class:on={scope === 'area'} onclick={() => (scope = 'area')}>Whole area</button>
        </div>
      {/if}
      <div class="mut sc">{byCell ? 'Everything the cell you clicked can spawn, from Serebii’s per-cell table.' : 'Every Pokémon found in any cell of the area, with the number of cells it appears in. Click a cell on the map to see just that cell.'}</div>
      {#if biomes.length > 1}
        <div class="tabs subs" aria-label="Biomes">
          <button class="chip" class:on={biomeNow === null} onclick={() => (biome = null)}>All</button>
          {#each biomes as b (b)}<button class="chip" class:on={biomeNow === b} onclick={() => (biome = b)}>{b}</button>{/each}
        </div>
      {/if}
      {#if byCell}
        {#if !shownCell.length}<div class="mut">Nothing spawns in this cell{ver === 'both' ? '' : ' in this version'}.</div>
        {:else}
          <div class="scroll tall"><table class="mk">
            <thead><tr><th></th><th>Pokémon</th><th class="r">Level</th><th>Where</th><th>Time</th></tr></thead>
            <tbody>
              {#each shownCell as r, i (i)}
                <tr class:hl={isHit(dexOf(r))}>
                  <td><MonPeek mon={{ ...dexMon(dexOf(r), r[1]), file: file(r[0]) }}><Sprite file={file(r[0])} size={32} shiny={false} /></MonPeek></td>
                  <td>{r[1]}{#if verTag(r[7])}<VersionTag v={VK[r[7]] as 'scarlet' | 'violet'} only />{/if}{#if r[3]}<div class="mut sm">{r[3]}</div>{/if}{#if r[6]}<div class="mut sm">Nearby: {r[6]}</div>{/if}</td>
                  <td class="r">{levelText(r)}</td>
                  <td>{whereText(r[4])}</td>
                  <td>{timesText(r[5])}</td>
                </tr>
              {/each}
            </tbody>
          </table></div>
        {/if}
      {:else if summary}
        {#if !shownArea.length}<div class="mut">No wild spawns for this area{ver === 'both' ? '' : ' in this version'}.</div>
        {:else}
          <div class="scroll tall"><table class="mk">
            <thead><tr><th></th><th>Pokémon</th><th class="r">Level</th><th class="r">Cells</th><th>Where</th></tr></thead>
            <tbody>
              {#each shownArea as m (m.key)}
                <tr class:hl={isHit(m.dex)}>
                  <td><MonPeek mon={{ ...dexMon(m.dex, m.name), file: file(m.key) }}><Sprite file={file(m.key)} size={32} shiny={false} /></MonPeek></td>
                  <td>{m.name}{#if verTag(m.ver)}<VersionTag v={VK[m.ver] as 'scarlet' | 'violet'} only />{/if}{#if m.biomes.length}<div class="mut sm">{m.biomes.join(', ')}</div>{/if}</td>
                  <td class="r">{m.lo === m.hi ? m.lo : `${m.lo}–${m.hi}`}</td>
                  <td class="r">{m.cells}/{summary.total}</td>
                  <td>{whereText(m.where)}</td>
                </tr>
              {/each}
            </tbody>
          </table></div>
        {/if}
      {/if}
    {:else}
      <div class="mut">Pick an area, or click a cell on the map, to see its spawn list.</div>
    {/if}
  {/snippet}

  {#snippet credits()}
    Spawn tables and map cells: <a href="https://www.serebii.net/pokearth/paldea/" target="_blank" rel="noopener">Serebii.net's Paldea, Kitakami and Blueberry maps</a> (one table per map cell; cells that stack several tables are merged here). Single-sourced and not cross-checked against a second source. Map: Game Freak / The Pokémon Company, via Serebii.net.
  {/snippet}
</LocatorLayout>

<style>
  .hit ul { margin: 4px 0 0; }
  .scroll { max-height: 300px; overflow-y: auto; }
  .scroll.tall { max-height: max(460px, calc(100vh - 260px)); }
  .hits { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); column-gap: 18px; }
  .scroll.tall :global(thead th) { position: sticky; top: 0; background: var(--panel); }
  .sc { margin: 6px 0; }
  .subs { margin: 8px 0; }
  .sm { font-size: 11px; line-height: 1.3; }
  .scroll :global(td) { white-space: nowrap; }
  .scroll :global(td:nth-child(2)) { white-space: normal; }
</style>
