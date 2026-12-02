<script lang="ts">
  import { asset } from '#lib/config';
  import type { MapSpec } from '#lib/locator/map';
  /**
   * The Locator's interactive map. The whole-map view is an overview image with clickable region shapes; the zoomed view is an in-game map
   * screenshot with one clickable marker per place. Places and regions that match the searched Pokémon are lit gold.
   */
  let { map, region, selectedLoc = null, litRegions = [], litLocs = new Set<string>(), onregion, onloc }: {
    map: MapSpec; region: string; selectedLoc?: string | null; litRegions?: string[]; litLocs?: Set<string>; onregion: (r: string) => void; onloc: (id: string) => void;
  } = $props();
  let zoom = $state(true);
  const zoomed = $derived(zoom ? (map.regions[region] ?? null) : null);
  const ov = $derived(map.overview);
  const view = $derived(zoomed ? zoomed.view : zoom ? (map.zoomBoxes?.[region] ?? `0 0 ${ov.w} ${ov.h}`) : `0 0 ${ov.w} ${ov.h}`);
  const keys = (e: KeyboardEvent, f: () => void) => (e.key === 'Enter' || e.key === ' ') && f();
  const note = $derived(zoomed ? (map.notes?.[region] ?? map.note ?? '') : '');
</script>

<div class="bar">
  <button class="chip" type="button" onclick={() => (zoom = !zoom)}>{zoom ? 'Show whole map' : 'Zoom to region'}</button>
</div>
<div class="wrap" class:whole={!zoom}>
  <svg viewBox={view} role="group" aria-label={map.name}>
    {#if zoomed}
      <image href={asset(zoomed.image)} x="0" y="0" width={zoomed.w} height={zoomed.h} />
      {#each zoomed.markers as k (k.id)}
        {#if k.wild}
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <circle cx={k.x} cy={k.y} r={17 * zoomed.u} class="zone dot" class:sel={selectedLoc === k.id} class:hl={litLocs.has(k.id)} role="button" tabindex="0" aria-label={k.name} onclick={() => onloc(k.id)} onkeydown={(e) => keys(e, () => onloc(k.id))}><title>{k.name}</title></circle>
        {:else}
          <circle cx={k.x} cy={k.y} r={9 * zoomed.u} class="dot gone" role="img" aria-label="{k.name} has no wild spawns listed"><title>{k.name}: no wild spawns listed</title></circle>
        {/if}
        <text x={k.x + (k.a === 'end' ? -22 : k.a === 'start' ? 22 : 0) * zoomed.u} y={k.a ? k.y + 5 * zoomed.u : k.y + (k.wild ? 31 : 24) * zoomed.u} text-anchor={k.a ?? 'middle'} dominant-baseline={k.a ? 'central' : 'auto'} class="il" style:font-size="{16 * zoomed.u}px" style:stroke-width="{4.5 * zoomed.u}px" class:sel={selectedLoc === k.id} class:hl={litLocs.has(k.id)} class:dim={!k.wild}>{k.name}</text>
      {/each}
    {:else}
      <image href={asset(ov.image)} x="0" y="0" width={ov.w} height={ov.h} />
      {#each ov.shapes as sh (sh.id)}
        {#if sh.path}
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <path d={sh.path} class="reg" class:sel={region === sh.id} class:hl={litRegions.includes(sh.id)} role="button" tabindex="0" aria-label={sh.name} onclick={() => onregion(sh.id)} onkeydown={(e) => keys(e, () => onregion(sh.id))}><title>{sh.name}</title></path>
        {:else if sh.ellipse}
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <ellipse cx={sh.ellipse[0]} cy={sh.ellipse[1]} rx={sh.ellipse[2]} ry={sh.ellipse[3]} class="reg" class:sel={region === sh.id} class:hl={litRegions.includes(sh.id)} role="button" tabindex="0" aria-label={sh.name} onclick={() => onregion(sh.id)} onkeydown={(e) => keys(e, () => onregion(sh.id))}><title>{sh.name}</title></ellipse>
        {/if}
      {/each}
      {#if !zoom}
        {#each ov.shapes as sh (sh.id)}<text x={sh.label[0]} y={sh.label[1]} text-anchor="middle" class:sel={region === sh.id}>{sh.name}</text>{/each}
      {/if}
    {/if}
  </svg>
</div>
{#if note}<div class="mut">{note}</div>{/if}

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
</style>
