<script lang="ts">
  import { asset } from '#lib/config';
  import { slug } from '#lib/types';
  let { name }: { name: string } = $props();
</script>

<img class="ic" src={asset(`assets/ingredients/${slug(name)}.png`)} alt="" onerror={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} />
