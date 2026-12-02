<script lang="ts">
  import { artStyle, artChain } from '#lib/art';
  let { file, size = 36, shiny = true }: { file: string | null; size?: number; shiny?: boolean } = $props();
  const chain = $derived(file ? artChain($artStyle, file, shiny) : []);
  // each failed load moves to the next source (classic sprite -> shipped model -> older folder -> PokeAPI model)
  let step = $state(0);
  $effect(() => { chain; step = 0; });
  const url = $derived(chain[Math.min(step, chain.length - 1)] ?? '');
</script>

{#if file}<img src={url} alt="" width={size} height={size} loading="lazy" onerror={() => { if (step < chain.length - 1) step++; }} />{:else}<span style="display:inline-block;width:{size}px"></span>{/if}
