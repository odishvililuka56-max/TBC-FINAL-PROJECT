import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPhotonAddress, mapPhotonAddresses } from '../src/utils/addressSearch.js';

function feature(properties, coordinates = [44.8, 41.7]) {
  return { properties, geometry: { type: 'Point', coordinates } };
}

test('address suggestions include exact street number and Tbilisi neighborhood', () => {
  const suggestion = formatPhotonAddress(feature({
    osm_type: 'W',
    osm_id: 65254621,
    countrycode: 'GE',
    city: 'Tbilisi',
    type: 'house',
    name: '12',
    street: 'Shota Rustaveli Avenue',
    housenumber: '12',
    locality: 'Mtatsminda, Sololaki',
    district: 'Mtatsminda District',
  }));

  assert.equal(suggestion.label, 'Shota Rustaveli Avenue 12');
  assert.equal(suggestion.address, 'Shota Rustaveli Avenue 12, Mtatsminda, Sololaki');
  assert.equal(suggestion.city, 'თბილისი');
});

test('address search excludes places outside Tbilisi and ranks exact numbers first', () => {
  const items = mapPhotonAddresses([
    feature({
      osm_type: 'W', osm_id: 1, countrycode: 'GE', city: 'Tbilisi',
      type: 'street', name: 'Rustaveli Avenue',
    }),
    feature({
      osm_type: 'W', osm_id: 2, countrycode: 'GE', city: 'Tbilisi',
      type: 'house', street: 'Rustaveli Avenue', housenumber: '12',
    }),
    feature({
      osm_type: 'W', osm_id: 3, countrycode: 'GE', city: 'Batumi',
      type: 'house', street: 'Rustaveli Street', housenumber: '12',
    }),
  ], { preferHouseNumbers: true });

  assert.equal(items.length, 2);
  assert.equal(items[0].houseNumber, '12');
  assert.equal(items[1].type, 'street');
});

test('address result labels are sanitized and limited', () => {
  const item = formatPhotonAddress(feature({
    osm_type: 'W',
    osm_id: 1,
    countrycode: 'GE',
    city: 'თბილისი',
    type: 'street',
    name: 'Rustaveli <img>',
  }));

  assert.equal(item.label, 'Rustaveli img');
  assert.equal(item.label.includes('<'), false);
});
