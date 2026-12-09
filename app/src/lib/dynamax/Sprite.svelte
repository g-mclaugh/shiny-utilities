<script lang="ts">
  import Fallback from '#lib/components/Sprite.svelte';
  import { asset } from '#lib/config';
  import { atlasPos, ATLAS } from './atlas';
  /** A Pokémon's picture from the collection page's sprite sheet (loaded once, so it is instant and works offline); falls back to the model files. */
  let { file, size = 36, shiny = true }: { file: string | null; size?: number; shiny?: boolean } = $props();
  const pos = $derived(atlasPos(file));
  const url = $derived(asset(shiny ? 'dex-sprites/sprites-shiny.webp' : 'dex-sprites/sprites-regular.webp'));
</script>

{#if pos}
  <i class="spr" style="width:{size}px;height:{size}px;background-image:url({url});background-size:{size * ATLAS.cols}px {size * ATLAS.rows}px;background-position:{-pos.x * size}px {-pos.y * size}px"></i>
{:else}
  <Fallback {file} {size} {shiny} />
{/if}

<style>
  .spr { display: inline-block; vertical-align: middle; background-repeat: no-repeat; pointer-events: none; flex: none; }
</style>
