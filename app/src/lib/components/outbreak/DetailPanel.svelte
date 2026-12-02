<script lang="ts">
  import { cap, norm } from '#lib/types';
  import { herbaStock, openPlanner } from '#lib/stores';
  import { areasFor, codesFor, timesFor, wildPagesFor, type Index } from '#lib/outbreak/model';
  import { bestPair } from '#lib/outbreak/hunt';
  import { REGIONS, type AppData, type ListEntry, type OutbreakData, type OutbreakSandwiches, type RegionKey } from '#lib/outbreak/types';
  import TypeChip from '../TypeChip.svelte';
  import Icon from '../Icon.svelte';
  import Sprite from '../Sprite.svelte';
  import MonPeek from '#lib/components/MonPeek.svelte';
  import { svMon } from '#lib/peek';
  import Pin from '../Pin.svelte';
  import Swatch from '../Swatch.svelte';
  import RecipeIngredients from '../RecipeIngredients.svelte';

  let { app, ob, idx, sw, entry, region, type = $bindable(), pair = $bindable() }: {
    app: AppData; ob: OutbreakData; idx: Index; sw: OutbreakSandwiches; entry: ListEntry;
    region: RegionKey; type: string | null; pair: string | null;
  } = $props();

  const ks = $derived(idx.byName[entry.n] ?? []);
  const sp = $derived(ks[0] ? app.species[ks[0]] : null);
  const types = $derived(ks.length ? [...new Set(ks.flatMap((k) => app.species[k].types))] : []);
  const T = $derived(type && types.includes(type) ? type : types[0]);
  const R = $derived(T ? sw[T] : null);
  const huntPair = $derived(R ? bestPair(R.hunt, $herbaStock, pair) : null);
  const regs = $derived(Object.keys(entry.regs) as RegionKey[]);
  const herbaAlt = $derived(T ? app.recipes[T] : null);

  const regionInfo = (reg: RegionKey) => {
    const codes = codesFor(entry, reg), areas = areasFor(app, reg, codes), wp = wildPagesFor(app, reg, entry.n);
    return { reg, codes, areas, nat: areas.filter((a) => wp.has(a.page)), oth: areas.filter((a) => !wp.has(a.page)), tm: timesFor(app, reg, codes, entry.n), forms: Object.entries(entry.regs[reg]!.forms) };
  };
  const infos = $derived(regs.map(regionInfo));
</script>

<div class="target">
  {#if entry.k}<MonPeek mon={svMon(app.species[entry.k])}><Sprite file={app.species[entry.k].shiny} size={72} /></MonPeek>{:else}<Sprite file={null} size={72} />{/if}
  <div>
    <b style="font-size:16px">{entry.label}</b> <small>{sp ? '#' + sp.dex : ''}</small><br />
    {#each types as t}<TypeChip {t} />{' '}{/each}
    {#if sp?.ex}<div class="note">{cap(sp.ex)} exclusive</div>{/if}
    <a href="https://www.serebii.net/pokedex-sv/{norm(entry.label)}/" target="_blank" rel="noopener" class="ext">Serebii page ↗</a>
  </div>
</div>

<h2>Where the outbreak can appear <Swatch /></h2>
{#each infos as i (i.reg)}
  {#snippet li(a: { page: string; onMap: boolean })}<li>{a.page}{#if !a.onMap} <small>(interior — not on the overworld map)</small>{/if}</li>{/snippet}
  <div class="card" style={i.reg === region ? 'border-color:#1d6b62' : ''}>
    <b>{REGIONS[i.reg]}</b>
    <div style="margin:4px 0">{#each i.codes as c}<span class="bchip">{ob.key[i.reg][c]}</span>{/each}</div>
    {#if i.forms.length > 1}{#each i.forms as [l, c]}<div class="note">{l}: {c.map((x) => ob.key[i.reg][x]).join(', ')}</div>{/each}{/if}
    <div class="note" style="margin-top:4px">
      {#if i.tm}Normal spawn times in these biomes: {i.tm.length === 4 ? 'any time of day' : i.tm.map(cap).join(', ')}{#if i.tm.length && i.tm.length < 4} <span title="One tester reported outbreak species follow the in-game time of day (e.g. Ghost types only at night). Unconfirmed.">ⓘ</span>{/if}
      {:else}No spawn-time data for this species in these biomes.{/if}
    </div>
    {#if !i.areas.length}
      <div class="note">No matching named areas found in the encounter tables.</div>
    {:else if i.nat.length}
      <div class="note" style="margin-top:6px"><Swatch /> Spawns naturally in (shown pink on the map):</div>
      <ul class="areas">{#each i.nat as a}{@render li(a)}{/each}</ul>
      {#if i.oth.length}
        <div class="note">Other areas with {i.codes.length > 1 ? 'these biomes' : 'this biome'} (it doesn't spawn there normally):</div>
        <ul class="areas" style="opacity:.65">{#each i.oth as a}{@render li(a)}{/each}</ul>
      {/if}
    {:else}
      <div class="note" style="margin-top:6px">Areas with {i.codes.length > 1 ? 'these biomes' : 'this biome'}:</div>
      <ul class="areas">{#each i.areas as a}{@render li(a)}{/each}</ul>
    {/if}
  </div>
{/each}

<div class="warn"><b>How the outbreak is chosen isn't fully documented.</b> Outbreaks reroll at midnight, and Bulbapedia says an Encounter Power sandwich can steer which species appears. A Reddit player reports the effect is local: eat a type sandwich, reset the clock, and outbreaks of that type become more common, drawn from the species of the area you're standing in (e.g. a Water sandwich in the Casseroya area can give Dratini or Slowpoke outbreaks). Other players saw little effect, so treat it as community-reported and log your own results.</div>
<div class="ok"><b>Where to stand:</b> <Pin /> stand in (or near) the area that contains the biome, but not right on top of the spot you expect the outbreak. Outbreaks reportedly spawn less often on top of you, which matters most for small spawn areas like Feebas.</div>

{#if types.length && R}
  <h2>1 · Get the outbreak</h2>
  {#if types.length > 1}
    <div class="seg" style="margin-bottom:6px">{#each types as t}<button class:on={t === T} onclick={() => { type = t; pair = null; }}>{cap(t)}</button>{/each}</div>
  {/if}
  <div class="card" style="margin-top:0">
    <b>Encounter Power Lv.2 · <TypeChip t={T} /></b>
    {#if R.get}
      <div style="margin:4px 0">
        {#if R.get.preset}<span class="bchip preset">★ Preset sandwich</span> <b>{R.get.preset}</b>
        {:else}<span class="bchip">Custom recipe</span> <span class="note">not a named in-game sandwich</span>{/if}
      </div>
    {/if}
    <div><RecipeIngredients r={R.get} /></div>
    {#if R.get}
      <div class="note" style="margin-top:4px">
        {R.get.fills.length} fillings{R.get.conds.length ? ` + ${R.get.conds.length} condiment${R.get.conds.length > 1 ? 's' : ''}` : ''} — fits a 1-player sandwich (max 6 fillings, 4 condiments).
        {#if R.get.preset}This is the in-game recipe <b>{R.get.preset}</b>: preset sandwiches use fixed effects, and this is the lightest Herba-free preset (or custom combo) I found for this type.
        {:else}This is the lightest custom Lv2 Encounter recipe I found without Herba Mystica (fewest fillings first, then condiments); Lv2 needs a lot of type points. No lighter in-game preset recipe exists for this type.{/if}
      </div>
    {/if}
    {#if herbaAlt}
      <details style="margin-top:8px">
        <summary class="note" style="cursor:pointer"><b>Fewer ingredients, but uses 2 Herba Mystica</b> (Encounter Lv.3)</summary>
        <div style="margin-top:6px">
          {#each herbaAlt as n}<span class="ing" class:herba={/Herba/.test(n)}><Icon name={n} />{n}</span>{/each}
          <div class="note">The standard 1-filling + 2-Herba recipe. Also gives Sparkling and Title Lv.3, so only worth it if you have Herba to spare; Lv.3 Encounter effect on outbreaks is untested too.</div>
        </div>
      </details>
    {/if}
    <div class="note" style="margin-top:6px">Eat it, stand in the matching area (a little away from the expected spot), then date-skip (System → Date and Time) a day at a time until the outbreak shows on the map. Outbreaks only change when the day changes.</div>
  </div>

  <h2>2 · Hunt it</h2>
  <div class="card" style="margin-top:0">
    <b>Sparkling Power Lv.3 · <TypeChip t={T} /> <small>(no Encounter Power)</small></b>
    <div class="note" style="margin:4px 0">Switch to this once the outbreak is up: Encounter Power would also spawn non-outbreak {T}-types, and only the outbreak spawns get the extra defeat bonus rolls. <i>(Reasoning, not a documented rule.)</i></div>
    <div class="note">Herba pair:
      <select bind:value={pair} style="width:auto;display:inline-block;padding:4px">
        {#each Object.keys(R.hunt) as k}<option value={k} selected={k === huntPair}>{k.replace('+', ' + ')}</option>{/each}
      </select>
      <small>(defaults to the Herba you have the most of, from the Herba planner)</small>
    </div>
    <div><RecipeIngredients r={huntPair ? R.hunt[huntPair] : null} /></div>
    <div style="margin-top:6px"><button class="chip" onclick={() => openPlanner(T)}>🧮 Plan with my Herba Mystica</button></div>
  </div>
{/if}

<h2>Tips</h2>
<div class="note">· Defeating/catching 30 → +1 shiny roll, 60 → +2 (use the counter on the left).<br />· Letting them despawn (picnic, leaving the area) doesn't count toward the 30/60.<br />· Event outbreaks (Serebii lists them) have their own boosted shiny rate — check those before date skipping.</div>

<style>
  .target { display: flex; gap: 10px; align-items: center; background: var(--panel2); padding: 8px; border-radius: 10px; }
  .ext { color: #7dd3fc; font-size: 12px; }
  .bchip { display: inline-block; margin: 2px 4px 2px 0; padding: 3px 9px; border-radius: 999px; background: #0f2e2b; border: 1px solid #1d6b62; color: #7ff0df; font-size: 12px; font-weight: 700; }
  .bchip.preset { background: #fde68a; color: #78350f; border-color: #d97706; }
  .warn { background: #2a1a0c; border: 1px solid #8a4a12; border-radius: 10px; padding: 9px 11px; margin: 8px 0; font-size: 12px; }
  .warn b { color: #fb923c; }
  .ok { background: #0f2e2b; border: 1px solid #1d6b62; border-radius: 10px; padding: 9px 11px; margin: 8px 0; font-size: 12px; }
  ul.areas { margin: 4px 0; padding-left: 18px; }
  ul.areas li { margin: 2px 0; }
  select { border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); }
  small { color: var(--mut); }
  :global(.ing img) { width: 22px; height: 22px; }
</style>
