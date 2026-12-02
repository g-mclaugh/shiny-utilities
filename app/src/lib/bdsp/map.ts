import type { MapSpec, Shape } from '#lib/locator/map';

/**
 * Grand Underground map: Serebii's in-game overview screenshot (640x360) with one clickable square over every room. Rooms that share a
 * hideaway type share one spawn list, so every room of a type lights up together. Squares were found by matching each of the 18 hideaway
 * icons against the six zone maps, then aligned to the overview and checked against it by eye (75 rooms).
 */
// [hideaway, x0, y0, x1, y1] in overview pixels
const ROOMS: [string, number, number, number, number][] = [
  ["Spacious Cave", 212.7, 50.0, 225.7, 63.0],
  ["Spacious Cave", 223.2, 74.2, 236.2, 87.2],
  ["Spacious Cave", 466.2, 98.5, 478.2, 110.5],
  ["Spacious Cave", 187.3, 118.2, 199.3, 130.2],
  ["Spacious Cave", 346.6, 137.4, 358.6, 149.4],
  ["Spacious Cave", 235.6, 146.5, 247.6, 158.5],
  ["Spacious Cave", 157.6, 158.5, 169.6, 170.5],
  ["Spacious Cave", 235.9, 173.5, 247.9, 185.5],
  ["Spacious Cave", 409.6, 181.1, 421.6, 193.1],
  ["Spacious Cave", 487.2, 196.0, 499.2, 208.0],
  ["Spacious Cave", 457.9, 196.0, 469.9, 208.0],
  ["Spacious Cave", 409.9, 208.1, 421.9, 220.1],
  ["Spacious Cave", 228.2, 209.5, 240.2, 221.5],
  ["Spacious Cave", 298.6, 217.5, 310.6, 229.5],
  ["Spacious Cave", 253.2, 242.2, 266.2, 255.2],
  ["Spacious Cave", 139.1, 258.5, 152.1, 271.5],
  ["Spacious Cave", 336.1, 269.2, 348.1, 281.2],
  ["Spacious Cave", 421.5, 279.9, 433.5, 291.9],
  ["Spacious Cave", 482.8, 279.9, 494.8, 291.9],
  ["Spacious Cave", 253.5, 281.6, 265.5, 293.6],
  ["Grassland Cave", 450.2, 123.8, 462.2, 135.8],
  ["Grassland Cave", 213.3, 142.2, 225.3, 154.2],
  ["Grassland Cave", 172.6, 158.9, 184.6, 170.9],
  ["Grassland Cave", 194.8, 230.5, 206.8, 242.5],
  ["Grassland Cave", 176.5, 297.5, 189.5, 310.5],
  ["Fountainspring Cave", 265.9, 106.2, 277.9, 118.2],
  ["Fountainspring Cave", 305.9, 110.1, 317.9, 122.1],
  ["Fountainspring Cave", 416.9, 145.1, 428.9, 157.1],
  ["Fountainspring Cave", 268.6, 160.1, 280.6, 172.1],
  ["Fountainspring Cave", 178.5, 256.2, 190.5, 268.2],
  ["Fountainspring Cave", 432.1, 303.9, 444.1, 315.9],
  ["Fountainspring Cave", 314.8, 320.5, 326.8, 332.5],
  ["Rocky Cave", 505.1, 95.5, 517.1, 107.5],
  ["Rocky Cave", 391.2, 112.1, 403.2, 124.1],
  ["Rocky Cave", 472.9, 195.7, 484.9, 207.7],
  ["Rocky Cave", 339.6, 243.8, 351.6, 255.8],
  ["Rocky Cave", 380.3, 248.4, 392.3, 260.4],
  ["Rocky Cave", 499.1, 323.6, 511.1, 335.6],
  ["Volcanic Cave", 467.5, 56.5, 479.5, 68.5],
  ["Volcanic Cave", 368.9, 62.5, 380.9, 74.5],
  ["Volcanic Cave", 391.5, 73.2, 403.5, 85.2],
  ["Volcanic Cave", 376.6, 194.8, 388.6, 206.8],
  ["Volcanic Cave", 431.9, 212.7, 443.9, 224.7],
  ["Swampy Cave", 449.8, 70.2, 461.8, 82.2],
  ["Swampy Cave", 194.9, 97.2, 206.9, 109.2],
  ["Swampy Cave", 298.4, 266.2, 310.4, 278.2],
  ["Swampy Cave", 194.5, 284.2, 207.5, 297.2],
  ["Swampy Cave", 212.5, 297.5, 225.5, 310.5],
  ["Swampy Cave", 329.4, 308.5, 341.4, 320.5],
  ["Swampy Cave", 415.1, 328.2, 427.1, 340.2],
  ["Dazzling Cave", 431.9, 56.8, 443.9, 68.8],
  ["Dazzling Cave", 161.5, 117.7, 174.5, 130.7],
  ["Dazzling Cave", 347.5, 201.6, 360.5, 214.6],
  ["Dazzling Cave", 450.3, 257.7, 462.3, 269.7],
  ["Whiteout Cave", 329.4, 33.7, 342.4, 46.7],
  ["Whiteout Cave", 314.4, 45.7, 327.4, 58.7],
  ["Whiteout Cave", 308.3, 84.7, 321.3, 97.7],
  ["Whiteout Cave", 345.8, 87.9, 358.8, 100.9],
  ["Icy Cave", 229.0, 26.2, 242.0, 39.2],
  ["Icy Cave", 145.0, 30.8, 158.0, 43.8],
  ["Icy Cave", 161.7, 74.2, 174.7, 87.2],
  ["Icy Cave", 296.6, 153.7, 309.6, 166.7],
  ["Riverbank Cave", 187.3, 158.2, 199.3, 170.2],
  ["Riverbank Cave", 158.3, 273.3, 171.3, 286.3],
  ["Riverbank Cave", 275.3, 291.4, 288.3, 304.4],
  ["Sandsear Cave", 485.8, 80.2, 497.8, 92.2],
  ["Sandsear Cave", 482.8, 235.9, 494.8, 247.9],
  ["Sandsear Cave", 457.3, 236.7, 469.3, 248.7],
  ["Still-Water Cavern", 122.1, 174.4, 145.1, 197.4],
  ["Sunlit Cavern", 248.5, 256.6, 271.5, 279.6],
  ["Big Bluff Cavern", 512.0, 169.5, 535.0, 192.5],
  ["Stargleam Cavern", 316.7, 172.2, 340.7, 196.2],
  ["Glacial Cavern", 258.5, 44.9, 281.5, 67.9],
  ["Bogsunk Cavern", 375.6, 298.7, 398.6, 321.7],
  ["Typhlo Cavern", 386.5, 87.5, 408.5, 109.5]
];

const seen = new Set<string>();
const shapes: Shape[] = ROOMS.map(([name, x0, y0, x1, y1]) => {
  const first = !seen.has(name);
  seen.add(name);
  return { id: name, name, rect: [x0, y0, x1, y1], tab: first };
});

export const GU_MAP: MapSpec = {
  name: 'Map of the Grand Underground, with a square for each hideaway room',
  overview: { image: 'assets/maps/bdsp-gu.jpg', w: 640, h: 360, view: '62 4 524 340', variant: 'tiles', shapes },
  regions: {}
};

/** How many rooms each hideaway type has on the map. */
export const ROOM_COUNT: Record<string, number> = ROOMS.reduce<Record<string, number>>((a, r) => ((a[r[0]] = (a[r[0]] ?? 0) + 1), a), {});
