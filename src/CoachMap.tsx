import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useStore } from './store'

const DARK_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
const LIGHT_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}'

/* ============================================================
   CARTE — fond sombre minimal autour de l'utilisateur
   Tuiles sans libellés, halo de proximité, épingles photo.
   ============================================================ */

type PinEntry = { marker: L.Marker; latlng: L.LatLng }

/**
 * Garde les épingles lisibles : deux portraits ne se touchent jamais.
 * La position géographique reste la référence ; seul l’affichage se décale
 * de quelques pixels, en spirale, quand deux coachs sont trop proches.
 */
function spreadPins(map: L.Map, entries: PinEntry[]) {
  const placed: { x: number; y: number }[] = []
  const size = map.getSize()
  entries.forEach(({ marker, latlng }) => {
    const base = map.latLngToContainerPoint(latlng)
    let point = { x: base.x, y: base.y }
    for (let step = 0; step < 48; step += 1) {
      const radius = step === 0 ? 0 : 62 * Math.sqrt(step)
      const angle = step * 2.39996
      const x = base.x + Math.cos(angle) * radius
      const y = base.y + Math.sin(angle) * radius * 0.72
      const inside = x >= 50 && x <= size.x - 50 && y >= 120 && y <= size.y - 168
      const free = placed.every(other => Math.hypot(other.x - x, other.y - y) >= 78)
      if (inside && free) { point = { x, y }; break }
    }
    placed.push(point)
    marker.setLatLng(map.containerPointToLatLng([point.x, point.y]))
  })
}

export type MapCoach = {
  id: string
  name: string
  photo: string
  price: number
  domain: string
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
  const { theme } = useStore()
  const themeRef = useRef(theme)
  themeRef.current = theme
  const tileRef = useRef<L.TileLayer | null>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markersRef = useRef<L.LayerGroup | null>(null)
  const userRef = useRef<L.Marker | null>(null)
  const radiusRef = useRef<L.Circle | null>(null)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect
  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady
  const pinsRef = useRef<PinEntry[]>([])
  const markerKey = coaches.map(c => `${c.id}:${c.price}:${c.photo}:${c.available ? 1 : 0}:${c.lat}:${c.lng}`).join('|')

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
      themeRef.current === 'light' ? LIGHT_TILES : DARK_TILES,
      {
        maxNativeZoom: 16,
        maxZoom: 18,
        attribution:
          'Powered by <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a> — HERE, Garmin, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      },
    )
    tiles.on('load', markReady)
    tiles.addTo(map)
    tileRef.current = tiles
    host.dataset.theme = themeRef.current

    const fallback = window.setTimeout(markReady, 2600)

    /* Halo de proximité : un seul cercle, très discret, autour de l'utilisateur. */
    radiusRef.current = L.circle([center.lat, center.lng], {
      radius: 1200,
      color: 'rgba(232, 166, 188, 0.36)',
      weight: 1,
      fillColor: '#E8A6BC',
      fillOpacity: 0.035,
      interactive: false,
    }).addTo(map)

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
    const handleZoom = () => spreadPins(map, pinsRef.current)
    map.on('zoomend', handleZoom)

    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(host)
    map.whenReady(() => map.invalidateSize())

    return () => {
      cancelled = true
      window.clearTimeout(fallback)
      ro.disconnect()
      map.off('zoomend', handleZoom)
      map.remove()
      mapRef.current = null
      markersRef.current = null
      userRef.current = null
      radiusRef.current = null
      pinsRef.current = []
    }
    // Initialisation unique : les effets suivants synchronisent les épingles et la sélection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const layer = markersRef.current
    if (!layer) return
    layer.clearLayers()
    const nextPins: PinEntry[] = []
    coaches.forEach(c => {
      const icon = L.divIcon({
        className: 'xp5-marker',
        html:
          `<span class="xp5-pin${c.id === selectedId ? ' is-on' : ''}${c.available ? '' : ' is-off'}" data-coach="${c.id}">` +
          `<span class="xp5-pin-photo"><img src="${c.photo}" alt="" draggable="false" /></span>` +
          `<span class="xp5-pin-price">${c.price} €</span>` +
          `<span class="xp5-pin-domain">${c.domain}</span>` +
          `<span class="xp5-pin-tip" aria-hidden="true"></span>` +
          `</span>`,
        iconSize: [88, 94],
        iconAnchor: [44, 88],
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
      nextPins.push({ marker, latlng: L.latLng(c.lat, c.lng) })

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
    pinsRef.current = nextPins
    const map = mapRef.current
    if (map) spreadPins(map, nextPins)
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
    tileRef.current?.setUrl(theme === 'light' ? LIGHT_TILES : DARK_TILES)
    if (hostRef.current) hostRef.current.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    const map = mapRef.current
    const user = userRef.current
    if (!map || !user) return
    user.setLatLng([center.lat, center.lng])
    radiusRef.current?.setLatLng([center.lat, center.lng])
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
