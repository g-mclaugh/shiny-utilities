export type Ver = 'BD' | 'SP';
export interface GuMon { d: number; n: string; r: number | null; l: [number, number] }
export interface GuData { source: string; stages: string[]; hideaways: Record<string, Record<Ver, Record<string, GuMon[]>>> }
export interface GuHit { hideaway: string; ver: Ver; stage: string; mon: GuMon }

export const VERSIONS: { id: Ver; name: string }[] = [{ id: 'BD', name: 'Brilliant Diamond' }, { id: 'SP', name: 'Shining Pearl' }];
export const STAGE_LABEL: Record<string, string> = {
  Beginning: 'From the start', 'Rare Spawn': 'Rare spawn', 'Strength Obtained': 'After Strength',
  'Defog Obtained': 'After Defog', 'Icicle Badge Obtained': 'After Icicle Badge', 'Waterfall Obtained': 'After Waterfall',
  'National Pokedex': 'After National Pokédex'
};
export const isCavern = (h: string) => /Cavern$/.test(h);

/** Every place a species (start of its name, or its dex number) can appear. */
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export function findSpecies(data: GuData, query: string): GuHit[] {
  const q = fold(query);
  if (!q) return [];
  const num = /^\d+$/.test(query.trim()) ? Number(query.trim()) : null;
  const out: GuHit[] = [];
  for (const [hideaway, vs] of Object.entries(data.hideaways))
    for (const ver of ['BD', 'SP'] as Ver[])
      for (const stage of data.stages)
        for (const mon of vs[ver][stage] ?? [])
          if (num !== null ? mon.d === num : fold(mon.n).startsWith(q)) out.push({ hideaway, ver, stage, mon });
  return out;
}

/** Hits grouped per species, then per hideaway, collapsing the two versions when they match. */
export function groupHits(hits: GuHit[]) {
  const sp = new Map<number, { mon: GuMon; places: Map<string, Map<string, { ver: Set<Ver>; r: number | null; l: [number, number] }>> }>();
  for (const h of hits) {
    const e = sp.get(h.mon.d) ?? { mon: h.mon, places: new Map() };
    sp.set(h.mon.d, e);
    const st = e.places.get(h.hideaway) ?? new Map();
    e.places.set(h.hideaway, st);
    const cur = st.get(h.stage);
    if (cur) { cur.ver.add(h.ver); } else st.set(h.stage, { ver: new Set([h.ver]), r: h.mon.r, l: h.mon.l });
  }
  return [...sp.values()].sort((a, b) => a.mon.d - b.mon.d);
}

export const range = (l: [number, number]) => (l[0] === l[1] ? `${l[0]}` : `${l[0]}–${l[1]}`);
/** Which versions a set covers: '' when both (no tag needed). */
export const verTag = (v: Set<Ver>): Ver | '' => (v.size === 2 ? '' : [...v][0]);
