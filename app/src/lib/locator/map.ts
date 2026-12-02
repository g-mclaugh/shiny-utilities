/**
 * The map format shared by every game on the Locator page.
 * A map has a whole-map overview (an image with clickable region shapes) and, per region, a zoomed view: an image with one marker per place.
 */
/** A place marker on a zoomed view. wild:false means the game has the place but lists no spawns for it. */
export interface Marker { id: string; name: string; x: number; y: number; wild: boolean; a?: 'start' | 'end' }
/** A zoomed view. u scales circle and label sizes to the zoom of the view. */
export interface RegionView { image: string; w: number; h: number; view: string; u: number; markers: Marker[] }
/** A clickable region on the overview: an SVG path or an ellipse [cx, cy, rx, ry], plus where its label goes. */
export interface Shape { id: string; name: string; path?: string; ellipse?: [number, number, number, number]; label: [number, number] }
export interface Overview { image: string; w: number; h: number; shapes: Shape[] }
export interface MapSpec {
  /** accessible name of the map */
  name: string;
  overview: Overview;
  /** zoomed view per region id; a region without one stays on the overview */
  regions: Record<string, RegionView>;
  /** viewBox to use on the overview when a region without its own view is zoomed (defaults to the whole image) */
  zoomBoxes?: Record<string, string>;
  /** explanation shown under a zoomed view, per region id (falls back to `note`) */
  notes?: Record<string, string>;
  note?: string;
}

export const marker = (id: string, name: string, x: number, y: number, wild = true, a?: 'start' | 'end'): Marker => ({ id, name, x, y, wild, a });
