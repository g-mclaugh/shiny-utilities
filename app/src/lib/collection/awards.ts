/** Marks (Sword/Shield and Scarlet/Violet) and Ribbons, from Bulbapedia's lists. A Pokémon can carry one mark and any number of ribbons. */
export const MARK_GROUPS: [string, string[]][] = [
  ['Rarity', ['Uncommon Mark', 'Rare Mark']],
  ['Weather', ['Cloudy Mark', 'Rainy Mark', 'Stormy Mark', 'Snowy Mark', 'Blizzard Mark', 'Dry Mark', 'Sandstorm Mark', 'Misty Mark']],
  ['Time', ['Lunchtime Mark', 'Sleepy-Time Mark', 'Dusk Mark', 'Dawn Mark']],
  ['Personality', ['Rowdy Mark', 'Absent-Minded Mark', 'Jittery Mark', 'Excited Mark', 'Charismatic Mark', 'Calmness Mark', 'Intense Mark', 'Zoned-Out Mark', 'Joyful Mark', 'Angry Mark', 'Smiley Mark', 'Teary Mark', 'Upbeat Mark', 'Peeved Mark', 'Intellectual Mark', 'Ferocious Mark', 'Crafty Mark', 'Scowling Mark', 'Kindly Mark', 'Flustered Mark', 'Pumped-Up Mark', 'Zero Energy Mark', 'Prideful Mark', 'Unsure Mark', 'Humble Mark', 'Thorny Mark', 'Vigor Mark', 'Slump Mark']],
  ['Other', ['Destiny Mark', 'Fishing Mark', 'Curry Mark', 'Jumbo Mark', 'Mini Mark', 'Itemfinder Mark', 'Partner Mark', 'Gourmand Mark', 'Alpha Mark', 'Mightiest Mark', 'Titan Mark']],
];

const cats = ['Cool', 'Beauty', 'Cute', 'Smart', 'Tough'];
const hoenn = cats.flatMap((c) => [`${c} Ribbon`, `${c} Ribbon Super`, `${c} Ribbon Hyper`, `${c} Ribbon Master (Hoenn)`]);
const sinnoh = cats.flatMap((c) => [`${c} Ribbon (Sinnoh)`, `${c} Ribbon Great`, `${c} Ribbon Ultra`, `${c} Ribbon Master (Sinnoh)`]);

export const RIBBON_GROUPS: [string, string[]][] = [
  ['League', ['Champion Ribbon', 'Sinnoh Champion Ribbon', 'Kalos Champion Ribbon', 'Hoenn Champion Ribbon', 'Alola Champion Ribbon', 'Galar Champion Ribbon', 'Paldea Champion Ribbon']],
  ['Contest (Hoenn)', hoenn],
  ['Contest (Sinnoh Super Contest)', sinnoh],
  ['Contest (Spectacular and Show)', ['Coolness Master Ribbon', 'Beauty Master Ribbon', 'Cuteness Master Ribbon', 'Cleverness Master Ribbon', 'Toughness Master Ribbon', 'Contest Star Ribbon', 'Twinkling Star Ribbon', 'Contest Memory Ribbon', 'Contest Memory Ribbon (gold)']],
  ['Battle Tower and others', ['Winning Ribbon', 'Victory Ribbon', 'Ability Ribbon', 'Great Ability Ribbon', 'Double Ability Ribbon', 'Multi Ability Ribbon', 'Pair Ability Ribbon', 'World Ability Ribbon', 'Skillful Battler Ribbon', 'Expert Battler Ribbon', 'Battle Royal Master Ribbon', 'Battle Tree Great Ribbon', 'Battle Tree Master Ribbon', 'Tower Master Ribbon', 'Battle Memory Ribbon', 'Battle Memory Ribbon (gold)']],
  ['Memorial', ['Effort Ribbon', 'Artist Ribbon', 'Alert Ribbon', 'Shock Ribbon', 'Downcast Ribbon', 'Careless Ribbon', 'Relax Ribbon', 'Snooze Ribbon', 'Smile Ribbon', 'Gorgeous Ribbon', 'Royal Ribbon', 'Gorgeous Royal Ribbon', 'Footprint Ribbon', 'Record Ribbon', 'Legend Ribbon', 'Best Friends Ribbon', 'Training Ribbon', 'Master Rank Ribbon', 'Hisui Ribbon', 'Once-in-a-Lifetime Ribbon', 'Partner Ribbon']],
  ['Gift and event', ['Country Ribbon', 'National Ribbon', 'Earth Ribbon', 'World Ribbon', 'Classic Ribbon', 'Premier Ribbon', 'Event Ribbon', 'Birthday Ribbon', 'Special Ribbon', 'Souvenir Ribbon', 'Wishing Ribbon', 'Battle Champion Ribbon', 'Regional Champion Ribbon', 'National Champion Ribbon', 'World Champion Ribbon']],
];
