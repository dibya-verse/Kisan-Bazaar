/**
 * Delivery location modal: Google Places Autocomplete + browser geolocation.
 * Set VITE_GOOGLE_MAPS_API_KEY in .env for address search; geolocation works without it.
 */
import { icons } from './icons.js';

const STORAGE_KEY = 'kisanbazaar_delivery_location';

export function getStoredLocation() {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    return s ? JSON.parse(s) : null;
  } catch (_) {
    return null;
  }
}

function loadGoogleMapsScript(apiKey) {
  return new Promise((resolve) => {
    if (window.google?.maps?.places) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=__kbMapsLoaded`;
    script.async = true;
    script.defer = true;
    window.__kbMapsLoaded = () => {
      window.__kbMapsLoaded = null;
      resolve();
    };
    document.head.appendChild(script);
  });
}

export function openLocationModal(options = {}) {
  const { onSave } = options;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.innerHTML = `
    <div class="modal-box relative overflow-hidden flex flex-col max-w-lg w-full mx-4" role="document">
      <button type="button" class="absolute top-4 right-4 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors location-modal-close">${icons.x}</button>
      <div class="p-8">
        <h2 id="location-modal-title" class="text-xl font-black text-gray-900 tracking-tight">Change Location</h2>
        <p class="text-sm text-gray-500 mt-1">Select a delivery location to see product availability and delivery options.</p>
        <div class="flex flex-col gap-4 mt-6">
          <button type="button" class="location-use-gps flex items-center gap-3 p-4 border border-green-100 rounded-xl hover:bg-green-50 text-left transition-colors w-full">
            <span class="text-green-600 bg-green-100 p-2 rounded-full flex-shrink-0">${icons.mapPin}</span>
            <div>
              <div class="font-bold text-gray-900">Use current location</div>
              <div class="text-xs text-gray-500 mt-1">Detect via GPS for accurate delivery</div>
            </div>
          </button>
          <div class="relative">
            <label class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">Or search for area, street name...</label>
            <input type="text" id="location-search-input" placeholder="Enter address or landmark" class="location-search-input w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500" />
            <span class="absolute left-3 top-10 text-gray-400 pointer-events-none">${icons.search}</span>
          </div>
          <p id="location-status" class="text-xs text-gray-500 hidden"></p>
        </div>
        <div class="modal-actions mt-8 flex justify-end gap-3">
          <button type="button" class="btn-ghost location-modal-cancel px-5 py-2.5 font-black text-[10px] uppercase tracking-widest">Close</button>
          <button type="button" class="btn-primary location-modal-save px-5 py-2.5 font-black text-[10px] uppercase tracking-widest" disabled>Save Location</button>
        </div>
      </div>
    </div>
  `;

  const close = () => {
    overlay.remove();
    document.body.style.overflow = '';
  };

  const apiKey = typeof import.meta !== 'undefined' && import.meta.env?.VITE_GOOGLE_MAPS_API_KEY;
  const searchInput = overlay.querySelector('#location-search-input');
  const saveBtn = overlay.querySelector('.location-modal-save');
  const statusEl = overlay.querySelector('#location-status');

  let selectedPlace = null;

  function setStatus(msg, visible = true) {
    if (statusEl) {
      statusEl.textContent = msg || '';
      statusEl.classList.toggle('hidden', !visible || !msg);
    }
  }

  function enableSave(place) {
    selectedPlace = place;
    saveBtn.disabled = !place;
  }

  overlay.querySelector('.location-use-gps').addEventListener('click', () => {
    setStatus('Detecting location...', true);
    saveBtn.disabled = true;
    if (!navigator.geolocation) {
      setStatus('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const payload = { label: 'Current Location', addressLine: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`, lat: latitude, lng: longitude };
        enableSave(payload);
        setStatus('Location detected. Click Save Location.');
      },
      () => setStatus('Could not get location. Try searching for an address instead.')
    );
  });

  if (apiKey && searchInput) {
    loadGoogleMapsScript(apiKey).then(() => {
      try {
        const autocomplete = new window.google.maps.places.Autocomplete(searchInput, {
          types: ['address'],
          fields: ['formatted_address', 'geometry', 'name'],
        });
        autocomplete.addListener('place_changed', () => {
          const place = autocomplete.getPlace();
          if (place?.geometry?.location) {
            const lat = place.geometry.location.lat();
            const lng = place.geometry.location.lng();
            const addressLine = place.formatted_address || place.name || `${lat}, ${lng}`;
            enableSave({ label: 'Selected', addressLine, lat, lng });
            setStatus('Address selected. Click Save Location.');
          }
        });
      } catch (_) {
        setStatus('Address search unavailable.');
      }
    }).catch(() => setStatus('Could not load address search.'));
  } else {
    searchInput.addEventListener('change', () => {
      const v = searchInput.value.trim();
      if (v) enableSave({ label: 'Custom', addressLine: v });
    });
    searchInput.addEventListener('input', () => {
      const v = searchInput.value.trim();
      enableSave(v ? { label: 'Custom', addressLine: v } : null);
    });
  }

  overlay.querySelector('.location-modal-save').addEventListener('click', () => {
    if (!selectedPlace) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedPlace));
      if (onSave) onSave(selectedPlace);
    } catch (_) {}
    close();
  });

  overlay.querySelector('.location-modal-cancel').addEventListener('click', close);
  overlay.querySelector('.location-modal-close').addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', function esc(e) {
    if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); }
  });

  document.body.style.overflow = 'hidden';
  document.body.appendChild(overlay);
  searchInput?.focus();
}
