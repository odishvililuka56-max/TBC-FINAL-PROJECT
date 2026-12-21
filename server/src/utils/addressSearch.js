function cleanText(value, maxLength = 120) {
  return typeof value === 'string'
    ? value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, maxLength)
    : '';
}

function normalized(value) {
  return value.toLocaleLowerCase().replace(/\s+district$/i, '').trim();
}

export function formatPhotonAddress(feature) {
  const properties = feature?.properties;
  if (!properties || String(properties.countrycode || '').toUpperCase() !== 'GE') return null;

  const city = cleanText(properties.city);
  if (!['tbilisi', 'თბილისი'].includes(normalized(city))) return null;

  const street = cleanText(properties.street, 100);
  const houseNumber = cleanText(properties.housenumber, 24);
  const name = cleanText(properties.name, 120);
  const primary = street
    ? `${street}${houseNumber ? ` ${houseNumber}` : ''}`
    : name;
  if (!primary) return null;

  const locality = cleanText(properties.locality, 100);
  const district = cleanText(properties.district, 100);
  const areaParts = [locality, district].filter((part, index, parts) => (
    part && !parts.some((other, otherIndex) => otherIndex !== index
      && normalized(other).includes(normalized(part)))
  ));
  const uniqueAreaParts = [...new Set(areaParts)];
  const address = [primary, ...uniqueAreaParts].filter(Boolean).join(', ').slice(0, 180);
  const details = [...uniqueAreaParts, 'თბილისი'].join(' · ');
  const id = `${cleanText(properties.osm_type, 4)}-${String(properties.osm_id || '').slice(0, 24)}`;

  return {
    id,
    label: primary,
    details,
    address,
    city: 'თბილისი',
    houseNumber,
    type: cleanText(properties.type, 20),
  };
}

export function mapPhotonAddresses(features, { preferHouseNumbers = false } = {}) {
  if (!Array.isArray(features)) return [];
  const typePriority = { house: 0, street: 1, locality: 2, district: 3, city: 4 };
  const mapped = features
    .map((feature, index) => {
      const item = formatPhotonAddress(feature);
      return item ? { item, index } : null;
    })
    .filter(Boolean);
  if (preferHouseNumbers) {
    mapped.sort((a, b) => (typePriority[a.item.type] ?? 5) - (typePriority[b.item.type] ?? 5) || a.index - b.index);
  }
  return mapped
    .map(({ item }) => item)
    .slice(0, 8);
}
