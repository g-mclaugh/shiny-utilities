<script lang="ts">
  import RegionWild from './RegionWild.svelte';
  import { POKEAPI_GAMES, REGIONAL_GAMES } from '#lib/regional/games';
  /** The Locator view for one of the older games built from PokeAPI; everything it needs is in POKEAPI_GAMES. */
  let { id }: { id: string } = $props();
  const g = $derived(POKEAPI_GAMES[id]);
  const meta = $derived(REGIONAL_GAMES.find((x) => x.id === id)!);
</script>

{#key id}
<RegionWild game={id} file={meta.file} spec={g.spec} start={g.start} title={meta.title} tag={g.tag}
  blurb="Search a Pokémon to light up the routes and places where it appears, or pick one on the map or in the list to see everything there, most common first. Pick your game to hide the other versions' exclusives.">
  {#snippet more()}
    <section class="card">
      <h3>Good to know</h3>
      <ul class="info">{#each g.notes as n, i (i)}<li>{n}</li>{/each}</ul>
    </section>
  {/snippet}
</RegionWild>
{/key}

<style>
  .info { margin: 0; padding-left: 18px; font-size: 13px; display: grid; gap: 6px; }
</style>
