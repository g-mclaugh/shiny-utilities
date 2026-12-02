<script lang="ts">
  import type { Snippet } from 'svelte';
  import Sprite from '#lib/components/Sprite.svelte';
  import { label, type Game, type SMon } from '#lib/swsh/logic';
  import { spawnsOf, levelText, weatherName, type WildData, type Hit } from '#lib/swsh/wild';
  import type { FormsData } from '#lib/swsh/forms';
  import { methodIcon, weatherIcon } from '#lib/swsh/forms';

  /** A Pokémon name/sprite that opens a card on hover or focus, and stays open when clicked: dex number, normal and shiny side by side, and where it spawns. */
  let { data, forms = {}, monKey, game, weather, onloc, children }: {
    data: WildData; forms?: FormsData; monKey: string; game: Game; weather: number | null; onloc?: (id: string) => void; children: Snippet;
  } = $props();

  const mon = $derived<SMon>(data.mons[monKey]);
  const MAX = 5;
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
  /** Other forms worth showing (gender and similar); regional forms have their own entry and show none. */
  const extra = $derived(mon.fl ? null : (forms[String(mon.d)] ?? null));
  interface Place { hit: Hit; more: number }
  /** One row per location: its best spawn, plus how many other spawns it has there. */
  const places = $derived.by<Place[]>(() => {
    const out: Place[] = [];
    for (const h of hits) {
      const p = out.find((x) => x.hit.loc.id === h.loc.id);
      if (p) p.more++; else out.push({ hit: h, more: 0 });
    }
    return out;
  });
  const wx = (h: Hit) => (h.weathers.includes(0) || h.weathers.length > 4 ? null : h.weathers);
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
    {#if extra}
      <div class="forms">
        <div class="fh"><span></span><span>Normal</span><span class="sh">Shiny</span></div>
        {#each [{ label: extra.base ?? 'Default', file: mon.file }, ...extra.forms] as f (f.file)}
          <div class="fr"><span class="fl">{f.label}</span>
            <span class="fs"><Sprite file={f.file} size={72} shiny={false} /></span>
            <span class="fs"><Sprite file={f.file} size={72} shiny={true} /></span></div>
        {/each}
      </div>
    {:else}
      <div class="pair">
        <figure><Sprite file={mon.file} size={96} shiny={false} /><figcaption>Normal</figcaption></figure>
        <figure><Sprite file={mon.file} size={96} shiny={true} /><figcaption class="sh">Shiny</figcaption></figure>
      </div>
    {/if}
    <div class="loc">
      {#if !places.length}<div class="mut">No wild spawns{filtered ? ' with the current game and weather' : ''}.</div>
      {:else}
        <div class="lh">Found in {places.length} place{places.length === 1 ? '' : 's'}{#if filtered} <span class="mut">(current game and weather)</span>{/if}</div>
        <ul>
          {#each places.slice(0, MAX) as p (p.hit.loc.id)}
            {@const h = p.hit}
            <li>
              <span class="ic" title={h.method}>{methodIcon(h.method)}</span>
              <span class="mid">
                {#if onloc}<button type="button" class="lnk" onclick={() => pick(h.loc.id)}>{h.loc.name}</button>{:else}<b>{h.loc.name}</b>{/if}
                <span class="sub">Lv {levelText(h.lo, h.hi)}{#if wx(h)}{' · '}{#each wx(h)! as w (w)}<span title={weatherName(data, w)}>{weatherIcon(w)}</span>{/each}{/if}{#if p.more}{' · '}+{p.more} more here{/if}</span>
              </span>
              <span class="rt">{#if h.rate === null}<span class="mut">wanders</span>{:else}<b>{Math.round(h.rate * 100) / 100}%</b><span class="bar"><i style="width:{Math.min(100, h.rate)}%"></i></span>{/if}</span>
            </li>
          {/each}
        </ul>
        {#if places.length > MAX}<div class="mut more">and {places.length - MAX} more place{places.length - MAX === 1 ? '' : 's'}. Search the name to see them all.</div>{/if}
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
  .forms { margin: 6px 0; background: var(--panel2); border-radius: 10px; padding: 6px 8px; display: grid; gap: 2px; }
  .fh, .fr { display: grid; grid-template-columns: 64px 1fr 1fr; align-items: center; text-align: center; }
  .fh { font-size: 11px; color: var(--mut); }
  .fh .sh { color: #ffd54a; font-weight: 700; }
  .fr + .fr { border-top: 1px solid var(--line); }
  .fl { text-align: left; font-size: 11px; color: var(--mut); font-weight: 600; }
  .fs { display: flex; justify-content: center; }
  .lh { font-weight: 700; margin: 8px 0 6px; }
  ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; }
  li { display: grid; grid-template-columns: 26px 1fr 64px; gap: 8px; align-items: center; }
  .ic { width: 26px; height: 26px; border-radius: 8px; background: var(--panel2); display: grid; place-items: center; font-size: 14px; }
  .mid { display: grid; min-width: 0; }
  .sub { color: var(--mut); font-size: 11px; }
  .rt { display: grid; justify-items: end; gap: 3px; font-size: 12px; }
  .bar { width: 100%; height: 5px; border-radius: 3px; background: var(--panel2); overflow: hidden; }
  .bar i { display: block; height: 100%; background: linear-gradient(90deg, #5aa2ff, #7cf0c9); border-radius: 3px; }
  .more { margin-top: 6px; }
  .mut { color: var(--mut); }
  .lnk { background: none; border: 0; padding: 0; color: var(--acc); cursor: pointer; font: inherit; text-decoration: underline; text-align: left; justify-self: start; }
</style>
