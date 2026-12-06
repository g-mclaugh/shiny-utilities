<script lang="ts">
  import type { Snippet } from 'svelte';
  import { lockScroll } from '#lib/scrolllock';
  /** A modal dialog: closes on Escape or a click outside, keeps keyboard focus inside, locks the page behind it and gives focus back when it closes. */
  let { title, onclose, children, width = 520 }: { title: string; onclose: () => void; children: Snippet; width?: number } = $props();
  let box: HTMLElement;
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
  $effect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const unlock = lockScroll();
    // On a phone, focusing a text box opens the keyboard over the dialog, so only focus the dialog itself there.
    const touch = matchMedia('(pointer: coarse)').matches;
    (touch ? box : (box.querySelector<HTMLElement>('[autofocus],input[type=text],input[type=search]') ?? box.querySelector<HTMLElement>(FOCUSABLE) ?? box)).focus({ preventScroll: true });
    return () => { unlock(); prevFocus?.focus?.({ preventScroll: true }); };
  });
  function key(e: KeyboardEvent) {
    if (e.key === 'Escape') { e.stopPropagation(); onclose(); return; }
    if (e.key !== 'Tab') return;
    const f = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.offsetParent !== null);
    if (!f.length) { e.preventDefault(); return; }
    const first = f[0], last = f[f.length - 1], at = document.activeElement;
    if (e.shiftKey && (at === first || at === box)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  }
</script>

<svelte:window onkeydown={key} />
<div class="back" role="presentation" onmousedown={(e) => e.target === e.currentTarget && onclose()}>
  <div class="dlg" role="dialog" aria-modal="true" aria-label={title} tabindex="-1" bind:this={box} style="width:min({width}px,100%)">
    {@render children()}
  </div>
</div>

<style>
  .back { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.6); display: grid; place-items: center; z-index: 3000; padding: 12px; overscroll-behavior: contain; }
  .dlg { max-height: 92vh; max-height: calc(100dvh - 24px); overflow-y: auto; overflow-x: hidden; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; touch-action: pan-y; background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 16px; outline: none; }
  /* on a phone the dialog rises from the bottom like a sheet, clear of the home indicator */
  @media (max-width: 640px) {
    .back { place-items: end center; padding: 8px 8px 0; }
    .dlg { width: 100% !important; max-height: calc(100dvh - 16px); border-radius: 16px 16px 0 0; padding: 16px 14px calc(18px + env(safe-area-inset-bottom)); }
  }
</style>
