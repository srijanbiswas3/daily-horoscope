import { Platform } from 'react-native';

export interface GeocodedPlace {
  id: number;
  label: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

interface PhotonResponse {
  features?: Array<{
    properties?: {
      osm_id?: number;
      name?: string;
      city?: string;
      state?: string;
      country?: string;
    };
    geometry?: {
      coordinates?: [number, number]; // [lon, lat]
    };
  }>;
}

interface NominatimItem {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

const MAJOR_CITIES_FALLBACK: readonly GeocodedPlace[] = [
  { id: -1, label: 'Kolkata, West Bengal, India', latitude: 22.5726, longitude: 88.3639, timezone: 'Asia/Kolkata' },
  { id: -2, label: 'Mumbai, Maharashtra, India', latitude: 19.076, longitude: 72.8777, timezone: 'Asia/Kolkata' },
  { id: -3, label: 'New Delhi, Delhi, India', latitude: 28.6139, longitude: 77.209, timezone: 'Asia/Kolkata' },
  { id: -4, label: 'Bengaluru, Karnataka, India', latitude: 12.9716, longitude: 77.5946, timezone: 'Asia/Kolkata' },
  { id: -5, label: 'Chennai, Tamil Nadu, India', latitude: 13.0827, longitude: 80.2707, timezone: 'Asia/Kolkata' },
  { id: -6, label: 'Hyderabad, Telangana, India', latitude: 17.385, longitude: 78.4867, timezone: 'Asia/Kolkata' },
  { id: -7, label: 'Pune, Maharashtra, India', latitude: 18.5204, longitude: 73.8567, timezone: 'Asia/Kolkata' },
  { id: -8, label: 'Ahmedabad, Gujarat, India', latitude: 23.0225, longitude: 72.5714, timezone: 'Asia/Kolkata' },
  { id: -9, label: 'Jaipur, Rajasthan, India', latitude: 26.9124, longitude: 75.7873, timezone: 'Asia/Kolkata' },
  { id: -10, label: 'Lucknow, Uttar Pradesh, India', latitude: 26.8467, longitude: 80.9462, timezone: 'Asia/Kolkata' },
  { id: -11, label: 'London, England, United Kingdom', latitude: 51.5072, longitude: -0.1276, timezone: 'Europe/London' },
  { id: -12, label: 'New York, New York, United States', latitude: 40.7128, longitude: -74.006, timezone: 'America/New_York' },
  { id: -13, label: 'Los Angeles, California, United States', latitude: 34.0522, longitude: -118.2437, timezone: 'America/Los_Angeles' },
  { id: -14, label: 'Toronto, Ontario, Canada', latitude: 43.6532, longitude: -79.3832, timezone: 'America/Toronto' },
  { id: -15, label: 'Dubai, United Arab Emirates', latitude: 25.2048, longitude: 55.2708, timezone: 'Asia/Dubai' },
  { id: -16, label: 'Singapore, Singapore', latitude: 1.3521, longitude: 103.8198, timezone: 'Asia/Singapore' },
  { id: -17, label: 'Tokyo, Japan', latitude: 35.6762, longitude: 139.6503, timezone: 'Asia/Tokyo' },
  { id: -18, label: 'Sydney, New South Wales, Australia', latitude: -33.8688, longitude: 151.2093, timezone: 'Australia/Sydney' },
  { id: -19, label: 'Paris, Île-de-France, France', latitude: 48.8566, longitude: 2.3522, timezone: 'Europe/Paris' },
  { id: -20, label: 'Berlin, Germany', latitude: 52.52, longitude: 13.405, timezone: 'Europe/Berlin' },
];

function fetchWithTimeout(url: string, headers: Record<string, string>, ms = 8000): Promise<Response> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Request timed out')), ms);
    fetch(url, { headers })
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * Searches cities/places using commercial-safe OpenStreetMap Photon API,
 * falling back to OpenStreetMap Nominatim and major-city offline coordinates.
 */
export async function searchBirthPlaces(
  query: string,
  _signal?: AbortSignal
): Promise<GeocodedPlace[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  // 1. On native mobile, Photon is fast with clean OSM attribution.
  //    On web, Photon blocks browser origins via CORS, so skip straight to Nominatim to prevent console errors.
  if (Platform.OS !== 'web') {
    try {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
        trimmed
      )}&limit=6&lang=en`;
      const response = await fetchWithTimeout(url, { Accept: 'application/json' }, 7000);
      if (response.ok) {
        const json = (await response.json()) as PhotonResponse;
        const seen = new Set<string>();
        const mapped = (json.features ?? [])
          .map((feat, idx) => {
            const coords = feat.geometry?.coordinates;
            const props = feat.properties;
            if (!coords || coords.length < 2 || !props?.name) return null;
            const parts = [props.name, props.state, props.country].filter(Boolean);
            const label = parts.join(', ');
            if (!label || seen.has(label)) return null;
            seen.add(label);
            return {
              id: props.osm_id ?? idx + 1,
              label,
              latitude: coords[1],
              longitude: coords[0],
            };
          })
          .filter((p): p is GeocodedPlace => Boolean(p && Number.isFinite(p.latitude) && Number.isFinite(p.longitude)));
        if (mapped.length > 0) return mapped;
      }
    } catch {
      // Fall through to secondary provider
    }
  }

  // 2. OpenStreetMap Nominatim (primary on web, fallback on native)
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=6&q=${encodeURIComponent(
      trimmed
    )}`;
    const nomHeaders: Record<string, string> = { Accept: 'application/json' };
    if (Platform.OS !== 'web') {
      nomHeaders['User-Agent'] = 'AstroDrop/1.0 (mailto:orbitworks.co@gmail.com)';
    }
    const nomRes = await fetchWithTimeout(nomUrl, nomHeaders, 7000);
    if (nomRes.ok) {
      const nomJson = (await nomRes.json()) as NominatimItem[];
      const mapped = (nomJson ?? [])
        .map((item) => ({
          id: item.place_id,
          label: item.display_name.split(',').slice(0, 3).map((s) => s.trim()).join(', '),
          latitude: Number(item.lat),
          longitude: Number(item.lon),
        }))
        .filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
      if (mapped.length > 0) return mapped;
    }
  } catch {
    // Fall through to offline major cities fallback
  }

  // 3. Offline major-cities fallback (ensures Kolkata, Mumbai, Delhi, etc. always work)
  const lower = trimmed.toLowerCase();
  const offlineMatches = MAJOR_CITIES_FALLBACK.filter((c) =>
    c.label.toLowerCase().includes(lower)
  );
  if (offlineMatches.length > 0) {
    return offlineMatches;
  }

  return [];
}
