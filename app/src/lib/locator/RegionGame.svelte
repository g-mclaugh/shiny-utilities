<script lang="ts">
  import RegionWild from './RegionWild.svelte';
  import AlolaMap from '#lib/components/AlolaMap.svelte';
  import { POKEAPI_GAMES, REGIONAL_GAMES } from '#lib/regional/games';
  /** The Locator view for one of the older games built from PokeAPI; everything it needs is in POKEAPI_GAMES. */
  let { id }: { id: string } = $props();
  const g = $derived(POKEAPI_GAMES[id]);
  const alola = $derived(id === 'sm' || id === 'usum');
  const ALOLA_CREDIT = 'Map: the games\' own Alola map, as extracted on Bulbagarden Archives (© Nintendo / Game Freak, shown here as a fair-use reference); the click regions are traced from the outlines the game draws.';
  const ALOLA_LEGEND = 'Tap an island, then an area; the dashed outlines are the game\'s own map areas. Where several places share one outline (Route 2 with the Cemetery and Berry Fields), tap again to step through them.';
  const meta = $derived(REGIONAL_GAMES.find((x) => x.id === id)!);
</script>

{#snippet mapView(a: { selected: string; lit: Set<string>; active: Set<string>; names: Record<string, string>; open: (id: string) => void })}
  <AlolaMap game={id === 'sm' ? 'sm' : 'usum'} selected={a.selected} lit={a.lit} active={a.active} names={a.names} onpick={a.open} />
{/snippet}

{#key id}
<RegionWild game={id} mapView={alola ? mapView : undefined} {...(alola ? { mapCredit: ALOLA_CREDIT, legend: ALOLA_LEGEND } : {})} file={meta.file} spec={g.spec} absent={g.absent ?? []} start={g.start} title={meta.title} tag={g.tag}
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
