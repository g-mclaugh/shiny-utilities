<script lang="ts">
  let { value = $bindable(''), placeholder = 'Pokémon name or dex number' }: { value?: string; placeholder?: string } = $props();
</script>

<input class="search" {placeholder} bind:value />
