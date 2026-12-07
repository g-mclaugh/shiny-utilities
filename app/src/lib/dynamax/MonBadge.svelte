<script lang="ts">
  import Sprite from '#lib/components/Sprite.svelte';
  import { ownsMon } from '#lib/dex/stores';
  import TypeChip from '#lib/components/TypeChip.svelte';
  import { displayName } from './calc';
  import { spriteFile } from './types';
  import type { Mon } from './types';
  let { mon, size = 44, sub = '' }: { mon: Mon; size?: number; sub?: string } = $props();
</script>

<div class="dm-mon">
  <Sprite file={spriteFile(mon)} {size} shiny={false} />
  <div style="min-width:0">
    <div class="nm">{displayName(mon)}{#if $ownsMon(mon.dex, mon.form)} <span class="ownmk" title="You have this shiny">✓</span>{/if} <span class="dm-note">Lv {mon.level}</span></div>
    <div class="tp">{#each mon.types as t}<TypeChip {t} icon />{/each}</div>
    {#if sub}<div class="dm-note" style="margin-top:2px">{sub}</div>{/if}
  </div>
</div>
