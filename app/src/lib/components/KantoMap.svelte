<script lang="ts">
  import { asset } from '#lib/config';
  import { MAP_SCALE, MAP_SIZE, type LgArea, type LgOther } from '#lib/lgpe/logic';
  let { areas, other = [], selected, highlight = [], onpick }: { areas: LgArea[]; other?: LgOther[]; selected: string; highlight?: string[]; onpick: (id: string) => void } = $props();

  type Box = { id: string; name: string; off: boolean; town: boolean; first: boolean; r: [number, number, number, number] };
  /** Biggest boxes first, so small ones (a cave marker inside a route) are drawn on top and stay clickable. */
  const boxes = $derived(
    [
      ...areas.flatMap((a) => a.rects.map((r, i): Box => ({ id: a.id, name: a.name, off: false, town: false, first: i === 0, r }))),
      ...other.flatMap((a) => a.rects.map((r, i): Box => ({ id: a.id, name: a.name, off: true, town: a.town, first: i === 0, r })))
    ].sort((a, b) => (b.r[2] - b.r[0]) * (b.r[3] - b.r[1]) - (a.r[2] - a.r[0]) * (a.r[3] - a.r[1]))
  );
</script>

<div class="wrap">
  <img src={asset('assets/maps/kanto.png')} alt="Map of the Kanto region" />
  <svg viewBox="0 0 {MAP_SIZE.w} {MAP_SIZE.h}" role="group" aria-label="Kanto areas">
    <defs>
      <pattern id="kmhatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0H12V12H0Z" fill="rgba(12, 18, 38, 0.78)" />
        <path d="M0 0H5V12H0Z" fill="rgba(160, 170, 195, 0.35)" />
      </pattern>
    </defs>
    {#each boxes as b, i (i)}
      {#if b.off && !b.town}
        <!-- Johto roads: hover only, not clickable. -->
        <rect x={b.r[0] * MAP_SCALE} y={b.r[1] * MAP_SCALE} width={(b.r[2] - b.r[0]) * MAP_SCALE} height={(b.r[3] - b.r[1]) * MAP_SCALE}
          class="off gone" role="img" aria-label="{b.name} is not in this game">
          <title>{b.name} is not in this game</title>
        </rect>
      {:else}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <rect x={b.r[0] * MAP_SCALE} y={b.r[1] * MAP_SCALE} width={(b.r[2] - b.r[0]) * MAP_SCALE} height={(b.r[3] - b.r[1]) * MAP_SCALE}
          class:off={b.off} class:sel={b.id === selected} class:hl={!b.off && highlight.includes(b.id)} role="button" tabindex={b.first ? 0 : -1} aria-label={b.name}
          onclick={() => onpick(b.id)} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onpick(b.id)}>
          <title>{b.name}{b.off ? ': no wild Pokémon here' : ''}</title>
        </rect>
      {/if}
    {/each}
  </svg>
</div>

<style>
  .wrap { position: relative; max-width: 640px; line-height: 0; }
  img { width: 100%; height: auto; border-radius: 10px; display: block; image-rendering: pixelated; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  rect { fill: rgba(255, 255, 255, 0.02); stroke: rgba(11, 16, 32, 0); stroke-width: 3; cursor: pointer; }
  rect:hover { fill: rgba(124, 156, 255, 0.35); stroke: #7c9cff; }
  rect:focus { outline: none; }
  rect:focus-visible { stroke: #fff; stroke-width: 3; }
  rect.gone { fill: url(#kmhatch); cursor: default; }
  rect.gone:hover { stroke: #cbd5e1; }
  rect.off:hover { fill: rgba(150, 150, 150, 0.35); stroke: #9aa3b8; }
  rect.hl { fill: rgba(255, 213, 74, 0.55); stroke: #ffb300; }
  rect.sel { stroke: #7c9cff; stroke-width: 5; fill: rgba(124, 156, 255, 0.3); }
  rect.off.sel { stroke: #9aa3b8; fill: rgba(150, 150, 150, 0.3); }
</style>
