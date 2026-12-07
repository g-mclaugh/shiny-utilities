<script lang="ts">
  import Fork from './Fork.svelte';
  import type { Run } from './run.svelte';
  let { run }: { run: Run } = $props();
  const adv = $derived(run.advisor!);
  const plan = $derived(run.plan());
  const map = $derived(plan ? adv.adviseMap({ stages: run.route, battle: run.battle, fightDone: run.fightDone, team: run.members, plan, foe: run.foe, hearts: run.hearts }) : null);
  const letters = ['A', 'B', 'C'];
  const anyChoice = $derived(run.route.some((s) => s.options.filter((o) => o.mon || o.type || o.event).length > 1 && s.chosen == null));
  const weak = $derived(map ? map.best.steps.reduce((a, s) => (s.p < a.p ? s : a), map.best.steps[0]) : null);
  const evIcon = { berries: '🍓', scientist: '🧪', backpacker: '🎒' } as const;
  const route = $derived(map ? map.best.pick.map((k, f) => (f >= map.from && k >= 0 ? letters[k] : f < map.from ? '·' : '?')) : []);
  function clear() { run.route.forEach((s) => { s.options = []; s.chosen = null; }); }
</script>

<section class="dm-card">
  <h3>Route map</h3>
  <p class="dm-sub">Four forks: the choice before fight 1, then one after each fight. Each path shows a type (and a silhouette, if you can tell the species). With a saved route, fill in the whole map now and the app picks the best way through; otherwise fill each fork in as you reach it. Unknown details are treated as unknown.</p>
  {#if !run.members.some((m) => m.mon)}
    <div class="dm-banner no">Pick your Pokémon first (step 1). The route is judged on your team.</div>
  {/if}
  {#if map && anyChoice && map.best}
    <div class="dm-banner go" aria-live="polite">
      <b class="big">Best route: {route.filter((r) => r !== '·').join(' → ')}</b>
      {#each map.best.steps as s}
        <div class="dm-note" style="color:inherit">{s.event ? evIcon[s.event] + ' ' : ''}{s.title} vs {s.foe}: team {Math.round(s.strength)}{s.faints ? ` · expect ${s.faints} faint${s.faints > 1 ? 's' : ''}` : ''}</div>
      {/each}
      <div class="dm-note" style="color:inherit;margin-top:4px">Chance your {run.hearts} heart{run.hearts === 1 ? '' : 's'} last the route: about {Math.round(map.best.survive * 100)}%.</div>
      {#if weak && map.best.steps.length > 1}<div style="margin-top:6px">Riskiest fight on this route: {weak.title} ({weak.foe}).</div>{/if}
    </div>
  {/if}
  {#each [0, 1, 2, 3] as f}
    <Fork {run} {f} {map} canTake={f === run.nextFork} />
  {/each}
  <div class="dm-row" style="margin-top:12px;justify-content:space-between">
    <span class="dm-note">Numbers are relative scores for comparing paths, not win chances.</span>
    <button type="button" class="dm-btn sm" onclick={clear}>Clear map</button>
  </div>
</section>
