<script lang="ts">
  import { resolve } from '$app/paths';
  import RegionWild from './RegionWild.svelte';
  import { SINNOH } from '#lib/regional/sinnoh';
</script>

<RegionWild game="bdsp" file="data/bdsp_wild.json" spec={SINNOH} absent={["fightarea", "survivalarea"]} start="route201" missing="It may be a gift, trade, evolution or Grand Underground spawn." title="Brilliant Diamond / Shining Pearl" tag="wild Pokémon across Sinnoh"
  blurb="Search a Pokémon to light up the routes and places where it appears, or pick one on the map or in the list to see everything there, most common first. Pick your game to hide the other version's exclusives.">
  {#snippet more()}
    <section class="card">
      <h3>Good to know</h3>
      <ul class="info">
        <li>Some routes change with the time of day, so they list morning, day and night separately. Where all three are the same there is one list.</li>
        <li>Poké Radar, Swarm and Honey Tree Pokémon replace part of the normal list while that method is active; their rates are the share of those encounters.</li>
        <li>Grand Underground spawns are in their own view (pick "Grand Underground" above). Fixed encounters such as the legendaries are listed where they are found.</li>
        <li>Hunting with the Poké Radar? The <a href={resolve('/radar', {})}>Poké Radar</a> page has the chain odds.</li>
      </ul>
    </section>
  {/snippet}
</RegionWild>

<style>
  .info { margin: 0; padding-left: 18px; font-size: 13px; display: grid; gap: 6px; }
</style>
