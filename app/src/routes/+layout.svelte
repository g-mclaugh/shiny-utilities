<script lang="ts">
  import '#lib/global.css';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import Planner from '#lib/components/Planner.svelte';
  import Toasts from '#lib/components/Toasts.svelte';
  import { openPlanner } from '#lib/stores';
  import { initDex, useDex } from '#lib/dex/stores';
  initDex();
  // Pages serves /outbreaks.html as a file, but the client router only knows /outbreaks
  $effect(() => { const p = page.url.pathname; if (page.status === 404 && p.endsWith('.html')) goto(p.replace(/\.html$/, '') + page.url.search, { replaceState: true }); });
  let { children } = $props();
  /** the sticky top bar's height, so sticky things below it (the Locator map) can sit under it */
  let barH = $state(52);
  $effect(() => { document.documentElement.style.setProperty('--topbar-h', `${barH}px`); });
  const links = [
    ['/isolation', 'Isolation hunter'],
    ['/outbreaks', 'Outbreak finder'],
    ['/odds', 'Odds'],
    ['/hunts', 'Hunt tracker'],
    ['/breeding', 'Breeding'],
    ['/radar', 'Poké Radar'],
    ['/combo', 'Catch combo'],
    ['/dynamax', 'Dynamax Adventures'],
    ['/sandwich', 'Sandwiches'], ['/locator', 'Locator'],
    ['/dex', 'My dex'],
    ['/collection', 'My collection'],
    ['/backup', 'Backup']
  ] as const;
  /** on a phone the links sit behind a Menu button so the sticky bar stays one line tall */
  let menu = $state(false);
  $effect(() => { page.url.pathname; menu = false; });
  const on = (p: string) => { const h = resolve(p as '/isolation', {}), u = page.url.pathname.replace(/\/$/, ''); return u === h || u.startsWith(h + '/'); };
</script>

<div class="shell">
  <header class="topbar" bind:offsetHeight={barH}>
    <a class="brand" href={resolve('/', {})}>✨ Shiny Utilities</a>
    <span class="sp mob"></span>
    <button type="button" class="chip menubtn" aria-expanded={menu} aria-controls="mainmenu" onclick={() => (menu = !menu)}>{menu ? '✕ Close' : '☰ Menu'}</button>
    <div class="menu" id="mainmenu" class:open={menu}>
    <nav>{#each links as [p, l]}<a href={resolve(p as '/isolation', {})} class:on={on(p)}>{l}</a>{/each}</nav>
    <span class="sp"></span>
    <button type="button" class="dexsw" class:on={$useDex} role="switch" aria-checked={$useDex} onclick={() => useDex.update((v) => !v)} title="Mark Pokémon you already own (from My dex and My collection) in the isolation hunter and outbreak finder"><span class="sw"></span>📘 Use my dex</button>
    <button class="chip" onclick={() => openPlanner()}>🧮 Herba planner</button>
    </div>
  </header>
  <main>{@render children()}</main>
</div>
<Planner />
<Toasts />
