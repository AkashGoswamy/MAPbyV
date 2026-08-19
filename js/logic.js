// ===== Smart Truck Route Intelligence — Core Logic =====
// Ported 1:1 from the notebook's Python functions.

function documentationCheck(truckType, material) {
  const docs = [
    "Valid vehicle registration",
    "Valid driving/commercial permits as applicable",
    "Insurance and fitness documents"
  ];
  if (material === "Hazardous Material") {
    docs.push("Hazardous-cargo permits/documentation");
    docs.push("Required safety/transport documentation");
  }
  if (truckType === "16-Wheeler") {
    docs.push("Check heavy/oversize route permits where applicable");
  }
  return docs;
}

function evaluateRoute(route, truckType, material, weight_t, height_m, length_m, cargoValue, heavyRain) {
  const profile = TRUCK_TYPES[truckType];
  const reasons = [];
  let eligible = true;

  if (weight_t > route.max_weight_t || weight_t > profile.max_weight_t) {
    eligible = false;
    reasons.push("weight restriction");
  }
  if (height_m > route.max_height_m || height_m > profile.max_height_m) {
    eligible = false;
    reasons.push("height restriction");
  }
  if (length_m > route.max_length_m || length_m > profile.max_length_m) {
    eligible = false;
    reasons.push("length restriction");
  }
  if (material === "Hazardous Material" && !route.hazardous_allowed) {
    eligible = false;
    reasons.push("not suitable for hazardous cargo");
  }

  let score = 100.0;

  // Time preference
  score -= route.normal_time_hr * 4.0;

  // Heavy rain penalty
  if (heavyRain && !route.heavy_rain_safe) {
    score -= 45;
    reasons.push("unsafe during heavy rain");
  }

  // Hazardous cargo avoids populated routes
  if (material === "Hazardous Material") {
    score -= route.village_exposure * 35;
  }

  // Heavy truck preferences
  if (truckType === "16-Wheeler") {
    if (route.route === "D") score += 25;
    else if (route.route === "B") score -= 35;
    else if (route.route === "A") score -= 10;
  }

  // High-value cargo
  if (material === "High-Value Cargo" || cargoValue >= 50000000) {
    if (route.route === "E") score += 30;
    else score -= route.toll / 300;
  }

  // Time-sensitive cargo
  if (material === "Time-Sensitive Cargo") {
    if (route.route === "A" || route.route === "E") score += 20;
  }

  // Slight preference for lower toll unless premium needed
  if (material !== "High-Value Cargo" && material !== "Time-Sensitive Cargo") {
    score -= route.toll / 700;
  }

  const status = eligible ? "Eligible" : "Not Recommended";
  return { eligible, score: Math.round(score * 10) / 10, status, reasons };
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371.0;
  const toRad = (d) => (d * Math.PI) / 180;
  const p1 = toRad(lat1), p2 = toRad(lat2);
  const dphi = toRad(lat2 - lat1);
  const dlambda = toRad(lon2 - lon1);
  const a = Math.sin(dphi / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dlambda / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function nearestPlace(lat, lon, places) {
  let best = null, bestD = Infinity;
  for (const p of places) {
    const d = haversineKm(lat, lon, p.lat, p.lon);
    if (d < bestD) { bestD = d; best = p; }
  }
  return [bestD, best];
}

function emergencyRecommendation(lat, lon) {
  const [garageD, garage] = nearestPlace(lat, lon, GARAGES);
  const [parkingD, parking] = nearestPlace(lat, lon, PARKING);
  return { garage, garageD, parking, parkingD };
}

// Main planner — mirrors the Python `planner()` function, but start/destination
// are now free-text geocoded locations { name, lat, lon }, and baseDistanceKm
// comes from a real road-routing lookup rather than a straight-line guess.
function planRoute({ start, destination, baseDistanceKm, truckType, material, weight_t, height_m, length_m, cargoValue, heavyRain, emergency }) {
  const docs = documentationCheck(truckType, material);

  const candidates = buildRoutesFor(start, destination, baseDistanceKm);
  if (candidates.length === 0) {
    return { noRoute: true };
  }

  const results = candidates.map((r) => ({
    route: r,
    ev: evaluateRoute(r, truckType, material, weight_t, height_m, length_m, cargoValue, heavyRain)
  }));

  const eligible = results.filter((x) => x.ev.eligible);
  let best = null;
  if (eligible.length > 0) {
    best = eligible.reduce((a, b) => (b.ev.score > a.ev.score ? b : a));
  }

  results.sort((a, b) => b.ev.score - a.ev.score);

  const mapRoute = best ? best.route : candidates[0];
  const emergencyInfo = emergency ? emergencyRecommendation(start.lat, start.lon) : null;

  return { docs, results, best, mapRoute, emergencyInfo, heavyRain, truckType, material, weight_t, height_m, length_m };
}
