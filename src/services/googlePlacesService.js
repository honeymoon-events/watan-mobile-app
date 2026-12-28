import {SECRETS} from '../config/secrets.generated';

export const GOOGLE_PLACES_API_KEY = SECRETS.GOOGLE_PLACES_API_KEY;

/**
 * Searches UK addresses via Google Places Autocomplete REST API.
 */
export async function searchUkAddresses(query) {
  const clean = String(query || '').trim();
  if (clean.length < 3) {
    return [];
  }

  const url =
    'https://maps.googleapis.com/maps/api/place/autocomplete/json' +
    `?input=${encodeURIComponent(clean)}` +
    '&components=country:gb' +
    `&key=${encodeURIComponent(GOOGLE_PLACES_API_KEY)}`;

  const res = await fetch(url);
  if (!res.ok) {
    return [];
  }
  const data = await res.json();
  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    throw new Error(data.error_message || `Places search failed (${data.status})`);
  }
  return Array.isArray(data.predictions) ? data.predictions : [];
}

/**
 * Fetches full address components for a Google Place ID and maps them to
 * UK street line1, area, city, county, and postcode.
 */
export async function getPlaceAddressDetails(placeId) {
  if (!placeId) {
    return null;
  }
  const url =
    'https://maps.googleapis.com/maps/api/place/details/json' +
    `?place_id=${encodeURIComponent(placeId)}` +
    '&fields=address_components,formatted_address,geometry,name' +
    `&key=${encodeURIComponent(GOOGLE_PLACES_API_KEY)}`;

  const res = await fetch(url);
  if (!res.ok) {
    return null;
  }
  const data = await res.json();
  if (data.status !== 'OK' || !data.result) {
    return null;
  }

  const components = Array.isArray(data.result.address_components)
    ? data.result.address_components
    : [];

  const getComp = type =>
    components.find(c => Array.isArray(c.types) && c.types.includes(type))
      ?.long_name || '';

  const subpremise = getComp('subpremise');
  const streetNumber = getComp('street_number');
  const route = getComp('route');
  const sublocality =
    getComp('sublocality_level_1') ||
    getComp('sublocality') ||
    getComp('neighborhood');
  const postalTown = getComp('postal_town') || getComp('locality');
  const county =
    getComp('administrative_area_level_2') ||
    getComp('administrative_area_level_1');
  const postcode = getComp('postal_code');

  const streetPart = [streetNumber, route].filter(Boolean).join(' ').trim();
  const line1 =
    [subpremise, streetPart].filter(Boolean).join(', ').trim() ||
    data.result.name ||
    data.result.formatted_address?.split(',')[0] ||
    '';

  return {
    line1,
    area: sublocality || '',
    city: postalTown || 'London',
    county: county || 'Greater London',
    postcode: postcode ? postcode.toUpperCase() : '',
    formattedAddress: data.result.formatted_address || '',
    lat: data.result.geometry?.location?.lat || null,
    lng: data.result.geometry?.location?.lng || null,
  };
}
