import { describe, it, expect } from 'vitest';
import { artChain } from './art';

describe('art chain', () => {
  it('shipped HOME model first, PokeAPI model last', () => {
    const c = artChain('25.png', true);
    expect(c[0]).toContain('/assets/sprites/home/shiny/25.png');
    expect(c[c.length - 1]).toContain('/other/home/shiny/25.png');
  });
  it('female files use the female folder and odd names have no remote copy', () => {
    expect(artChain('3-f.png', false).pop()).toContain('/other/home/female/3.png');
    expect(artChain('585-summer.png', false)).toHaveLength(2);
  });
});
