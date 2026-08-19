// ===== Smart Truck Route Intelligence — Map (Leaflet + real OSRM road geometry) =====

let leafletMap = null;

function coloredIcon(color) {
  return L.divIcon({
    className: "truck-marker",
    html: `<div style="background:${color};width:16px;height:16px;border-radius:50%;border:2px solid white;box-shadow:0 0 3px rgba(0,0,0,0.5);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8]
  });
}

// roadCoords: the actual [[lat,lon], ...] road path returned by OSRM.
function buildMap(routeRecord, roadCoords, emergency) {
  const { start, end, startCoords, endCoords, name } = routeRecord;
  const coords = roadCoords && roadCoords.length ? roadCoords : [startCoords, endCoords];
  const mid = coords[Math.floor(coords.length / 2)];

  if (leafletMap) {
    leafletMap.remove();
    leafletMap = null;
  }

  leafletMap = L.map("map", { scrollWheelZoom: true }).setView(mid, 8);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(leafletMap);

  L.marker(startCoords, { icon: coloredIcon("#3b7a57") })
    .addTo(leafletMap)
    .bindPopup(`Pickup: ${start}`);

  L.marker(endCoords, { icon: coloredIcon("#c0392b") })
    .addTo(leafletMap)
    .bindPopup(`Destination: ${end}`);

  L.polyline(coords, { color: "#c77d2e", weight: 5, opacity: 0.9 })
    .addTo(leafletMap)
    .bindTooltip(name);

  if (emergency) {
    const { garage, garageD, parking, parkingD } = emergencyRecommendation(startCoords[0], startCoords[1]);
    L.marker([garage.lat, garage.lon], { icon: coloredIcon("#e08a1e") })
      .addTo(leafletMap)
      .bindPopup(`Garage: ${garage.name} (${garageD.toFixed(1)} km)`);
    L.marker([parking.lat, parking.lon], { icon: coloredIcon("#2f6690") })
      .addTo(leafletMap)
      .bindPopup(`Truck parking: ${parking.name} (${parkingD.toFixed(1)} km)`);
  }

  const bounds = L.latLngBounds(coords);
  leafletMap.fitBounds(bounds, { padding: [30, 30] });
}
