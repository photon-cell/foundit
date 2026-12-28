const EARTH_RADIUS_KM = 6371.0088

function validCoordinate(value, minimum, maximum) {
  if (value === null || value === undefined || value === '') return null
  const coordinate = Number(value)
  return Number.isFinite(coordinate) && coordinate >= minimum && coordinate <= maximum
    ? coordinate
    : null
}

export function hasValidCoordinates(latitude, longitude) {
  return validCoordinate(latitude, -90, 90) !== null &&
    validCoordinate(longitude, -180, 180) !== null
}

export function haversineDistanceKm(firstLatitude, firstLongitude, secondLatitude, secondLongitude) {
  const latitude1 = validCoordinate(firstLatitude, -90, 90)
  const longitude1 = validCoordinate(firstLongitude, -180, 180)
  const latitude2 = validCoordinate(secondLatitude, -90, 90)
  const longitude2 = validCoordinate(secondLongitude, -180, 180)
  if ([latitude1, longitude1, latitude2, longitude2].some((value) => value === null)) return null

  const radians = (degrees) => degrees * Math.PI / 180
  const latitudeDelta = radians(latitude2 - latitude1)
  const longitudeDelta = radians(longitude2 - longitude1)
  const haversine = Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(latitude1)) * Math.cos(radians(latitude2)) *
    Math.sin(longitudeDelta / 2) ** 2
  const boundedHaversine = Math.min(1, Math.max(0, haversine))
  return 2 * EARTH_RADIUS_KM * Math.atan2(
    Math.sqrt(boundedHaversine),
    Math.sqrt(1 - boundedHaversine),
  )
}
