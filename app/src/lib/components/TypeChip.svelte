<script lang="ts">
  import { TCOL } from '#lib/types';
  let { t }: { t: string } = $props();
</script>

<span class="tchip" style="background:{TCOL[t]}">{t}</span>
