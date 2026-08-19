// ===== Real road routing (OSRM public demo server) =====
// No API key needed. Returns actual road geometry, distance and duration.

const OSRM_URL = "https://router.project-osrm.org/route/v1/driving";

// Fetch a real driving route between two {lat, lon} points.
// Returns { coords: [[lat,lon], ...], distanceKm, durationHr }
async function fetchRoadRoute(start, end) {
  const url = `${OSRM_URL}/${start.lon},${start.lat};${end.lon},${end.lat}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Routing request failed");
  const data = await res.json();

  if (data.code !== "Ok" || !data.routes || !data.routes.length) {
    throw new Error("No road route found between these points");
  }

  const route = data.routes[0];
  const coords = route.geometry.coordinates.map(([lon, lat]) => [lat, lon]);

  return {
    coords,
    distanceKm: route.distance / 1000,
    durationHr: route.duration / 3600
  };
}
