<script lang="ts">
  import MonPicker from './MonPicker.svelte';
  import { displayName } from './calc';
  import type { Run } from './run.svelte';
  let { run }: { run: Run } = $props();
  const adv = $derived(run.advisor!);
  const plan = $derived(run.plan());
  const sci = $derived(plan ? adv.adviseScientist(run.members, plan) : null);
  const idx = (id: string) => run.members.findIndex((m) => m.id === id);
  let got = $state<number | null>(null);
</script>

{#if sci}
  {#if sci.verdict === 'none'}
    <div class="dm-banner no"><b class="big">Skip</b>Nobody on the team is a person with a Pokémon set.</div>
  {:else if sci.verdict === 'pass'}
    <div class="dm-banner no"><b class="big">Skip the scientist</b>A random rental is unlikely to beat what you have ({Math.round(sci.top!.better * 100)}% chance for {run.name(idx(sci.top!.member.id))}).</div>
  {:else}
    <div class="dm-banner go"><b class="big">Swap: {run.name(idx(sci.top!.member.id))} should trade</b>{Math.round(sci.top!.better * 100)}% chance the random rental is better{sci.top!.why.length ? `: ${sci.top!.why.join(', ')}` : ''}.{sci.verdict === 'maybe' ? ' A coin flip, so only if you feel lucky.' : ''}</div>
  {/if}
  {#each sci.rows as r (r.member.id)}
    {@const i = idx(r.member.id)}
    <div class="dm-row" style="justify-content:space-between;margin:4px 0">
      <span><b>{run.name(i)}</b> <span class="dm-note">{displayName(r.cur)}{r.member.kind === 'cpu' ? ' · CPU' : ''}</span></span>
      <span class="dm-row" style="gap:4px">
        <span class="dm-pill" class:good={r.better >= 0.6} class:bad={r.better < 0.45}>{Math.round(r.better * 100)}%</span>
        <button type="button" class="dm-btn sm" onclick={() => (got = got === i ? null : i)}>{i === 0 ? 'I traded' : 'Traded'}</button>
      </span>
    </div>
    {#if got === i}
      <MonPicker advisor={adv} value={null} onpick={(id) => { if (id) { run.swapIn(i, id); got = null; run.eventDone = true; } }} placeholder="What did they get?" />
    {/if}
  {/each}
  <p class="dm-note">Tap “Traded” for whoever swapped (a CPU too, if nobody else took it). You only see the rental after agreeing, and only one person can trade per scientist. The percentage is the share of rentals that would beat what each person has now (HP and PP included).</p>
{/if}
