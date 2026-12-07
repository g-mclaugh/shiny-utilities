<script lang="ts">
  import { groupAreas } from './areaOrder';
  /** A row of area / hideaway chips; `lit` marks the ones the current search matches, `counts` adds a small number to each.
   *  Routes get their own section in number order (1, 2, 3 … 10); other places follow alphabetically. */
  let { items, selected, lit = new Set<string>(), counts, onselect }: { items: { id: string; name: string }[]; selected: string | null; lit?: Set<string>; counts?: Record<string, number>; onselect: (id: string) => void } = $props();
  const groups = $derived(groupAreas(items));
</script>

{#each groups as g, i (g.label ?? i)}
  {#if g.label}<div class="areahd">{g.label}</div>{/if}
  <div class="tabs">
    {#each g.items as it (it.id)}<button class="chip" class:on={it.id === selected} class:lit={lit.has(it.id)} onclick={() => onselect(it.id)}>{it.name}{#if counts && it.id in counts}<b>{counts[it.id]}</b>{/if}</button>{/each}
  </div>
{/each}

<style>
  .areahd{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--mut, #8a97b8);margin:8px 0 4px}
  .areahd:first-child{margin-top:0}
</style>
