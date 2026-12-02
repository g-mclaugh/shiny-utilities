<script lang="ts">
  import Toggle from '#lib/components/Toggle.svelte';
  import { combo } from '#lib/chain/store';
  import { charm } from '#lib/stores';
  import { COMBO_TIERS, comboOdds, comboRolls, tierIndex, toNextTier, bumpCount } from '#lib/chain/logic';
  import { cumulative, fmtN, fmtPct } from '#lib/odds';
  import { resolve } from '$app/paths';

  const opts = $derived({ lure: $combo.lure, charm: $charm });
  const o = $derived(comboOdds($combo.combo, opts));
  const tier = $derived(tierIndex($combo.combo));
  const next = $derived(toNextTier($combo.combo));
  const found = $derived(cumulative($combo.encounters, o.p));
  const setCombo = (n: number) => combo.update((c) => ({ ...c, combo: bumpCount(n, 0) }));
  const bumpEnc = (by: number) => combo.update((c) => ({ ...c, encounters: bumpCount(c.encounters, by) }));

  // Catch or wait after 31: the shiny boost only applies to the next spawn of your species, so waiting runs on base odds.
  let catchSec = $state(30);
  let waitSec = $state(20);
  const pBoost = $derived(comboOdds(31, opts).p);
  const pBase = $derived(comboOdds(0, opts).p);
  const perHour = (sec: number, p: number) => (sec > 0 ? (3600 / sec) * p : 0);
  const catchRate = $derived(perHour(catchSec, pBoost));
  const waitRate = $derived(perHour(waitSec, pBase));
  /** Waiting wins only if you can see a new spawn this often (seconds) or faster. */
  const breakEven = $derived(catchSec * (pBase / pBoost));
  const fmtRate = (n: number) => (n >= 10 ? n.toFixed(0) : n.toFixed(1));
</script>

<svelte:head><title>Catch combo · Shiny Utilities</title></svelte:head>

<div class="page">
  <h1 style="font-size:20px">Catch combo <span class="tag">Let's Go, Pikachu! / Eevee!</span></h1>
  <div class="note">Keep catching the same species. The combo raises the shiny chance of the next Pokémon of that species that spawns, in steps at 11, 21 and 31. A Lure adds 1 roll and the Shiny Charm adds 2. Saved in this browser.</div>
  <div class="note warn"><b>The boost is for the next spawn only.</b> Because of a quirk in the game, reaching 31 does not lock the odds in. Only the next spawn after a catch gets them, so you have to keep catching to keep them. If you stop and wait for a shiny to appear, every spawn uses the normal odds, even though your combo is still there. The combo does still keep your species spawning more often (at 31+, about half of spawns are your species), which is why waiting can sometimes be worth it. See the catch-or-wait estimate below.</div>

  <div class="grid">
    <section class="card">
      <div class="lbl">Combo</div>
      <div class="big">{$combo.combo}</div>
      <div class="note">Tier {COMBO_TIERS[tier].label}{next > 0 ? ` · ${next} more catch${next === 1 ? '' : 'es'} to the next tier` : ' · top tier'}</div>
      <div class="btns">
        <button class="chip prim" type="button" onclick={() => setCombo($combo.combo + 1)}>+1 Caught</button>
        <button class="chip" type="button" onclick={() => setCombo($combo.combo - 1)}>−1</button>
        <button class="chip bad" type="button" onclick={() => combo.update((c) => ({ ...c, combo: 0, encounters: 0 }))}>Combo broke</button>
      </div>
      <label class="here">Set combo to
        <input type="number" min="0" step="1" value={$combo.combo} oninput={(e) => setCombo(+e.currentTarget.value || 0)}
        onchange={(e) => (e.currentTarget.value = String($combo.combo))} />
      </label>

      <h2>Boosts</h2>
      <div class="ctl">
        <Toggle on={$combo.lure} label="Lure" sub="+1 shiny roll (Lure, Super Lure or Max Lure)" onclick={() => combo.update((c) => ({ ...c, lure: !c.lure }))} />
        <Toggle on={$charm} label="Shiny Charm" sub="+2 shiny rolls" onclick={() => charm.update((v) => !v)} />
      </div>
    </section>

    <section class="card">
      <div class="big">1 in {fmtN(o.one)}</div>
      <div class="note">per spawn · {(o.p * 100).toFixed(2)}% · {comboRolls($combo.combo, opts)} roll{comboRolls($combo.combo, opts) === 1 ? '' : 's'}</div>

      <h2>Spawns at this combo</h2>
      <div class="btns">
        <button class="chip" type="button" onclick={() => bumpEnc(1)}>+1 spawn</button>
        <button class="chip" type="button" onclick={() => bumpEnc(-1)}>−1</button>
        <button class="chip" type="button" onclick={() => combo.update((c) => ({ ...c, encounters: 0 }))}>Reset</button>
      </div>
      <div class="note">Spawns counted: <b>{$combo.encounters}</b>{#if $combo.encounters > 0} · a <b>{fmtPct(found)}</b> chance of a shiny by now{/if}.</div>

      <h2>Odds by tier with your boosts</h2>
      <table class="mk">
        <thead><tr><th>Combo</th><th class="r">Per spawn</th></tr></thead>
        <tbody>
          {#each COMBO_TIERS as t, i}
            <tr class:cur={i === tier}><td>{t.label}</td><td class="r">1 in {fmtN(comboOdds(t.min, opts).one)}</td></tr>
          {/each}
        </tbody>
      </table>
      <div class="note">These per-spawn odds apply to the <b>first spawn after each catch</b>. If you wait instead of catching, use the 0–10 row.</div>
      <div class="note">Rolls are compounded like everywhere else on this site, so a figure can differ by a hair from guides that divide 4096 by the roll count (for example 1 in 342 here against their 341.3).</div>
    </section>
  </div>

  <section class="card" style="margin-top:14px">
    <h2 style="margin-top:0">After 31: keep catching or wait?</h2>
    <div class="note">At 31 and above, each catch gives the next spawn <b>1 in {fmtN(comboOdds(31, opts).one)}</b>. Waiting for a spawn to appear gives <b>1 in {fmtN(comboOdds(0, opts).one)}</b>. So a catch is worth about <b>{(pBoost / pBase).toFixed(1)}× a waited spawn</b>. Waiting only wins when you see new spawns of your species much faster than you can catch one. Put in your own timings:</div>
    <div class="est">
      <label>Seconds per catch (spawn to caught) <input type="number" min="1" step="1" bind:value={catchSec} /></label>
      <label>Seconds per new spawn when waiting <input type="number" min="1" step="1" bind:value={waitSec} /></label>
    </div>
    <table class="mk">
      <thead><tr><th>Plan</th><th class="r">Shinies per hour</th><th class="r">Hours per shiny</th></tr></thead>
      <tbody>
        <tr class:cur={catchRate >= waitRate}><td>Keep catching</td><td class="r">{fmtRate(catchRate)}</td><td class="r">{catchRate > 0 ? (1 / catchRate).toFixed(1) : '–'}</td></tr>
        <tr class:cur={waitRate > catchRate}><td>Wait for spawns</td><td class="r">{fmtRate(waitRate)}</td><td class="r">{waitRate > 0 ? (1 / waitRate).toFixed(1) : '–'}</td></tr>
      </tbody>
    </table>
    <div class="note">Waiting only comes out ahead if you see a new spawn of your species every <b>{breakEven.toFixed(1)} s</b> or faster. The timings here are placeholders to change, not measured values. A Lure puts several spawns on screen at once, which makes waiting look better than it is when each one only gets the normal odds. For rarer Pokémon the wait for a spawn takes most of the time in both plans, so the two timings end up close and catching wins by the full ratio.</div>
  </section>

  <div class="note" style="margin-top:12px">The combo carries across routes, as long as you keep catching the same species (Nintendo Life). Tiers and Lure/Charm rolls, the same-species spawn chance and the next-spawn-only rule from <a href="https://www.serebii.net/letsgopikachueevee/shinypokemon.shtml" target="_blank" rel="noopener">Serebii</a>, cross-checked with Bulbapedia, Smogon and Nintendo Life. Found one? <a href={resolve('/collection', {})}>Add it to My collection</a>.</div>
</div>

<style>
  .page { padding: 18px; max-width: 980px; margin: 0 auto; }
  .tag { font-size: 12px; font-weight: 600; color: var(--mut); margin-left: 6px; }
  .grid { display: grid; grid-template-columns: minmax(280px, 380px) 1fr; gap: 14px; margin-top: 12px; align-items: start; }
  @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } }
  .card { padding: 14px; }
  .lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--mut); }
  .big { font-size: 34px; font-weight: 800; color: var(--gold); line-height: 1.1; }
  .btns { display: flex; gap: 8px; flex-wrap: wrap; margin: 10px 0; }
  .here { display: flex; align-items: center; gap: 8px; }
  .here input { width: 90px; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); font: inherit; }
  .mk { width: 100%; border-collapse: collapse; font-size: 13px; }
  .mk th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--mut); text-align: left; padding: 3px 6px; border-bottom: 1px solid var(--line); }
  .mk td { padding: 4px 6px; border-bottom: 1px solid #1f2a46; }
  .mk tr.cur td { background: #2a2540; color: var(--gold); font-weight: 700; }
  .r, .mk th.r { text-align: right; }
  .est { display: flex; gap: 14px; flex-wrap: wrap; margin: 10px 0; }
  .est label { display: grid; gap: 4px; font-size: 12px; color: var(--mut); }
  .est input { width: 120px; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); font: inherit; }
  .note.warn { border: 1px solid #b45309; background: rgba(180, 83, 9, 0.14); color: var(--txt); border-radius: 10px; padding: 10px 12px; margin-top: 10px; }
  h2 { font-size: 14px; }
  .page a { color: var(--acc); }
  .page a:hover { text-decoration: underline; }
  .chip.prim { background: var(--acc); color: #0b1020; border-color: transparent; font-weight: 700; }
  .chip.bad { border-color: #7f1d1d; color: #f87171; }
  .chip:disabled { opacity: 0.4; cursor: default; }
</style>
