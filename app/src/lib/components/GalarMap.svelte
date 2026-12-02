<script lang="ts">
  import { asset } from '#lib/config';
  /** Region-level only: the Wild Area block and the Isle of Armor inset. Placed by eye over Serebii's Galar map (728x1420). The Crown Tundra isn't on this map. */
  let { selected, highlight = [], onpick }: { selected: string; highlight?: string[]; onpick: (id: string) => void } = $props();
  const keys = (e: KeyboardEvent, id: string) => (e.key === 'Enter' || e.key === ' ') && onpick(id);
</script>

<div class="wrap">
  <img src={asset('assets/maps/galar.jpg')} alt="Map of the Galar region" />
  <svg viewBox="0 0 728 1420" role="group" aria-label="Galar regions">
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <rect x="110" y="700" width="146" height="126" rx="10" class:sel={selected === 'galar'} class:hl={highlight.includes('galar')} role="button" tabindex="0" aria-label="Wild Area" onclick={() => onpick('galar')} onkeydown={(e) => keys(e, 'galar')}><title>Wild Area</title></rect>
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <ellipse cx="535" cy="510" rx="122" ry="122" class:sel={selected === 'ioa'} class:hl={highlight.includes('ioa')} role="button" tabindex="0" aria-label="Isle of Armor" onclick={() => onpick('ioa')} onkeydown={(e) => keys(e, 'ioa')}><title>Isle of Armor</title></ellipse>
    <text x="183" y="690" text-anchor="middle" class:sel={selected === 'galar'}>Wild Area</text>
    <text x="535" y="378" text-anchor="middle" class:sel={selected === 'ioa'}>Isle of Armor</text>
  </svg>
</div>

<style>
  .wrap { position: relative; max-width: 360px; line-height: 0; }
  img { width: 100%; height: auto; border-radius: 10px; display: block; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  rect, ellipse { fill: rgba(255, 255, 255, 0.03); stroke: rgba(255, 255, 255, 0.6); stroke-width: 3; stroke-dasharray: 10 7; cursor: pointer; }
  rect:hover, ellipse:hover { fill: rgba(124, 156, 255, 0.3); }
  rect:focus, ellipse:focus { outline: none; }
  rect:focus-visible, ellipse:focus-visible { stroke: #fff; stroke-dasharray: none; }
  rect.hl, ellipse.hl { fill: rgba(255, 213, 74, 0.45); stroke: #ffb300; stroke-dasharray: none; }
  rect.sel, ellipse.sel { stroke: #7c9cff; stroke-width: 6; stroke-dasharray: none; }
  text { font: 700 26px sans-serif; fill: #fff; stroke: #0b1020; stroke-width: 7px; paint-order: stroke; pointer-events: none; }
  text.sel { fill: #ffd54a; }
</style>
