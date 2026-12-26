import test from 'node:test';
import assert from 'node:assert/strict';
import { positionRows, mapLink, errorMessage } from './logic.js';

test('formats all coordinate fields, marks missing ones', () => {
  const rows = positionRows({ coords: { latitude: 48.1, longitude: 11.5, accuracy: 12.345, altitude: null, altitudeAccuracy: null, heading: NaN, speed: 10 }, timestamp: 0 });
  assert.deepEqual(rows.slice(0, 7).map((r) => r[2]), ['48.1°', '11.5°', '12.35 m', null, null, null, '10 m/s (36 km/h)']);
  assert.equal(rows[7][1], 'timestamp');
});

test('map link and errors', () => {
  assert.equal(mapLink({ latitude: 1, longitude: 2 }), 'https://www.openstreetmap.org/?mlat=1&mlon=2#map=16/1/2');
  assert.match(errorMessage({ code: 1 }), /Permission denied/);
  assert.match(errorMessage({ code: 2 }), /unavailable/);
  assert.match(errorMessage({ code: 3 }), /timed out/);
  assert.match(errorMessage({ code: 9, message: 'x' }), /x/);
});
