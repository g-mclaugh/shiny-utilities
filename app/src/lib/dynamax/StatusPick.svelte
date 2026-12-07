<script lang="ts">
  import { STATUSES, type Status } from './types';
  let { value, onchange, label = 'Status' }: { value: Status | null | undefined; onchange: (s: Status | null) => void; label?: string } = $props();
  let open = $state(false);
  const cur = $derived(STATUSES.find(([s]) => s === value));
</script>

<span class="sp">
  <button type="button" class="pill" style={cur ? `background:${cur[2]};color:#0b1020;border-color:transparent` : ''} aria-label={`${label}: ${cur ? cur[1] : 'none'}. Tap to change`} aria-expanded={open} onclick={() => (open = !open)}>{cur ? cur[1] : 'status'}</button>
  {#if open}
    <span class="opts" role="group" aria-label={label}>
      {#each STATUSES as [s, l, c]}
        <button type="button" style="background:{c}" class:on={value === s} onclick={() => { onchange(value === s ? null : s); open = false; }}>{l}</button>
      {/each}
      <button type="button" class="none" onclick={() => { onchange(null); open = false; }}>none</button>
    </span>
  {/if}
</span>

<style>
  .sp { display: inline-flex; flex-wrap: wrap; gap: 4px; align-items: center; }
  button { border: 1px solid var(--line); border-radius: 8px; font: inherit; font-size: 11px; font-weight: 700; padding: 6px 7px; cursor: pointer; color: #0b1020; min-width: 38px; }
  .pill { background: var(--panel2); color: var(--mut); }
  .opts { display: inline-flex; flex-wrap: wrap; gap: 4px; }
  .opts .on { outline: 2px solid #fff; }
  .none { background: var(--panel2); color: var(--txt); }
</style>
