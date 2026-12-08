import { passEnergy, type DynamaxMeter } from './types';

/**
 * Looks ahead to the final boss: on which turn of the boss fight could YOU Dynamax, given where the energy is now?
 * The meter carries over between fights, so a Dynamax late in the last regular fight can leave you waiting in the boss fight,
 * while holding it back (or using it early) can leave it ready on turn 1.
 * `turnsLeft` is how many more turns this fight is expected to last, counting the current one. Returns 0 for "ready on turn 1", or null if not within 12 turns.
 */
export function bossDynamaxTurn(dmx: DynamaxMeter, kinds: string[], turnsLeft: number, useNow: boolean): number | null {
  const n = kinds.length;
  let { holder, meter, active, left } = dmx;
  const used = [...(dmx.used ?? [])];
  if (useNow) { holder = 0; meter = 3; active = true; left = 3; if (!used.includes(0)) used.push(0); }
  // the rest of this fight, turn by turn (the same steps the app takes each turn)
  for (let t = 0; t < Math.max(1, turnsLeft); t++) {
    if (active) { left -= 1; if (left <= 0) { active = false; meter = 0; holder = passEnergy(holder, n, used); } }
    else if (meter >= 3) holder = passEnergy(holder, n, used);
    else meter += 1;
  }
  // the fight ends: a running Dynamax stops, everyone may Dynamax again, and the next fight charges a third on the way in
  if (active) { active = false; meter = 0; holder = passEnergy(holder, n, []); }
  used.length = 0;
  if (meter < 3) meter += 1;
  for (let t = 0; t <= 12; t++) {
    if (!active && holder === 0 && meter >= 3) return t;
    if (active) { left -= 1; if (left <= 0) { active = false; meter = 0; holder = passEnergy(holder, n, used); } }
    else if (meter >= 3) { if (kinds[holder] === 'human') { active = true; left = 2; used.push(holder); } else holder = passEnergy(holder, n, used); }
    else meter += 1;
  }
  return null;
}
