<script lang="ts">
  import { asset } from '#lib/config';
  let { file, size = 36, shiny = true }: { file: string | null; size?: number; shiny?: boolean } = $props();
  const kind = $derived(shiny ? 'shiny' : 'normal');
  const url = $derived(file ? asset(`assets/sprites/home/${kind}/${file.split('/').pop()}`) : '');
  // some species only have a standard-size sprite; fall back once
  function fb(e: Event) { const t = e.currentTarget as HTMLImageElement; if (!t.dataset.fb) { t.dataset.fb = '1'; t.src = t.src.replace('/sprites/home/', '/sprites/'); } }
</script>

{#if file}<img src={url} alt="" width={size} height={size} onerror={fb} />{:else}<span style="display:inline-block;width:{size}px"></span>{/if}
