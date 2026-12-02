/**
 * Wild Area zones drawn over Serebii's Galar map (728x1420). Placed by eye using Bulbapedia's description of how the
 * zones sit (south block around the lakes, north strip beside Motostoke), so treat them as approximate.
 * The Isle of Armor and Crown Tundra have no zone shapes yet, only the whole-region ones.
 */
export interface Zone { id: string; name: string; x: number; y: number; w: number; h: number; rx?: number }

/** Drawn in this order, so later (smaller) zones sit on top of larger ones. */
export const WILD_ZONES: Zone[] = [
  { id: 'stony-wilderness', name: 'Stony Wilderness', x: 152, y: 566, w: 76, h: 16 },
  { id: 'hammerlocke-hills', name: 'Hammerlocke Hills', x: 152, y: 516, w: 76, h: 16 },
  { id: 'giant-s-mirror', name: "Giant's Mirror", x: 212, y: 532, w: 16, h: 36 },
  { id: 'lake-of-outrage', name: 'Lake of Outrage', x: 156, y: 532, w: 24, h: 36 },
  { id: 'giant-s-cap', name: "Giant's Cap", x: 180, y: 532, w: 20, h: 22 },
  { id: 'dusty-bowl', name: 'Dusty Bowl', x: 186, y: 552, w: 26, h: 16 },
  { id: 'bridge-field', name: 'Bridge Field', x: 207, y: 597, w: 34, h: 65 },
  { id: 'motostoke-riverbank', name: 'Motostoke Riverbank', x: 207, y: 662, w: 34, h: 30 },
  { id: 'watchtower-ruins', name: 'Watchtower Ruins', x: 118, y: 706, w: 28, h: 28 },
  { id: 'east-lake-axewell', name: 'East Lake Axewell', x: 154, y: 706, w: 32, h: 86 },
  { id: 'west-lake-axewell', name: 'West Lake Axewell', x: 126, y: 734, w: 28, h: 58 },
  { id: 'axew-s-eye', name: "Axew's Eye", x: 158, y: 748, w: 20, h: 20, rx: 10 },
  { id: 'rolling-fields', name: 'Rolling Fields', x: 186, y: 745, w: 18, h: 62 },
  { id: 'north-lake-miloch', name: 'North Lake Miloch', x: 195, y: 722, w: 41, h: 24 },
  { id: 'south-lake-miloch', name: 'South Lake Miloch', x: 204, y: 746, w: 32, h: 69 },
  { id: 'giant-s-seat', name: "Giant's Seat", x: 236, y: 706, w: 13, h: 112 },
  { id: 'dappled-grove', name: 'Dappled Grove', x: 118, y: 790, w: 32, h: 30 }
];

/** Outline of the whole Wild Area (north strip, Motostoke's east side, south block). */
export const WILD_AREA_PATH = 'M148 515H228V596H242V692L250 706V820H116V706L205 694V600H148Z';
/** Rough outline of the Crown Tundra, the landmass south of Postwick. */
export const TUNDRA_PATH = 'M70 1045H335V1235L345 1275L300 1285V1380L160 1388V1300L60 1290L50 1100Z';

/** viewBox for each region when zoomed in, and for the whole map. */
export const VIEWS: Record<string, string> = {
  all: '0 0 728 1420',
  galar: '84 494 192 340',
  ioa: '406 386 258 250',
  tct: '36 1030 372 382'
};
