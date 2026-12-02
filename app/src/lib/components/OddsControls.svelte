<script lang="ts">
  import Toggle from './Toggle.svelte';
  import { charm } from '#lib/stores';
  import { ROLLS, DEFAULT_DENOM, type OddsInput } from '#lib/odds';
  import { gameOdds, type Boost } from '#lib/hunts/types';

  /** The boosts that apply in the chosen game; toggles for the rest are hidden. `syncCharm` keeps the site-wide Shiny Charm switch in step. */
  let { game, odds = $bindable(), syncCharm = true, only }: { game: string; odds: OddsInput; syncCharm?: boolean; only?: Boost[] } = $props();
  /** `only` narrows the list further, e.g. the breeding page shows just the boosts that apply to eggs. */
  const boosts = $derived(gameOdds(game).boosts.filter((b) => !only || only.includes(b)));
  const custom = $derived(game === 'other');

  function flip(k: 'charm' | 'masuda' | 'sparkling') {
    odds[k] = !odds[k];
    if (k === 'charm' && syncCharm) charm.set(!!odds.charm);
  }
  const tier = $derived(odds.outbreak ?? 0);
</script>

<div class="ctl">
  {#if boosts.includes('charm')}
    <Toggle on={!!odds.charm} label="Shiny Charm" sub="+{ROLLS.charm} shiny rolls" onclick={() => flip('charm')} />
  {/if}
  {#if boosts.includes('masuda')}
    <Toggle on={!!odds.masuda} label="Masuda method" sub="+{ROLLS.masuda} rolls: parents from different real-world languages (eggs)" onclick={() => flip('masuda')} />
  {/if}
  {#if boosts.includes('sparkling')}
    <Toggle on={!!odds.sparkling} label="Sparkling Power Lv. 3" sub="+{ROLLS.sparkling} rolls for the matching type (Scarlet/Violet sandwich)" onclick={() => flip('sparkling')} />
  {/if}
  {#if boosts.includes('outbreak')}
    <div class="fld">
      <span>Mass outbreak defeats</span>
      <div class="seg">
        {#each ROLLS.outbreak as r, i}
          <button type="button" class:on={tier === r} onclick={() => (odds.outbreak = r)}>{i === 0 ? 'Under 30' : i === 1 ? '30+' : '60+'} <small>{r ? `+${r}` : '+0'}</small></button>
        {/each}
      </div>
    </div>
  {/if}

  <div class="two">
    <label class="fld">Extra shiny rolls
      <input type="number" min="0" step="1" value={odds.extra ?? 0} oninput={(e) => (odds.extra = Math.max(0, Math.floor(+e.currentTarget.value || 0)))} />
      <small>Anything else that adds rolls.</small>
    </label>
    <label class="fld">Base odds: 1 in
      <input type="number" min="1" step="1" value={odds.denom ?? DEFAULT_DENOM} oninput={(e) => (odds.denom = Math.max(1, Math.floor(+e.currentTarget.value || DEFAULT_DENOM)))} />
      <small>{custom ? 'For any other game.' : 'Leave at 4096 for Gen 6 and later.'}</small>
    </label>
  </div>
</div>

<style>
  .ctl { display: grid; gap: 8px; }
  .fld { display: grid; gap: 4px; font-size: 12px; color: var(--mut); }
  .fld input { padding: 8px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); width: 100%; font: inherit; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .seg button small { color: inherit; opacity: 0.75; }
</style>
