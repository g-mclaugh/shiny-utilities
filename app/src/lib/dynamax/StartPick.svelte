<script lang="ts">
  import MonPicker from './MonPicker.svelte';
  import MonBadge from './MonBadge.svelte';
  import NextBox from './NextBox.svelte';
  import type { Run } from './run.svelte';
  let { run }: { run: Run } = $props();
  const adv = $derived(run.advisor!);
  const plan = $derived(run.plan());
  const ids = $derived(run.startOptions.filter((x): x is string => !!x));
  const ranked = $derived(plan && ids.length ? adv.rankPicks(ids, plan) : []);
  const best = $derived(ranked[0]?.value ?? 0);
  function choose(id: string) {
    run.members[0].mon = id; run.members[0].hp = 'full';
    run.tab = 'fight';
  }
</script>

<section class="dm-card">
  <h3>1 · Pick your starting Pokémon</h3>
  <p class="dm-sub">Enter the three you are offered. The pick is timed, so type fast: only the first few letters are needed.</p>
  <div class="dm-grid">
    {#each run.startOptions as o, i}
      <MonPicker advisor={adv} value={o} onpick={(id) => (run.startOptions[i] = id)} placeholder={`Option ${i + 1}…`} />
    {/each}
  </div>
  <div style="margin-top:12px"><NextBox advisor={adv} next={run.next} onchange={(n) => (run.next = n)} /></div>
</section>

{#if ranked.length}
  <section class="dm-card" aria-live="polite">
    <h3>Suggested pick</h3>
    {#each ranked as r, i (r.id)}
      <div class="dm-banner" class:go={i === 0}>
        <div class="dm-row" style="justify-content:space-between;flex-wrap:nowrap;gap:10px">
          <MonBadge mon={r.mon} size={52} />
          <div style="text-align:right;flex:none">
            {#if i === 0}<span class="dm-pill good">Best pick</span>{:else}<span class="dm-pill">#{i + 1}</span>{/if}
            <div class="dm-note" style="margin-top:4px">score {Math.round(r.value)}{i > 0 && best ? ` (${Math.round(best - r.value)} behind)` : ''}</div>
          </div>
        </div>
        <ul class="dm-why">{#each r.reasons as w}<li>{w}</li>{/each}</ul>
        <button type="button" class="dm-btn sm" style="margin-top:8px" onclick={() => choose(r.id)}>I took {r.mon.name}</button>
      </div>
    {/each}
    <p class="dm-note">Scores weigh the final boss, the next regular opponent if you entered it, and how the Pokémon does against everything the first three fights could throw at you. IVs and natures are random every run, so these are estimates from base stats, types and moves.</p>
  </section>
{/if}
