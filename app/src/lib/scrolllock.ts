/**
 * Stops the page behind a dialog from scrolling. iOS Safari ignores `overflow: hidden` on the body,
 * so the page is pinned with position: fixed and put back where it was when the last lock is released.
 */
let locks = 0;
let saved = { y: 0, top: '', position: '', width: '', overflow: '' };

export function lockScroll(): () => void {
  if (typeof document === 'undefined') return () => {};
  const b = document.body;
  if (locks++ === 0) {
    saved = { y: window.scrollY, top: b.style.top, position: b.style.position, width: b.style.width, overflow: b.style.overflow };
    b.style.position = 'fixed';
    b.style.top = `-${saved.y}px`;
    b.style.width = '100%';
    b.style.overflow = 'hidden';
  }
  let done = false;
  return () => {
    if (done) return;
    done = true;
    if (--locks === 0) {
      b.style.position = saved.position;
      b.style.top = saved.top;
      b.style.width = saved.width;
      b.style.overflow = saved.overflow;
      window.scrollTo(0, saved.y);
    }
  };
}
