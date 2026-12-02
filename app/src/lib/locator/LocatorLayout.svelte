<script lang="ts">
  import type { Snippet } from 'svelte';
  /**
   * One page structure for every game on the Locator, so each feels the same: a heading and note, optional options (version, weather…),
   * a search, then the map beside a picker and the detail for what is picked, then any extra sections and the credits.
   */
  let { title, tag = '', blurb = '', loading = false, failed = false, options, search, map, picker, detail, more, credits, wide = false }: {
    title: string; wide?: boolean; tag?: string; blurb?: string; loading?: boolean; failed?: boolean;
    options?: Snippet; search?: Snippet; map?: Snippet; picker?: Snippet; detail?: Snippet; more?: Snippet; credits?: Snippet;
  } = $props();
</script>

<div class="view">
  <h2 class="mh">{title}{#if tag} <span class="tag">{tag}</span>{/if}</h2>
  {#if blurb}<div class="note">{blurb}</div>{/if}

  {#if failed}<div class="note gap">Could not load the data for this game. Reload the page to try again.</div>
  {:else if loading}<div class="note gap">Loading…</div>
  {:else}
    <div class="stack">
      {#if options}<div class="opts">{@render options()}</div>{/if}
      {#if search}<section class="card">{@render search()}</section>{/if}
      {#if map || picker || detail}
        <div class="grid" class:one={!map} class:wide>
          {#if map}<section class="card mapc" class:stick={wide}>{@render map()}</section>{/if}
          <div class="side">
            {#if picker}<section class="card">{@render picker()}</section>{/if}
            {#if detail}<section class="card">{@render detail()}</section>{/if}
          </div>
        </div>
      {/if}
      {@render more?.()}
      {#if credits}<section class="card"><h3>Credits</h3><div class="mut">{@render credits()}</div></section>{/if}
    </div>
  {/if}
</div>

<style>
  .gap { margin-top: 12px; }
  .stack { display: grid; gap: 14px; margin-top: 12px; }
  .opts { display: grid; gap: 8px; }
  .grid { display: grid; grid-template-columns: minmax(260px, 440px) 1fr; gap: 14px; align-items: start; }
  .grid.wide { grid-template-columns: minmax(340px, 1.05fr) minmax(380px, 1fr); }
  .stick { position: sticky; top: calc(var(--topbar-h, 52px) + 12px); }
  .grid.one { grid-template-columns: 1fr; }
  .side { display: grid; gap: 14px; min-width: 0; }
  @media (max-width: 760px) { .grid, .grid.wide { grid-template-columns: 1fr; } .stick { position: static; } }
  :global(.view .stack > .card h3), :global(.view .side .card h3) { margin: 0 0 8px; font-size: 15px; }
  :global(.view .stack .card h4) { margin: 12px 0 6px; font-size: 13px; }
  :global(.view .hit) { display: flex; gap: 10px; align-items: flex-start; margin: 8px 0 12px; }
  :global(.view .hit ul) { margin: 4px 0 0; padding-left: 16px; font-size: 12px; display: grid; gap: 3px; }
  :global(.view .mons) { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 4px 8px; }
</style>
