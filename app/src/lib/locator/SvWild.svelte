<script lang="ts">
  import SearchBox from './SearchBox.svelte';
  import LocatorMap from '#lib/components/LocatorMap.svelte';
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
  /** the right-hand panel shows either the spawn list or the search results */
  let tab = $state<'spawns' | 'results'>(takeQuery() ? 'results' : 'spawns');
  $effect(() => { if (query.trim()) tab = 'results'; });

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
    return [...wanted].sort((a, b) => a - b).slice(0, 40).map((d) => ({
      dex: d, name: index.get(d) ?? '',
      where: SV_REGIONS.map((r) => ({ region: r.id, areas: areasWith(data!, r.id, new Set([d]), ver) })).filter((w) => w.areas.length)
    }));
  });
  const rn = (id: SvRegion) => SV_REGIONS.find((r) => r.id === id)!.name;
  const pick = (r: SvRegion, a: string | null) => { region = r; area = a; cell = null; biome = null; if (a) tab = 'spawns'; };
  const onCell = (id: string) => { const c = data?.[region].cells.find((x) => cellKey(x) === id); if (c) { area = c[2]; cell = c; biome = null; tab = 'spawns'; } };
  const file = (key: string) => forms[key] ?? `${parseInt(key, 10)}.png`;
  const verTag = (v: number): 'scarlet' | 'violet' | null => (ver !== 'both' || v === 0 ? null : v === 1 ? 'scarlet' : 'violet');
  const isHit = (dex: number) => !!query.trim() && wanted.has(dex);
  const VK = ['', 'scarlet', 'violet'] as const;
  const pickArea = (n: string) => { area = n || null; cell = null; biome = null; if (n) tab = 'spawns'; };
  const nLit = $derived(lit.size);
</script>
<div class="view sv">
  <h2 class="mh">Scarlet / Violet wild spawns <span class="tag">Paldea, the Teal Mask and the Indigo Disk</span></h2>

  {#if failed}<div class="note gap">Could not load the data for this game. Reload the page to try again.</div>
  {:else if !data}<div class="note gap">Loading…</div>
  {:else}
    <div class="bar">
      <div class="regs" role="group" aria-label="Region">
        {#each SV_REGIONS as r (r.id)}<button class:on={region === r.id} onclick={() => pick(r.id, null)}>{r.name}</button>{/each}
      </div>
      <div class="vers" role="group" aria-label="Version">
        <button class="both" class:on={ver === 'both'} onclick={() => (ver = 'both')}>Both</button>
        <button class="sc" class:on={ver === 'scarlet'} onclick={() => (ver = 'scarlet')}><i></i>Scarlet</button>
        <button class="vi" class:on={ver === 'violet'} onclick={() => (ver = 'violet')}><i></i>Violet</button>
      </div>
      <div class="find"><SearchBox bind:value={query} placeholder="Find a Pokémon: name or dex number" />{#if query.trim()}<span class="cnt">{nLit} {nLit === 1 ? 'cell' : 'cells'} here</span>{/if}</div>
    </div>

    <div class="bench">
      <section class="mapc card">
        {#if spec}
          <LocatorMap map={spec} pan region="" current={byCell && cell ? cellKey(cell) : null} {selected} litRegions={[...lit]} onregion={onCell} onloc={() => {}} />
        {/if}
        <div class="legend mut"><span class="k gold"></span>has your search <span class="k blue"></span>picked area <span class="k pink"></span>viewing cell <span class="k grey"></span>nothing in this version</div>
      </section>

      <section class="panel card">
        <div class="tabs2" role="tablist">
          <button role="tab" aria-selected={tab === 'spawns'} class:on={tab === 'spawns'} onclick={() => (tab = 'spawns')}>Spawns</button>
          <button role="tab" aria-selected={tab === 'results'} class:on={tab === 'results'} onclick={() => (tab = 'results')}>Search results{#if query.trim()} <span class="n">{hits.length}</span>{/if}</button>
        </div>

        {#if tab === 'results'}
          <div class="body">
            {#if !query.trim()}<div class="mut pad">Type a Pokémon above to see every area where it spawns, and the matching cells light up on the map.</div>
            {:else if !hits.length}<div class="mut pad">No wild spawns found for that name.</div>{/if}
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
        {:else}
          <div class="head">
            <select aria-label="Area" value={area ?? ''} onchange={(e) => pickArea(e.currentTarget.value)}>
              <option value="">Pick an area…</option>
              {#each [...areas.keys()] as n (n)}<option value={n}>{litAreas.has(n) ? '★ ' : ''}{n}</option>{/each}
            </select>
            {#if cell}
              <div class="seg2">
                <button class:on={scope === 'cell'} onclick={() => (scope = 'cell')}>This cell</button>
                <button class:on={scope === 'area'} onclick={() => (scope = 'area')}>Whole area</button>
              </div>
            {/if}
          </div>
          {#if area}
            <div class="sub mut">{areas.get(area)?.length ?? 0} map cells · {byCell ? 'what the pink cell can spawn' : 'every Pokémon in any cell of the area, with the cells it appears in'}</div>
            {#if biomes.length > 1}
              <div class="biomes" aria-label="Biomes">
                <button class:on={biomeNow === null} onclick={() => (biome = null)}>All</button>
                {#each biomes as b (b)}<button class:on={biomeNow === b} onclick={() => (biome = b)}>{b}</button>{/each}
              </div>
            {/if}
            <div class="body">
              {#if byCell}
                {#if !shownCell.length}<div class="mut pad">Nothing spawns in this cell{ver === 'both' ? '' : ' in this version'}.</div>
                {:else}
                  <table class="mk">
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
                  </table>
                {/if}
              {:else if summary}
                {#if !shownArea.length}<div class="mut pad">No wild spawns for this area{ver === 'both' ? '' : ' in this version'}.</div>
                {:else}
                  <table class="mk">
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
                  </table>
                {/if}
              {/if}
            </div>
          {:else}
            <div class="empty mut">Click a cell on the map, or pick an area, to see what spawns there.</div>
          {/if}
        {/if}
      </section>
    </div>

    <section class="card cred"><div class="mut">
      Spawn tables and map cells: <a href="https://www.serebii.net/pokearth/paldea/" target="_blank" rel="noopener">Serebii.net's Paldea, Kitakami and Blueberry maps</a> (one table per map cell; cells that stack several tables are merged here). Single-sourced and not cross-checked against a second source. Map: Game Freak / The Pokémon Company, via Serebii.net.
    </div></section>
  {/if}
</div>

<style>
  .gap { margin-top: 12px; }
  .bar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin: 12px 0; }
  .regs, .vers { display: inline-flex; padding: 3px; gap: 2px; background: var(--panel); border: 1px solid var(--line); border-radius: 14px; }
  .regs button, .vers button { border: 0; background: transparent; color: var(--mut); font: inherit; font-weight: 700; font-size: 13px; padding: 8px 14px; border-radius: 11px; cursor: pointer; display: inline-flex; align-items: center; gap: 7px; transition: background .15s, color .15s, box-shadow .15s; }
  .regs button:hover, .vers button:hover { color: var(--txt); background: var(--panel2); }
  .regs button.on { background: linear-gradient(135deg, #7c9cff, #5b7bff); color: #0b1020; box-shadow: 0 3px 12px rgba(124, 156, 255, .4); }
  .vers i { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
  .vers .sc i { background: #ff5a3c; box-shadow: 0 0 8px #ff5a3c88; } .vers .vi i { background: #a174ff; box-shadow: 0 0 8px #a174ff88; }
  .vers button.on.both { background: linear-gradient(90deg, #ff5a3c, #a174ff); color: #fff; }
  .vers button.on.sc { background: rgba(255, 90, 60, .22); color: #ffb3a3; box-shadow: inset 0 0 0 1px #ff5a3c; }
  .vers button.on.vi { background: rgba(161, 116, 255, .24); color: #d6c2ff; box-shadow: inset 0 0 0 1px #a174ff; }
  .find { flex: 1; min-width: 240px; position: relative; display: flex; align-items: center; }
  .find :global(input.search) { width: 100%; padding-right: 110px; }
  .cnt { position: absolute; right: 12px; font-size: 12px; color: var(--gold); pointer-events: none; }

  .bench { display: grid; grid-template-columns: minmax(340px, 1.05fr) minmax(380px, 1fr); gap: 14px; height: max(540px, calc(100vh - var(--topbar-h, 52px) - 330px)); }
  .card { background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 12px; min-width: 0; }
  .mapc { display: flex; flex-direction: column; min-height: 0; }
  .mapc :global(.wrap) { flex: 0 1 auto; min-height: 0; display: flex; align-items: flex-start; justify-content: center; }
  .mapc :global(.wrap svg) { max-height: 100%; width: auto; max-width: 100%; aspect-ratio: 1 / 1; }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: center; font-size: 11px; margin-top: 8px; }
  .k { display: inline-block; width: 11px; height: 11px; border-radius: 3px; margin-right: -6px; }
  .k.gold { background: rgba(255, 213, 74, .7); border: 1px solid #ffb300; } .k.blue { border: 2px solid #7c9cff; } .k.pink { background: rgba(255, 79, 163, .6); border: 1px solid #ff4fa3; } .k.grey { background: rgba(150, 150, 150, .3); }

  .panel { display: flex; flex-direction: column; min-height: 0; padding: 0; overflow: hidden; }
  .tabs2 { display: flex; gap: 2px; padding: 8px 8px 0; border-bottom: 1px solid var(--line); }
  .tabs2 button { border: 0; background: transparent; color: var(--mut); font: inherit; font-weight: 700; font-size: 13px; padding: 8px 14px; border-radius: 9px 9px 0 0; cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px; }
  .tabs2 button.on { color: var(--txt); border-bottom-color: var(--acc); background: var(--panel2); }
  .n { background: var(--gold); color: #1a1405; border-radius: 9px; padding: 0 6px; font-size: 11px; margin-left: 4px; }
  .head { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 12px 14px 0; }
  .head select { flex: 1; min-width: 180px; background: var(--panel2); color: var(--txt); border: 1px solid var(--line); border-radius: 10px; padding: 9px 10px; font: inherit; font-weight: 600; }
  .seg2 { display: inline-flex; background: var(--panel2); border: 1px solid var(--line); border-radius: 10px; padding: 2px; }
  .seg2 button { border: 0; background: transparent; color: var(--mut); font: inherit; font-weight: 700; font-size: 12px; padding: 7px 11px; border-radius: 8px; cursor: pointer; }
  .seg2 button.on { background: #ff4fa3; color: #fff; }
  .sub { font-size: 12px; padding: 6px 14px 0; }
  .biomes { display: flex; gap: 6px; padding: 8px 14px; overflow-x: auto; scrollbar-width: thin; white-space: nowrap; }
  .biomes button { flex: none; border: 1px solid var(--line); background: var(--panel2); color: var(--mut); border-radius: 999px; padding: 4px 11px; font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
  .biomes button.on { background: var(--acc); color: #0b1020; border-color: transparent; }
  .body { flex: 1; min-height: 0; overflow-y: auto; padding: 0 14px 12px; }
  .body :global(thead th) { position: sticky; top: 0; background: var(--panel); z-index: 1; }
  .body :global(td) { white-space: nowrap; }
  .body :global(td:nth-child(2)) { white-space: normal; }
  .pad { padding: 14px 0; } .empty { padding: 28px 18px; text-align: center; }
  .hit { padding-top: 10px; }
  .hit ul { margin: 4px 0 0; }
  .sm { font-size: 11px; line-height: 1.3; }
  .cred { margin-top: 14px; }

  @media (max-width: 900px) {
    .bench { grid-template-columns: 1fr; height: auto; }
    .mapc :global(.wrap svg) { width: 100%; height: auto; }
    .panel { height: 70vh; }
  }
</style>
