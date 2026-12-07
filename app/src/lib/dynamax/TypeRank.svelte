<script lang="ts">
  import TypeChip from '#lib/components/TypeChip.svelte';
  import { TYPE_LIST } from '#lib/types';
  import type { Run } from './run.svelte';
  let { run }: { run: Run } = $props();
  const rank = $derived(run.advisor ? run.advisor.rankTypes(run.members, run.ctx, TYPE_LIST, run.hearts) : []);
  const top = $derived(rank[0]?.score ?? 0);
</script>

{#if rank.length}
  <div class="tr">
    <div class="dm-note" style="margin-bottom:4px"><b>Easiest types for your team</b> (left is best). Pick the highest one you see on the map.</div>
    <div class="row">
      {#each rank as r, i (r.type)}
        <span class="c" class:good={top - r.score < 4} class:bad={r.score < top - 15} title={`${Math.round(r.score)}`}><TypeChip t={r.type} icon />{#if i < 6}<small>{Math.round(r.score)}</small>{/if}</span>
      {/each}
    </div>
  </div>
{/if}

<style>
  .tr { margin: 6px 0 4px; }
  .row { display: flex; flex-wrap: wrap; gap: 4px; }
  .c { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border-radius: 8px; opacity: 0.8; }
  .c.good { outline: 2px solid #34d399; opacity: 1; }
  .c.bad { opacity: 0.4; }
  small { font-size: 10px; color: var(--mut); }
</style>
