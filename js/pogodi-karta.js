(() => {
  const byId = id => document.getElementById(id);
  const frame = byId('map-quiz-frame');
  const controls = byId('map-quiz-controls');
  const confirm = byId('map-quiz-confirm');
  const feedback = byId('map-quiz-feedback');
  const locations = ['hamzibegova', 'zavnobih', 'susnjar'].map(slug => PLACES.find(place => place.slug === slug));
  const bounds = [[44.754, 16.646], [44.777, 16.695]];
  const t = (key, vars) => I18n.t('kv.map.' + key, vars);
  let map, pins, guess, location, distance;

  function createMap() {
    map = L.map('map-quiz-map', {
      scrollWheelZoom: false, minZoom: 12, maxZoom: 18, maxBounds: L.latLngBounds(bounds).pad(1)
    });
    map.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    // The river remains visible when the base map is still loading.
    for (const river of window.ZLJ_RIVERS.filter(river => river.n === 'Sana')) {
      L.polyline(river.p, { color: '#168697', opacity: .8, weight: 3, interactive: false }).addTo(map);
    }
    pins = L.layerGroup().addTo(map);
    map.on('click', event => choose(event.latlng));
  }

  function choose(point) {
    if (!location || distance != null) return;
    guess = point;
    pins.clearLayers();
    L.circleMarker(guess, { radius: 8, color: '#fff', weight: 2, fillColor: '#8f411f', fillOpacity: 1 })
      .addTo(pins).bindTooltip(t('guess'), { permanent: true, direction: 'left' });
    confirm.disabled = false;
    translate();
  }

  function show(place) {
    location = place;
    frame.hidden = controls.hidden = !place;
    if (!place) return;
    if (!map) createMap();
    guess = distance = null;
    confirm.disabled = true;
    pins.clearLayers();
    map.invalidateSize();
    map.fitBounds(bounds, { animate: false, maxZoom: 15 });
    translate();
  }

  function reveal() {
    const answer = L.latLng(location.coords);
    distance = map.distance(guess, answer);
    L.polyline([guess, answer], { color: '#174247', dashArray: '5 6', interactive: false }).addTo(pins);
    L.circleMarker(answer, { radius: 9, color: '#fff', weight: 2, fillColor: '#086675', fillOpacity: 1 })
      .addTo(pins).bindTooltip(t('answer'), { permanent: true, direction: 'right' });
    map.fitBounds([guess, answer], { padding: [50, 25], maxZoom: 16, animate: false });
    controls.hidden = true;
    return Math.round(distance);
  }

  function distanceText(metres) {
    const distance = new Intl.NumberFormat(I18n.lang, { style: 'unit', unit: 'meter' }).format(metres);
    return t('distance', { distance });
  }

  function translate() {
    if (!location) return;
    const markers = pins.getLayers().filter(layer => layer.getTooltip?.());
    markers[0]?.setTooltipContent(t('guess'));
    markers[1]?.setTooltipContent(t('answer'));
    feedback.textContent = t(guess ? 'marked' : 'choose');
  }

  byId('map-quiz-center').addEventListener('click', () => choose(map.getCenter()));
  window.QuizMap = { locations, show, reveal, translate, distanceText };
})();
