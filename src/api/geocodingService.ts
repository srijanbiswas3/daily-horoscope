export interface GeocodedPlace {
  id: number;
  label: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

interface OpenMeteoResponse {
  results?: Array<{
    id: number;
    name: string;
    admin1?: string;
    country?: string;
    latitude: number;
    longitude: number;
    timezone?: string;
  }>;
}

/**
 * Searches cities/places using Open-Meteo's free keyless Geocoding API.
 */
export async function searchBirthPlaces(query: string): Promise<GeocodedPlace[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    trimmed
  )}&count=5&language=en&format=json`;

  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error('Could not search places right now.');
  }

  const json = (await response.json()) as OpenMeteoResponse;
  return (json.results ?? []).map((item) => {
    const parts = [item.name, item.admin1, item.country].filter(Boolean);
    return {
      id: item.id,
      label: parts.join(', '),
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone,
    };
  });
}
