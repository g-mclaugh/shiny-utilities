<script lang="ts">
  import PathTile from './PathTile.svelte';
  import PathEditor from './PathEditor.svelte';
  import { ROW_SIZES, isFilled } from './types';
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
  let sel = $state<{ f: number; k: number } | null>(null);
  const bestK = $derived(sel && map && run.route[sel.f].options.filter(isFilled).length > 1 ? map.best.pick[sel.f] ?? -1 : -1);
  const rowName = ['Fight 1', 'Fight 2', 'Fight 3', 'Final boss'];
  const rowHint = ['pick 1 of 2', 'up to 4 paths', 'up to 4 paths', ''];
  function toggle(f: number, k: number) { sel = sel && sel.f === f && sel.k === k ? null : { f, k }; }
  function clear() { run.route.forEach((s) => { s.options = []; s.chosen = null; s.pre = null; }); }
</script>

<section class="dm-card">
  <h3>Route map</h3>
  <p class="dm-sub">Built from the bottom up, like the lair: you start at the bottom, there are 2 paths into fight 1, then 4, then 4, then the boss, and each path leads up to 1-3 of the next row. Tap a path to set its type, encounter, and which paths above it leads to. Each line between rows is a path you walk: tap the ＋ on it to mark a berries 🍓, scientist 🧪 or backpacker 🎒 encounter on that path.</p>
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

  <div class="lair">
    {#each [3, 2, 1, 0] as f (f)}
      <div class="rl"><b>{rowName[f]}</b><span>{rowHint[f]}</span></div>
      <div class="tiles" class:boss={f === 3} style={`--n:${ROW_SIZES[f]}`} role="group" aria-label={`${rowName[f]} paths`}>
        {#each Array(ROW_SIZES[f]) as _, k (k)}
          <PathTile {run} {f} {k} {map} selected={sel?.f === f && sel?.k === k} onclick={() => toggle(f, k)} />
        {/each}
      </div>
      <Links {run} f={f - 1} {map} />
    {/each}
    <div class="start">▲ Start</div>
  </div>

  {#if sel}
    <div class="sheet"><PathEditor {run} f={sel.f} k={sel.k} canTake={sel.f === run.nextFork} {bestK} onclose={() => (sel = null)} /></div>
  {/if}
  <div class="dm-row" style="margin-top:12px;justify-content:space-between">
    <span class="dm-note">Numbers are relative scores for comparing paths, not win chances.</span>
    <button type="button" class="dm-btn sm" onclick={clear}>Clear map</button>
  </div>
</section>

<style>
  .lair { margin-top: 10px; }
  .rl { display: flex; justify-content: space-between; align-items: baseline; font-size: 12px; color: var(--mut); margin-top: 2px; }
  .rl b { color: var(--txt); }
  .tiles { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 6px; margin-top: 4px; }
  .tiles.boss { grid-template-columns: minmax(0, 1fr); width: 50%; margin-left: auto; margin-right: auto; }
  .start { text-align: center; font-size: 12px; font-weight: 700; color: var(--mut); padding: 4px 0; }
  .sheet { position: sticky; bottom: 8px; z-index: 30; max-height: 62vh; overflow: auto; margin-top: 10px; border-radius: 12px; box-shadow: 0 8px 28px rgba(0, 0, 0, 0.6); }
</style>
