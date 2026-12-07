<script lang="ts">
  import Toggle from './Toggle.svelte';
  import { charm } from '#lib/stores';
  import { ROLLS, DEFAULT_DENOM, fmtN, type OddsInput } from '#lib/odds';
  import { gameOdds, methodOf, levelOf, isFixed, RESEARCH, DONUT, type Boost } from '#lib/oddsGames';

  /**
   * The method and boosts for the chosen game; anything the game or method doesn't have is hidden.
   * `syncCharm` keeps the site-wide Shiny Charm switch in step. `only` narrows the boosts further and
   * `lockMethod` fixes the method (the breeding planner uses both to show just the egg settings).
   */
  let { game, odds = $bindable(), syncCharm = true, only, lockMethod }: { game: string; odds: OddsInput; syncCharm?: boolean; only?: Boost[]; lockMethod?: string } = $props();
  const g = $derived(gameOdds(game));
  const m = $derived(methodOf(g, lockMethod ?? odds.method));
  const lv = $derived(levelOf(m, odds.level));
  const has = (b: Boost) => m.uses.includes(b) && (!only || only.includes(b));
  const custom = $derived(g.id === 'other');
  const fixed = $derived(isFixed(m));

  function flip(k: 'charm' | 'masuda' | 'sparkling' | 'lure') {
    odds[k] = !odds[k];
    if (k === 'charm' && syncCharm) charm.set(!!odds.charm);
  }
  function pick(id: string) { odds.method = id; odds.level = 0; }
  const tier = $derived(odds.outbreak ?? 0);
  const charmSub = $derived(lv?.p != null && lv.charmP != null ? `1 in ${fmtN(Math.round(1 / lv.charmP))} instead of 1 in ${fmtN(Math.round(1 / lv.p))}` : `+${g.charm ?? ROLLS.charm} shiny rolls`);
  const levelText = (l: { label: string; rolls?: number }) => (l.rolls != null && !m.levels?.some((x) => x.aura != null) ? `${l.label} (+${l.rolls})` : l.label);
</script>

<div class="ctl">
  {#if g.methods.length > 1 && !lockMethod}
    <div class="fld">
      <span>Method</span>
      <div class="seg">{#each g.methods as x (x.id)}<button type="button" class:on={m.id === x.id} onclick={() => pick(x.id)}>{x.label}</button>{/each}</div>
    </div>
  {/if}
  {#if m.note}<div class="hint">{m.note}</div>{/if}

  {#if m.levels && m.levels.length > 1}
    <div class="fld">
      <span>{m.levelLabel ?? 'Level'}</span>
      {#if m.levels.length <= 7}
        <div class="seg">{#each m.levels as l, i}<button type="button" class:on={lv === l} onclick={() => (odds.level = i)}>{levelText(l)}</button>{/each}</div>
      {:else}
        <select value={m.levels.indexOf(lv!)} onchange={(e) => (odds.level = +e.currentTarget.value)}>{#each m.levels as l, i}<option value={i}>{l.label}</option>{/each}</select>
      {/if}
    </div>
  {/if}

  {#if has('charm') && g.charm}
    <Toggle on={!!odds.charm} label="Shiny Charm" sub={charmSub} onclick={() => flip('charm')} />
  {/if}
  {#if has('masuda') && g.masuda}
    <Toggle on={!!odds.masuda} label="Masuda method" sub="+{g.masuda} rolls: parents from different real-world languages" onclick={() => flip('masuda')} />
  {/if}
  {#if has('sparkling')}
    <Toggle on={!!odds.sparkling} label="Sparkling Power Lv. 3" sub="+{ROLLS.sparkling} rolls for the matching type (Scarlet/Violet sandwich)" onclick={() => flip('sparkling')} />
  {/if}
  {#if has('outbreak')}
    <div class="fld">
      <span>Mass outbreak defeats</span>
      <div class="seg">
        {#each ROLLS.outbreak as r, i}
          <button type="button" class:on={tier === r} onclick={() => (odds.outbreak = r)}>{i === 0 ? 'Under 30' : i === 1 ? '30+' : '60+'} <small>{r ? `+${r}` : '+0'}</small></button>
        {/each}
      </div>
    </div>
  {/if}
  {#if has('lure')}
    <Toggle on={!!odds.lure} label="Lure" sub="+1 shiny roll while it lasts" onclick={() => flip('lure')} />
  {/if}
  {#if has('research')}
    <div class="fld">
      <span>Pokédex research level</span>
      <div class="seg">{#each RESEARCH as r, i}<button type="button" class:on={(odds.research ?? 0) === i} onclick={() => (odds.research = i)}>{r.label} <small>+{r.rolls}</small></button>{/each}</div>
    </div>
  {/if}
  {#if has('donut')}
    <div class="fld">
      <span>Shiny Power (donut) for the Pokémon's type</span>
      <div class="seg">{#each DONUT as r, i}<button type="button" class:on={(odds.donut ?? 0) === i} onclick={() => (odds.donut = i)}>{r.label} <small>+{r.rolls}</small></button>{/each}</div>
    </div>
  {/if}

  {#if !fixed}
    <div class="two" class:one={!custom}>
      <label class="fld">Extra shiny rolls
        <input type="number" min="0" step="1" value={odds.extra ?? 0} oninput={(e) => (odds.extra = Math.max(0, Math.floor(+e.currentTarget.value || 0)))} />
        <small>Anything else that adds rolls.</small>
      </label>
      {#if custom}
        <label class="fld">Base odds: 1 in
          <input type="number" min="1" step="1" value={odds.denom ?? DEFAULT_DENOM} oninput={(e) => (odds.denom = Math.max(1, Math.floor(+e.currentTarget.value || DEFAULT_DENOM)))} />
          <small>For any other game.</small>
        </label>
      {/if}
    </div>
  {/if}
  {#if g.note}<div class="hint">{g.note}</div>{/if}
</div>

<style>
  .ctl { display: grid; gap: 8px; }
  .fld { display: grid; gap: 4px; font-size: 12px; color: var(--mut); }
  .fld input, .fld select { padding: 8px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); width: 100%; font: inherit; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .two.one { grid-template-columns: 1fr; }
  .seg button small { color: inherit; opacity: 0.75; }
  .hint { font-size: 12px; color: var(--mut); line-height: 1.4; }
</style>
