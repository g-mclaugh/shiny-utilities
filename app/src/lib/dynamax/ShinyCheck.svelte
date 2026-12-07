<script lang="ts">
  import Sprite from '#lib/components/Sprite.svelte';
  import { displayName } from './calc';
  import { spriteFile } from './types';
  import type { Run } from './run.svelte';
  let { run }: { run: Run } = $props();
  const adv = $derived(run.advisor!);
  // everything you could leave with: each Pokémon beaten (the boss last) plus whatever the team is holding now
  const list = $derived.by(() => {
    const ids = [...run.battled];
    for (const m of run.members) if (m.mon && !ids.includes(m.mon)) ids.push(m.mon);
    return ids.map((id) => adv.mon(id)).filter((m) => !!m);
  });
</script>

<section class="dm-card">
  <h3>Run complete 🎉 Any shinies?</h3>
  <p class="dm-sub">Shininess is only decided now, on the keep screen. Compare each one with its normal and shiny look; colour differences can be subtle, so check the summary if unsure.</p>
  <div class="sc">
    <span class="h"></span><span class="h">Normal</span><span class="h">Shiny ✨</span>
    {#each list as m (m.id)}
      <span class="nm">{displayName(m).replace(' (G-Max)', '')}{#if m.boss}<br /><span class="dm-note">boss</span>{/if}</span>
      <span class="im"><Sprite file={spriteFile(m)} size={72} shiny={false} /></span>
      <span class="im sh"><Sprite file={spriteFile(m)} size={72} shiny={true} /></span>
    {/each}
  </div>
  <p class="dm-note">Tap “New run” at the top to start again.</p>
</section>

<style>
  .sc { display: grid; grid-template-columns: 1fr auto auto; gap: 6px 10px; align-items: center; }
  .h { font-size: 12px; color: var(--mut); text-align: center; }
  .nm { font-weight: 700; font-size: 14px; }
  .im { background: #121a2c; border: 1px solid var(--line); border-radius: 12px; padding: 4px; display: flex; justify-content: center; }
  .im.sh { border-color: #b8860b; }
</style>
