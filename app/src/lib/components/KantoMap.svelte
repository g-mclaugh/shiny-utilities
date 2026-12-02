<script lang="ts">
  import { asset } from '#lib/config';
  import { MAP_SCALE, MAP_SIZE, type LgArea } from '#lib/lgpe/logic';
  let { areas, selected, highlight = [], onpick }: { areas: LgArea[]; selected: string; highlight?: string[]; onpick: (id: string) => void } = $props();
</script>

<div class="wrap">
  <img src={asset('assets/maps/kanto.png')} alt="Map of the Kanto region" />
  <svg viewBox="0 0 {MAP_SIZE.w} {MAP_SIZE.h}" role="group" aria-label="Kanto areas">
    {#each areas as a (a.id)}
      {#each a.rects as r, i (i)}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <rect x={r[0] * MAP_SCALE} y={r[1] * MAP_SCALE} width={(r[2] - r[0]) * MAP_SCALE} height={(r[3] - r[1]) * MAP_SCALE}
          class:sel={a.id === selected} class:hl={highlight.includes(a.id)} role="button" tabindex={i ? -1 : 0} aria-label={a.name}
          onclick={() => onpick(a.id)} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onpick(a.id)}><title>{a.name}</title></rect>
      {/each}
    {/each}
  </svg>
</div>

<style>
  .wrap { position: relative; max-width: 640px; line-height: 0; }
  img { width: 100%; height: auto; border-radius: 10px; display: block; image-rendering: pixelated; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  rect { fill: rgba(255, 255, 255, 0.02); stroke: rgba(11, 16, 32, 0.0); stroke-width: 3; cursor: pointer; }
  rect:hover { fill: rgba(124, 156, 255, 0.35); stroke: #7c9cff; }
  rect.hl { fill: rgba(255, 213, 74, 0.55); stroke: #ffb300; }
  rect.sel { stroke: #7c9cff; stroke-width: 5; fill: rgba(124, 156, 255, 0.3); }
</style>
