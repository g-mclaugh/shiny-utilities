<script lang="ts">
  import Sprite from '#lib/components/Sprite.svelte';
  import { TCOL } from '#lib/types';
  import { asset } from '#lib/config';
  import { displayName } from './calc';
  import { FORKS, isFilled, spriteFile } from './types';
  import type { Run } from './run.svelte';
  import type { Advisor } from './advisor';
  let { run, f, k, map, selected = false, onclick }: { run: Run; f: number; k: number; map: ReturnType<Advisor['adviseMap']>; selected?: boolean; onclick: () => void } = $props();
  const adv = $derived(run.advisor!);
  const st = $derived(run.route[f]);
  const o = $derived(st.options[k] ?? { mon: null, type: null, event: null });
  const m = $derived(adv.mon(o.mon));
  const has = $derived(isFilled(o));
  const toBoss = $derived(f === FORKS - 1);
  const letters = ['A', 'B', 'C', 'D'];
  const EV_ICON = { berries: '🍓', scientist: '🧪', backpacker: '🎒' } as const;
  const filled = $derived(st.options.filter(isFilled).length);
  const bestK = $derived(map && filled > 1 ? map.best.pick[f] ?? -1 : -1);
  const score = $derived(has && map && filled > 1 && st.chosen == null ? map.combos.find((x) => x.pick[f] === k)?.score : undefined);
</script>

<button type="button" class="tile" class:sel={selected} class:taken={st.chosen === k} class:best={st.chosen == null && bestK === k} class:empty={!has} class:ghost={!run.reachable(f, k)}
  style={o.type ? `--tc:${TCOL[o.type]}` : ''} aria-pressed={selected} aria-label={`Path ${letters[k]}${o.type ? ', ' + o.type : ''}${m ? ', ' + displayName(m) : ''}`} {onclick}>
  <span class="top"><b class="ltr">{letters[k]}</b>
    {#if st.chosen === k}<i class="tag taken">TAKEN</i>{:else if st.chosen == null && bestK === k}<i class="tag best">BEST</i>{:else if score !== undefined}<i class="tag">{Math.round(score)}</i>{/if}
  </span>
  <span class="body">
    {#if m}<Sprite file={spriteFile(m)} size={44} shiny={false} /><span class="nm">{m.name}</span>
    {:else if o.type && !toBoss}<img src={asset(`types/${o.type.toLowerCase()}.png`)} alt="" width="32" height="32" /><span class="nm">{o.type}</span>
    {:else if toBoss && o.event}<span class="big">{EV_ICON[o.event]}</span>
    {:else}<span class="big q">{has ? '' : '+'}</span><span class="nm dim">{toBoss ? 'boss' : 'type?'}</span>{/if}
  </span>
  <span class="ev">{o.event ? EV_ICON[o.event] : ''}</span>
</button>

<style>
  .tile { all: unset; cursor: pointer; box-sizing: border-box; position: relative; display: flex; flex-direction: column; gap: 2px; min-height: 92px; padding: 5px 4px 8px; border-radius: 12px; border: 2px solid var(--line); background: linear-gradient(160deg, color-mix(in srgb, var(--tc, #26324f) 38%, #0f1626) 0%, #0f1626 78%); min-width: 0; }
  .tile.empty { background: #121a2c; border-style: dashed; }
  .tile.ghost { opacity: 0.4; }
  .tile.best { border-color: #2f7d4f; }
  .tile.taken { border-color: var(--acc); }
  .tile.sel { box-shadow: 0 0 0 2px #fff inset; }
  .top { display: flex; justify-content: space-between; align-items: center; min-height: 18px; }
  .ltr { font-size: 12px; width: 18px; height: 18px; border-radius: 50%; background: #0b1020aa; display: inline-flex; align-items: center; justify-content: center; }
  .tag { font-style: normal; font-size: 9px; font-weight: 800; padding: 1px 4px; border-radius: 6px; background: #26324f; color: var(--txt); }
  .tag.best { background: #14532d; color: #bbf7d0; }
  .tag.taken { background: var(--acc); color: #0b1020; }
  .body { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-width: 0; }
  .body img { max-width: none; }
  .nm { font-size: 11px; font-weight: 700; text-align: center; line-height: 1.1; max-width: 100%; overflow-wrap: anywhere; }
  .nm.dim { color: var(--mut); font-weight: 600; }
  .big { font-size: 26px; line-height: 1; }
  .big.q { color: var(--mut); }
  .ev { position: absolute; right: 4px; bottom: 3px; font-size: 15px; line-height: 1; }
</style>
