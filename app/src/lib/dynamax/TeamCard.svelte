<script lang="ts">
  import MonPicker from './MonPicker.svelte';
  import HpChips from './HpChips.svelte';
  import type { Run } from './run.svelte';
  let { run }: { run: Run } = $props();
  const name = (i: number) => (i === 0 ? 'You' : run.members[i].kind === 'human' ? `Player ${i + 1}` : `CPU ${i + 1}`);
</script>

<section class="dm-card" aria-label="Your team">
  <h3>Your team</h3>
  <p class="dm-sub">Each person’s current Pokémon and how its HP bar looks. The advisor uses this for Dynamax, claiming and swap advice.</p>
  <div class="dm-grid">
    {#each run.members as m, i (m.id)}
      <div class="mem">
        <div class="dm-row" style="justify-content:space-between;margin-bottom:6px">
          <b>{name(i)}</b>
          {#if i > 0}
            <span class="dm-row" style="gap:4px" role="group" aria-label="Who controls this player">
              <button type="button" class="dm-btn sm" class:on={m.kind === 'human'} aria-pressed={m.kind === 'human'} onclick={() => (m.kind = 'human')}>Person</button>
              <button type="button" class="dm-btn sm" class:on={m.kind === 'cpu'} aria-pressed={m.kind === 'cpu'} onclick={() => (m.kind = 'cpu')}>CPU</button>
            </span>
          {/if}
        </div>
        <MonPicker advisor={run.advisor!} value={m.mon} onpick={(id) => { m.mon = id; if (id) m.hp = 'full'; }} placeholder={i === 0 ? 'Your Pokémon…' : 'Their Pokémon…'} />
        {#if m.mon}
          <div style="margin-top:8px"><HpChips value={m.hp} onchange={(h) => run.setHp(i, h)} /></div>
          {#if m.item}<div class="dm-note" style="margin-top:6px">Holding <b>{m.item}</b> <button type="button" class="dm-btn sm" onclick={() => (m.item = null)}>Remove</button></div>{/if}
        {/if}
      </div>
    {/each}
  </div>
  {#if run.allies > 0}<p class="dm-note" style="margin:10px 0 0">CPU teammates pick moves almost at random, so the advisor only ever suggests who should claim or trade among people.</p>{/if}
</section>

<style>
  .mem { background: #121a2c; border: 1px solid var(--line); border-radius: 12px; padding: 10px; }
</style>
