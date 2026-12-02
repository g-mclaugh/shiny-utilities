<script lang="ts">
  /** A row of area / hideaway chips; `lit` marks the ones the current search matches. */
  let { items, selected, lit = new Set<string>(), onselect }: { items: { id: string; name: string }[]; selected: string | null; lit?: Set<string>; onselect: (id: string) => void } = $props();
</script>

<div class="tabs">
  {#each items as it (it.id)}<button class="chip" class:on={it.id === selected} class:lit={lit.has(it.id)} onclick={() => onselect(it.id)}>{it.name}</button>{/each}
</div>
