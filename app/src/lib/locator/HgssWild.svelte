<script lang="ts">
  import RegionWild from './RegionWild.svelte';
  import { JOHTO_KANTO } from '#lib/regional/johto';
</script>

<RegionWild game="hgss" file="data/hgss_wild.json" spec={JOHTO_KANTO} start="route29" title="HeartGold / SoulSilver" tag="wild Pokémon across Johto and Kanto"
  blurb="Search a Pokémon to light up the routes and places where it appears, or pick one on the map or in the list to see everything there, most common first. Pick your game to hide the other version's exclusives.">
  {#snippet more()}
    <section class="card">
      <h3>Good to know</h3>
      <ul class="info">
        <li>Rates are the encounter slot rates from the game data. Routes that change with the time of day list morning, day and night separately.</li>
        <li>Swarms, the radio's Hoenn and Sinnoh Sounds and Headbutt trees list only the Pokémon they add, at that slot's rate.</li>
        <li>Roaming Pokémon (Raikou, Entei, Latios / Latias) move around and are listed under "Roaming Johto" in the list.</li>
      </ul>
    </section>
  {/snippet}
</RegionWild>

<style>
  .info { margin: 0; padding-left: 18px; font-size: 13px; display: grid; gap: 6px; }
</style>
