<script lang="ts">
  import QuickFoe from './QuickFoe.svelte';
  import MonPicker from './MonPicker.svelte';
  import type { Run } from './run.svelte';
  /**
   * One-tap fix for a foe the screen (or you) got wrong. Shows the species of the path's type first (the type is usually right even
   * when the name was misread), and keeps the fix for the rest of the fight so the screen cannot undo it.
   */
  let { run, onclose }: { run: Run; onclose: () => void } = $props();
  const adv = $derived(run.advisor!);
  const foe = $derived(adv.mon(run.foe));
  const final = $derived(run.battle >= 4);
  // the type of the path taken into this fight, else the type of the foe now shown
  const type = $derived(final ? null : run.route[run.battle - 1]?.options[run.route[run.battle - 1]?.chosen ?? -1]?.type ?? run.next.type ?? foe?.types[0] ?? null);
  function pick(id: string) { run.correctFoe(id); onclose(); }
</script>

<div class="fx" role="group" aria-label="Fix the opponent">
  <div class="dm-row" style="justify-content:space-between"><b>Who is it really?</b><button type="button" class="dm-btn sm" onclick={onclose}>Cancel</button></div>
  {#if final}
    <MonPicker advisor={adv} value={null} pool="bosses" onpick={(id) => { if (id) { run.target = id; pick(id); } }} placeholder="Boss…" />
  {:else}
    <QuickFoe advisor={adv} {type} onpick={pick} />
  {/if}
  <p class="dm-note" style="margin:6px 0 0">The screen will not change it back this fight.</p>
</div>

<style>
  .fx { margin-top: 8px; padding: 8px 10px; border: 2px solid #f59e0b; border-radius: 12px; background: #1b1a10; }
</style>
