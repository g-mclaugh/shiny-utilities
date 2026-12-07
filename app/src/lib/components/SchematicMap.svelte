<script lang="ts">
  import { lineMid, points, routeShort, type SchematicSpec, type SchemPlace } from '#lib/regional/schematic';
  /**
   * A region map drawn by the site (no map art): routes are lines, towns squares, caves and other places dots.
   * `active` places have spawns and can be picked; `lit` ones match the search (gold); `selected` is the open place.
   * Zoom with the buttons or Ctrl + scroll, drag to move once zoomed. Place names show when zoomed in, or for lit and selected places.
   */
  let { spec, selected = null, lit = new Set<string>(), active, onpick }: {
    spec: SchematicSpec; selected?: string | null; lit?: Set<string>; active: Set<string>; onpick: (id: string) => void;
  } = $props();

  type Box = [number, number, number, number];
  let vb = $state<Box | null>(null);
  let svgEl = $state<SVGSVGElement>();
  const base = $derived<Box>([0, 0, spec.w, spec.h]);
  const shown = $derived(vb ?? base);
  const zoomedIn = $derived(!!vb && vb[2] < spec.w * 0.75);
  const MAXZOOM = 5;
  function zoomBy(f: number, fx = 0.5, fy = 0.5) {
    const b = vb ?? base;
    const w = Math.min(spec.w, Math.max(spec.w / MAXZOOM, b[2] / f)), h = w * (spec.h / spec.w);
    const x = Math.min(spec.w - w, Math.max(0, b[0] + (b[2] - w) * fx)), y = Math.min(spec.h - h, Math.max(0, b[1] + (b[3] - h) * fy));
    vb = w >= spec.w - 0.01 ? null : [x, y, w, h];
  }
  /** zoom onto one place (used when a place is picked from the list or the search while zoomed in) */
  function centre(p: SchemPlace) {
    if (!vb) return;
    const [cx, cy] = p.at ?? lineMid(p.line!);
    vb = [Math.min(spec.w - vb[2], Math.max(0, cx - vb[2] / 2)), Math.min(spec.h - vb[3], Math.max(0, cy - vb[3] / 2)), vb[2], vb[3]];
  }
  $effect(() => { const p = spec.places.find((x) => x.id === selected); if (p) centre(p); });

  let drag: { x: number; y: number; vb: Box; moved: boolean } | null = null;
  function down(e: PointerEvent) { if (vb && e.button === 0) drag = { x: e.clientX, y: e.clientY, vb: [...vb], moved: false }; }
  function move(e: PointerEvent) {
    if (!drag || !svgEl) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    const r = svgEl.getBoundingClientRect(), b = drag.vb;
    vb = [Math.min(spec.w - b[2], Math.max(0, b[0] - (dx / r.width) * b[2])), Math.min(spec.h - b[3], Math.max(0, b[1] - (dy / r.height) * b[3])), b[2], b[3]];
  }
  function up() { if (drag?.moved) setTimeout(() => (drag = null)); else drag = null; }
  const swallow = (e: Event) => { if (drag?.moved) { e.stopPropagation(); e.preventDefault(); } };
  function onwheel(e: WheelEvent) {
    if (!svgEl || (!vb && !e.ctrlKey && !e.metaKey)) return;
    e.preventDefault();
    const r = svgEl.getBoundingClientRect();
    zoomBy(e.deltaY < 0 ? 1.25 : 0.8, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }
  $effect(() => { const el = svgEl; if (!el) return; el.addEventListener('wheel', onwheel, { passive: false }); return () => el.removeEventListener('wheel', onwheel); });

  const lines = $derived(spec.places.filter((p) => p.line));
  const dots = $derived(spec.places.filter((p) => p.at));
  const can = (p: SchemPlace) => active.has(p.id);
  const pick = (p: SchemPlace) => { if (can(p)) onpick(p.id); };
  const keys = (e: KeyboardEvent, p: SchemPlace) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(p); } };
  const OFF: Record<string, [number, number, 'start' | 'middle' | 'end']> = { n: [0, -3.4, 'middle'], s: [0, 5.2, 'middle'], e: [3.6, 1, 'start'], w: [-3.6, 1, 'end'] };
  const tip = (p: SchemPlace) => (can(p) ? p.name : `${p.name} (no wild Pokémon)`);
</script>

<div class="bar">
  <button class="chip" type="button" onclick={() => zoomBy(1.6)} aria-label="Zoom in">+</button>
  <button class="chip" type="button" onclick={() => zoomBy(1 / 1.6)} aria-label="Zoom out" disabled={!vb}>−</button>
  <button class="chip" type="button" onclick={() => (vb = null)} disabled={!vb}>Whole map</button>
  <span class="mut hint">Zoom in to see every place name{vb ? '; drag to move' : ''}.</span>
</div>
<div class="wrap">
  <svg bind:this={svgEl} viewBox={shown.join(' ')} role="group" aria-label={spec.name} class:grab={!!vb} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onclickcapture={swallow}>
    <rect x="0" y="0" width={spec.w} height={spec.h} class="bg" />
    {#each spec.decor?.circles ?? [] as c, i (i)}<circle cx={c.c[0]} cy={c.c[1]} r={c.r} class="dc {c.cls ?? 'ring'}" />{/each}
    {#each spec.decor?.labels ?? [] as l, i (i)}<text x={l.at[0]} y={l.at[1]} class="dl" text-anchor="middle" pointer-events="none">{l.text}</text>{/each}
    {#each lines as p (p.id)}
      {@const [mx, my] = lineMid(p.line!)}
      <g class="rt {p.kind}" class:on={can(p)} class:sel={selected === p.id} class:hl={lit.has(p.id)}>
        <polyline points={points(p.line!)} class="ln" />
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <polyline points={points(p.line!)} class="hit" role="button" tabindex={can(p) ? 0 : -1} aria-label={tip(p)} aria-disabled={!can(p)} onclick={() => pick(p)} onkeydown={(e) => keys(e, p)}><title>{tip(p)}</title></polyline>
        <text x={mx} y={my + 0.9} class="rn" pointer-events="none">{routeShort(p)}</text>
      </g>
    {/each}
    {#each dots as p (p.id)}
      {@const [x, y] = p.at!}
      {@const [dx, dy, anchor] = OFF[p.lab ?? 's']}
      <g class="pt {p.kind}" class:on={can(p)} class:sel={selected === p.id} class:hl={lit.has(p.id)}>
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        {#if p.kind === 'town'}
          <rect x={x - 2.2} y={y - 2.2} width="4.4" height="4.4" rx="0.9" class="smk" role="button" tabindex={can(p) ? 0 : -1} aria-label={tip(p)} aria-disabled={!can(p)} onclick={() => pick(p)} onkeydown={(e) => keys(e, p)}><title>{tip(p)}</title></rect>
        {:else if p.badge}
          <circle cx={x} cy={y} r="4" class="smk" role="button" tabindex={can(p) ? 0 : -1} aria-label={tip(p)} aria-disabled={!can(p)} onclick={() => pick(p)} onkeydown={(e) => keys(e, p)}><title>{tip(p)}</title></circle>
          <text x={x} y={y + 1.3} class="bd" text-anchor="middle" pointer-events="none">{p.badge}</text>
        {:else}
          <circle cx={x} cy={y} r="1.7" class="smk" role="button" tabindex={can(p) ? 0 : -1} aria-label={tip(p)} aria-disabled={!can(p)} onclick={() => pick(p)} onkeydown={(e) => keys(e, p)}><title>{tip(p)}</title></circle>
        {/if}
        {#if (p.kind === 'town' && !p.badge) || zoomedIn || selected === p.id || lit.has(p.id)}
          <text x={x + dx} y={y + dy} text-anchor={anchor} class="lb" pointer-events="none">{p.name}</text>
        {/if}
      </g>
    {/each}
  </svg>
</div>

<style>
  .bar { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; margin-bottom: 6px; }
  .bar .chip { min-width: 36px; }
  .hint { font-size: 12px; }
  .wrap { border: 1px solid var(--line); border-radius: 10px; overflow: hidden; background: #0c1222; }
  svg { display: block; width: 100%; height: auto; touch-action: manipulation; user-select: none; -webkit-user-select: none; }
  svg.grab { cursor: grab; touch-action: none; }
  .bg { fill: #10182c; }
  .ln { fill: none; stroke: #33405f; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
  .sea .ln { stroke: #2b5b8f; stroke-dasharray: 1.6 1.2; }
  .rt.on .ln { stroke: #6f82b8; }
  .sea.on .ln { stroke: #4f8fd6; }
  .hit { fill: none; stroke: transparent; stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
  .rt.on .hit { cursor: pointer; }
  .rt.hl .ln { stroke: var(--gold); stroke-width: 2; stroke-dasharray: none; }
  .rt.sel .ln { stroke: var(--acc); stroke-width: 2.4; stroke-dasharray: none; }
  .rn { font-size: 2.6px; font-weight: 700; fill: #cfd8f2; text-anchor: middle; paint-order: stroke; stroke: #10182c; stroke-width: 0.8px; }
  .rt:not(.on) .rn { fill: #5d6a8c; }
  .smk { fill: #2a3556; stroke: #5d6a8c; stroke-width: 0.5; }
  .pt.on .smk { fill: #7c9cff33; stroke: #9db3ff; cursor: pointer; }
  .pt.hl .smk { fill: var(--gold); stroke: #fff3c4; }
  .pt.sel .smk { fill: var(--acc); stroke: #fff; stroke-width: 0.7; }
  .lb { font-size: 2.6px; fill: #aab6d6; paint-order: stroke; stroke: #10182c; stroke-width: 0.8px; }
  .town .lb { font-size: 3.1px; font-weight: 700; fill: #e8ecf6; }
  .pt.hl .lb { fill: var(--gold); }
  .pt.sel .lb { fill: #fff; }
  .dc { fill: none; stroke: #26314f; stroke-width: 0.8; }
  .dc.wall { fill: #141d33; stroke: #3a4870; stroke-width: 1.2; }
  .dc.water { fill: #13284a; stroke: #2b5b8f; stroke-width: 0.6; }
  .dl { font-size: 2.6px; fill: #6f7da3; font-weight: 700; letter-spacing: 0.05em; }
  .bd { font-size: 3.8px; font-weight: 800; fill: #e8ecf6; }
  .pt.hl .bd, .pt.sel .bd { fill: #0b1020; }
  [role='button']:focus-visible { outline: none; stroke: #fff; stroke-width: 0.8; }
</style>
