<script lang="ts">
  import SearchBox from './SearchBox.svelte';
  import LocatorMap from '#lib/components/LocatorMap.svelte';
  import VersionTag from './VersionTag.svelte';
  import { takeQuery } from './games';
  import { onMount } from 'svelte';
  import { tick } from 'svelte';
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
  /** the picked area's cells; while a search is active only the cells that have it (so the outline matches the gold ones) */
  const selected = $derived.by(() => {
    const cs = area ? areas.get(area) ?? [] : [];
    const hit = wanted.size ? cs.filter((c) => lit.has(cellKey(c))) : [];
    return new Set((hit.length ? hit : cs).map(cellKey));
  });
  /** Serebii's "Surrounding Spawns" note, e.g. "Bulbasaur and nearby Pokémon 10%" */
  const near = (n: string) => { const m = /(\d+%)\s*$/.exec(n); return m ? `Surrounding spawns: ${m[1]} chance` : `Surrounding spawns: ${n}`; };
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
  /** the workbench fills the rest of the window so the page itself never scrolls */
  let bench = $state<HTMLElement | null>(null);
  let benchH = $state(0);
  const fit = () => {
    if (!bench) return;
    benchH = window.innerWidth <= 900 ? 0 : Math.max(430, Math.floor(window.innerHeight - bench.getBoundingClientRect().top - window.scrollY * 0 - 34));
  };
  $effect(() => { bench; data; void tick().then(fit); });
  onMount(() => { addEventListener('resize', fit); const t = setTimeout(fit, 300); return () => { removeEventListener('resize', fit); clearTimeout(t); }; });
  const REG_CLASS = { paldea: 'pal', kitakami: 'kit', terarium: 'ter' } as Record<string, string>;
</script>
<div class="view sv">
  {#if failed}<div class="note gap">Could not load the data for this game. Reload the page to try again.</div>
  {:else if !data}<div class="note gap">Loading…</div>
  {:else}
    <div class="bar">
      <div class="regs" role="group" aria-label="Region">
        {#each SV_REGIONS as r (r.id)}<button class="{REG_CLASS[r.id] ?? ''}" class:on={region === r.id} onclick={() => pick(r.id, null)}>{r.name}</button>{/each}
      </div>
      <div class="vers" role="group" aria-label="Version">
        <button class="both" class:on={ver === 'both'} onclick={() => (ver = 'both')}>Both</button>
        <button class="sc" class:on={ver === 'scarlet'} onclick={() => (ver = 'scarlet')}><i></i>Scarlet</button>
        <button class="vi" class:on={ver === 'violet'} onclick={() => (ver = 'violet')}><i></i>Violet</button>
      </div>
      <div class="find"><SearchBox bind:value={query} placeholder="Find a Pokémon: name or dex number" />{#if query.trim()}<span class="cnt">{nLit} {nLit === 1 ? 'cell' : 'cells'} here</span>{/if}</div>
    </div>

    <div class="bench" bind:this={bench} style={benchH ? `height:${benchH}px` : ''}>
      <section class="left card">
        <div class="mapc">
          {#if spec}
            <LocatorMap map={spec} pan region="" current={byCell && cell ? cellKey(cell) : null} {selected} litRegions={[...lit]} onregion={onCell} onloc={() => {}} />
          {/if}
        </div>
        <div class="areas" aria-label="Areas">
          {#each [...areas.entries()] as [n, cs] (n)}
            <button class="ach" class:on={area === n} class:lit={litAreas.has(n)} onclick={() => pickArea(n)}>{n}<b>{cs.length}</b></button>
          {/each}
        </div>
        <div class="legend mut"><span class="k gold"></span>has your search <span class="k blue"></span>picked area <span class="k pink"></span>viewing cell <span class="k grey"></span>nothing in this version
          · <a href="https://www.serebii.net/pokearth/paldea/" target="_blank" rel="noopener">Serebii.net</a> map and spawn tables (single source)</div>
      </section>

      <section class="panel card">
        <div class="tabs2" role="tablist">
          <button role="tab" aria-selected={tab === 'spawns'} class:on={tab === 'spawns'} onclick={() => (tab = 'spawns')}>{area ?? 'Spawns'}{#if area}<span class="mut"> · {areas.get(area)?.length ?? 0} cells</span>{/if}</button>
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
        {:else if area}
          <div class="head">
            <div class="seg2">
              <button class:on={scope === 'cell'} disabled={!cell} onclick={() => (scope = 'cell')}>{cell ? 'This cell' : 'Pick a cell'}</button>
              <button class:on={scope === 'area' || !cell} onclick={() => (scope = 'area')}>Whole area</button>
            </div>
            <span class="mut sm">{byCell ? 'what the pink cell can spawn' : 'every Pokémon in any cell, with the cells it appears in'}</span>
          </div>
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
                        <td>{r[1]}{#if verTag(r[7])}<VersionTag v={VK[r[7]] as 'scarlet' | 'violet'} only />{/if}{#if r[3]}<div class="mut sm">{r[3]}</div>{/if}{#if r[6]}<div class="mut sm" title="Serebii's Surrounding Spawns column: the chance that other Pokémon spawn around this one ({r[6]})">{near(r[6])}</div>{/if}</td>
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
          <div class="empty mut"><div class="big">🗺️</div>Click a cell on the map, or an area under it, to see what spawns there.</div>
        {/if}
      </section>
    </div>
  {/if}
</div>

<style>
  .gap { margin-top: 12px; }
  .bar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin: 10px 0; }
  .regs, .vers { display: inline-flex; padding: 4px; gap: 4px; background: var(--panel); border: 1px solid var(--line); border-radius: 16px; }
  .regs button, .vers button { border: 0; background: var(--panel2); color: var(--mut); font: inherit; font-weight: 800; font-size: 13px; padding: 9px 16px; border-radius: 12px; cursor: pointer; display: inline-flex; align-items: center; gap: 7px; transition: background .15s, color .15s; }
  .regs button:hover, .vers button:hover { color: var(--txt); }
  .regs button.pal.on { background: linear-gradient(135deg, #ff9a3c, #ff5a3c); color: #1b0b02; }
  .regs button.kit.on { background: linear-gradient(135deg, #5be08a, #1fb06a); color: #04170d; }
  .regs button.ter.on { background: linear-gradient(135deg, #6cc8ff, #4a7cff); color: #04112a; }
  .vers i { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
  .vers .sc i { background: #ff5a3c; } .vers .vi i { background: #a174ff; }
  .vers button.on.both { background: linear-gradient(90deg, #ff5a3c, #a174ff); color: #fff; }
  .vers button.on.sc { background: rgba(255, 90, 60, .25); color: #ffc2b5; box-shadow: inset 0 0 0 1px #ff5a3c; }
  .vers button.on.vi { background: rgba(161, 116, 255, .27); color: #dccdff; box-shadow: inset 0 0 0 1px #a174ff; }
  .find { flex: 1; min-width: 240px; position: relative; display: flex; align-items: center; }
  .find :global(input.search) { width: 100%; padding-right: 110px; }
  .cnt { position: absolute; right: 12px; font-size: 12px; color: var(--gold); pointer-events: none; }

  .bench { display: grid; grid-template-columns: minmax(340px, 1.15fr) minmax(380px, 1fr); gap: 14px; height: 640px; }
  .card { background: var(--panel); border: 1px solid var(--line); border-radius: 14px; min-width: 0; min-height: 0; }
  .left { padding: 10px; display: flex; flex-direction: column; gap: 8px; overflow: hidden; }
  .mapc { flex: 1 1 0; min-height: 0; overflow: hidden; display: flex; flex-direction: column; gap: 6px; }
  .mapc :global(.bar) { flex: none; margin: 0; }
  .mapc :global(.wrap) { flex: 1 1 0; min-height: 0; max-width: none; position: relative; }
  .mapc :global(.wrap svg) { position: absolute; inset: 0; width: 100%; height: 100%; }
  .areas { flex: none; padding-top: 2px; display: flex; flex-wrap: wrap; gap: 5px; max-height: 34%; overflow: hidden auto; scrollbar-width: thin; }
  .ach { border: 1px solid var(--line); background: var(--panel2); color: var(--txt); font: inherit; font-size: 11.5px; font-weight: 600; padding: 3px 5px 3px 9px; border-radius: 999px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: transform .12s, border-color .15s, box-shadow .15s; }
  .ach b { background: rgba(255, 255, 255, .09); color: var(--mut); border-radius: 999px; padding: 0 6px; font-size: 10px; line-height: 16px; }
  .ach:hover { border-color: var(--acc); }
  .ach.lit { border-color: #ffb300; }
  .ach.lit b { background: #ffb300; color: #1a1405; }
  .ach.on { background: linear-gradient(135deg, #7c9cff, #5b7bff); border-color: transparent; color: #0b1020; }
  .ach.on b { background: rgba(0, 0, 0, .18); color: #0b1020; }
  .legend { flex: none; display: flex; flex-wrap: wrap; gap: 2px 12px; align-items: center; font-size: 11px; }
  .k { display: inline-block; width: 11px; height: 11px; border-radius: 3px; margin-right: -6px; }
  .k.gold { background: rgba(255, 213, 74, .7); border: 1px solid #ffb300; } .k.blue { border: 2px solid #7c9cff; } .k.pink { background: rgba(255, 79, 163, .6); border: 1px solid #ff4fa3; } .k.grey { background: rgba(150, 150, 150, .3); }

  .panel { display: flex; flex-direction: column; overflow: hidden; }
  .tabs2 { flex: none; display: flex; gap: 2px; padding: 8px 8px 0; border-bottom: 1px solid var(--line); }
  .tabs2 button { border: 0; background: transparent; color: var(--mut); font: inherit; font-weight: 800; font-size: 14px; padding: 9px 16px; border-radius: 10px 10px 0 0; cursor: pointer; border-bottom: 3px solid transparent; margin-bottom: -1px; }
  .tabs2 button.on { color: var(--txt); border-bottom-color: var(--acc); background: var(--panel2); }
  .n { background: var(--gold); color: #1a1405; border-radius: 9px; padding: 0 6px; font-size: 11px; margin-left: 4px; }
  .head { flex: none; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding: 10px 14px 0; }
  .seg2 { display: inline-flex; background: var(--panel2); border: 1px solid var(--line); border-radius: 12px; padding: 3px; }
  .seg2 button { border: 0; background: transparent; color: var(--mut); font: inherit; font-weight: 800; font-size: 12px; padding: 7px 13px; border-radius: 9px; cursor: pointer; }
  .seg2 button:disabled { opacity: .5; cursor: default; }
  .seg2 button.on { background: #ff4fa3; color: #fff; }
  .biomes { flex: none; display: flex; gap: 6px; padding: 8px 14px 4px; overflow-x: auto; scrollbar-width: thin; white-space: nowrap; }
  .biomes button { flex: none; border: 1px solid var(--line); background: var(--panel2); color: var(--mut); border-radius: 999px; padding: 4px 11px; font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
  .biomes button:hover { color: var(--txt); border-color: var(--acc); }
  .biomes button.on { background: var(--acc); color: #0b1020; border-color: transparent; }
  .body { flex: 1 1 0; min-height: 0; overflow-y: auto; padding: 0 14px 12px; }
  .body :global(thead th) { position: sticky; top: 0; background: var(--panel); z-index: 1; }
  .body :global(td) { white-space: nowrap; }
  .body :global(td:nth-child(2)) { white-space: normal; }
  .pad { padding: 14px 0; } .empty { padding: 60px 24px; text-align: center; } .empty .big { font-size: 38px; margin-bottom: 8px; }
  .hit { padding-top: 10px; display: flex; gap: 10px; }
  .hit ul { margin: 4px 0 0; }
  .sm { font-size: 11px; line-height: 1.3; }

  @media (max-width: 900px) {
    .bench { grid-template-columns: 1fr; height: auto !important; }
    .mapc { flex: none; } .mapc :global(.wrap svg) { width: 100%; height: auto; flex: none; }
    .panel { height: 70vh; }
  }
</style>
