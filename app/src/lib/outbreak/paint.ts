import { N } from './constants';
import { edge } from './grid';
import type { Shade, Stand } from './model';

const col = (r: number, g: number, b: number, a: number) => (a << 24) | (b << 16) | (g << 8) | r;
const PINK = col(236, 72, 153, 95), PINKE = col(190, 24, 93, 230), IND = col(91, 75, 255, 80), INDE = col(60, 45, 220, 235);

/** Render the pink (species) and indigo (stand-near) masks to a PNG data URL for a Leaflet image overlay. Browser only. */
export function paintMasks(sh: Shade, stand: Stand | null): string {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d')!, img = x.createImageData(N, N), d = new Uint32Array(img.data.buffer);
  if (stand) { const E = edge(stand.S1); for (let p = 0; p < N * N; p++) if (stand.S1[p]) d[p] = E[p] ? INDE : IND; }
  const EM = edge(sh.M);
  for (let p = 0; p < N * N; p++) if (sh.M[p]) d[p] = EM[p] ? PINKE : PINK;
  x.putImageData(img, 0, 0);
  return c.toDataURL();
}
