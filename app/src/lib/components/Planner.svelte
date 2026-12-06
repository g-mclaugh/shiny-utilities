<script lang="ts">
  import { loadJSON } from '#lib/data';
  import { lockScroll } from '#lib/scrolllock';
  import { HERBS, normalizeSolved, planSandwiches, type Solved, type Herb, type Plan } from '#lib/herba';
  import { herbaStock, plannerOpen, plannerWants, plannerMode, players } from '#lib/stores';
  import { TYPE_LIST } from '#lib/types';
  import TypeChip from './TypeChip.svelte';
  import Icon from './Icon.svelte';
  import RecipeRows from './RecipeRows.svelte';

  let solved = $state<Solved | null>(null);
  $effect(() => {
    if ($plannerOpen && !solved) loadJSON<{ solved: Solved }>('data/app_data.json').then((d) => (solved = normalizeSolved(d.solved)));
  });

  const total = $derived(Object.values($plannerWants).reduce((a, b) => a + b, 0));
  const plan = $derived<Plan | null>(solved && total ? planSandwiches(solved, $plannerWants, $herbaStock, $plannerMode) : null);
  const groups = $derived.by(() => {
    type G = { t: string; o: NonNullable<Plan['best']>[number]; n: number };
    if (!plan?.best) return [];
    const g: Record<string, G> = {};
    plan.best.forEach((o, i) => { const key = plan.items[i] + '|' + o.k; (g[key] ??= { t: plan.items[i], o, n: 0 }).n++; });
    return Object.values(g).sort((a, b) => a.t.localeCompare(b.t));
  });
  const used = $derived<number[]>(plan?.best ? HERBS.map((_, x) => plan.best!.reduce((a, o) => a + o.use[x], 0)) : []);
  const have = $derived(HERBS.reduce((a, h) => a + ($herbaStock[h] ?? 0), 0));

  const setStock = (h: Herb, v: string) => herbaStock.update((s) => ({ ...s, [h]: Math.max(0, Math.floor(+v || 0)) }));
  const bump = (t: string, d: number) => plannerWants.update((w) => ({ ...w, [t]: Math.max(0, (w[t] ?? 0) + d) }));
  const MODES = [['balance', 'Balance my stock'], ['simple', 'Simplest recipes'], ['salt', 'Save my Salty']] as const;
  const close = () => plannerOpen.set(false);
  $effect(() => { if ($plannerOpen) return lockScroll(); });
  $effect(() => {
    if (!$plannerOpen) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
</script>

{#if $plannerOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div id="calc" onclick={(e) => e.target === e.currentTarget && close()}>
    <div class="calcbox">
      <button class="chip" style="float:right;background:#5b3aa8;border-color:#8b5cf6;font-weight:700;padding:7px 14px" onclick={close}>✓ Done</button>
      <h1>Herba planner</h1>
      <div class="note" style="margin:0 0 4px">Everything here saves automatically — your Herba counts are kept when you close this window.</div>

      <h2>1 · My Herba Mystica</h2>
      <div class="stkrow">
        {#each HERBS as h}
          <label class="stk"><span class="ing herba">✦ {h}</span><input type="number" min="0" max="999" value={$herbaStock[h] ?? 0} onchange={(e) => setStock(h, e.currentTarget.value)} /></label>
        {/each}
      </div>

      <h2>2 · Sandwiches I want</h2>
      <div class="wantgrid">
        {#each TYPE_LIST as t}
          <div class="wantc"><TypeChip {t} /><button onclick={() => bump(t, -1)}>−</button><b>{$plannerWants[t] ?? 0}</b><button onclick={() => bump(t, 1)}>+</button></div>
        {/each}
      </div>

      <h2>3 · Plan
        <span class="seg" style="display:inline-flex;margin-left:8px">
          {#each MODES as [v, l]}<button class:on={$plannerMode === v} onclick={() => plannerMode.set(v)}>{l}</button>{/each}
        </span>
      </h2>
      {#if !total}
        <div class="note">Pick how many sandwiches of each type you want to make.</div>
      {:else if !solved}
        <div class="note">Loading recipes…</div>
      {:else if plan && !plan.best}
        <div class="dir" style="border-color:#7f1d1d;background:#2a1010">
          <b style="color:#f87171">Can't make {total} sandwich{total > 1 ? 'es' : ''} with this stock.</b>
          <div class="note">Each needs 2 Herba Mystica; you have {have} ({Math.floor(have / 2)} sandwiches at most). Some type/Herba pairs are also impossible, so the real limit can be lower.</div>
        </div>
      {:else if plan}
        {#each groups as x}
          <div class="card"><b>{x.n}×</b> <TypeChip t={x.t} /> {#each x.o.k.split('+') as h}<span class="ing herba">✦ {h}</span>{/each}
            <div style="margin-top:6px"><RecipeRows r={x.o.r} players={$players} /></div></div>
        {/each}
        <h2>Herba budget</h2>
        <table class="bud">
          <tbody>
            <tr><th></th>{#each HERBS as h}<th>{h}</th>{/each}</tr>
            <tr><td>Have</td>{#each plan.stock as v}<td>{v}</td>{/each}</tr>
            <tr><td>Use</td>{#each used as v}<td>{v}</td>{/each}</tr>
            <tr><td>Left</td>{#each plan.stock as v, i}<td><b>{(v as number) - used[i]}</b></td>{/each}</tr>
          </tbody>
        </table>
        {#if plan.cut}<div class="note">Large plan — result may not be the absolute best split.</div>{/if}
      {/if}
      <div class="note" style="margin-top:12px">Recipes are computed with the community simulator's formulas (validated against all 18 official recipes). Fillings are used at their full piece count; bread on top is assumed. Check the in-game Meal Powers screen before committing Herba.</div>
    </div>
  </div>
{/if}
