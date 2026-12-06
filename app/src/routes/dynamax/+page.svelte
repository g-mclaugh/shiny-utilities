<script lang="ts">
  import { onMount } from 'svelte';
  import '#lib/dynamax/dynamax.css';
  import { Run } from '#lib/dynamax/run.svelte';
  import MonPicker from '#lib/dynamax/MonPicker.svelte';
  import TeamCard from '#lib/dynamax/TeamCard.svelte';
  import StartPick from '#lib/dynamax/StartPick.svelte';
  import Fight from '#lib/dynamax/Fight.svelte';
  import After from '#lib/dynamax/After.svelte';
  import RouteMap from '#lib/dynamax/RouteMap.svelte';

  const run = new Run();
  onMount(() => { run.init(); });
  $effect(() => { run.save(); });
  let confirmReset = $state(false);
  const tabs = [['start', '1 · Pick'], ['fight', '2 · Fight'], ['after', '3 · After'], ['route', 'Route map']] as const;
  function reset() {
    if (!confirmReset) { confirmReset = true; setTimeout(() => (confirmReset = false), 4000); return; }
    confirmReset = false; run.reset();
  }
</script>

<svelte:head><title>Dynamax Adventures · Shiny Utilities</title></svelte:head>
<div class="page">
  <h1 style="font-size:20px">Dynamax Adventures <span class="tag">which rental to take, what to use, and who should swap</span></h1>
  <p class="sub">Aim: beat all three regular fights and the legendary at the end, for four shiny rolls. Choose your target and group, then tell the app what you see. It suggests the pick, your move, and whether to Dynamax, claim or trade. Saved in this browser.</p>

  {#if run.error}
    <div class="dm-banner no">{run.error}</div>
  {:else if !run.advisor}
    <p class="note">Loading Pokémon data…</p>
  {:else}
    <section class="dm-card">
      <h3>Your run</h3>
      <div class="dm-note" style="margin-bottom:6px">Final boss you are going for</div>
      <MonPicker advisor={run.advisor} value={run.target || null} onpick={(id) => (run.target = id ?? '')} placeholder="Legendary or Ultra Beast…" pool="bosses" />
      <div class="dm-row" style="margin-top:12px">
        <span class="dm-note">Group size</span>
        <span class="dm-row" style="gap:4px" role="group" aria-label="Group size">
          {#each [1, 2, 3, 4] as n}<button type="button" class="dm-btn sm" class:on={run.members.length === n} aria-pressed={run.members.length === n} onclick={() => run.setSize(n)}>{n === 1 ? 'Solo' : n}</button>{/each}
        </span>
        <button type="button" class="dm-btn sm" style="margin-left:auto" onclick={reset}>{confirmReset ? 'Tap again to clear this run' : 'New run'}</button>
      </div>
      {#if run.boss}
        <p class="dm-note" style="margin:10px 0 0">{run.boss.name} is Lv {run.boss.level} and knows {run.boss.moves.join(', ')}. Ability: {run.boss.ability}.</p>
      {/if}
    </section>

    {#if run.boss}
      {#if run.tab === 'after'}<TeamCard {run} />{/if}
      <div class="dm-tabs" role="tablist" aria-label="Run step">
        {#each tabs as [k, l]}<button type="button" role="tab" aria-selected={run.tab === k} class="dm-btn" class:on={run.tab === k} onclick={() => (run.tab = k)}>{l}</button>{/each}
      </div>
      {#if run.tab === 'start'}<StartPick {run} />{:else if run.tab === 'fight'}<Fight {run} />{:else if run.tab === 'after'}<After {run} />{:else}<RouteMap {run} />{/if}
      {#if run.tab !== 'after'}<TeamCard {run} />{/if}

      <section class="dm-card">
        <h3>How it works</h3>
        <p class="dm-note" style="margin:0">Levels, abilities and movesets come from Serebii; base stats and move data from PokeAPI. Rentals have random IVs and natures every run, so the advice compares types, moves and base stats rather than exact numbers. Dynamax rotates between players each fight, a run ends after 10 turns in one fight or when your team is knocked out, and you can catch each defeated Pokémon to swap into it. These are estimates, not a simulation: when the game shows you something the advisor doesn’t know, trust the game.</p>
      </section>
    {/if}
  {/if}
</div>
