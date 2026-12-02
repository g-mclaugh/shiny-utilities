<script lang="ts">
  import '#lib/global.css';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import Planner from '#lib/components/Planner.svelte';
  import { openPlanner } from '#lib/stores';
  import { initDex, useDex } from '#lib/dex/stores';
  import { artStyle } from '#lib/art';
  initDex();
  // Pages serves /outbreaks.html as a file, but the client router only knows /outbreaks
  $effect(() => { const p = page.url.pathname; if (page.status === 404 && p.endsWith('.html')) goto(p.replace(/\.html$/, '') + page.url.search, { replaceState: true }); });
  let { children } = $props();
  const links = [
    ['/isolation', 'Isolation hunter'],
    ['/outbreaks', 'Outbreak finder'],
    ['/odds', 'Odds'],
    ['/hunts', 'Hunt tracker'],
    ['/breeding', 'Breeding'],
    ['/radar', 'Poké Radar'],
    ['/combo', 'Catch combo'],
    ['/sandwich', 'Sandwiches'], ['/arceus', 'Legends: Arceus'], ['/kanto', 'Let\'s Go map'], ['/galar', 'Sword/Shield dens'], ['/galar-wild', 'Sword/Shield wild'],
    ['/dex', 'My dex'],
    ['/collection', 'My collection'],
    ['/backup', 'Backup']
  ] as const;
  const on = (p: string) => { const h = resolve(p as '/isolation', {}), u = page.url.pathname.replace(/\/$/, ''); return u === h || u.startsWith(h + '/'); };
</script>

<div class="shell">
  <header class="topbar">
    <a class="brand" href={resolve('/', {})}>✨ Shiny Utilities</a>
    <nav>{#each links as [p, l]}<a href={resolve(p as '/isolation', {})} class:on={on(p)}>{l}</a>{/each}</nav>
    <span class="sp"></span>
    <div class="artsw" role="group" aria-label="Pokémon art" title="Show Pokémon as 3D models (Pokémon HOME) or as classic 2D sprites, everywhere on the site">
      <button type="button" class:on={$artStyle === 'models'} aria-pressed={$artStyle === 'models'} onclick={() => artStyle.set('models')}>Models</button>
      <button type="button" class:on={$artStyle === 'sprites'} aria-pressed={$artStyle === 'sprites'} onclick={() => artStyle.set('sprites')}>Sprites</button>
    </div>
    <button type="button" class="dexsw" class:on={$useDex} role="switch" aria-checked={$useDex} onclick={() => useDex.update((v) => !v)} title="Mark Pokémon you already own (from My dex and My collection) in the isolation hunter and outbreak finder"><span class="sw"></span>📘 Use my dex</button>
    <button class="chip" onclick={() => openPlanner()}>🧮 Herba planner</button>
  </header>
  <main>{@render children()}</main>
</div>
<Planner />
