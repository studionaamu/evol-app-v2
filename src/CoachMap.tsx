import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

/* ============================================================
   CARTE — fond sombre minimal autour de l'utilisateur
   Tuiles Esri Dark Gray, épingles photo + tarif, point discret.
   ============================================================ */

const XP_LABELS = [
  { name: 'Le Marais', lat: 48.8590, lng: 2.3625 },
  { name: 'Bastille', lat: 48.8532, lng: 2.3698 },
  { name: 'République', lat: 48.8674, lng: 2.3632 },
]

export type MapCoach = {
  id: string
  name: string
  photo: string
  price: number
  lat: number
  lng: number
  available: boolean
}

type Props = {
  coaches: MapCoach[]
  selectedId: string | null
  center: { lat: number; lng: number }
  onSelect: (id: string | null) => void
  onReady?: () => void
}

export function CoachMap({ coaches, selectedId, center, onSelect, onReady }: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markersRef = useRef<L.LayerGroup | null>(null)
  const userRef = useRef<L.Marker | null>(null)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect
  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady
  const markerKey = coaches.map(c => `${c.id}:${c.price}:${c.photo}:${c.available ? 1 : 0}`).join('|')

  useEffect(() => {
    const host = hostRef.current
    if (!host || mapRef.current) return

    let cancelled = false
    let readyFired = false
    const markReady = () => {
      if (cancelled || readyFired) return
      readyFired = true
      onReadyRef.current?.()
    }

    const map = L.map(host, {
      zoomControl: false,
      attributionControl: true,
      minZoom: 3,
      maxZoom: 18,
      zoomSnap: 0.5,
      zoomDelta: 0.5,
      worldCopyJump: true,
      preferCanvas: false,
    })
    mapRef.current = map
    map.attributionControl.setPrefix(false)
    map.attributionControl.setPosition('bottomleft')

    const tiles = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 16,
        maxZoom: 18,
        attribution:
          'Powered by <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a> — HERE, Garmin, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      },
    )
    tiles.on('load', markReady)
    tiles.addTo(map)

    XP_LABELS.forEach(label => {
      const icon = L.divIcon({
        className: 'xp5-city-label',
        html: `<span class="xp5-city-label-inner">${label.name}</span>`,
        iconSize: [0, 0],
      })
      L.marker([label.lat, label.lng], {
        icon,
        interactive: false,
        keyboard: false,
        zIndexOffset: -1000,
      }).addTo(map)
    })

    const fallback = window.setTimeout(markReady, 2600)

    const userIcon = L.divIcon({
      className: 'xp5-user-marker',
      html: '<span aria-hidden="true"></span>',
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    })
    userRef.current = L.marker([center.lat, center.lng], {
      icon: userIcon,
      interactive: false,
      keyboard: false,
      zIndexOffset: -500,
    }).addTo(map)

    markersRef.current = L.layerGroup().addTo(map)
    map.setView([center.lat, center.lng], 13.5, { animate: false })
    map.on('click', () => onSelectRef.current(null))

    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(host)
    map.whenReady(() => map.invalidateSize())

    return () => {
      cancelled = true
      window.clearTimeout(fallback)
      ro.disconnect()
      map.remove()
      mapRef.current = null
      markersRef.current = null
      userRef.current = null
    }
    // Initialisation unique : les effets suivants synchronisent les épingles et la sélection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const layer = markersRef.current
    if (!layer) return
    layer.clearLayers()
    coaches.forEach(c => {
      const icon = L.divIcon({
        className: 'xp5-marker',
        html:
          `<span class="xp5-pin${c.id === selectedId ? ' is-on' : ''}${c.available ? '' : ' is-off'}" data-coach="${c.id}">` +
          `<span class="xp5-pin-photo"><img src="${c.photo}" alt="" draggable="false" /></span>` +
          `<span class="xp5-pin-price">${c.price} €</span>` +
          `</span>`,
        iconSize: [62, 76],
        iconAnchor: [31, 24],
      })
      const marker = L.marker([c.lat, c.lng], {
        icon,
        title: c.name,
        alt: c.name,
        riseOnHover: true,
        keyboard: true,
        bubblingMouseEvents: false,
      })
      marker.on('click', () => onSelectRef.current(c.id))
      marker.addTo(layer)

      const element = marker.getElement()
      if (element) {
        element.setAttribute('role', 'button')
        element.setAttribute('aria-label', `Ouvrir l'aperçu de ${c.name}, ${c.price} euros`)
        element.setAttribute('aria-expanded', c.id === selectedId ? 'true' : 'false')
        element.addEventListener('keydown', (event: KeyboardEvent) => {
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
      const pin = element?.querySelector<HTMLElement>('.xp5-pin')
      const isOn = pin?.dataset.coach === selectedId
      pin?.classList.toggle('is-on', Boolean(isOn))
      element?.setAttribute('aria-expanded', isOn ? 'true' : 'false')
    })
  }, [selectedId])

  useEffect(() => {
    const map = mapRef.current
    const user = userRef.current
    if (!map || !user) return
    user.setLatLng([center.lat, center.lng])
    map.setView([center.lat, center.lng], map.getZoom(), { animate: false })
  }, [center.lat, center.lng])

  return (
    <div className="xp5-leaflet">
      <div
        ref={hostRef}
        className="xp5-leaflet-host"
        role="region"
        aria-label="Carte des coachs autour de vous"
      />
    </div>
  )
}
