// ===== Location search (Nominatim / OpenStreetMap geocoding) =====
// Free, no API key. Gives Google-Maps-style autocomplete for any place on earth.

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
let geocodeTimers = {};

function debounceGeocode(inputId, listId, onPick) {
  const input = document.getElementById(inputId);
  const list = document.getElementById(listId);

  input.addEventListener("input", () => {
    const q = input.value.trim();
    clearTimeout(geocodeTimers[inputId]);
    input.dataset.lat = "";
    input.dataset.lon = "";

    if (q.length < 3) {
      list.innerHTML = "";
      list.classList.remove("open");
      return;
    }

    geocodeTimers[inputId] = setTimeout(() => searchPlaces(q, list, input, onPick), 400);
  });

  document.addEventListener("click", (e) => {
    if (!list.contains(e.target) && e.target !== input) {
      list.classList.remove("open");
    }
  });
}

async function searchPlaces(query, listEl, inputEl, onPick) {
  listEl.innerHTML = `<li class="suggestion muted">Searching…</li>`;
  listEl.classList.add("open");

  try {
    const url = `${NOMINATIM_URL}?format=json&addressdetails=0&limit=6&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    const data = await res.json();

    if (!data.length) {
      listEl.innerHTML = `<li class="suggestion muted">No matches found</li>`;
      return;
    }

    listEl.innerHTML = "";
    for (const place of data) {
      const li = document.createElement("li");
      li.className = "suggestion";
      li.textContent = place.display_name;
      li.addEventListener("click", () => {
        inputEl.value = place.display_name;
        inputEl.dataset.lat = place.lat;
        inputEl.dataset.lon = place.lon;
        listEl.innerHTML = "";
        listEl.classList.remove("open");
        if (onPick) onPick(place);
      });
      listEl.appendChild(li);
    }
  } catch (err) {
    listEl.innerHTML = `<li class="suggestion muted">Search failed — check your connection</li>`;
  }
}
