/** A plain equirectangular world map, trimmed to the inhabited latitudes. */
export const MAP = { width: 1000, north: 84, south: -58 } as const
export const MAP_HEIGHT = (MAP.width / 360) * (MAP.north - MAP.south)

export function project(lon: number, lat: number): [number, number] {
  return [((lon + 180) / 360) * MAP.width, ((MAP.north - lat) / 360) * MAP.width]
}
