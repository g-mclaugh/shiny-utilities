<script lang="ts">
  import { fetchScreen, importPick, importRoute, importBattle } from './screenImport';
  import type { Run } from './run.svelte';
  /** "Import from screen": one tap reads what the screen bridge on your PC last saw and fills in the current tab. */
  let { run, what }: { run: Run; what: 'pick' | 'route' | 'battle' } = $props();
  let msg = $state('');
  let busy = $state(false);
  async function go() {
    busy = true; msg = '';
    try {
      const s = await fetchScreen();
      const did = what === 'pick' ? importPick(run, s) : what === 'route' ? importRoute(run, s) : importBattle(run, s);
      msg = did.length ? `Filled in: ${did.join(' · ')}` : `Nothing new to read (last screen: ${s.screen}).`;
    } catch {
      msg = 'Could not reach the screen bridge. Is it running on this computer (tools/screen_bridge)?';
    }
    busy = false;
  }
</script>

<div class="dm-row" style="gap:8px">
  <button type="button" class="dm-btn sm" disabled={busy} onclick={go}>📺 Import from screen</button>
  {#if msg}<span class="dm-note" aria-live="polite">{msg}</span>{/if}
</div>
