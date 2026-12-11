'use client'

import { useEffect, useRef, useState } from 'react'
import { Maximize2, Minimize2, X } from 'lucide-react'
import 'leaflet/dist/leaflet.css'

type CollectionPoint = { id: string; place: string; status: 'live' | 'planned'; position: [number, number] }

// Positions de démonstration, réparties dans la commune de la Gombe (données fictives).
const points: CollectionPoint[] = [
  { id: 'GOM-001', place: 'Centre-ville', status: 'live', position: [-4.3065, 15.3105] },
  { id: 'GOM-002', place: 'Boulevard du 30 Juin', status: 'live', position: [-4.3040, 15.3010] },
  { id: 'GOM-003', place: 'Cité de l’OUA', status: 'live', position: [-4.3125, 15.2960] },
  { id: 'GOM-004', place: 'Socimat', status: 'live', position: [-4.3030, 15.3200] },
  { id: 'GOM-005', place: 'Avenue de la Justice', status: 'live', position: [-4.3165, 15.3060] },
  { id: 'GOM-006', place: 'Kintambo Magasin', status: 'live', position: [-4.3095, 15.3240] },
  { id: 'GOM-007', place: 'Ngaliema (limite)', status: 'live', position: [-4.3200, 15.2900] },
  { id: 'GOM-008', place: 'Marché central', status: 'live', position: [-4.3020, 15.3080] },
  { id: 'GOM-009', place: 'Avenue des Aviateurs', status: 'planned', position: [-4.3140, 15.3150] },
  { id: 'GOM-010', place: 'Golf', status: 'planned', position: [-4.3230, 15.3010] },
  { id: 'GOM-011', place: 'Fleuve (ouest)', status: 'planned', position: [-4.3060, 15.2880] },
  { id: 'GOM-012', place: 'Gare centrale', status: 'planned', position: [-4.3010, 15.3160] },
]

// Contour indicatif de la Gombe, simplifié pour la démonstration.
const gombeOutline: [number, number][] = [
  [-4.2995, 15.2800], [-4.2975, 15.2950], [-4.2990, 15.3100], [-4.2995, 15.3250], [-4.3045, 15.3325],
  [-4.3150, 15.3300], [-4.3230, 15.3200], [-4.3285, 15.3050], [-4.3275, 15.2885], [-4.3190, 15.2795], [-4.3075, 15.2765],
]

const colors = { live: '#087f53', planned: '#97bd50' }

type Props = { expanded?: boolean; onExpandedChange?: (expanded: boolean) => void }

export default function CollectionMap({ expanded: controlled, onExpandedChange }: Props = {}) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<import('leaflet').Map | null>(null)
  const boundsRef = useRef<import('leaflet').LatLngBounds | null>(null)
  const [internal, setInternal] = useState(false)
  const expanded = controlled ?? internal
  const setExpanded = (value: boolean) => { setInternal(value); onExpandedChange?.(value) }

  useEffect(() => {
    let cancelled = false
    import('leaflet').then((L) => {
      if (cancelled || !container.current) return
      const map = L.map(container.current, { scrollWheelZoom: false, attributionControl: true })
      mapRef.current = map
      // Tuiles OpenStreetMap standard : aucune clé d'API requise (usage modéré, attribution obligatoire).
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map)

      const zone = L.polygon(gombeOutline, { color: '#087f53', weight: 2, fillColor: '#d9fa68', fillOpacity: 0.18 }).addTo(map)
      zone.bindTooltip('GOMBE', { permanent: true, direction: 'center', className: 'map-zone-label' })

      points.forEach((point) => {
        L.circleMarker(point.position, { radius: 6, color: '#ffffff', weight: 2, fillColor: colors[point.status], fillOpacity: 1 })
          .bindPopup(`<strong>${point.id}</strong><br>${point.place}<br><span class="map-popup-status">${point.status === 'live' ? 'Opérationnel' : 'En développement'}</span>`)
          .addTo(map)
      })

      boundsRef.current = zone.getBounds()
      map.fitBounds(boundsRef.current, { padding: [10, 10] })
    })
    return () => { cancelled = true; mapRef.current?.remove(); mapRef.current = null }
  }, [])

  // Recalcule la taille de la carte et adapte le comportement au mode agrandi.
  useEffect(() => {
    const map = mapRef.current
    if (map) {
      const frame = window.requestAnimationFrame(() => {
        map.invalidateSize({ animate: false })
        if (boundsRef.current) map.fitBounds(boundsRef.current, { padding: expanded ? [40, 40] : [10, 10], animate: false })
        if (expanded) map.scrollWheelZoom.enable(); else map.scrollWheelZoom.disable()
      })
      if (!expanded) return () => window.cancelAnimationFrame(frame)
    }
    if (!expanded) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setExpanded(false) }
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', onKey) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded])

  const live = points.filter((p) => p.status === 'live').length
  return <>
    {expanded && <div className="map-expand-backdrop" onClick={() => setExpanded(false)} aria-hidden="true" />}
    <div className={`map-panel map-leaflet ${expanded ? 'is-expanded' : ''}`} role={expanded ? 'dialog' : undefined} aria-modal={expanded || undefined} aria-label={expanded ? 'Carte agrandie de la couverture territoriale' : undefined}>
      {expanded && <div className="map-expand-header">
        <div><strong>Couverture territoriale · La Gombe</strong><span>Cliquez sur un point pour voir son détail · molette pour zoomer</span></div>
        <div className="map-expand-legend"><span><i style={{ background: colors.live }} /> Opérationnel <b>{live}</b></span><span><i style={{ background: colors.planned }} /> En développement <b>{points.length - live}</b></span></div>
        <button className="icon-button" onClick={() => setExpanded(false)} aria-label="Fermer la carte agrandie"><X size={18} /></button>
      </div>}
      <div ref={container} className="map-leaflet-canvas" role="region" aria-label="Carte des points de collecte de la Gombe" />
      <span className="map-note">Positions indicatives · données fictives</span>
      <button className="map-expand-toggle" onClick={() => setExpanded(!expanded)} aria-label={expanded ? 'Réduire la carte' : 'Agrandir la carte'} title={expanded ? 'Réduire la carte' : 'Agrandir la carte'}>
        {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
      </button>
    </div>
  </>
}
