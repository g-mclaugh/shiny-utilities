<script lang="ts">
  import { obLog, emptyLog, type LogEntry } from '#lib/outbreak/stores';
  let { n }: { n: string | null } = $props();
  const cur = $derived<LogEntry>((n && $obLog[n]) || emptyLog());
  const edit = (f: (l: LogEntry) => void) => { if (!n) return; obLog.update((all) => { const l = { ...(all[n] ?? emptyLog()) }; f(l); return { ...all, [n]: l }; }); };
  const skip = () => edit((l) => { l.skips++; l.lastHit = false; });
  const hit = () => edit((l) => { l.hits++; l.lastHit = true; });
  const undo = () => edit((l) => { if (l.lastHit && l.hits) l.hits--; else if (l.skips) l.skips--; l.lastHit = false; });
</script>

<div class="card" style="margin-top:0">
  <div class="note">
    {#if n}<b>{cur.skips}</b> date skips · <b>{cur.hits}</b> outbreaks seen{#if cur.skips} · {((cur.hits / cur.skips) * 100).toFixed(1)}% per skip{/if}{:else}Pick a Pokémon first.{/if}
  </div>
  <div class="ctr"><button class="chip" onclick={skip}>+1 date skip</button><button class="chip" onclick={hit}>+1 outbreak seen</button><button class="chip" onclick={undo}>undo</button></div>
  <div class="note" style="margin-top:6px">Tip: note your sandwich and where you stood in the box below; it saves in this browser.</div>
  <textarea rows="2" placeholder="e.g. Water Lv2, stood north of Crystal Pool" value={cur.note} oninput={(e) => edit((l) => (l.note = e.currentTarget.value))}></textarea>
</div>

<style>
  .ctr { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
  textarea { width: 100%; margin-top: 4px; padding: 6px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel2); color: var(--txt); font: inherit; }
</style>
