import { asset } from './config';

const POKEAPI = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

/** Image URLs to try, in order, for a sprite file name such as `25.png` or `3-f.png`: the shipped HOME model, an older folder, then PokeAPI's copy of the model. */
export function artChain(file: string, shiny: boolean): string[] {
  const name = file.split('/').pop() ?? file;
  const local = asset(`assets/sprites/home/${shiny ? 'shiny' : 'normal'}/${name}`);
  const m = /^(\d+)(-f)?\.png$/.exec(name);
  // PokeAPI has a few forms under a named suffix; only East Sea Gastrodon is needed here
  const named = m ? null : /^(423-east)\.png$/.exec(name);
  const remote = m ? `${POKEAPI}/other/home/${shiny ? 'shiny/' : ''}${m[2] ? 'female/' : ''}${m[1]}.png` : named ? `${POKEAPI}/other/home/${shiny ? 'shiny/' : ''}${named[1]}.png` : null;
  return [local, local.replace('/sprites/home/', '/sprites/'), ...(remote ? [remote] : [])];
}
