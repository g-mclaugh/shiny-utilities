import { writable } from 'svelte/store';

export interface ToastAction { label: string; fn: () => void }
export interface Toast { id: number; msg: string; action?: ToastAction }

/** Small confirmation messages at the bottom of the screen, optionally with an Undo button. */
export const toasts = writable<Toast[]>([]);
let seq = 0;
export function dismissToast(id: number) { toasts.update((l) => l.filter((t) => t.id !== id)); }
export function toast(msg: string, action?: ToastAction, ms = action ? 8000 : 3500): number {
  const id = ++seq;
  toasts.update((l) => [...l, { id, msg, action }].slice(-3));
  if (typeof setTimeout !== 'undefined') setTimeout(() => dismissToast(id), ms);
  return id;
}
