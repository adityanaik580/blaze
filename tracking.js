const runtime = window.RUNTIME_CONFIG || {};
const apiBase = (runtime.apiBaseUrl || 'http://127.0.0.1:8000').replace(/\/$/, '');
const token = () => sessionStorage.getItem('smartsupply-token') || '';
let fleet = [];
let selectedShipment = null;
let statusFilter = 'all';
let map = null;
let vehicleMarker = null;
const fleetMarkers = new Map();
let originMarker = null;
let destinationMarker = null;
let routeLine = null;
let historyLine = null;
const sockets = new Map();
let watchId = null;
let pollingTimer = null;
let freshnessTimer = null;
let pageActive = false;
let lastLocation = null;
let routeData = null;
let currentHistory = [];
let lastPostedPosition = null;

function escape(value = '') { return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function trackingStatusTone(value = '') { return /delay|exception/i.test(value) ? 'red' : /transit|dispatch/i.test(value) ? 'blue' : /delivered|complete/i.test(value) ? 'green' : 'amber'; }
function authHeaders(extra = {}) { return { Authorization: `Bearer ${token()}`, ...extra }; }
async function api(path, options = {}) {
  const response = await fetch(`${apiBase}${path}`, { ...options, headers: authHeaders(options.headers || {}) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail || `Tracking service returned ${response.status}.`);
  return result;
}
function timeLabel(value) { if (!value) return 'No GPS update received'; const date = new Date(value); return Number.isNaN(date.valueOf()) ? 'Timestamp unavailable' : date.toLocaleString(); }
function isStale(location) { return !location || location.stale || (Date.now() - new Date(location.recorded_at).getTime()) > 120000; }
function gpsDistanceKm(points) {
  let distance = 0;
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1], b = points[index], radians = value => value * Math.PI / 180;
    const latDelta = radians(b.latitude - a.latitude), lngDelta = radians(b.longitude - a.longitude);
    const haversine = Math.sin(latDelta / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(lngDelta / 2) ** 2;
    distance += 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
  }
  return distance;
}

export function trackingPageHTML() {
  return `<section class="tracking-page"><div class="page-heading tracking-heading"><div><div class="eyebrow">SHIPMENT VISIBILITY · GPS CONSENT REQUIRED</div><h1>Live shipment tracking</h1><p>Vehicle locations come from an assigned driver’s device. No location is shown until a driver shares GPS.</p></div><span class="tracking-source-pill"><i></i> GPS DATA ONLY</span></div><div id="tracking-alert" class="tracking-alert" role="status" hidden></div><div class="tracking-layout"><aside class="panel tracking-fleet"><div class="tracking-panel-head"><div><h2>Shipments</h2><p id="tracking-count">Loading permitted shipments…</p></div><button class="button button-white tracking-refresh" data-track-action="refresh">Refresh</button></div><label class="table-search tracking-search"><input id="tracking-search" placeholder="Search ID, route or supplier" aria-label="Search shipments" /></label><label class="tracking-filter-label">STATUS<select id="tracking-status-filter" aria-label="Filter shipments by status"><option value="all">All statuses</option><option value="delayed">Delayed</option><option value="in transit">In transit</option><option value="delivered">Delivered</option></select></label><div id="tracking-shipment-list" class="tracking-shipment-list"><div class="tracking-skeleton">Loading shipment locations…</div></div><div id="driver-share-controls" class="driver-share-controls" hidden></div></aside><section class="panel tracking-map-panel"><div class="tracking-map-top"><div><h2 id="tracking-map-title">Select a shipment</h2><p id="tracking-map-subtitle">The map will focus on verified GPS coordinates when available.</p></div><span id="tracking-freshness" class="tracking-freshness stale"><i></i> No GPS signal</span></div><div id="google-tracking-map" class="google-tracking-map"><div class="map-empty-state"><b>Connecting to tracking service…</b><span>Shipment locations are never simulated.</span></div></div><div class="tracking-map-legend"><span><i class="legend-driver"></i> Current driver GPS</span><span><i class="legend-route"></i> Google Routes path</span><span><i class="legend-history"></i> GPS history</span></div><div id="tracking-summary" class="tracking-summary"><div><small>LAST UPDATE</small><b>—</b></div><div><small>GPS ACCURACY</small><b>—</b></div><div><small>ROUTE DISTANCE</small><b>—</b></div><div><small>ROUTE ETA</small><b>—</b></div></div></section></div><section class="panel tracking-history-panel"><div class="panel-heading"><div><h2>Location history</h2><p>Timestamped device updates received by the backend</p></div><span id="tracking-history-count" class="count-pill">0 updates</span></div><div id="tracking-history" class="tracking-history"><div class="empty-state">Select a shipment to view its GPS history.</div></div></section><p class="data-note tracking-disclaimer">The dashboard reports device GPS and Google Routes results only. Map tiles, Google route estimates, and location sharing require configured Google Maps keys and driver permission. Location history is currently stored in the existing SQLite demo database.</p></section>`;
}

function showAlert(message, kind = 'error') {
  const alert = document.querySelector('#tracking-alert');
  if (!alert) return;
  alert.hidden = false;
  alert.className = `tracking-alert ${kind}`;
  alert.textContent = message;
}
function statusMarkup(shipment) { return `<span class="badge ${trackingStatusTone(shipment.status)}"><i></i>${escape(shipment.status)}</span>`; }
function renderFleet(query = '') {
  const host = document.querySelector('#tracking-shipment-list');
  if (!host) return;
  const matches = fleet.filter(s => (statusFilter === 'all' || s.status.toLowerCase() === statusFilter) && `${s.id} ${s.origin} ${s.destination} ${s.supplier} ${s.driver?.name || ''}`.toLowerCase().includes(query.toLowerCase()));
  document.querySelector('#tracking-count').textContent = `${matches.length} permitted shipment${matches.length === 1 ? '' : 's'}`;
  if (!matches.length) { host.innerHTML = '<div class="empty-state">No shipments match this search.</div>'; return; }
  host.innerHTML = matches.map(s => `<button class="tracking-shipment-card ${s.id === selectedShipment ? 'selected' : ''}" data-shipment-id="${escape(s.id)}"><span class="tracking-card-top"><b>${escape(s.id)}</b>${statusMarkup(s)}</span><span class="tracking-route-label">${escape(s.origin)} <i>→</i> ${escape(s.destination)}</span><span class="tracking-driver-label">${s.driver ? `Driver · ${escape(s.driver.name)}` : 'No driver assigned'} · ETA ${escape(timeLabel(s.estimated_delivery_at))}</span><span class="tracking-location-label ${isStale(s.location) ? 'is-stale' : ''}">${s.location ? (isStale(s.location) ? 'Stale' : 'GPS updated') + ` · ${escape(timeLabel(s.location.recorded_at))}` : 'Waiting for driver GPS'}</span></button>`).join('');
  host.querySelectorAll('[data-shipment-id]').forEach(button => button.addEventListener('click', () => selectShipment(button.dataset.shipmentId)));
}
function setMapMessage(title, subtitle) {
  const host = document.querySelector('#google-tracking-map');
  if (host) {
    host.innerHTML = `<div class="map-empty-state"><b>${escape(title)}</b><span>${escape(subtitle)}</span><button class="button button-white" data-map-retry>Retry map</button></div>`;
    host.querySelector('[data-map-retry]')?.addEventListener('click', initializeMap);
  }
}
async function loadGoogleMaps() {
  const key = runtime.googleMapsApiKey;
  if (!key) throw new Error('Google Maps is not configured. Set VITE_GOOGLE_MAPS_API_KEY in the frontend environment and restart the server.');
  if (window.google?.maps?.importLibrary) return window.google.maps;
  if (!window.__smartSupplyMapsPromise) {
    window.__smartSupplyMapsPromise = new Promise((resolve, reject) => {
      const callback = '__smartSupplyMapsReady';
      window[callback] = () => resolve(window.google.maps);
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&callback=${callback}`;
      script.onerror = () => reject(new Error('Google Maps could not be loaded. Check the browser key, enabled APIs, billing and referrer restrictions.'));
      document.head.append(script);
    });
  }
  return window.__smartSupplyMapsPromise;
}
async function initializeMap() {
  try {
    const maps = await loadGoogleMaps();
    const [{ Map }, { encoding }] = await Promise.all([maps.importLibrary('maps'), maps.importLibrary('geometry')]);
    const host = document.querySelector('#google-tracking-map');
    if (!host || !pageActive) return;
    host.innerHTML = '';
    map = new Map(host, { center: { lat: 39.5, lng: -98.35 }, zoom: 3, mapTypeControl: false, streetViewControl: false, fullscreenControl: true, mapId: runtime.googleMapsMapId || undefined });
    map.__trackingEncoding = encoding;
    if (selectedShipment) await loadSelectedData(selectedShipment);
  } catch (error) {
    window.__smartSupplyMapsPromise = null;
    setMapMessage('Google Maps unavailable', error.message);
  }
}
function clearMapOverlays() {
  [vehicleMarker, originMarker, destinationMarker].forEach(marker => marker?.setMap(null));
  fleetMarkers.forEach(marker => marker.setMap(null));
  fleetMarkers.clear();
  routeLine?.setMap(null); historyLine?.setMap(null);
  vehicleMarker = originMarker = destinationMarker = routeLine = historyLine = null;
}
function updateFleetMarkers() {
  if (!map) return;
  const withGps = fleet.filter(item => item.location && item.id !== selectedShipment);
  const currentIds = new Set(withGps.map(item => item.id));
  fleetMarkers.forEach((marker, id) => { if (!currentIds.has(id)) { marker.setMap(null); fleetMarkers.delete(id); } });
  withGps.forEach(item => {
    const position = { lat: Number(item.location.latitude), lng: Number(item.location.longitude) };
    let marker = fleetMarkers.get(item.id);
    if (!marker) {
      marker = new google.maps.Marker({ map, position, title: `${item.id} · ${item.status}`, label: { text: '•', color: '#477b9b', fontSize: '19px' } });
      marker.addListener('click', () => selectShipment(item.id));
      fleetMarkers.set(item.id, marker);
    } else marker.setPosition(position);
    marker.setTitle(`${item.id} · ${item.status} · ${timeLabel(item.location.recorded_at)}`);
  });
}
function updateMap(location, history = []) {
  if (!map) return;
  if (location && Number.isFinite(Number(location.latitude)) && Number.isFinite(Number(location.longitude))) {
    const position = { lat: Number(location.latitude), lng: Number(location.longitude) };
    if (!vehicleMarker) vehicleMarker = new google.maps.Marker({ map, position, title: `Driver GPS · ${timeLabel(location.recorded_at)}`, label: { text: '●', color: '#16846c', fontSize: '20px' }, zIndex: 10 });
    else vehicleMarker.setPosition(position);
    vehicleMarker.setTitle(`Driver GPS · ${timeLabel(location.recorded_at)}`);
    map.panTo(position);
  } else if (vehicleMarker) { vehicleMarker.setMap(null); vehicleMarker = null; }
  if (historyLine) historyLine.setMap(null);
  if (history.length > 1) historyLine = new google.maps.Polyline({ map, path: history.map(point => ({ lat: Number(point.latitude), lng: Number(point.longitude) })), strokeColor: '#198b79', strokeOpacity: .7, strokeWeight: 3 });
  const encoded = routeData?.polyline?.encodedPolyline;
  if (routeLine) routeLine.setMap(null);
  if (encoded && map.__trackingEncoding) {
    const path = map.__trackingEncoding.decodePath(encoded);
    routeLine = new google.maps.Polyline({ map, path, strokeColor: '#6186a0', strokeOpacity: .7, strokeWeight: 4, icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 3 }, offset: '0', repeat: '14px' }] });
    if (path.length) {
      originMarker = new google.maps.Marker({ map, position: path[0], title: 'Google Routes origin', label: 'O' });
      destinationMarker = new google.maps.Marker({ map, position: path[path.length - 1], title: 'Google Routes destination', label: 'D' });
      const bounds = new google.maps.LatLngBounds(); path.forEach(point => bounds.extend(point));
      if (location) bounds.extend({ lat: Number(location.latitude), lng: Number(location.longitude) });
      map.fitBounds(bounds, 48);
    }
  }
  updateFleetMarkers();
}
function renderHistory(points) {
  const host = document.querySelector('#tracking-history');
  if (!host) return;
  document.querySelector('#tracking-history-count').textContent = `${points.length} update${points.length === 1 ? '' : 's'}`;
  if (!points.length) { host.innerHTML = '<div class="empty-state">No GPS updates have been received for this shipment.</div>'; return; }
  host.innerHTML = [...points].reverse().slice(0, 30).map(point => `<article class="history-point"><span class="history-dot"></span><div><b>${escape(timeLabel(point.recorded_at))}</b><small>${Number(point.latitude).toFixed(5)}, ${Number(point.longitude).toFixed(5)}${point.accuracy != null ? ` · ±${Math.round(point.accuracy)} m` : ''}</small></div><span>${point.speed != null ? `${(Number(point.speed) * 3.6).toFixed(0)} km/h` : 'GPS point'}</span></article>`).join('');
}
function renderSummary(location) {
  const host = document.querySelector('#tracking-summary');
  if (!host) return;
  const distance = routeData?.distanceMeters != null ? `${(routeData.distanceMeters / 1000).toFixed(1)} km` : 'Unavailable';
  const duration = routeData?.duration ? routeData.duration.replace(/s$/, ' sec') : 'Unavailable';
  const traveled = gpsDistanceKm(currentHistory);
  const remaining = routeData?.distanceMeters != null && currentHistory.length ? `${Math.max(0, routeData.distanceMeters / 1000 - traveled).toFixed(1)} km · approx.` : 'Unavailable';
  host.innerHTML = `<div><small>LAST UPDATE</small><b>${escape(location ? timeLabel(location.recorded_at) : 'No GPS received')}</b></div><div><small>GPS ACCURACY</small><b>${location?.accuracy != null ? `±${Math.round(location.accuracy)} m` : 'Unavailable'}</b></div><div><small>GPS DISTANCE TRAVELLED</small><b>${currentHistory.length > 1 ? `${traveled.toFixed(1)} km` : 'Need more GPS points'}</b></div><div><small>GOOGLE ROUTE DISTANCE</small><b>${distance}</b></div><div><small>ROUTE REMAINING</small><b>${remaining}</b></div><div><small>ROUTE DURATION ESTIMATE</small><b>${duration}</b></div>`;
  const freshness = document.querySelector('#tracking-freshness');
  freshness.className = `tracking-freshness ${isStale(location) ? 'stale' : 'fresh'}`;
  freshness.innerHTML = `<i></i>${location ? (isStale(location) ? 'Stale GPS' : 'Fresh GPS') : 'No GPS signal'}`;
}
function renderDriverControls(shipment) {
  const host = document.querySelector('#driver-share-controls');
  const user = JSON.parse(sessionStorage.getItem('smartsupply-user') || '{}');
  if (user.role !== 'Driver') { host.hidden = true; return; }
  host.hidden = false;
  host.innerHTML = `<div class="driver-consent"><b>Share device GPS</b><p>Location is collected only while you start this session. Your browser will ask for permission.</p><label><input id="tracking-consent" type="checkbox" /> I consent to share my location for this shipment</label><button class="button button-dark" data-track-action="start" ${watchId !== null ? 'disabled' : ''}>${watchId !== null ? 'Sharing location…' : 'Start GPS sharing'}</button>${watchId !== null ? '<button class="button button-white" data-track-action="stop">Stop sharing</button>' : ''}</div>`;
  host.querySelector('[data-track-action="start"]')?.addEventListener('click', startGpsSharing);
  host.querySelector('[data-track-action="stop"]')?.addEventListener('click', stopGpsSharing);
}
function updateSelectedUI(shipment) {
  const title = document.querySelector('#tracking-map-title');
  const subtitle = document.querySelector('#tracking-map-subtitle');
  if (!title || !shipment) return;
  title.textContent = shipment.id;
  subtitle.textContent = `${shipment.origin} → ${shipment.destination} · ${shipment.product} · ${shipment.supplier}`;
  renderDriverControls(shipment);
}
async function loadSelectedData(shipmentId) {
  if (!pageActive) return;
  const shipment = fleet.find(item => item.id === shipmentId);
  if (!shipment) return;
  updateSelectedUI(shipment);
  routeData = null;
  clearMapOverlays();
  try {
    const [locationResult, historyResult, routeResult] = await Promise.allSettled([
      api(`/api/tracking/shipments/${encodeURIComponent(shipmentId)}/location`),
      api(`/api/tracking/shipments/${encodeURIComponent(shipmentId)}/history?limit=100`),
      api(`/api/tracking/shipments/${encodeURIComponent(shipmentId)}/route`),
    ]);
    if (!pageActive || selectedShipment !== shipmentId) return;
    const location = locationResult.status === 'fulfilled' ? locationResult.value.location : null;
    const history = historyResult.status === 'fulfilled' ? historyResult.value : [];
    currentHistory = history;
    routeData = routeResult.status === 'fulfilled' ? routeResult.value : null;
    if (locationResult.status === 'rejected') showAlert(locationResult.reason.message);
    else if (routeResult.status === 'rejected' && !/not configured/i.test(routeResult.reason.message)) showAlert(routeResult.reason.message);
    else if (routeResult.status === 'rejected') showAlert(routeResult.reason.message, 'notice');
    lastLocation = location;
    shipment.location = location;
    renderFleet(document.querySelector('#tracking-search')?.value || '');
    renderHistory(history);
    renderSummary(location, history);
    updateMap(location, history);
    connectSocket(shipmentId);
  } catch (error) { showAlert(error.message); }
}
async function selectShipment(shipmentId) {
  if (watchId !== null && shipmentId !== selectedShipment) await stopGpsSharing();
  selectedShipment = shipmentId;
  renderFleet(document.querySelector('#tracking-search')?.value || '');
  await loadSelectedData(shipmentId);
}
function connectSocket(shipmentId) {
  if (!pageActive || !token() || sockets.has(shipmentId)) return;
  const wsBase = apiBase.replace(/^http/, 'ws');
  const connection = new WebSocket(`${wsBase}/ws/tracking/${encodeURIComponent(shipmentId)}?token=${encodeURIComponent(token())}`);
  sockets.set(shipmentId, connection);
  connection.onmessage = event => {
    try {
      const payload = JSON.parse(event.data);
      if (payload.type !== 'location') return;
      const item = fleet.find(shipment => shipment.id === shipmentId);
      if (item) item.location = payload.location;
      renderFleet(document.querySelector('#tracking-search')?.value || '');
      if (selectedShipment === shipmentId) {
        lastLocation = payload.location;
        currentHistory = [...currentHistory.filter(point => point.id !== payload.location.id), payload.location];
        renderSummary(payload.location);
        updateMap(payload.location, currentHistory);
        api(`/api/tracking/shipments/${encodeURIComponent(shipmentId)}/history?limit=100`).then(points => { currentHistory = points; renderHistory(points); }).catch(() => {});
      } else updateFleetMarkers();
    } catch { showAlert('Received an unreadable tracking update.'); }
  };
  connection.onclose = event => {
    sockets.delete(shipmentId);
    if (pageActive && event.code !== 4401 && event.code !== 4403) {
      if (pollingTimer) clearInterval(pollingTimer);
      pollingTimer = setInterval(refreshFleetPositions, 15000);
      showAlert('Live connection interrupted. Checking all permitted shipment locations every 15 seconds.', 'notice');
    }
  };
  connection.onopen = () => { if ([...sockets.values()].every(item => item.readyState === WebSocket.OPEN) && pollingTimer) clearInterval(pollingTimer); if ([...sockets.values()].every(item => item.readyState === WebSocket.OPEN)) pollingTimer = null; };
}
function closeSocket() { sockets.forEach(connection => { connection.onclose = null; connection.close(); }); sockets.clear(); if (pollingTimer) { clearInterval(pollingTimer); pollingTimer = null; } }
async function refreshFleetPositions() {
  try {
    fleet = await api('/api/tracking/shipments');
    renderFleet(document.querySelector('#tracking-search')?.value || '');
    updateFleetMarkers();
    const selected = fleet.find(item => item.id === selectedShipment);
    if (selected) { lastLocation = selected.location; renderSummary(selected.location); }
  } catch (error) { showAlert(error.message); }
}
async function refreshLocation(shipmentId) {
  try { const result = await api(`/api/tracking/shipments/${encodeURIComponent(shipmentId)}/location`); if (selectedShipment !== shipmentId) return; lastLocation = result.location; renderSummary(lastLocation); updateMap(lastLocation); }
  catch (error) { showAlert(error.message); }
}
async function loadFleet() {
  try {
    fleet = await api('/api/tracking/shipments');
    if (!pageActive) return;
    const requested = new URLSearchParams(location.search).get('shipment');
    selectedShipment = fleet.some(item => item.id === requested) ? requested : (fleet[0]?.id || null);
    renderFleet();
    fleet.forEach(item => connectSocket(item.id));
    if (!fleet.length) showAlert('Your account has no shipments available for location tracking.', 'notice');
    if (selectedShipment) await loadSelectedData(selectedShipment);
  } catch (error) {
    const host = document.querySelector('#tracking-shipment-list');
    if (host) host.innerHTML = `<div class="tracking-load-error"><b>Could not load tracking data</b><span>${escape(error.message)}</span><button class="button button-white" data-track-action="refresh">Retry</button></div>`;
    host?.querySelector('[data-track-action="refresh"]')?.addEventListener('click', loadFleet);
  }
}
function currentPosition(options = {}) {
  return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, options));
}
function locationPayload(position, shipmentId) {
  return { shipment_id: shipmentId, latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: Number.isFinite(position.coords.accuracy) ? position.coords.accuracy : null, speed: Number.isFinite(position.coords.speed) ? position.coords.speed : null, heading: Number.isFinite(position.coords.heading) && position.coords.heading >= 0 ? position.coords.heading : null, recorded_at: new Date(position.timestamp).toISOString() };
}
async function sendPosition(position, shipmentId) {
  const thresholdMeters = Number(runtime.gpsMovementThresholdMeters) || 25;
  const minIntervalMs = (Number(runtime.gpsUpdateIntervalSeconds) || 15) * 1000;
  if (lastPostedPosition) {
    const previous = lastPostedPosition.coords;
    const radians = value => value * Math.PI / 180;
    const latDelta = radians(position.coords.latitude - previous.latitude), lngDelta = radians(position.coords.longitude - previous.longitude);
    const value = Math.sin(latDelta / 2) ** 2 + Math.cos(radians(previous.latitude)) * Math.cos(radians(position.coords.latitude)) * Math.sin(lngDelta / 2) ** 2;
    const movedMeters = 6371000 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
    if (movedMeters < thresholdMeters && position.timestamp - lastPostedPosition.timestamp < minIntervalMs) return;
  }
  try {
    const saved = await api('/api/tracking/location', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(locationPayload(position, shipmentId)) });
    lastPostedPosition = position;
    lastLocation = saved;
    const item = fleet.find(shipment => shipment.id === shipmentId); if (item) item.location = saved;
    currentHistory = [...currentHistory, saved]; renderSummary(saved); updateMap(saved, currentHistory); renderFleet(document.querySelector('#tracking-search')?.value || '');
  } catch (error) { showAlert(`GPS update was not saved: ${error.message}`); }
}
async function startGpsSharing() {
  const shipmentId = selectedShipment;
  if (!shipmentId) return showAlert('Select an assigned shipment first.');
  if (!document.querySelector('#tracking-consent')?.checked) return showAlert('Check the consent box before sharing your location.');
  if (!navigator.geolocation) return showAlert('This browser does not provide device GPS location.');
  try {
    lastPostedPosition = null;
    showAlert('Waiting for a GPS fix…', 'notice');
    const initial = await currentPosition({ enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    await api('/api/tracking/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shipment_id: shipmentId, consent: true }) });
    await sendPosition(initial, shipmentId);
    watchId = navigator.geolocation.watchPosition(position => sendPosition(position, shipmentId), error => { showAlert(`GPS unavailable: ${error.message}`); if (error.code === 1) stopGpsSharing(); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
    showAlert('Location sharing is active for this shipment. Stop sharing to end the session.', 'notice');
    renderDriverControls(fleet.find(item => item.id === shipmentId));
  } catch (error) {
    const messages = { 1: 'Location permission was denied. Allow location access in your browser to start tracking.', 2: 'The device could not determine a location. Move to an area with GPS or network signal and retry.', 3: 'The GPS request timed out. Retry when the device has a clearer signal.' };
    showAlert(messages[error.code] || error.message || 'Could not start GPS sharing.');
  }
}
async function stopGpsSharing() {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  const shipmentId = selectedShipment;
  try { if (shipmentId) await api('/api/tracking/stop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shipment_id: shipmentId }) }); showAlert('Location sharing stopped.', 'notice'); }
  catch (error) { showAlert(`Device GPS stopped, but the server could not close the session: ${error.message}`); }
  renderDriverControls(fleet.find(item => item.id === shipmentId));
}
export function bindTrackingPage() {
  pageActive = true;
  freshnessTimer = setInterval(() => { renderSummary(lastLocation); renderFleet(document.querySelector('#tracking-search')?.value || ''); }, 15000);
  document.querySelector('#tracking-search')?.addEventListener('input', event => renderFleet(event.target.value));
  document.querySelector('#tracking-status-filter')?.addEventListener('change', event => { statusFilter = event.target.value; renderFleet(document.querySelector('#tracking-search')?.value || ''); });
  document.querySelector('[data-track-action="refresh"]')?.addEventListener('click', loadFleet);
  loadFleet();
  initializeMap();
}
export function cleanupTrackingPage() {
  pageActive = false;
  if (freshnessTimer) { clearInterval(freshnessTimer); freshnessTimer = null; }
  closeSocket();
  if (watchId !== null) {
    navigator.geolocation.clearWatch(watchId);
    api('/api/tracking/stop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shipment_id: selectedShipment }) }).catch(() => {});
    watchId = null;
  }
  clearMapOverlays();
  map = null;
}
