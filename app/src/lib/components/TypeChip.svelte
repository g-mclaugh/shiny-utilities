<script lang="ts">
  import { TCOL } from '#lib/types';
  import { asset } from '#lib/config';
  let { t, icon = false }: { t: string; icon?: boolean } = $props();
</script>

<span class="tchip" class:wi={icon} style="background:{TCOL[t]}">{#if icon}<img src={asset(`types/${t.toLowerCase()}.png`)} alt="" width="14" height="14" />{/if}{t}</span>

<style>
  .wi { display: inline-flex; align-items: center; gap: 4px; padding-left: 3px; }
  .wi img { display: block; width: 14px; height: 14px; max-width: none; border-radius: 50%; flex: none; }
</style>
