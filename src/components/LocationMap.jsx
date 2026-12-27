import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'

const DEFAULT_CENTER = [27.7172, 85.324]
const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
const EMPTY_ITEMS = []
const MARKER_ICON = L.divIcon({
  className: 'foundit-marker-icon',
  html: '<span class="foundit-map-marker"></span>',
  iconSize: [28, 36],
  iconAnchor: [14, 34],
  popupAnchor: [0, -30],
})

function hasCoordinates(item) {
  return item?.latitude != null &&
    item?.longitude != null &&
    Number.isFinite(Number(item.latitude)) &&
    Number.isFinite(Number(item.longitude))
}

function coordinatesFromLatLng(latLng) {
  return {
    latitude: Number(latLng.lat.toFixed(6)),
    longitude: Number(latLng.lng.toFixed(6)),
  }
}

function createPopupContent(item, linkToItem) {
  const content = document.createElement('div')
  content.className = 'location-map-popup'
  const title = linkToItem ? document.createElement('a') : document.createElement('strong')
  title.textContent = item.title || 'FoundIt report'
  if (linkToItem && item.id) title.href = `/item/${encodeURIComponent(item.id)}`
  content.append(title)
  if (item.location) {
    const location = document.createElement('span')
    location.textContent = item.location
    content.append(location)
  }
  return content
}

function LocationMap({
  editable = false,
  items = EMPTY_ITEMS,
  latitude = null,
  longitude = null,
  onChange,
}) {
  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const pickerCenterAppliedRef = useRef(false)
  const [geolocationError, setGeolocationError] = useState('')
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    if (!mapContainerRef.current) return undefined
    const map = L.map(mapContainerRef.current, { scrollWheelZoom: false }).setView(DEFAULT_CENTER, 12)
    mapRef.current = map
    pickerCenterAppliedRef.current = false
    L.tileLayer(TILE_URL, {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map)

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return undefined
    const markerLayer = L.layerGroup().addTo(map)

    if (editable) {
      function setPin(latLng) {
        onChange?.(coordinatesFromLatLng(latLng))
        setGeolocationError('')
      }

      if (latitude != null && longitude != null) {
        if (!pickerCenterAppliedRef.current) {
          map.setView([Number(latitude), Number(longitude)], 14)
          pickerCenterAppliedRef.current = true
        }
        const marker = L.marker([Number(latitude), Number(longitude)], {
          draggable: true,
          icon: MARKER_ICON,
        }).addTo(markerLayer)
        marker.on('dragend', () => setPin(marker.getLatLng()))
      }

      const handleMapClick = (event) => setPin(event.latlng)
      map.on('click', handleMapClick)
      return () => {
        map.off('click', handleMapClick)
        if (map.hasLayer(markerLayer)) map.removeLayer(markerLayer)
      }
    }

    const pinnedItems = items.filter(hasCoordinates)
    pinnedItems.forEach((item) => {
      const marker = L.marker([Number(item.latitude), Number(item.longitude)], { icon: MARKER_ICON })
        .addTo(markerLayer)
      marker.bindPopup(createPopupContent(item, true))
      if (pinnedItems.length === 1) marker.openPopup()
    })

    if (pinnedItems.length > 1) {
      const bounds = L.latLngBounds(pinnedItems.map((item) => [Number(item.latitude), Number(item.longitude)]))
      map.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 })
    } else if (pinnedItems.length === 1) {
      map.setView([Number(pinnedItems[0].latitude), Number(pinnedItems[0].longitude)], 14)
    }

    return () => {
      if (map.hasLayer(markerLayer)) map.removeLayer(markerLayer)
    }
  }, [editable, items, latitude, longitude, onChange])

  function useMyLocation() {
    setGeolocationError('')
    if (!navigator.geolocation) {
      setGeolocationError('Location access is not available in this browser.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const nextCoordinates = coordinatesFromLatLng({ lat: coords.latitude, lng: coords.longitude })
        onChange?.(nextCoordinates)
        pickerCenterAppliedRef.current = true
        mapRef.current?.setView([nextCoordinates.latitude, nextCoordinates.longitude], 15)
        setLocating(false)
      },
      () => {
        setGeolocationError('We couldn’t access your location. Check your browser permission or place a pin on the map.')
        setLocating(false)
      },
      { enableHighAccuracy: false, maximumAge: 60000, timeout: 10000 },
    )
  }

  function clearPin() {
    onChange?.({ latitude: null, longitude: null })
    setGeolocationError('')
  }

  return (
    <div className={`location-map-shell${editable ? ' location-map-picker' : ''}`}>
      {editable && (
        <div className="location-map-actions">
          <span>{latitude != null && longitude != null ? 'Pin selected — drag to adjust.' : 'Click the map to add an approximate pin.'}</span>
          <div>
            <button className="button button-outline" disabled={locating} onClick={useMyLocation} type="button">{locating ? 'Locating…' : 'Use my location'}</button>
            {latitude != null && longitude != null && <button className="map-clear-pin" onClick={clearPin} type="button">Clear pin</button>}
          </div>
        </div>
      )}
      <div
        aria-label={editable ? 'Choose an approximate report location on the map' : 'Map of pinned report locations'}
        className="location-map-container"
        ref={mapContainerRef}
        role="application"
      />
      {geolocationError && <p className="location-map-error" role="alert">{geolocationError}</p>}
    </div>
  )
}

export default LocationMap
