import { describe, it, expect } from 'vitest';
import { validChoice, LOCATOR_GAMES } from './games';

describe('locator choice', () => {
  const fb = { game: 'swsh', mode: 'wild' };
  it('uses a valid game and mode', () => expect(validChoice('swsh', 'dens', fb)).toEqual({ game: 'swsh', mode: 'dens' }));
  it('falls back to the remembered choice, then the first view', () => {
    expect(validChoice(null, null, { game: 'swsh', mode: 'dens' })).toEqual({ game: 'swsh', mode: 'dens' });
    expect(validChoice('nope', 'nope', { game: 'x', mode: 'y' })).toEqual({ game: LOCATOR_GAMES[0].id, mode: LOCATOR_GAMES[0].modes[0].id });
  });
});
