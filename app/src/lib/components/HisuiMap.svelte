<script lang="ts">
  import { asset } from '#lib/config';
  /** Regions are drawn by eye over the in-game map, so they are approximate. Coordinates are in the original 640x360 map space. */
  const REGIONS: Record<string, { pts: string; lx: number; ly: number }> = {
    'Alabaster Icelands': { pts: '185,60 215,25 290,12 345,32 372,98 330,112 290,98 240,96 205,86', lx: 280, ly: 62 },
    'Coronet Highlands': { pts: '240,104 300,104 372,102 425,118 410,172 345,190 290,176 250,146', lx: 330, ly: 150 },
    'Obsidian Fieldlands': { pts: '92,205 160,168 240,178 292,190 300,252 252,292 160,298 108,262', lx: 190, ly: 238 },
    'Crimson Mirelands': { pts: '395,172 470,152 535,172 505,262 432,272 388,232', lx: 450, ly: 215 },
    'Cobalt Coastlands': { pts: '470,96 560,78 604,128 592,204 522,266 506,262 540,176 470,152 440,120', lx: 545, ly: 150 }
  };
  let { selected, highlight = [], onpick }: { selected: string; highlight?: string[]; onpick: (a: string) => void } = $props();
</script>

<div class="wrap">
  <img src={asset('assets/maps/hisui.jpg')} alt="Map of the Hisui region" />
  <svg viewBox="12 10 616 322" role="group" aria-label="Hisui areas">
    {#each Object.entries(REGIONS) as [name, r] (name)}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <polygon points={r.pts} class:sel={name === selected} class:hl={highlight.includes(name)} role="button" tabindex="0" aria-label={name}
        onclick={() => onpick(name)} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onpick(name)} />
      <text x={r.lx} y={r.ly} text-anchor="middle" class:sel={name === selected}>{name}</text>
    {/each}
  </svg>
</div>

<style>
  .wrap { position: relative; max-width: 640px; line-height: 0; }
  img { width: 100%; height: auto; border-radius: 10px; display: block; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  polygon { fill: rgba(255, 255, 255, 0.04); stroke: rgba(255, 255, 255, 0.55); stroke-width: 1.5; stroke-dasharray: 4 3; cursor: pointer; }
  polygon:hover { fill: rgba(124, 156, 255, 0.3); }
  polygon.hl { fill: rgba(255, 213, 74, 0.45); stroke: #ffd54a; stroke-dasharray: none; }
  polygon.sel { stroke: #7c9cff; stroke-width: 3; stroke-dasharray: none; }
  text { font: 700 11px sans-serif; fill: #fff; stroke: #0b1020; stroke-width: 3px; paint-order: stroke; pointer-events: none; }
  text.sel { fill: #ffd54a; }
</style>
