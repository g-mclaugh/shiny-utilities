<script lang="ts">
  import type { Snippet } from 'svelte';
  import Sprite from '#lib/components/Sprite.svelte';
  import { loadJSON } from '#lib/data';
  import { loadForms, type FormsData } from '#lib/swsh/forms';
  import type { PeekMon, PeekPlace } from '#lib/peek';

  /**
   * A Pokémon name/sprite that opens a card on hover or focus and stays open when clicked: dex number, normal and shiny side by side
   * (with gender and other form differences), and, when the page gives them, the places it can be found.
   * `src` replaces the default local sprite folder for the main sprite (pages that know species by dex number only).
   */
  let { mon, places, note, onplace, src, children }: {
    mon: PeekMon; places?: PeekPlace[] | (() => PeekPlace[]); note?: string; onplace?: (id: string) => void;
    src?: (file: string, shiny: boolean) => string; children: Snippet;
  } = $props();

  const MAX = 5;
  let hover = $state(false);
  let pinned = $state(false);
  let x = $state(8);
  let y = $state(8);
  let up = $state(false);
  let btn = $state<HTMLButtonElement>();
  let card = $state<HTMLDivElement>();
  let forms = $state<FormsData>({});
  let timer: ReturnType<typeof setTimeout> | undefined;
  const open = $derived(hover || pinned);
  const list = $derived(open && places ? (typeof places === 'function' ? places() : places) : []);
  const extra = $derived(mon.fl || mon.noForms ? null : (forms[String(mon.d)] ?? null));
  const uid = `peek-${Math.random().toString(36).slice(2, 8)}`;
  $effect(() => { if (open) loadForms(loadJSON).then((f) => (forms = f)); });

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
  function pick(id: string) { close(); onplace?.(id); }
  const nm = $derived(mon.fl ? `${mon.fl} ${mon.n}` : mon.n);
</script>

<svelte:window onclickcapture={outside} onkeydown={(e) => e.key === 'Escape' && close()} onscroll={() => open && place()} onresize={() => open && place()} />

<button bind:this={btn} class="peek" type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls={uid}
  onmouseenter={show} onmouseleave={hide} onfocus={show} onblur={hide} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && e.stopPropagation()} onclick={(e) => { e.stopPropagation(); toggle(); }}>{@render children()}</button>

{#snippet pic(file: string, shiny: boolean, size: number, remote: boolean)}
  {#if remote && src}<img src={src(file, shiny)} alt="" width={size} height={size} />{:else}<Sprite {file} {size} {shiny} />{/if}
{/snippet}

{#if open}
  <div bind:this={card} id={uid} class="card2" class:pin={pinned} role="dialog" tabindex="-1" aria-label="{nm} details"
    style="left:{x}px;{up ? `bottom:${y}px` : `top:${y}px`}" onmouseenter={show} onmouseleave={hide}>
    <div class="hd"><span class="dex">#{String(mon.d).padStart(3, '0')}</span> <b>{nm}</b>
      <button class="x" type="button" aria-label="Close" onclick={close}>×</button></div>
    {#if extra}
      <div class="forms">
        <div class="fh"><span></span><span>Normal</span><span class="sh">Shiny</span></div>
        {#each [{ label: extra.base ?? 'Default', file: mon.file, remote: true }, ...extra.forms.map((f) => ({ ...f, remote: false }))] as f (f.file)}
          <div class="fr"><span class="fl">{f.label}</span>
            <span class="fs">{@render pic(f.file, false, 72, f.remote)}</span>
            <span class="fs">{@render pic(f.file, true, 72, f.remote)}</span></div>
        {/each}
      </div>
    {:else}
      <div class="pair">
        <figure>{@render pic(mon.file, false, 96, true)}<figcaption>Normal</figcaption></figure>
        <figure>{@render pic(mon.file, true, 96, true)}<figcaption class="sh">Shiny</figcaption></figure>
      </div>
    {/if}
    {#if places}
      <div class="loc">
        {#if !list.length}<div class="mut">{note ?? 'Not found in the current list.'}</div>
        {:else}
          <div class="lh">Found in {list.length} place{list.length === 1 ? '' : 's'}{#if note} <span class="mut">({note})</span>{/if}</div>
          <ul>
            {#each list.slice(0, MAX) as p (p.id + p.sub)}
              <li>
                <span class="ic">{p.icon}</span>
                <span class="mid">
                  {#if onplace}<button type="button" class="lnk" onclick={() => pick(p.id)}>{p.name}</button>{:else}<b>{p.name}</b>{/if}
                  <span class="sub">{p.sub ?? ''}{#if p.tag}{' '}<span class="vtag {p.tag.cls}">{p.tag.text}</span>{/if}</span>
                </span>
                <span class="rt">{#if typeof p.rate === 'number'}<b>{Math.round(p.rate * 100) / 100}%</b><span class="bar"><i style="width:{Math.min(100, p.rate)}%"></i></span>{:else if p.side}<span class="mut">{p.side}</span>{/if}</span>
              </li>
            {/each}
          </ul>
          {#if list.length > MAX}<div class="mut more">and {list.length - MAX} more place{list.length - MAX === 1 ? '' : 's'}. Search the name to see them all.</div>{/if}
        {/if}
      </div>
    {/if}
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
