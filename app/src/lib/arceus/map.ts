import type { MapSpec } from '#lib/locator/map';

/** Regions are drawn by eye over the in-game Hisui map (Serebii's 640x360 screenshot), so they are approximate. The area name is the id. */
export const HISUI_MAP: MapSpec = {
  name: 'Map of the Hisui region',
  overview: {
    image: 'assets/maps/hisui.jpg', w: 640, h: 360, view: '12 10 616 322', labelSize: 11,
    shapes: [
      { id: 'Alabaster Icelands', name: 'Alabaster Icelands', points: '185,60 215,25 290,12 345,32 372,98 330,112 290,98 240,96 205,86', label: [280, 62] },
      { id: 'Coronet Highlands', name: 'Coronet Highlands', points: '240,104 300,104 372,102 425,118 410,172 345,190 290,176 250,146', label: [330, 150] },
      { id: 'Obsidian Fieldlands', name: 'Obsidian Fieldlands', points: '92,205 160,168 240,178 292,190 300,252 252,292 160,298 108,262', label: [190, 238] },
      { id: 'Crimson Mirelands', name: 'Crimson Mirelands', points: '395,172 470,152 535,172 505,262 432,272 388,232', label: [450, 215] },
      { id: 'Cobalt Coastlands', name: 'Cobalt Coastlands', points: '470,96 560,78 604,128 592,204 522,266 506,262 540,176 470,152 440,120', label: [545, 150] }
    ]
  },
  regions: {}
};
