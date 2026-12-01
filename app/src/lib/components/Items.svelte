<script lang="ts">
  import Icon from './Icon.svelte';
  // names: every ingredient on the sandwich; extras: those that are only filler (every player needs ≥1 filling and 1 condiment)
  let { names, extras = [] }: { names: string[]; extras?: string[] } = $props();
  const count = (l: string[]) => { const m: Record<string, number> = {}; l.forEach((n) => (m[n] = (m[n] ?? 0) + 1)); return m; };
  const real = $derived.by(() => { const c = count(names), e = count(extras); for (const n in e) c[n] -= e[n]; return Object.entries(c).filter(([, v]) => v > 0); });
  const extra = $derived(Object.entries(count(extras)));
</script>

{#each real as [n, v]}<span class="ri"><Icon name={n} />{n}{v > 1 ? ` ×${v}` : ''}</span>{/each}
{#each extra as [n, v]}<span class="ri x"><Icon name={n} />{n}{v > 1 ? ` ×${v}` : ''}<i>extra</i></span>{/each}
