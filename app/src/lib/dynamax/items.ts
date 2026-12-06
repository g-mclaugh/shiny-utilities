import type { Mon, TypeName } from './types';

export interface Item { name: string; text: string; apply: (m: Mon) => Mon; note?: string }

const typeBoost = (name: string, type: TypeName): Item => ({
  name, text: `boosts ${type}-type moves by 20%`, apply: (m) => ({ ...m, boostType: type })
});
const resistBerry = (name: string, type: TypeName): Item => ({
  name, text: `halves one super effective ${type}-type hit`, apply: (m) => ({ ...m, resistType: type })
});

/**
 * Held items a Backpacker could offer, with how much each changes the advisor's picture of a Pokémon.
 * The Backpacker's exact pool isn't published, so you enter the items you are offered and the advisor ranks them.
 */
export const ITEMS: Item[] = [
  { name: 'Life Orb', text: 'attacks hit 30% harder, but you lose some HP each time', apply: (m) => ({ ...m, outMult: 1.3, takenMult: (m.takenMult ?? 1) * 1.06 }) },
  { name: 'Leftovers', text: 'restores a little HP every turn', apply: (m) => ({ ...m, takenMult: (m.takenMult ?? 1) * 0.9 }) },
  { name: 'Sitrus Berry', text: 'restores 25% HP once when you drop low', apply: (m) => ({ ...m, takenMult: (m.takenMult ?? 1) * 0.92 }) },
  { name: 'Lum Berry', text: 'cures one status condition', apply: (m) => ({ ...m, takenMult: (m.takenMult ?? 1) * 0.97 }) },
  { name: 'Choice Band', text: 'raises Attack by 50% but locks you into one move (Dynamax unlocks it)', apply: (m) => ({ ...m, mods: { ...m.mods, atk: 1.5 }, lock: true }) },
  { name: 'Choice Specs', text: 'raises Sp. Atk by 50% but locks you into one move (Dynamax unlocks it)', apply: (m) => ({ ...m, mods: { ...m.mods, spa: 1.5 }, lock: true }) },
  { name: 'Choice Scarf', text: 'raises Speed by 50% but locks you into one move (Dynamax unlocks it)', apply: (m) => ({ ...m, mods: { ...m.mods, spe: 1.5 }, lock: true }) },
  { name: 'Assault Vest', text: 'raises Sp. Def by 50% but you can’t use status moves', apply: (m) => ({ ...m, mods: { ...m.mods, spd: 1.5 }, noStatus: true }) },
  { name: 'Eviolite', text: 'raises Defense and Sp. Def by 50% on Pokémon that can still evolve', apply: (m) => (m.nfe ? { ...m, mods: { ...m.mods, def: 1.5, spd: 1.5 } } : m) },
  { name: 'Focus Sash', text: 'survives one hit that would knock you out from full HP', apply: (m) => ({ ...m, sash: true }) },
  { name: 'Expert Belt', text: 'super effective moves hit 20% harder', apply: (m) => ({ ...m, seMult: 1.2 }) },
  { name: 'Muscle Band', text: 'physical moves hit 10% harder', apply: (m) => ({ ...m, mods: { ...m.mods, atk: 1.1 } }) },
  { name: 'Wise Glasses', text: 'special moves hit 10% harder', apply: (m) => ({ ...m, mods: { ...m.mods, spa: 1.1 } }) },
  { name: 'Wide Lens', text: 'moves are 10% more accurate', apply: (m) => ({ ...m, outMult: (m.outMult ?? 1) * 1.03 }) },
  { name: 'Scope Lens', text: 'raises critical hit chance', apply: (m) => ({ ...m, outMult: (m.outMult ?? 1) * 1.05 }) },
  { name: 'Bright Powder', text: 'foes’ moves miss slightly more', apply: (m) => ({ ...m, takenMult: (m.takenMult ?? 1) * 0.93 }) },
  { name: 'Rocky Helmet', text: 'hurts foes that hit you with contact moves', apply: (m) => ({ ...m, takenMult: (m.takenMult ?? 1) * 0.98 }) },
  { name: 'Air Balloon', text: 'immune to Ground-type moves until hit by another attack', apply: (m) => ({ ...m, noGround: true }) },
  { name: 'Weakness Policy', text: 'raises Attack and Sp. Atk sharply when hit super effectively', apply: (m) => ({ ...m, outMult: (m.outMult ?? 1) * 1.1 }) },
  { name: 'Black Sludge', text: 'restores HP each turn for Poison types, hurts others', apply: (m) => (m.types.includes('poison') ? { ...m, takenMult: (m.takenMult ?? 1) * 0.9 } : { ...m, takenMult: (m.takenMult ?? 1) * 1.06 }) },
  { name: 'Flame Orb', text: 'burns you (bad unless your ability likes it)', apply: (m) => ({ ...m, outMult: (m.outMult ?? 1) * 0.8, takenMult: (m.takenMult ?? 1) * 1.1 }) },
  { name: 'Toxic Orb', text: 'poisons you (bad unless your ability likes it)', apply: (m) => ({ ...m, takenMult: (m.takenMult ?? 1) * 1.15 }) },
  { name: 'White Herb', text: 'undoes one stat drop', apply: (m) => ({ ...m, takenMult: (m.takenMult ?? 1) * 0.98 }) },
  { name: 'Mental Herb', text: 'cures one mental effect', apply: (m) => m },
  { name: 'Mirror Herb', text: 'copies a foe’s stat boost', apply: (m) => m },
  { name: 'Power Herb', text: 'skips the charge turn of a two-turn move once', apply: (m) => ({ ...m, outMult: (m.outMult ?? 1) * 1.02 }) },
  { name: 'Light Clay', text: 'screens last longer', apply: (m) => m },
  { name: 'Safety Goggles', text: 'immune to powder moves and sandstorm or hail damage', apply: (m) => m },
  { name: 'Big Root', text: 'draining moves heal more', apply: (m) => m },
  { name: 'Shell Bell', text: 'restores some HP when you hit', apply: (m) => ({ ...m, takenMult: (m.takenMult ?? 1) * 0.97 }) },
  { name: 'Quick Claw', text: 'sometimes moves first', apply: (m) => m },
  { name: 'Throat Spray', text: 'raises Sp. Atk after using a sound move', apply: (m) => m },
  typeBoost('Charcoal', 'fire'), typeBoost('Mystic Water', 'water'), typeBoost('Magnet', 'electric'), typeBoost('Miracle Seed', 'grass'),
  typeBoost('Never-Melt Ice', 'ice'), typeBoost('Black Belt', 'fighting'), typeBoost('Poison Barb', 'poison'), typeBoost('Soft Sand', 'ground'),
  typeBoost('Sharp Beak', 'flying'), typeBoost('Twisted Spoon', 'psychic'), typeBoost('Silver Powder', 'bug'), typeBoost('Hard Stone', 'rock'),
  typeBoost('Spell Tag', 'ghost'), typeBoost('Dragon Fang', 'dragon'), typeBoost('Black Glasses', 'dark'), typeBoost('Metal Coat', 'steel'),
  typeBoost('Fairy Feather', 'fairy'), typeBoost('Silk Scarf', 'normal'),
  resistBerry('Occa Berry', 'fire'), resistBerry('Passho Berry', 'water'), resistBerry('Wacan Berry', 'electric'), resistBerry('Rindo Berry', 'grass'),
  resistBerry('Yache Berry', 'ice'), resistBerry('Chople Berry', 'fighting'), resistBerry('Kebia Berry', 'poison'), resistBerry('Shuca Berry', 'ground'),
  resistBerry('Coba Berry', 'flying'), resistBerry('Payapa Berry', 'psychic'), resistBerry('Tanga Berry', 'bug'), resistBerry('Charti Berry', 'rock'),
  resistBerry('Kasib Berry', 'ghost'), resistBerry('Haban Berry', 'dragon'), resistBerry('Colbur Berry', 'dark'), resistBerry('Babiri Berry', 'steel'),
  resistBerry('Roseli Berry', 'fairy'), resistBerry('Chilan Berry', 'normal')
];
export const ITEM_BY_NAME = new Map(ITEMS.map((i) => [i.name, i]));
export const itemNames = () => ITEMS.map((i) => i.name);

/** The Pokémon as it plays while holding `name`. */
export function withItem(m: Mon, name: string | null | undefined): Mon {
  const it = name ? ITEM_BY_NAME.get(name) : undefined;
  return it ? { ...it.apply(m), item: name! } : m;
}
