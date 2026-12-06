<script lang="ts">
  import { HP_STATES, type HpState } from './types';
  let { value, onchange }: { value: HpState; onchange: (h: HpState) => void } = $props();
  const L: Record<HpState, [string, string]> = { full: ['Full', '#34d399'], green: ['Green', '#86efac'], yellow: ['Yellow', '#facc15'], red: ['Red', '#f87171'], fainted: ['Fainted', '#64748b'] };
</script>

<div class="dm-hp" role="group" aria-label="HP bar">
  {#each HP_STATES as s}
    <button type="button" class:on={value === s} aria-pressed={value === s} onclick={() => onchange(s)}><i style="background:{L[s][1]}"></i>{L[s][0]}</button>
  {/each}
</div>
