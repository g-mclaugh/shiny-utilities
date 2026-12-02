import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { makeSandwich, parseRecipe } from './logic';
import type { SandwichData } from './types';

/**
 * Optional: checks every recipe in a local clone of cecilbowen/pokemon-sandwich-simulator (its tests/ and data/community/ files).
 * Run with SIM_REPO=/path/to/pokemon-sandwich-simulator npx vitest run src/lib/sandwich. Skipped when the variable is unset.
 */
const repo = process.env.SIM_REPO;
describe.skipIf(!repo || !existsSync(`${repo}/src/tests`))('matches the Pokémon Sandwich Simulator fixtures', () => {
  it('every parseable recipe gives the same effects', () => {
    const data: SandwichData = JSON.parse(readFileSync(new URL('../../../../data/sandwich_data.json', import.meta.url), 'utf8'));
    const files = [
      ...readdirSync(`${repo}/src/tests`).filter((f) => f.endsWith('.json')).map((f) => `${repo}/src/tests/${f}`),
      ...readdirSync(`${repo}/src/data/community`).map((f) => `${repo}/src/data/community/${f}`)
    ];
    let checked = 0;
    const bad: string[] = [];
    for (const f of files) {
      const rows = JSON.parse(readFileSync(f, 'utf8'));
      if (!Array.isArray(rows)) continue;
      for (const r of rows) {
        if (!r.recipe || r.result === undefined) continue;
        const b = parseRecipe(r.recipe, data);
        if (!b) continue; // a few fixtures have notes pasted into the recipe text
        checked++;
        const got = makeSandwich(data, b).effects.map((e) => `${e.power},${e.type},${e.level}`).join('/');
        if (got !== r.result) bad.push(`${r.recipe}: got ${got}, expected ${r.result}`);
      }
    }
    expect(checked).toBeGreaterThan(400);
    expect(bad).toEqual([]);
  });
});
