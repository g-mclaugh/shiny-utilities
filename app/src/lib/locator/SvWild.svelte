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
  import { SV_REGIONS, TIMES, findKeys, areasWith, litTiles, buildMap, areasOf, rowsOf, tileKey, title, type SvApp, type SvEnc, type SvRegion, type SvVer } from '#lib/sv/logic';

  let app = $state<SvApp | null>(null);
  let forms = $state<Record<string, string>>({});
  let sec = $state<string | null>(null);
  let enc = $state<SvEnc | null>(null);
  let failed = $state(false);
  let query = $state(takeQuery());
  let region = $state<SvRegion>('paldea');
  let area = $state<string | null>(null);
  let ver = $state<SvVer>('both');
  /** a single map cell picked on the map (null: show the whole area) */
  let cell = $state<number | null>(null);
  let scope = $state<'cell' | 'area'>('cell');

  onMount(() => { Promise.all([loadJSON<SvApp>('data/app_data.json'), loadJSON<SvEnc>('data/encounters.json')]).then(([a, e]) => { app = a; enc = e; }, () => (failed = true)); loadJSON<Record<string, string>>('data/sv_forms.json').then((f) => (forms = f), () => {}); });

  const reg = $derived(SV_REGIONS.find((r) => r.id === region)!);
  const keys = $derived(app ? findKeys(app, query) : []);
  const wanted = $derived(new Set(keys.map((k) => app!.species[k].dex)));
  const listed = $derived(enc ? areasWith(enc, reg.page, wanted, ver) : new Set<string>());
  const lit = $derived(app ? litTiles(app, region, keys, ver, listed) : new Set<number>());
  const areas = $derived(app ? areasOf(app, region) : new Map<string, number[]>());
  const litAreas = $derived(new Set([...areas.keys()].filter((n) => listed.has(n))));
  const spec = $derived(app ? buildMap(app, region, ver) : null);
  const selected = $derived(new Set((area ? areas.get(area) ?? [] : []).map(tileKey)));
  const areaRows = $derived(enc && area ? rowsOf(enc, reg.page, area, ver) : []);
  const tile = $derived(app && cell !== null ? app.regions[region].tiles.find((t) => t.id === cell) ?? null : null);
  /** the dex numbers one cell's own spawn table can produce */
  const cellDex = $derived(tile ? new Set(tile.sp.map((k) => Math.floor(parseInt(k.slice(1), 10) / 10))) : null);
  const byCell = $derived(!!cellDex && scope === 'cell');
  const rows = $derived(byCell ? areaRows.filter((r) => cellDex!.has(parseInt(r.dex, 10))) : areaRows);
  const sections = $derived([...new Set(rows.map((r) => r.section))]);
  /** one sub-region (section) is shown at a time: the picked one, else the first that has the searched Pokémon, else the first */
  const secNow = $derived(sec !== null && sections.includes(sec) ? sec : (sections.find((x) => rows.some((r) => r.section === x && query.trim() && wanted.has(parseInt(r.dex, 10)))) ?? sections[0] ?? null));
  const secRows = $derived(rows.filter((r) => r.section === secNow));
  const secName = (x: string) => (x === 'Pokémon' ? 'Main' : x);
  const file = (dex: string) => forms[dex] ?? `${parseInt(dex, 10)}.png`;
  /** Where the searched species spawns, in every region (one line per species and region). */
  const hits = $derived.by(() => {
    if (!app || !enc || !keys.length) return [];
    const out: { dex: number; name: string; where: { region: SvRegion; areas: string[] }[] }[] = [];
    const seen = new Map<number, (typeof out)[number]>();
    for (const k of keys) {
      const sp = app.species[k];
      let h = seen.get(sp.dex);
      if (!h) { h = { dex: sp.dex, name: title(sp.name), where: [] }; seen.set(sp.dex, h); out.push(h); }
    }
    for (const r of SV_REGIONS) {
      for (const h of out) {
        const ar = areasWith(enc!, r.page, new Set([h.dex]), ver);
        if (ar.size) h.where.push({ region: r.id, areas: [...ar].sort() });
      }
    }
    return out.sort((a, b) => a.dex - b.dex).slice(0, 12);
  });
  const rn = (id: SvRegion) => SV_REGIONS.find((r) => r.id === id)!.name;
  const pick = (r: SvRegion, a: string | null) => { region = r; area = a; cell = null; };
  const onTile = (id: string) => { if (!app) return; const t = app.regions[region].tiles.find((x) => tileKey(x.id) === id); if (t) { area = app.pages[t.a]; cell = t.id; } };
  const verTag = (r: { scarlet: string; violet: string }): 'scarlet' | 'violet' | null => (ver !== 'both' || (r.scarlet === 'yes') === (r.violet === 'yes') ? null : r.scarlet === 'yes' ? 'scarlet' : 'violet');
  const lvl = (l: string) => l.replace('-', '–');
  const isHit = (r: { dex: string }) => wanted.has(parseInt(r.dex, 10));
</script>

<LocatorLayout title="Scarlet / Violet wild spawns" tag="Paldea, the Teal Mask and the Indigo Disk" loading={!app || !enc} {failed}
  blurb="Search a Pokémon to light up the map cells where it can spawn, or pick an area. Each cell is a block of the map with its own spawn list; a cell can list a Pokémon that is only out at certain times of day. The numbers are spawn weights: a higher weight is a more common spawn, and 0 means it does not appear at that time.">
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
    <div class="scroll">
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
      <LocatorMap map={spec} pan region={cell !== null ? tileKey(cell) : ""} {selected} litRegions={[...lit].map(tileKey)} onregion={onTile} onloc={() => {}} />
      <div class="mut" style="margin-top:6px">Each cell is a block of the map. Gold cells have your search; the area you picked is outlined and the cell you clicked is shaded. Cells that are only in the other version are greyed out. Map: <a href="https://www.serebii.net" target="_blank" rel="noopener">Serebii.net</a>.</div>
    {/if}
  {/snippet}

  {#snippet picker()}
    <h3>Areas in {reg.name}</h3>
    <AreaChips items={[...areas.keys()].map((n) => ({ id: n, name: n }))} selected={area} lit={litAreas} onselect={(n) => { area = n; cell = null; }} />
  {/snippet}

  {#snippet detail()}
    {#if area}
      <h3>{area} <span class="tag">{areas.get(area)?.length ?? 0} map cells</span></h3>
      {#if tile}
        <div class="seg" aria-label="Scope">
          <button class:on={scope === 'cell'} onclick={() => (scope = 'cell')}>This cell</button>
          <button class:on={scope === 'area'} onclick={() => (scope = 'area')}>Whole area</button>
        </div>
        <div class="mut sc">{byCell ? `The cell you clicked can spawn ${rows.length} of this area's ${areaRows.length} listings. Cells in one area differ (water, caves and land are separate), so check the cell you stand in.` : `All ${areaRows.length} listings of the area. Not every Pokémon spawns in every cell.`}</div>
      {:else}<div class="mut sc">Not every Pokémon spawns in every cell of an area. Click a cell on the map to see only what that cell can spawn.</div>{/if}
      {#if !rows.length}<div class="mut">No wild spawns are listed for this area in the chosen version.</div>{/if}
      {#if tile && !rows.length}<div class="mut">This cell has no wild spawns listed for the area (it may be sea, a road or a town edge). Try "Whole area".</div>{/if}
      {#if sections.length > 1}
        <div class="tabs subs" aria-label="Sub-regions">
          {#each sections as x (x)}<button class="chip" class:on={x === secNow} class:lit={query.trim() && rows.some((r) => r.section === x && isHit(r))} onclick={() => (sec = x)}>{secName(x)} <span class="mut">{rows.filter((r) => r.section === x).length}</span></button>{/each}
        </div>
      {/if}
      {#if secRows.length}
        <div class="scroll tall"><table class="mk">
          <thead><tr><th></th><th>Pokémon</th><th class="r">Level</th>{#each TIMES as t (t)}<th class="r">{t.slice(0, 3)}</th>{/each}</tr></thead>
          <tbody>
            {#each secRows as r, i (i)}
              <tr class:hl={query.trim() && isHit(r)}>
                <td><MonPeek mon={{ ...dexMon(parseInt(r.dex, 10), r.name), file: file(r.dex) }}><Sprite file={file(r.dex)} size={32} shiny={false} /></MonPeek></td>
                <td>{r.name}{#if r.form} <span class="mut">({r.form})</span>{/if}{#if verTag(r)}<VersionTag v={verTag(r) as 'scarlet' | 'violet'} only />{/if}</td>
                <td class="r">{lvl(r.level)}</td>
                {#each TIMES as t (t)}<td class="r">{Number(r.weights[t]) || '—'}</td>{/each}
              </tr>
            {/each}
          </tbody>
        </table></div>
      {/if}
    {:else}
      <div class="mut">Pick an area, or click a cell on the map, to see its spawn list.</div>
    {/if}
  {/snippet}

  {#snippet credits()}
    Spawn tables and map cells: <a href="https://www.serebii.net/scarletviolet/" target="_blank" rel="noopener">Serebii.net</a> (Scarlet &amp; Violet, The Teal Mask, The Indigo Disk). Spawn weights are as published; they are not cross-checked against a second source. Map: Game Freak / The Pokémon Company, via Serebii.net.
  {/snippet}
</LocatorLayout>

<style>
  .hit ul { margin: 4px 0 0; }
  .scroll { max-height: 300px; overflow-y: auto; }
  .scroll.tall { max-height: 520px; }
  .scroll.tall :global(thead th) { position: sticky; top: 0; background: var(--panel); }
  .sc { margin: 6px 0; }
  .subs { margin: 8px 0; }
</style>
