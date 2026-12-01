<script lang="ts">
  import '#lib/global.css';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import Planner from '#lib/components/Planner.svelte';
  import { openPlanner } from '#lib/stores';
  import { initDex } from '#lib/dex/stores';
  initDex();
  let { children } = $props();
  const links = [
    ['/isolation', 'Isolation hunter'],
    ['/outbreaks', 'Outbreak finder'],
    ['/dex', 'My dex']
  ] as const;
  const on = (p: string) => page.url.pathname.startsWith(resolve(p as '/isolation', {}));
</script>

<div class="shell">
  <header class="topbar">
    <a class="brand" href={resolve('/', {})}>✨ Shiny Utilities</a>
    <nav>{#each links as [p, l]}<a href={resolve(p as '/isolation', {})} class:on={on(p)}>{l}</a>{/each}</nav>
    <span class="sp"></span>
    <button class="chip" onclick={() => openPlanner()}>🧮 Herba planner</button>
  </header>
  <main>{@render children()}</main>
</div>
<Planner />
