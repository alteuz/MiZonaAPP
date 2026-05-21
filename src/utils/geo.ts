import { GeoPoint, GeoPolygon } from '@/types';

/**
 * Calculates the great-circle distance between two points on the Earth's surface
 * using the Haversine formula. Returns distance in meters.
 */
export function getDistance(p1: GeoPoint, p2: GeoPoint): number {
  const R = 6371e3; // Earth's radius in meters
  const phi1 = (p1.latitude * Math.PI) / 180;
  const phi2 = (p2.latitude * Math.PI) / 180;
  const deltaPhi = ((p2.latitude - p1.latitude) * Math.PI) / 180;
  const deltaLambda = ((p2.longitude - p1.longitude) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) *
      Math.cos(phi2) *
      Math.sin(deltaLambda / 2) *
      Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

/**
 * Ray-casting algorithm to determine if a point is inside a polygon.
 * Coordinates are formatted as GeoJSON: [longitude, latitude].
 */
export function isPointInPolygon(point: GeoPoint, polygon: GeoPolygon): boolean {
  // If there are no coordinates or outer ring, return false
  if (!polygon.coordinates || polygon.coordinates.length === 0) {
    return false;
  }

  const outerRing = polygon.coordinates[0];
  const x = point.longitude;
  const y = point.latitude;

  let inside = false;
  for (let i = 0, j = outerRing.length - 1; i < outerRing.length; j = i++) {
    const xi = outerRing[i][0];
    const yi = outerRing[i][1];
    const xj = outerRing[j][0];
    const yj = outerRing[j][1];

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }

  return inside;
}

/**
 * Checks if a point is inside the polygon OR within a certain radius (in meters) of any of its boundary segments.
 */
export function isPointNearPolygon(
  point: GeoPoint,
  polygon: GeoPolygon,
  radiusMeters: number
): boolean {
  // 1. First, check if the point is strictly inside the polygon
  if (isPointInPolygon(point, polygon)) {
    return true;
  }

  // 2. Otherwise, check distance to all vertices on the outer boundary
  if (!polygon.coordinates || polygon.coordinates.length === 0) {
    return false;
  }

  const outerRing = polygon.coordinates[0];
  for (const vertex of outerRing) {
    const vertexPoint: GeoPoint = {
      longitude: vertex[0],
      latitude: vertex[1],
    };
    if (getDistance(point, vertexPoint) <= radiusMeters) {
      return true;
    }
  }

  return false;
}
