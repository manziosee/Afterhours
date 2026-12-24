import type { Metadata } from 'next'
import { feature } from 'topojson-client'
import land from 'world-atlas/land-110m.json'
import { PageTitle } from '@/components/admin/ui'
import { LiveView } from '@/components/admin/live-view'
import { MAP, project } from '@/lib/admin/map'

export const metadata: Metadata = { title: 'Live now' }

/** The land outline as one SVG path, computed once on the server. */
function landPath() {
  const topology = land as unknown as Parameters<typeof feature>[0] & { objects: { land: Parameters<typeof feature>[1] } }
  const geo = feature(topology, topology.objects.land) as unknown as { features: { geometry: { type: string; coordinates: number[][][] | number[][][][] } }[] }
  const rings: number[][][] = []
  for (const item of geo.features) {
    const { type, coordinates } = item.geometry
    if (type === 'Polygon') rings.push(...(coordinates as number[][][]))
    else if (type === 'MultiPolygon') for (const polygon of coordinates as number[][][][]) rings.push(...polygon)
  }
  return rings
    .filter((ring) => ring.some(([, lat]) => lat > MAP.south))
    .map((ring) => {
      let d = ''
      let previous: number | null = null
      for (const [lon, lat] of ring) {
        const [x, y] = project(lon, Math.max(lat, MAP.south))
        // Lift the pen where a ring wraps around the antimeridian.
        d += `${previous === null || Math.abs(lon - previous) > 180 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
        previous = lon
      }
      return `${d}Z`
    })
    .join('')
}

export default function LivePage() {
  return (
    <>
      <PageTitle title="Live now" description="Who is reading right now — anyone active in the last 5 minutes, where they are, and the page they’re on. Updates every 15 seconds." />
      <LiveView land={landPath()} />
    </>
  )
}
