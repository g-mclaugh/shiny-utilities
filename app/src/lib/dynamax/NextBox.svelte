<script lang="ts">
  import { TYPE_LIST, cap } from '#lib/types';
  import TypeChip from '#lib/components/TypeChip.svelte';
  import MonPicker from './MonPicker.svelte';
  import type { Advisor } from './advisor';
  import type { NextInfo } from './types';
  let { advisor, next, onchange, label = 'The next regular Pokémon' }: { advisor: Advisor; next: NextInfo; onchange: (n: NextInfo) => void; label?: string } = $props();
</script>

<div>
  <div class="dm-note" style="margin-bottom:6px"><b>{label}</b> (optional). Its species if you can see it, otherwise just its type.</div>
  <MonPicker {advisor} value={next.mon ?? null} onpick={(id) => onchange({ mon: id, type: null })} placeholder="Species, if shown…" />
  {#if !next.mon}
    <div class="dm-row" style="margin-top:8px">
      <span class="dm-note">Type:</span>
      {#each TYPE_LIST as t}
        <button type="button" class="tb" class:on={next.type === t} aria-pressed={next.type === t} title={cap(t)} onclick={() => onchange({ mon: null, type: next.type === t ? null : t })}><TypeChip {t} /></button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .tb { all: unset; cursor: pointer; border-radius: 8px; padding: 2px; opacity: 0.55; }
  .tb.on { opacity: 1; outline: 2px solid var(--acc); }
  .tb:hover { opacity: 1; }
</style>
