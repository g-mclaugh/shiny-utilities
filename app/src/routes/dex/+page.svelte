<script lang="ts">
  import { resolve } from '$app/paths';
  import { saveMon, shinyDefault, trainerName, newMon } from '#lib/collection/store';
  import type { Mon } from '#lib/collection/types';
  import MonEditor from '#lib/collection/MonEditor.svelte';
  // The dex tracker ships with this site (static/dex-tracker) and shares this origin, so its saved progress is shared with these tools.
  const SRC = resolve('/dex-tracker/' as any, {}) + '?v=9';
  let adding = $state<Mon | null>(null);
  let frame: HTMLIFrameElement;

  // The tracker asks for the shared "add to collection" form for a Pokémon, so it looks the same here as on My collection.
  $effect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame?.contentWindow || e.data?.type !== 'sv-add') return;
      const d = e.data;
      adding = newMon({ dex: +d.dex || 0, species: String(d.species ?? ''), form: String(d.form ?? ''), gender: d.gender === 'F' || d.gender === 'M' ? d.gender : '', shiny: typeof d.shiny === 'boolean' ? d.shiny : $shinyDefault, ot: $trainerName, location: typeof d.location === 'string' ? d.location : '' });
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  });
  function save(m: Mon) {
    saveMon(m); adding = null;
    frame?.contentWindow?.postMessage({ type: 'sv-saved' }, location.origin); // storage events do not reach the frame from this same document tree on every browser
  }
</script>

<svelte:head><title>My dex · Shiny Utilities</title></svelte:head>

<iframe bind:this={frame} title="Shiny living dex" src={SRC}></iframe>
{#if adding}<MonEditor bind:mon={adding} onsave={save} onclose={() => (adding = null)} />{/if}

<style>
  iframe { display: block; width: 100%; height: calc(100vh - 53px); border: 0; background: #0b1020; }
</style>
