<script lang="ts">
  import { asset } from '#lib/config';
  import { WILD_ZONES, WILD_AREA_PATH, TUNDRA_PATH, VIEWS, ISLAND_MAPS } from '#lib/swsh/zones';
  /** Zoomed map of Serebii's Galar map. Wild Area zones are drawn and clickable; the other regions only have a whole-region shape. */
  let { region, selectedLoc = null, litRegions = [], litLocs = new Set<string>(), onregion, onloc }: {
    region: string; selectedLoc?: string | null; litRegions?: string[]; litLocs?: Set<string>; onregion: (r: string) => void; onloc: (id: string) => void;
  } = $props();
  let zoom = $state(true);
  const island = $derived(zoom && (region === 'ioa' || region === 'tct') ? ISLAND_MAPS[region] : null);
  const view = $derived(island ? island.view : zoom ? (VIEWS[region] ?? VIEWS.all) : VIEWS.all);
  const keys = (e: KeyboardEvent, f: () => void) => (e.key === 'Enter' || e.key === ' ') && f();
  const zones = $derived(zoom && region === 'galar');
  const lbl = $derived(WILD_ZONES.filter((z) => z.id === selectedLoc || litLocs.has(z.id)));
</script>

<div class="bar">
  <button class="chip" type="button" onclick={() => (zoom = !zoom)}>{zoom ? 'Show whole map' : 'Zoom to region'}</button>
</div>
<div class="wrap" class:whole={!zoom}>
  <svg viewBox={view} role="group" aria-label="Galar map">
    {#if island}
      <image href={asset(island.image)} x="0" y="0" width={island.w} height={island.h} />
      {#each island.markers as k (k.id)}
        {#if k.wild}
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <circle cx={k.x} cy={k.y} r="17" class="zone dot" class:sel={selectedLoc === k.id} class:hl={litLocs.has(k.id)} role="button" tabindex="0" aria-label={k.name} onclick={() => onloc(k.id)} onkeydown={(e) => keys(e, () => onloc(k.id))}><title>{k.name}</title></circle>
        {:else}
          <circle cx={k.x} cy={k.y} r="9" class="dot gone" role="img" aria-label="{k.name} has no wild spawns listed"><title>{k.name}: no wild spawns listed</title></circle>
        {/if}
        <text x={k.x + (k.a === 'end' ? -22 : k.a === 'start' ? 22 : 0)} y={k.a ? k.y + 5 : k.y + (k.wild ? 31 : 24)} text-anchor={k.a ?? 'middle'} dominant-baseline={k.a ? 'central' : 'auto'} class="il" class:sel={selectedLoc === k.id} class:hl={litLocs.has(k.id)} class:dim={!k.wild}>{k.name}</text>
      {/each}
    {:else}
    <image href={asset('assets/maps/galar.jpg')} x="0" y="0" width="728" height="1420" />
    {#if !zones}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <path d={WILD_AREA_PATH} class="reg" class:sel={region === 'galar'} class:hl={litRegions.includes('galar')} role="button" tabindex="0" aria-label="Wild Area" onclick={() => onregion('galar')} onkeydown={(e) => keys(e, () => onregion('galar'))}><title>Wild Area</title></path>
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <ellipse cx="535" cy="510" rx="122" ry="122" class="reg" class:sel={region === 'ioa'} class:hl={litRegions.includes('ioa')} role="button" tabindex="0" aria-label="Isle of Armor" onclick={() => onregion('ioa')} onkeydown={(e) => keys(e, () => onregion('ioa'))}><title>Isle of Armor</title></ellipse>
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <path d={TUNDRA_PATH} class="reg" class:sel={region === 'tct'} class:hl={litRegions.includes('tct')} role="button" tabindex="0" aria-label="Crown Tundra" onclick={() => onregion('tct')} onkeydown={(e) => keys(e, () => onregion('tct'))}><title>Crown Tundra</title></path>
      {#if !zoom}
        <text x="183" y="488" text-anchor="middle" class:sel={region === 'galar'}>Wild Area</text>
        <text x="535" y="378" text-anchor="middle" class:sel={region === 'ioa'}>Isle of Armor</text>
        <text x="200" y="1030" text-anchor="middle" class:sel={region === 'tct'}>Crown Tundra</text>
      {/if}
    {:else}
      {#each WILD_ZONES as z (z.id)}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <rect x={z.x} y={z.y} width={z.w} height={z.h} rx={z.rx ?? 4} class="zone" class:sel={selectedLoc === z.id} class:hl={litLocs.has(z.id)} role="button" tabindex="0" aria-label={z.name} onclick={() => onloc(z.id)} onkeydown={(e) => keys(e, () => onloc(z.id))}><title>{z.name}</title></rect>
      {/each}
      {#each lbl as z (z.id)}
        <text x={z.x + z.w / 2} y={z.y + z.h / 2} text-anchor="middle" dominant-baseline="central" class="zl" class:sel={selectedLoc === z.id}>{z.name}</text>
      {/each}
    {/if}
    {/if}
  </svg>
</div>
{#if zoom && region === 'main'}<div class="mut">Routes and caves aren't marked on the map. Pick one from the list.</div>
{:else if island}<div class="mut">Each circle is a zone. Grey dots are places with no wild spawns listed.</div>{/if}

<style>
  .bar { margin-bottom: 6px; }
  .wrap { max-width: 420px; line-height: 0; }
  .wrap.whole { max-width: 300px; }
  svg { width: 100%; height: auto; display: block; border-radius: 10px; }
  .mut { color: var(--mut); font-size: 12px; margin-top: 6px; }
  .reg, .zone { fill: rgba(255, 255, 255, 0.03); stroke: rgba(255, 255, 255, 0.65); stroke-width: 2; stroke-dasharray: 6 4; cursor: pointer; vector-effect: non-scaling-stroke; }
  .reg:hover, .zone:hover { fill: rgba(124, 156, 255, 0.35); }
  .reg:focus, .zone:focus { outline: none; }
  .reg:focus-visible, .zone:focus-visible { stroke: #fff; stroke-dasharray: none; }
  .reg.hl, .zone.hl { fill: rgba(255, 213, 74, 0.5); stroke: #ffb300; stroke-dasharray: none; }
  .reg.sel, .zone.sel { stroke: #7c9cff; stroke-width: 3; stroke-dasharray: none; }
  .zone.hl.sel { stroke: #7c9cff; }
  text { font: 700 24px sans-serif; fill: #fff; stroke: #0b1020; stroke-width: 6px; paint-order: stroke; pointer-events: none; }
  text.sel { fill: #ffd54a; }
  .dot { fill: rgba(255, 255, 255, 0.12); stroke-dasharray: none; }
  .dot.hl { fill: rgba(255, 213, 74, 0.55); }
  .dot.sel { fill: rgba(124, 156, 255, 0.5); }
  .dot.gone { fill: rgba(60, 70, 90, 0.7); stroke: rgba(255, 255, 255, 0.5); stroke-width: 1.5; cursor: default; vector-effect: non-scaling-stroke; }
  text.il { font-size: 16px; stroke-width: 4.5px; }
  text.il.dim { fill: #cfd6e6; font-weight: 500; }
  text.il.hl { fill: #ffd54a; }
  text.zl { font-size: 5.5px; stroke-width: 1.6px; }
</style>
