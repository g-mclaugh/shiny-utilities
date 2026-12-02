import { describe, it, expect } from 'vitest';
import { artChain, spriteUrl } from './art';

describe('art style', () => {
  it('models: shipped HOME model first, PokeAPI model last', () => {
    const c = artChain('models', '25.png', true);
    expect(c[0]).toContain('/assets/sprites/home/shiny/25.png');
    expect(c[c.length - 1]).toContain('/other/home/shiny/25.png');
  });
  it('sprites: classic 2D sprite first, then the model', () => {
    expect(artChain('sprites', '25.png', false)[0]).toBe('https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png');
    expect(artChain('sprites', '25.png', true)[1]).toContain('/assets/sprites/home/shiny/25.png');
  });
  it('female and form-id files map to PokeAPI, odd names stay on the model', () => {
    expect(spriteUrl('3-f.png', true)).toContain('/shiny/female/3.png');
    expect(spriteUrl('10016.png', false)).toContain('/pokemon/10016.png');
    expect(spriteUrl('585-summer.png', false)).toBeNull();
    expect(artChain('sprites', '585-summer.png', false)[0]).toContain('/assets/sprites/home/normal/585-summer.png');
  });
});
