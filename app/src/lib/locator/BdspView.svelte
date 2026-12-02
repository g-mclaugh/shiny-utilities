<script lang="ts">
  import SearchBox from './SearchBox.svelte';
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

<div class="view">
  <h2 class="mh">Brilliant Diamond / Shining Pearl <span class="tag">Grand Underground hideaways</span></h2>
  <div class="note">Every hideaway has its own spawn list, and more Pokémon join it as you progress. The unlock stages below follow Serebii's labels. Pick a Pokémon to see which hideaways it can appear in, or browse a hideaway below. Percentages are only published for rare spawns; other stages list the level range. A room map is still to come.</div>

  {#if failed}<div class="note" style="margin-top:12px">Could not load the Grand Underground data. Reload the page to try again.</div>
  {:else if !data}<div class="note" style="margin-top:12px">Loading…</div>
  {:else}
  <section class="card">
    <h3>Find a Pokémon</h3>
    <SearchBox bind:value={query} placeholder="Species name or dex number" />
    {#if query.trim() && !found.length}<div class="mut">No hideaway lists that species.</div>{/if}
    {#each found as f (f.mon.d)}
      <div class="hit">
        <Sprite file="{f.mon.d}.png" size={44} shiny={false} />
        <div>
          <MonPeek mon={dexMon(f.mon.d, f.mon.n)}><b>{f.mon.n}</b></MonPeek>
          {#each [...f.places] as [h, stages] (h)}
            <div class="row">
              <button class="lnk" onclick={() => (hideaway = h)}>{h}</button>
              {#each [...stages] as [st, x] (st)}
                <span class="mut">· {STAGE_LABEL[st] ?? st}, Lv {range(x.l)}{x.r !== null ? `, ${x.r}%` : ''}{#if verTag(x.ver)}<VersionTag v={cls(verTag(x.ver) as Ver)} />{/if}</span>
              {/each}
            </div>
          {/each}
        </div>
      </div>
    {/each}
  </section>

  <AreaChips items={names.map((h) => ({ id: h, name: h }))} selected={hideaway} {lit} onselect={(h) => (hideaway = h)} />

  <section class="card">
    <h3>{hideaway} <span class="tag">{isCavern(hideaway) ? 'cavern' : 'cave'}</span></h3>
    <div class="seg">
      <button class:on={ver === 'both'} onclick={() => (ver = 'both')}>Both</button>
      {#each VERSIONS as v (v.id)}<button class:on={ver === v.id} onclick={() => (ver = v.id)}>{v.name}</button>{/each}
    </div>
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
  </section>

  <section class="card">
    <h3>Credits</h3>
    <div class="mut">Spawn lists and levels: <a href="{data.source}" target="_blank" rel="noopener">Serebii.net's Grand Underground page</a>. These lists come from that one source and are not yet cross-checked against a second.</div>
  </section>
  {/if}
</div>

<style>
  .view > section, .view > :global(.tabs) { margin-top: 14px; }
  .card h3 { margin: 0 0 8px; font-size: 15px; }
  .card h4 { margin: 14px 0 6px; font-size: 13px; }
  .hit { display: flex; align-items: flex-start; gap: 10px; margin-top: 10px; }
  .row { font-size: 13px; margin-top: 2px; }
  .lnk:hover { text-decoration: underline; }
  .mk tr.hl td { background: rgba(250, 204, 21, 0.1); }
</style>
