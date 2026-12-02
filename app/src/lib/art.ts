import { persisted } from './persist';
import { asset } from './config';

/** Which art the site shows: HOME 3D "models" (shipped with the site) or the classic 2D "sprites" (PokeAPI's front sprites). Remembered in this browser. */
export type ArtStyle = 'models' | 'sprites';
export const artStyle = persisted<ArtStyle>('sv_art', 'models', (r) => (r === 'sprites' ? 'sprites' : 'models'), (v) => v);

const POKEAPI = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

/** The shipped HOME model for a sprite file name such as `25.png` or `3-f.png`. */
export const modelUrl = (file: string, shiny: boolean) => asset(`assets/sprites/home/${shiny ? 'shiny' : 'normal'}/${file.split('/').pop()}`);

/** The classic 2D sprite for the same file name, or null when its name has no PokeAPI equivalent (e.g. `585-summer.png`). */
export function spriteUrl(file: string, shiny: boolean): string | null {
  const m = /^(\d+)(-f)?\.png$/.exec(file.split('/').pop() ?? '');
  return m ? `${POKEAPI}/${shiny ? 'shiny/' : ''}${m[2] ? 'female/' : ''}${m[1]}.png` : null;
}

/** HOME model straight from PokeAPI, the last resort for species whose model is not shipped. */
export const remoteModelUrl = (file: string, shiny: boolean) => {
  const m = /^(\d+)(-f)?\.png$/.exec(file.split('/').pop() ?? '');
  return m ? `${POKEAPI}/other/home/${shiny ? 'shiny/' : ''}${m[2] ? 'female/' : ''}${m[1]}.png` : null;
};

/** Ordered list of image URLs to try for a file in the chosen style; the image falls through to the next on error. */
export function artChain(style: ArtStyle, file: string, shiny: boolean): string[] {
  const local = modelUrl(file, shiny);
  const old = local.replace('/sprites/home/', '/sprites/');
  const remote = remoteModelUrl(file, shiny);
  const models = [local, old, ...(remote ? [remote] : [])];
  const flat = style === 'sprites' ? spriteUrl(file, shiny) : null;
  return flat ? [flat, ...models] : models;
}
