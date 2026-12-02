<script lang="ts">
  import type { Snippet } from 'svelte';
  import Sprite from '#lib/components/Sprite.svelte';
  import { label, type Game, type SMon } from '#lib/swsh/logic';
  import { spawnsOf, levelText, rateText, weatherLabel, type WildData } from '#lib/swsh/wild';

  /** A Pokémon name/sprite that opens a card on hover or focus, and stays open when clicked: dex number, normal and shiny side by side, and where it spawns. */
  let { data, monKey, game, weather, onloc, children }: {
    data: WildData; monKey: string; game: Game; weather: number | null; onloc?: (id: string) => void; children: Snippet;
  } = $props();

  const mon = $derived<SMon>(data.mons[monKey]);
  const MAX = 6;
  let hover = $state(false);
  let pinned = $state(false);
  let x = $state(8);
  let y = $state(8);
  let up = $state(false);
  let btn = $state<HTMLButtonElement>();
  let card = $state<HTMLDivElement>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const open = $derived(hover || pinned);
  const hits = $derived(open ? spawnsOf(data, monKey, game, weather) : []);
  const filtered = $derived(game !== 'both' || weather !== null);
  const uid = `peek-${Math.random().toString(36).slice(2, 8)}`;

  function place() {
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const w = Math.min(300, window.innerWidth - 16);
    x = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
    up = r.bottom + 340 > window.innerHeight && r.top > 340;
    y = up ? window.innerHeight - r.top + 6 : r.bottom + 6;
  }
  const show = () => { clearTimeout(timer); place(); hover = true; };
  const hide = () => { clearTimeout(timer); timer = setTimeout(() => (hover = false), 150); };
  const toggle = () => { place(); pinned = !pinned; if (!pinned) hover = false; };
  const close = () => { pinned = false; hover = false; };
  function outside(e: MouseEvent) {
    const t = e.target as Node;
    if (pinned && !btn?.contains(t) && !card?.contains(t)) close();
  }
  function pick(id: string) { close(); onloc?.(id); }
</script>

<svelte:window onclick={outside} onkeydown={(e) => e.key === 'Escape' && close()} onscroll={() => open && place()} onresize={() => open && place()} />

<button bind:this={btn} class="peek" type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls={uid}
  onmouseenter={show} onmouseleave={hide} onfocus={show} onblur={hide} onclick={toggle}>{@render children()}</button>

{#if open}
  <div bind:this={card} id={uid} class="card2" class:pin={pinned} role="dialog" tabindex="-1" aria-label="{label(mon)} details"
    style="left:{x}px;{up ? `bottom:${y}px` : `top:${y}px`}" onmouseenter={show} onmouseleave={hide}>
    <div class="hd"><span class="dex">#{String(mon.d).padStart(3, '0')}</span> <b>{label(mon)}</b>
      <button class="x" type="button" aria-label="Close" onclick={close}>×</button></div>
    <div class="pair">
      <figure><Sprite file={mon.file} size={96} shiny={false} /><figcaption>Normal</figcaption></figure>
      <figure><Sprite file={mon.file} size={96} shiny={true} /><figcaption class="sh">Shiny</figcaption></figure>
    </div>
    <div class="loc">
      {#if !hits.length}<div class="mut">No wild spawns{filtered ? ' with the current game and weather' : ''}.</div>
      {:else}
        <div class="lh">Where it spawns{filtered ? ' (current game and weather)' : ''}</div>
        <ul>
          {#each hits.slice(0, MAX) as h, i (i)}
            <li>
              {#if onloc}<button type="button" class="lnk" onclick={() => pick(h.loc.id)}>{h.loc.name}</button>{:else}{h.loc.name}{/if}{#if h.area && h.area !== 'Main Area'}{' '}<span class="mut">({h.area})</span>{/if}
              <span class="mut">· {h.method} · {rateText(h.rate)} · Lv {levelText(h.lo, h.hi)} · {weatherLabel(data, h.loc, h.weathers)}</span>
            </li>
          {/each}
        </ul>
        {#if hits.length > MAX}<div class="mut">and {hits.length - MAX} more. Search the name to see them all.</div>{/if}
      {/if}
    </div>
  </div>
{/if}

<style>
  .peek { background: none; border: 0; padding: 0; margin: 0; font: inherit; color: inherit; cursor: pointer; text-align: left; display: inline-flex; align-items: center; gap: 6px; border-radius: 6px; }
  .peek:hover { color: var(--acc); }
  .peek:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }
  .card2 { position: fixed; z-index: 50; width: min(300px, calc(100vw - 16px)); box-sizing: border-box; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; box-shadow: 0 8px 28px rgba(0, 0, 0, 0.5); font-size: 12px; line-height: 1.35; color: var(--txt); text-align: left; }
  .card2.pin { border-color: var(--acc); }
  .hd { display: flex; align-items: center; gap: 6px; font-size: 14px; }
  .dex { color: var(--mut); font-variant-numeric: tabular-nums; }
  .x { margin-left: auto; background: none; border: 0; color: var(--mut); font-size: 18px; line-height: 1; cursor: pointer; padding: 0 2px; }
  .pair { display: flex; justify-content: center; gap: 16px; margin: 6px 0; }
  figure { margin: 0; text-align: center; background: var(--panel2); border-radius: 10px; padding: 6px 10px 4px; }
  figcaption { font-size: 11px; color: var(--mut); margin-top: 2px; }
  figcaption.sh { color: #ffd54a; font-weight: 700; }
  .lh { font-weight: 700; margin-bottom: 4px; }
  ul { margin: 0; padding-left: 16px; display: grid; gap: 4px; }
  .mut { color: var(--mut); }
  .lnk { background: none; border: 0; padding: 0; color: var(--acc); cursor: pointer; font: inherit; text-decoration: underline; }
</style>
