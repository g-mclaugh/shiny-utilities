<script lang="ts">
  /** A row of area / hideaway chips; `lit` marks the ones the current search matches, `counts` adds a small number to each. */
  let { items, selected, lit = new Set<string>(), counts, onselect }: { items: { id: string; name: string }[]; selected: string | null; lit?: Set<string>; counts?: Record<string, number>; onselect: (id: string) => void } = $props();
</script>

<div class="tabs">
  {#each items as it (it.id)}<button class="chip" class:on={it.id === selected} class:lit={lit.has(it.id)} onclick={() => onselect(it.id)}>{it.name}{#if counts && it.id in counts}<b>{counts[it.id]}</b>{/if}</button>{/each}
</div>
