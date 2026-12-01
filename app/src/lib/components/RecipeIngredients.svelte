<script lang="ts">
  import Icon from './Icon.svelte';
  import type { SandwichRec } from '#lib/outbreak/types';
  let { r }: { r: SandwichRec | null | undefined } = $props();
  const fills = $derived.by(() => { const f: Record<string, number> = {}; r?.fills.forEach((n) => (f[n] = (f[n] ?? 0) + 1)); return Object.entries(f); });
</script>

{#if !r}
  <div class="note">No recipe found.</div>
{:else}
  {#each fills as [n, c]}<span class="ing"><Icon name={n.replace(' (1 piece)', '')} />{n}{c > 1 ? ` ×${c}` : ''}</span>{/each}
  {#each r.conds as n}<span class="ing" class:herba={/Herba/.test(n)}><Icon name={n} />{n}</span>{/each}
  <div class="note">Result: {r.effects.join(' · ')}</div>
{/if}
