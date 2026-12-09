<script lang="ts">
  import { HP_FRAC } from './types';
  import { POOL_NAMES, ITEM_BY_NAME } from './items';
  import ItemPicker from './ItemPicker.svelte';
  import type { Run } from './run.svelte';
  let { run }: { run: Run } = $props();
  const adv = $derived(run.advisor!);
  const plan = $derived(run.plan());
  // Every item in the Backpacker's pool, ranked per person: just find the highest one of the five on screen.
  const people = $derived(plan ? run.members.map((m, i) => ({ m, i })).filter((x) => x.m.mon && x.m.kind !== 'cpu').map((x) => ({ ...x, r: adv.rankPool(x.m.mon!, HP_FRAC[x.m.hp], plan, x.m.item, adv.memberPP(x.m), x.m.status) })) : []);
  // the five items the screen showed: ranked for each person, so the best one to take is just the first line
  const shown = $derived((run.live?.kind === 'backpacker' ? run.live.offer : []).filter((n) => ITEM_BY_NAME.has(n)));
  const offerRows = $derived(plan && shown.length ? run.members.map((m, i) => ({ m, i })).filter((x) => x.m.mon && x.m.kind !== 'cpu').map((x) => ({ ...x, r: adv.adviseItems(x.m.mon!, HP_FRAC[x.m.hp], shown, plan, x.m.item, adv.memberPP(x.m), x.m.status) })) : []);
  let other = $state(false);
  const extra = $derived(run.offeredItems.filter((n) => !POOL_NAMES.includes(n)));
  const extraAdvice = $derived(plan && extra.length ? people.map((p) => ({ ...p, x: adv.adviseItems(p.m.mon!, HP_FRAC[p.m.hp], extra, plan, p.m.item, adv.memberPP(p.m)) })) : []);
</script>

{#if offerRows.length}
  {#each offerRows as p (p.m.id)}
    <div class="rw">
      <div class="dm-row" style="justify-content:space-between"><b>{run.name(p.i)}</b><span class="dm-note">{p.m.item ? `holding ${p.m.item}` : 'no item'}</span></div>
      {#if p.r.best}
        <div class="dm-banner go"><b class="big">Take {p.r.best.item}</b>{p.r.best.text} (+{p.r.best.gain.toFixed(1)})</div>
      {:else}
        <div class="dm-banner no"><b class="big">Skip the items</b>None of these beats {p.m.item ?? 'going without'}.</div>
      {/if}
      <ol class="ir">
        {#each p.r.rows as r, k (r.item)}
          <li class:none={r.gain < 0.5}>
            <button type="button" class:on={p.m.item === r.item} onclick={() => run.giveItem(p.i, p.m.item === r.item ? null : r.item)} title={r.text}>
              <span class="k">{k + 1}</span><b>{r.item}</b><span class="g">{r.gain >= 0 ? '+' : ''}{r.gain.toFixed(1)}</span>
            </button>
          </li>
        {/each}
      </ol>
    </div>
  {/each}
{:else}
{#each people as p (p.m.id)}
  <div class="rw">
    <div class="dm-row" style="justify-content:space-between"><b>{run.name(p.i)}</b><span class="dm-note">{p.m.item ? `holding ${p.m.item}` : 'no item'} · tap the one you take</span></div>
    <ol class="ir">
      {#each p.r.rows as r, k (r.item)}
        <li class:none={r.gain < 0.5}>
          <button type="button" class:on={p.m.item === r.item} onclick={() => run.giveItem(p.i, p.m.item === r.item ? null : r.item)} title={r.text}>
            <span class="k">{k + 1}</span><b>{r.item}</b><span class="g">{r.gain >= 0 ? '+' : ''}{r.gain.toFixed(1)}</span>
          </button>
        </li>
      {/each}
    </ol>
    {#if p.m.item && !p.r.rows.some((r) => r.gain >= 0.5)}<div class="dm-note">Nothing beats {p.m.item}: skip the Backpacker (B).</div>{/if}
  </div>
{/each}
{/if}
<button type="button" class="dm-btn sm" onclick={() => (other = !other)}>{other ? 'Hide' : 'Offered something not on this list?'}</button>
{#if other}
  <div style="margin-top:8px"><ItemPicker chosen={run.offeredItems} onchange={(n) => (run.offeredItems = n)} /></div>
  {#each extraAdvice as p (p.m.id)}
    {#each p.x.rows as r (r.item)}<div class="dm-note">{run.name(p.i)}: <b>{r.item}</b> {r.gain >= 0 ? '+' : ''}{r.gain.toFixed(1)} · {r.text}</div>{/each}
  {/each}
{/if}

<style>
  .rw { padding: 8px 10px; border: 1px solid var(--line); border-radius: 10px; margin: 6px 0; background: #121a2c; }
  .ir { list-style: none; margin: 6px 0 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
  .ir li.none { opacity: 0.5; }
  .ir button { all: unset; box-sizing: border-box; width: 100%; display: flex; gap: 6px; align-items: center; padding: 6px 8px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); cursor: pointer; font-size: 13px; }
  .ir button.on { border-color: var(--acc); background: #27355f; }
  .k { color: var(--mut); font-size: 11px; width: 16px; }
  .g { margin-left: auto; font-size: 11px; color: var(--mut); }
</style>
