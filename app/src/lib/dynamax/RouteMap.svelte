<script lang="ts">
  import Fork from './Fork.svelte';
  import Links from './Links.svelte';
  import TypeRank from './TypeRank.svelte';
  import type { Run } from './run.svelte';
  let { run }: { run: Run } = $props();
  const adv = $derived(run.advisor!);
  const plan = $derived(run.plan());
  const map = $derived(plan ? adv.adviseMap({ stages: run.route, battle: run.battle, fightDone: run.fightDone, team: run.members, plan, foe: run.foe, hearts: run.hearts, preMet: run.preEvent != null }) : null);
  const letters = ['A', 'B', 'C'];
  const anyChoice = $derived(run.route.some((s) => s.options.filter((o) => o.mon || o.type || o.event).length > 1 && s.chosen == null));
  const weak = $derived(map ? map.best.steps.reduce((a, s) => (s.p < a.p ? s : a), map.best.steps[0]) : null);
  const evIcon = { berries: '🍓', scientist: '🧪', backpacker: '🎒' } as const;
  const route = $derived(map ? map.best.pick.map((k, f) => (f >= map.from && k >= 0 ? letters[k] : f < map.from ? '·' : '?')) : []);
  /** the fight each fork leads into, shown on the line between forks */
  const fights = ['Fight 1', 'Fight 2', 'Fight 3', 'Final boss'];
  function foeOf(f: number) {
    const st = run.route[f];
    const k = st.chosen ?? (map && map.best.pick[f] >= 0 && st.options.filter((o) => o.mon || o.type || o.event).length > 1 ? map.best.pick[f] : st.options.findIndex((o) => o.mon || o.type));
    const o = k != null && k >= 0 ? st.options[k] : null;
    const m = o?.mon ? adv.mon(o.mon) : null;
    return m ? m.name : o?.type ? `${o.type}-type` : '';
  }
  function clear() { run.route.forEach((s) => { s.options = []; s.chosen = null; s.pre = null; }); }
</script>

<section class="dm-card">
  <h3>Route map</h3>
  <p class="dm-sub">The lair is always 2 paths, then 4, then 4, then the boss, and each path leads to 1-3 of the next row. Fill in the whole map before the first fight if there is time: tap a path to set its type, and which paths it leads to (and species once you can tell), and mark berries, scientists or backpackers anywhere, including right after a fight before the path is chosen. The best way through updates as you go.</p>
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
  <TypeRank {run} />
  {#each [0, 1, 2, 3] as f}
    {#if f > 0}<div class="link" aria-hidden="true"><i></i><span>{fights[f - 1]}{foeOf(f - 1) ? ` · ${foeOf(f - 1)}` : ''}</span><i></i></div>{#if f < 3}<Links {run} f={f - 1} {map} />{/if}{/if}
    <Fork {run} {f} {map} canTake={f === run.nextFork} />
  {/each}
  <div class="link" aria-hidden="true"><i></i><span>{fights[3]}</span><i></i></div>
  <div class="dm-row" style="margin-top:12px;justify-content:space-between">
    <span class="dm-note">Numbers are relative scores for comparing paths, not win chances.</span>
    <button type="button" class="dm-btn sm" onclick={clear}>Clear map</button>
  </div>
</section>

<style>
  .link { display: flex; align-items: center; gap: 8px; margin: 10px 0 0; color: var(--mut); font-size: 12px; font-weight: 700; }
  .link i { flex: 1; height: 0; border-top: 2px dotted var(--line); }
</style>
