import { N } from './constants';
import type { AppData, RegionKey } from './types';

const cache = new Map<RegionKey, Promise<Uint8Array>>();

/** Decode a region's terrain raster (class id per pixel, 1024²) from the base64 PNG in app_data. Browser only. */
export function loadTerrain(app: AppData, reg: RegionKey): Promise<Uint8Array> {
  if (!cache.has(reg)) {
    cache.set(reg, new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas');
        c.width = c.height = N;
        const x = c.getContext('2d')!;
        x.drawImage(im, 0, 0);
        const px = x.getImageData(0, 0, N, N).data, a = new Uint8Array(N * N);
        for (let i = 0; i < N * N; i++) a[i] = px[i * 4];
        res(a);
      };
      im.onerror = () => rej(new Error('terrain decode failed'));
      im.src = 'data:image/png;base64,' + app.regions[reg].terrain;
    }));
  }
  return cache.get(reg)!;
}
