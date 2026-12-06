<script lang="ts">
  import type { Snippet } from 'svelte';
  /** A modal dialog: closes on Escape or a click outside, keeps keyboard focus inside, locks the page behind it and gives focus back when it closes. */
  let { title, onclose, children, width = 520 }: { title: string; onclose: () => void; children: Snippet; width?: number } = $props();
  let box: HTMLElement;
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
  $effect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    (box.querySelector<HTMLElement>('[autofocus],input[type=text],input[type=search]') ?? box.querySelector<HTMLElement>(FOCUSABLE) ?? box).focus();
    return () => { document.body.style.overflow = prevOverflow; prevFocus?.focus?.(); };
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
  .back { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.6); display: grid; place-items: center; z-index: 3000; padding: 12px; }
  .dlg { max-height: 92vh; overflow: auto; overscroll-behavior: contain; background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 16px; outline: none; }
</style>
