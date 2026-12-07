<script lang="ts">
  import { resolve } from '$app/paths';
  import RegionWild from './RegionWild.svelte';
  import { LUMIOSE } from '#lib/regional/lumiose';
</script>

<RegionWild game="plza" file="data/za_wild.json" spec={LUMIOSE} start="wildzone1" title="Legends: Z-A" tag="wild Pokémon in Lumiose City"
  missing="It may be a gift, a trade, a fossil, a Mega or a story encounter."
  legend="Numbered dots are the Wild Zones, placed from Serebii's interactive map; the rings are only a guide around Prism Tower." mapNote="Districts, the sewers and Hyperspace are in the list only."
  blurb="Search a Pokémon to light up the Wild Zones where it appears, or pick a zone on the map or a place in the list. Serebii publishes no spawn rates for Z-A, so each place lists the level range and the chance that a spawn is an alpha.">
  {#snippet more()}
    <section class="card">
      <h3>Good to know</h3>
      <ul class="info">
        <li>"Alpha chance" is how often that Pokémon spawns as an alpha in that place; "Always alpha" ones are set alphas.</li>
        <li>District lists are the Pokémon found around the city streets of that district (alleys, rooftops and plazas), not a single spot.</li>
        <li>Hyperspace Lumiose lists every Pokémon across its ranks; its arenas hold one set encounter each.</li>
        <li>Odds for the Shiny Charm and Shiny Power donuts are on the <a href={resolve('/odds', {})}>Odds</a> page.</li>
      </ul>
    </section>
  {/snippet}
</RegionWild>

<style>
  .info { margin: 0; padding-left: 18px; font-size: 13px; display: grid; gap: 6px; }
</style>
