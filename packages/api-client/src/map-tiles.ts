/** Works out which OpenStreetMap pictures cover an area, so each app can draw a map without a map library or key. */
const TILE = 256;
export const MAP_CREDIT = "© OpenStreetMap contributors";
export const MAP_CREDIT_URL = "https://www.openstreetmap.org/copyright";
export const MIN_ZOOM = 10;
export const MAX_ZOOM = 17;

export interface MapPoint { lat: number; lng: number }

function project({ lat, lng }: MapPoint, zoom: number): { x: number; y: number } {
  const size = TILE * 2 ** zoom;
  const sine = Math.min(Math.max(Math.sin((lat * Math.PI) / 180), -0.9999), 0.9999);
  return { x: ((lng + 180) / 360) * size, y: (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * size };
}

/** Distance in pixels from the middle of the map. */
export function mapOffset(point: MapPoint, center: MapPoint, zoom: number): { x: number; y: number } {
  const [a, b] = [project(point, zoom), project(center, zoom)];
  return { x: Math.round(a.x - b.x), y: Math.round(a.y - b.y) };
}

/** Pictures covering width by height, each placed by its distance from the middle. */
export function mapTiles(center: MapPoint, zoom: number, width: number, height: number): Array<{ url: string; x: number; y: number }> {
  const middle = project(center, zoom);
  const count = 2 ** zoom;
  const tiles = [];
  for (let row = Math.floor((middle.y - height / 2) / TILE); row <= Math.floor((middle.y + height / 2) / TILE); row += 1) {
    if (row < 0 || row >= count) continue;
    for (let column = Math.floor((middle.x - width / 2) / TILE); column <= Math.floor((middle.x + width / 2) / TILE); column += 1) {
      const wrapped = ((column % count) + count) % count;
      tiles.push({ url: `https://tile.openstreetmap.org/${zoom}/${wrapped}/${row}.png`, x: Math.round(column * TILE - middle.x), y: Math.round(row * TILE - middle.y) });
    }
  }
  return tiles;
}

/** The closest zoom that still shows most of the pins. */
export function zoomToFit(center: MapPoint, points: MapPoint[], width: number, height: number): number {
  for (let zoom = 15; zoom > MIN_ZOOM; zoom -= 1) {
    const inside = points.filter((point) => {
      const { x, y } = mapOffset(point, center, zoom);
      return Math.abs(x) < width / 2 - 16 && Math.abs(y) < height / 2 - 16;
    });
    if (inside.length >= Math.min(points.length, 8)) return zoom;
  }
  return MIN_ZOOM;
}
