<script lang="ts">
  import { asset } from '#lib/config';
  import type { Entry } from './model';
  /** A Pokémon's picture from the sprite sheet (one big image, shown by position). */
  let { e, size, kind = 'shiny', cols, rows, ghost = false }: { e: Entry; size?: number; kind?: 'shiny' | 'reg'; cols: number; rows: number; ghost?: boolean } = $props();
  const url = $derived(asset(kind === 'reg' ? 'dex-sprites/sprites-regular.webp' : 'dex-sprites/sprites-shiny.webp'));
</script>

{#if e.sp}
  <i class="spr" class:ghost style="{size ? `--s:${size}px;` : ''}background-image:url({url});background-size:calc(var(--s) * {cols}) calc(var(--s) * {rows});background-position:calc(var(--s) * {-e.sp.x}) calc(var(--s) * {-e.sp.y})"></i>
{:else}
  <i class="spr none" style={size ? `--s:${size}px` : ''}><b>{e.dexN}</b></i>
{/if}

<style>
  .spr { display: block; width: var(--s, 60px); height: var(--s, 60px); background-repeat: no-repeat; pointer-events: none; }
  .spr.ghost { filter: brightness(0) invert(1) opacity(0.14); }
  .none { display: grid; place-items: center; color: var(--mut); font-size: 13px; }
  .none b { font-weight: 600; }
</style>
