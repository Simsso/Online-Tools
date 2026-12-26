// Formatting helpers for the Geolocation API (no DOM access).

const FIELDS = [
  ['latitude', 'Latitude', (v) => `${v}°`],
  ['longitude', 'Longitude', (v) => `${v}°`],
  ['accuracy', 'Accuracy', (v) => `${round(v)} m`],
  ['altitude', 'Altitude', (v) => `${round(v)} m`],
  ['altitudeAccuracy', 'Altitude accuracy', (v) => `${round(v)} m`],
  ['heading', 'Heading', (v) => `${round(v)}°`],
  ['speed', 'Speed', (v) => `${round(v)} m/s (${round(v * 3.6)} km/h)`],
];

const round = (v) => Math.round(v * 100) / 100;

// Rows [label, property name, formatted value or null] for a GeolocationPosition.
export function positionRows(position) {
  const rows = FIELDS.map(([prop, label, fmt]) => {
    const v = position.coords[prop];
    return [label, prop, v == null || Number.isNaN(v) ? null : fmt(v)];
  });
  rows.push(['Timestamp', 'timestamp', new Date(position.timestamp).toLocaleString()]);
  return rows;
}

export function mapLink({ latitude, longitude }) {
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`;
}

// GeolocationPositionError codes: 1 PERMISSION_DENIED, 2 POSITION_UNAVAILABLE, 3 TIMEOUT
export function errorMessage(error) {
  switch (error?.code) {
    case 1: return 'Permission denied. Allow this page to access your location (usually via the icon in the address bar) and try again.';
    case 2: return 'Your position is currently unavailable. Check that location services are enabled on your device.';
    case 3: return 'Reading the location timed out. Please try again.';
    default: return `An error occurred${error?.message ? `: ${error.message}` : '.'}`;
  }
}
