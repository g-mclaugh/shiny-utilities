<script lang="ts">
  import { useDex, dexCodes } from '#lib/dex/stores';
  import { collected } from '#lib/dex/csv';
  import { resolve } from '$app/paths';
  import Toggle from '#lib/components/Toggle.svelte';
  const have = $derived(Object.values($dexCodes).filter((c) => collected(c)).length);
  // The dex tracker ships with this site (static/dex-tracker) and shares this origin, so its saved progress is shared with these tools.
  const SRC = resolve('/dex-tracker/' as any, {}) + '?v=3';
</script>

<svelte:head><title>My dex · Shiny Utilities</title></svelte:head>

<div class="wrap">
  <div class="bar">
    <div style="min-width:280px;max-width:420px;flex:1"><Toggle on={$useDex} label="📘 Use my dex in the hunting tools" sub="Marks Pokémon you already own in the isolation hunter and outbreak finder" onclick={() => useDex.update((v) => !v)} /></div>
    <span class="note">{have} collected/in progress · your progress is stored only in this browser; use the tracker's own Backup &amp; restore to keep a copy.</span>
  </div>
  <iframe title="Shiny living dex" src={SRC}></iframe>
</div>

<style>
  .wrap { display: flex; flex-direction: column; height: calc(100vh - 53px); }
  .bar { display: flex; gap: 14px; align-items: center; flex-wrap: wrap; padding: 8px 14px; border-bottom: 1px solid var(--line); background: var(--panel); }
  iframe { flex: 1; width: 100%; border: 0; background: #0b1020; }
</style>
