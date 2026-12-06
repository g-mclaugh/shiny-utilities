<script lang="ts">
  import { resolve } from '$app/paths';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  // old bookmarks: the isolation hunter used to live at the site root (/?mon=gible)
  $effect(() => { const m = page.url.searchParams.get('mon'); if (m) goto(resolve('/isolation', {}) + '?mon=' + encodeURIComponent(m), { replaceState: true }); });
</script>

<svelte:head><title>Shiny Utilities</title></svelte:head>
<div class="page">
  <h1 style="font-size:22px">Shiny Utilities</h1>
  <div class="sub">Visual, map-first tools for Scarlet &amp; Violet shiny hunting. Your data stays in this browser.</div>
  <div class="tiles">
    <a class="tile" href={resolve('/isolation', {})}><b>Isolation hunter</b><div class="note">Find where only one Pokémon of a type can spawn, then the sandwich to use.</div></a>
    <a class="tile" href={resolve('/outbreaks', {})}><b>Outbreak finder</b><div class="note">Where an outbreak can appear, where to stand, the Encounter recipe, and a date-skip log.</div></a>
    <a class="tile" href={resolve('/dynamax', {})}><b>Dynamax Adventures</b><div class="note">Which rental to take, what to use, whether to Dynamax, and who should claim or swap.</div></a>
    <a class="tile" href={resolve('/dex', {})}><b>My shiny dex</b><div class="note">Track the shinies you own so the other tools can prioritise what you still need.</div></a>
  </div>
</div>
