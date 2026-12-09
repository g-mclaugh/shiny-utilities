<script lang="ts">
  import { onMount } from 'svelte';
  import { fetchScreen, importPick, importRoute, importBattle, importFight, importMap, importLair, importFaints, importMoves, importParty, importSwaps, importEncounter, importCatch, importMeter, importLost, importEnd, ensureDefeated, newMemo, type ScreenState } from './screenImport';
  import type { Run } from './run.svelte';
  /**
   * Follows the screen bridge on your PC: while it is on, the page asks every couple of seconds what the Switch screen shows
   * and fills in the draft, the paths and the fight as they appear. A field is only rewritten when the screen shows something new,
   * so a correction you make by hand stays until the game changes it.
   */
  let { run }: { run: Run } = $props();
  const KEY = 'dmax.follow';
  let on = $state(true);
  let link = $state<'off' | 'waiting' | 'live'>('waiting');
  let msg = $state('');
  const seen: Record<string, string> = {};
  const memo = newMemo();
  let timer: ReturnType<typeof setInterval> | undefined;

  function apply(s: ScreenState) {
    const did: string[] = [];
    const fresh = (k: string, v: unknown) => { const j = JSON.stringify(v); if (seen[k] === j) return false; seen[k] = j; return true; };
    if (s.pick.players.length && fresh('pick', s.pick)) {
      if (run.battle === 1 && !run.fightDone) { run.tab = 'start'; did.push(...importPick(run, s)); }
    }
    if (s.map?.rows.length && fresh('map', s.map)) did.push(...importMap(run, s));
    if (s.lair && fresh('lair', s.lair)) did.push(...importLair(run, s));
    // the map or an encounter on screen means the last fight was won: record that first, so the path advice looks at the right fork
    if (s.screen === 'route' && s.route.history.length) did.push(...ensureDefeated(run, s));
    if ((s.route.history.length || s.route.hearts) && fresh('route', [s.route.history, s.route.hearts])) did.push(...importRoute(run, s));
    // frames of the fight just won keep arriving for a few seconds: they must not pull the page back to the Fight tab
    const stale = !!s.battle && run.fightDone && s.battle.foe === run.lastFoe && (s.fight_no ?? 0) <= run.battle;
    if (s.battle && !stale && fresh('battle', s.battle)) { run.tab = 'fight'; did.push(...importBattle(run, s)); }
    if (s.fight && !stale && fresh('fight', [s.fight.turn, s.fight.foe_status, s.fight.dynamax, s.fight.shockwave])) did.push(...importFight(run, s));
    did.push(...importParty(run, s), ...importSwaps(run, s, memo), ...importMoves(run, s, memo), ...importFaints(run, s, memo), ...importMeter(run, s, memo), ...importEncounter(run, s, memo), ...importCatch(run, s, memo), ...importLost(run, s), ...importEnd(run, s));
    if (did.length) msg = did.slice(0, 3).join(' · ');
  }

  async function tick() {
    try { apply(await fetchScreen()); link = 'live'; } catch { link = 'waiting'; }
    run.follow = on && link === 'live';
  }
  function sync() {
    clearInterval(timer);
    if (on) { tick(); timer = setInterval(tick, 700); } else link = 'off';
  }
  onMount(() => {
    try { on = localStorage.getItem(KEY) !== '0'; } catch { /* storage blocked */ }
    sync();
    return () => { clearInterval(timer); run.follow = false; };
  });
  function toggle() { on = !on; if (!on) run.follow = false; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* storage blocked */ } sync(); }
</script>

<div class="dm-row" style="gap:8px">
  <button type="button" class="dm-btn sm" class:on aria-pressed={on} onclick={toggle}>📺 Follow screen: {on ? 'on' : 'off'}</button>
  <span class="dm-note" aria-live="polite">{link === 'live' ? (msg ? `Filled in: ${msg}` : 'Connected, watching the screen.') : link === 'waiting' ? 'Waiting for the screen bridge on this PC…' : ''}</span>
</div>
