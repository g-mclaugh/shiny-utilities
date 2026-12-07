<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { LOCATOR_GAMES, locatorChoice, validChoice, handOffQuery } from '#lib/locator/games';
  import SwshWild from '#lib/locator/SwshWild.svelte';
  import SwshDens from '#lib/locator/SwshDens.svelte';
  import LgpeView from '#lib/locator/LgpeView.svelte';
  import PlaView from '#lib/locator/PlaView.svelte';
  import BdspView from '#lib/locator/BdspView.svelte';
  import BdspWild from '#lib/locator/BdspWild.svelte';
  import ZaWild from '#lib/locator/ZaWild.svelte';
  import HgssWild from '#lib/locator/HgssWild.svelte';
  import DpptWild from '#lib/locator/DpptWild.svelte';
  import SvWild from '#lib/locator/SvWild.svelte';
  import PlaWild from '#lib/locator/PlaWild.svelte';
  import AllGamesView from '#lib/locator/AllGamesView.svelte';

  // ?game=swsh&mode=dens picks the view (old /galar and /galar-wild links land here); with no params the last choice is used
  const choice = $derived(validChoice(page.url.searchParams.get('game'), page.url.searchParams.get('mode'), $locatorChoice));
  const game = $derived(LOCATOR_GAMES.find((g) => g.id === choice.game)!);
  $effect(() => { if ($locatorChoice.game !== choice.game || $locatorChoice.mode !== choice.mode) locatorChoice.set(choice); });
  function go(g: string, m: string | null) {
    const c = validChoice(g, m, { game: g, mode: '' });
    goto(`${resolve('/locator', {})}?game=${c.game}&mode=${c.mode}`, { replaceState: true, reset: false });
  }
</script>

<svelte:head><title>Locator · Shiny Utilities</title></svelte:head>

<div class="page" class:wide={choice.game === 'sv'}>
  <h1 style="font-size:20px">Locator <span class="tag">where each Pokémon can be found, on the map</span></h1>
  <div class="lt games" role="tablist" aria-label="Game">
    {#each LOCATOR_GAMES as g (g.id)}<button role="tab" aria-selected={choice.game === g.id} class:on={choice.game === g.id} onclick={() => go(g.id, null)}>{g.name}</button>{/each}
  </div>

  {#if game.modes.length > 1}<div class="lt modes" role="tablist" aria-label="View">
    {#each game.modes as m (m.id)}<button role="tab" aria-selected={choice.mode === m.id} class:on={choice.mode === m.id} onclick={() => go(game.id, m.id)}>{m.name}</button>{/each}
  </div>{/if}

  {#if choice.game === 'all'}<AllGamesView onopen={(g, m, q) => { handOffQuery(q); go(g, m); }} />
  {:else if choice.game === 'swsh'}
    {#if choice.mode === 'dens'}<SwshDens />{:else}<SwshWild />{/if}
  {:else if choice.game === 'lgpe'}<LgpeView />
  {:else if choice.game === 'bdsp'}{#if choice.mode === 'gu'}<BdspView />{:else}<BdspWild />{/if}
  {:else if choice.game === 'sv'}<SvWild />
  {:else if choice.game === 'pla'}{#if choice.mode === 'outbreaks'}<PlaView />{:else}<PlaWild />{/if}
  {:else if choice.game === 'plza'}<ZaWild />
  {:else if choice.game === 'hgss'}<HgssWild />
  {:else if choice.game === 'dppt'}<DpptWild />
  {/if}
</div>

<style>
  .page { padding: 18px; max-width: 1440px; margin: 0 auto; }
  .page.wide { max-width: 1860px; }
  .tag { font-size: 12px; font-weight: 600; color: var(--mut); margin-left: 6px; }
  .games { margin-top: 12px; }
  .modes { margin-top: 10px; }
  .lt { display: flex; gap: 4px; flex-wrap: wrap; }
  .lt button { border: 1px solid var(--line); background: var(--panel2); color: var(--mut); border-radius: 8px; padding: 6px 12px; font: inherit; font-weight: 600; cursor: pointer; }
  .lt button:hover { color: var(--txt); border-color: #44537e; }
  .lt button.on { background: var(--acc); color: #0b1020; border-color: transparent; }
  .modes button { font-size: 13px; padding: 5px 11px; }
</style>
