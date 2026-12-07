import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

/* ============================================================
   CARTE — Leaflet / OpenStreetMap
   Épingles photo, point utilisateur, rayon local, focus ville.
   ============================================================ */

export type MapCoach = {
  id: string
  name: string
  photo: string
  lat: number
  lng: number
  available: boolean
}

export type MapFocus = { lat: number; lng: number; zoom: number }

type Props = {
  coaches: MapCoach[]
  selectedId: string | null
  radiusKm: number
  center: { lat: number; lng: number }
  focus: MapFocus | null
  onSelect: (id: string) => void
}

export function CoachMap({ coaches, selectedId, radiusKm, center, focus, onSelect }: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markersRef = useRef<L.LayerGroup | null>(null)
  const circleRef = useRef<L.Circle | null>(null)
  const userRef = useRef<L.Marker | null>(null)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect
  const markerKey = coaches.map(c => `${c.id}:${c.available ? 1 : 0}`).join('|')

  useEffect(() => {
    const host = hostRef.current
    if (!host || mapRef.current) return

    const map = L.map(host, {
      zoomControl: false,
      attributionControl: true,
      minZoom: 3,
      maxZoom: 17,
      zoomSnap: 0.5,
      worldCopyJump: true,
    })
    mapRef.current = map
    map.attributionControl.setPrefix(false)

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    }).addTo(map)

    const userIcon = L.divIcon({
      className: 'xp-luser',
      html: '<span aria-hidden="true"></span>',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    })
    userRef.current = L.marker([center.lat, center.lng], {
      icon: userIcon,
      interactive: false,
      keyboard: false,
      zIndexOffset: -100,
    }).addTo(map)

    circleRef.current = L.circle([center.lat, center.lng], {
      radius: radiusKm * 1000,
      color: '#8A5CF0',
      weight: 1.2,
      opacity: 0.45,
      fillColor: '#8A5CF0',
      fillOpacity: 0.05,
      dashArray: '4 7',
      interactive: false,
    }).addTo(map)

    markersRef.current = L.layerGroup().addTo(map)
    map.setView([center.lat, center.lng], 14)

    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(host)
    map.whenReady(() => map.invalidateSize())

    return () => {
      ro.disconnect()
      map.remove()
      mapRef.current = null
      markersRef.current = null
      circleRef.current = null
      userRef.current = null
    }
    // Initialisation unique : les effets suivants synchronisent rayon, focus et épingles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const layer = markersRef.current
    if (!layer) return
    layer.clearLayers()
    coaches.forEach(c => {
      const icon = L.divIcon({
        className: 'xp-lmarker',
        html: `<span class="xp-lpin${c.id === selectedId ? ' is-on' : ''}${c.available ? '' : ' is-off'}" data-coach="${c.id}"><img src="${c.photo}" alt="" /></span>`,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
      })
      const marker = L.marker([c.lat, c.lng], {
        icon,
        title: c.name,
        alt: c.name,
        riseOnHover: true,
        keyboard: true,
      })
      marker.on('click', () => onSelectRef.current(c.id))
      marker.addTo(layer)

      const element = marker.getElement()
      if (element) {
        element.setAttribute('role', 'button')
        element.setAttribute('aria-label', `Ouvrir l'aperçu de ${c.name}`)
        element.setAttribute('aria-expanded', c.id === selectedId ? 'true' : 'false')
        element.addEventListener('keydown', event => {
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          onSelectRef.current(c.id)
        })
      }
    })
    // La signature évite de recréer les épingles quand seule la sélection change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markerKey])

  useEffect(() => {
    markersRef.current?.eachLayer(layer => {
      const element = (layer as L.Marker).getElement()
      const pin = element?.querySelector<HTMLElement>('.xp-lpin')
      const isOn = pin?.dataset.coach === selectedId
      pin?.classList.toggle('is-on', isOn)
      element?.setAttribute('aria-expanded', isOn ? 'true' : 'false')
    })
  }, [selectedId])

  useEffect(() => {
    const map = mapRef.current
    const circle = circleRef.current
    const user = userRef.current
    if (!map || !circle || !user) return
    user.setLatLng([center.lat, center.lng])
    circle.setLatLng([center.lat, center.lng])
    circle.setRadius(radiusKm * 1000)
    map.fitBounds(circle.getBounds(), {
      padding: [28, 28],
      maxZoom: 16,
      animate: false,
    })
  }, [radiusKm, center.lat, center.lng])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !focus) return
    map.setView([focus.lat, focus.lng], focus.zoom, { animate: false })
  }, [focus])

  useEffect(() => {
    if (focus) return
    const map = mapRef.current
    const circle = circleRef.current
    if (!map || !circle) return
    map.fitBounds(circle.getBounds(), {
      padding: [28, 28],
      maxZoom: 16,
      animate: false,
    })
  }, [focus])

  const zoomBy = (delta: number) => {
    const map = mapRef.current
    if (!map) return
    const next = Math.min(map.getMaxZoom(), Math.max(map.getMinZoom(), Math.round(map.getZoom()) + delta))
    map.setZoom(next, { animate: false })
  }

  return (
    <div className="xp-leaflet">
      <div ref={hostRef} className="xp-leaflet-host" role="application" aria-label="Carte des coachs autour de vous" />
      <div className="xp-zoom" role="group" aria-label="Zoom de la carte">
        <button type="button" onClick={() => zoomBy(1)} aria-label="Zoomer sur la carte">+</button>
        <button type="button" onClick={() => zoomBy(-1)} aria-label="Dézoomer la carte">−</button>
      </div>
    </div>
  )
}
