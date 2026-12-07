<script lang="ts">
  import { GAME_ERAS, type GameOdds } from '#lib/oddsGames';

  /** Every game with shiny odds, grouped by generation. `filter` narrows the list (the breeding planner shows games with eggs). */
  let { game = $bindable(), filter }: { game: string; filter?: (g: GameOdds) => boolean } = $props();
  const eras = $derived(GAME_ERAS.map((e) => ({ era: e.era, games: e.games.filter((g) => !filter || filter(g)) })).filter((e) => e.games.length));
</script>

<select class="gp" bind:value={game} aria-label="Game">
  {#each eras as e (e.era)}
    <optgroup label={e.era}>{#each e.games as g (g.id)}<option value={g.id}>{g.label}</option>{/each}</optgroup>
  {/each}
</select>

<style>
  .gp { width: 100%; padding: 9px 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); font: inherit; font-size: 15px; }
</style>
