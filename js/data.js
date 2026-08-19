// ===== Smart Truck Route Intelligence — Data =====
// Ported from the original Jupyter notebook (Python) prototype.

const TRUCK_TYPES = {
  "8-Wheeler": { max_weight_t: 25, max_height_m: 4.0, max_length_m: 14.0 },
  "16-Wheeler": { max_weight_t: 40, max_height_m: 4.5, max_length_m: 18.0 }
};

const MATERIALS = [
  "General Goods",
  "Food / Perishable",
  "Hazardous Material",
  "High-Value Cargo",
  "Time-Sensitive Cargo"
];

const ROUTE_TYPES = {
  A: {
    name: "Route A — Fastest Route",
    base_time_factor: 1.00, toll: 300,
    max_weight_t: 35, max_height_m: 4.2, max_length_m: 16.0,
    heavy_rain_safe: false, hazardous_allowed: true, village_exposure: 0.10,
    description: "Shortest and fastest route, but can become unsafe during heavy rains due to flooding or slippery roads."
  },
  B: {
    name: "Route B — Restricted Route",
    base_time_factor: 1.15, toll: 200,
    max_weight_t: 25, max_height_m: 4.0, max_length_m: 14.0,
    heavy_rain_safe: true, hazardous_allowed: true, village_exposure: 0.15,
    description: "Suitable for cars, bikes and trucks up to 8 wheels. Larger/heavier trucks may face road or bridge limitations."
  },
  C: {
    name: "Route C — Village Route",
    base_time_factor: 1.30, toll: 100,
    max_weight_t: 40, max_height_m: 4.5, max_length_m: 18.0,
    heavy_rain_safe: true, hazardous_allowed: false, village_exposure: 0.90,
    description: "Good road conditions, but slower due to villages, settlements and local traffic. Avoid for hazardous cargo due to higher population exposure."
  },
  D: {
    name: "Route D — Heavy Truck Route",
    base_time_factor: 1.45, toll: 500,
    max_weight_t: 40, max_height_m: 4.5, max_length_m: 18.0,
    heavy_rain_safe: true, hazardous_allowed: true, village_exposure: 0.05,
    description: "Designed for heavy and large trucks, with high load-bearing roads, strong bridges and fewer weight restrictions. Takes longer due to a longer, safer route."
  },
  E: {
    name: "Route E — Premium Route",
    base_time_factor: 1.10, toll: 1500,
    max_weight_t: 40, max_height_m: 4.5, max_length_m: 18.0,
    heavy_rain_safe: true, hazardous_allowed: true, village_exposure: 0.05,
    description: "Better road conditions, fewer delays and higher reliability, but higher toll costs. Ideal for high-value or time-sensitive cargo."
  }
};

// Demo service locations (garages/parking) stay fixed reference points for the
// emergency-mode feature. Pickup/destination are now free-text, geocoded locations.
const ROUTE_SPEED_KMH = { A: 55, B: 48, C: 42, D: 38, E: 52 };

const GARAGES = [
  { name: "Hyderabad Heavy Vehicle Service Centre", lat: 17.401, lon: 78.475, type: "Heavy truck garage" },
  { name: "Secunderabad Truck Repair Hub", lat: 17.445, lon: 78.505, type: "Heavy truck garage" },
  { name: "Warangal Highway Truck Service", lat: 17.975, lon: 79.600, type: "Truck service" },
  { name: "Vijayawada Highway Garage", lat: 16.515, lon: 80.635, type: "Heavy vehicle garage" }
];

const PARKING = [
  { name: "Hyderabad Truck Rest Area", lat: 17.395, lon: 78.470 },
  { name: "Secunderabad Safe Truck Parking", lat: 17.448, lon: 78.515 },
  { name: "Warangal Truck Rest Stop", lat: 17.982, lon: 79.590 },
  { name: "Vijayawada Truck Parking Area", lat: 16.520, lon: 80.640 }
];

// Build the 5 route options for any pickup/destination pair. baseDistanceKm
// comes from a real road-routing lookup (OSRM), not a straight-line guess.
// The 5 "route types" are prototype variants scored against that real base
// distance/time — the underlying road geometry itself comes from OSRM.
function buildRoutesFor(start, end, baseDistanceKm) {
  const base = baseDistanceKm;

  const routes = [];
  for (const code of Object.keys(ROUTE_TYPES)) {
    const r = ROUTE_TYPES[code];
    const distance = Math.round(base * (0.95 + 0.12 * r.base_time_factor) * 10) / 10;
    const speed = ROUTE_SPEED_KMH[code];
    const time_hours = distance / speed;
    routes.push({
      id: `${start.name} → ${end.name} / Route ${code}`,
      start: start.name, end: end.name,
      startCoords: [start.lat, start.lon],
      endCoords: [end.lat, end.lon],
      route: code,
      name: r.name,
      distance_km: distance,
      normal_time_hr: time_hours,
      toll: r.toll,
      max_weight_t: r.max_weight_t,
      max_height_m: r.max_height_m,
      max_length_m: r.max_length_m,
      heavy_rain_safe: r.heavy_rain_safe,
      hazardous_allowed: r.hazardous_allowed,
      village_exposure: r.village_exposure,
      description: r.description
    });
  }
  return routes;
}
