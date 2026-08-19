// ===== Smart Truck Route Intelligence — App wiring =====

function populateSelect(id, options) {
  const el = document.getElementById(id);
  el.innerHTML = "";
  for (const opt of options) {
    const o = document.createElement("option");
    o.value = opt;
    o.textContent = opt;
    el.appendChild(o);
  }
}

function getPickedLocation(inputId) {
  const el = document.getElementById(inputId);
  const lat = parseFloat(el.dataset.lat);
  const lon = parseFloat(el.dataset.lon);
  if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
  return { name: el.value, lat, lon };
}

function showFieldError(inputId, message) {
  const errEl = document.getElementById(inputId + "Error");
  if (errEl) errEl.textContent = message || "";
}

function initForm() {
  populateSelect("truckType", Object.keys(TRUCK_TYPES));
  populateSelect("material", MATERIALS);
  document.getElementById("truckType").value = "16-Wheeler";
  document.getElementById("material").value = "General Goods";

  debounceGeocode("start", "startList", () => showFieldError("start", ""));
  debounceGeocode("destination", "destinationList", () => showFieldError("destination", ""));

  document.getElementById("runBtn").addEventListener("click", runPlanner);
}

function renderResults(res, roadCoords) {
  const resultEl = document.getElementById("result");

  const { docs, results, best, heavyRain, truckType, material, weight_t, height_m, length_m, emergencyInfo } = res;

  let html = "";
  html += `<h2>Recommendation</h2>`;
  html += `<p class="meta"><strong>Truck:</strong> ${truckType} &nbsp;\u00b7&nbsp; <strong>Material:</strong> ${material}</p>`;
  html += `<p class="meta"><strong>Load:</strong> ${weight_t} t &nbsp;\u00b7&nbsp; <strong>Height:</strong> ${height_m} m &nbsp;\u00b7&nbsp; <strong>Length:</strong> ${length_m} m</p>`;

  if (heavyRain) {
    html += `<p class="warn">Heavy rain mode is on \u2014 rain-unsafe routes are heavily penalized.</p>`;
  }

  if (best) {
    const r = best.route;
    html += `
      <div class="highlight-box good">
        <span class="route-tag">Route ${r.route}</span>
        <h3>${r.name}</h3>
        <p class="stat-row"><strong>${r.distance_km} km</strong> &nbsp;\u00b7&nbsp; <strong>${r.normal_time_hr.toFixed(1)} hr</strong> predicted</p>
        <p>${r.description}</p>
      </div>`;
  } else {
    html += `<p class="warn"><strong>No route is currently eligible for the entered truck and cargo.</strong></p>`;
  }

  html += `<h3 class="section-heading">Route comparison</h3>`;
  html += `<table class="route-table"><tr><th>Route</th><th>Status</th><th>Distance</th><th>Time</th></tr>`;
  for (const { route: r, ev } of results) {
    const reasons = ev.reasons.length ? ev.reasons.join(", ") : "Suitable";
    const rowClass = ev.eligible ? "" : "ineligible-row";
    html += `<tr class="${rowClass}">
      <td><strong>${r.name}</strong></td>
      <td>${ev.status}<br><small>${reasons}</small></td>
      <td>${r.distance_km} km</td>
      <td>${r.normal_time_hr.toFixed(1)} hr</td>
    </tr>`;
  }
  html += `</table>`;

  html += `<h3 class="section-heading">Documentation reminder</h3><ul class="doc-list">`;
  for (const d of docs) html += `<li>${d}</li>`;
  html += `</ul>`;

  if (emergencyInfo) {
    const { garage, garageD, parking, parkingD } = emergencyInfo;
    html += `
      <div class="highlight-box emergency">
        <h3>Emergency breakdown mode</h3>
        <p><strong>Nearest demo garage:</strong> ${garage.name} \u2014 ${garageD.toFixed(1)} km</p>
        <p><strong>Nearest demo safe truck parking:</strong> ${parking.name} \u2014 ${parkingD.toFixed(1)} km</p>
      </div>`;
  }

  resultEl.innerHTML = html;

  document.getElementById("mapCard").style.display = "block";
  buildMap(res.mapRoute, roadCoords, !!emergencyInfo);
}

async function runPlanner() {
  showFieldError("start", "");
  showFieldError("destination", "");

  const start = getPickedLocation("start");
  const destination = getPickedLocation("destination");

  let hasError = false;
  if (!start) {
    showFieldError("start", "Pick a location from the suggestions list");
    hasError = true;
  }
  if (!destination) {
    showFieldError("destination", "Pick a location from the suggestions list");
    hasError = true;
  }
  if (hasError) return;

  const truckType = document.getElementById("truckType").value;
  const material = document.getElementById("material").value;
  const weight_t = parseFloat(document.getElementById("weight_t").value);
  const height_m = parseFloat(document.getElementById("height_m").value);
  const length_m = parseFloat(document.getElementById("length_m").value);
  const cargoValue = parseFloat(document.getElementById("cargoValue").value);
  const heavyRain = document.getElementById("heavyRain").checked;
  const emergency = document.getElementById("emergency").checked;

  const resultEl = document.getElementById("result");
  const runBtn = document.getElementById("runBtn");
  runBtn.disabled = true;
  runBtn.textContent = "Finding the road route…";
  resultEl.innerHTML = `<p class="meta">Looking up the real road route between these two points…</p>`;
  document.getElementById("mapCard").style.display = "none";

  let roadRoute;
  try {
    roadRoute = await fetchRoadRoute(start, destination);
  } catch (err) {
    resultEl.innerHTML = `<p class="warn"><strong>Could not find a road route between these two points.</strong> Try picking locations that are connected by road, or search again.</p>`;
    runBtn.disabled = false;
    runBtn.textContent = "Find best truck route";
    return;
  }

  const res = planRoute({
    start, destination, baseDistanceKm: roadRoute.distanceKm,
    truckType, material,
    weight_t, height_m, length_m, cargoValue,
    heavyRain, emergency
  });

  renderResults(res, roadRoute.coords);

  runBtn.disabled = false;
  runBtn.textContent = "Find best truck route";
}

document.addEventListener("DOMContentLoaded", initForm);
