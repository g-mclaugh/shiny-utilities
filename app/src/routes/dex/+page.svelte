<script lang="ts">
  import { resolve } from '$app/paths';
  // The dex tracker ships with this site (static/dex-tracker) and shares this origin, so its saved progress is shared with these tools.
  const SRC = resolve('/dex-tracker/' as any, {}) + '?v=4';
</script>

<svelte:head><title>My dex · Shiny Utilities</title></svelte:head>

<iframe title="Shiny living dex" src={SRC}></iframe>

<style>
  iframe { display: block; width: 100%; height: calc(100vh - 53px); border: 0; background: #0b1020; }
</style>
