import assert from 'node:assert/strict';
import test from 'node:test';
import { createBuildRecommendations } from '../src/utils/buildRecommendations.js';

const completeCatalog = [
  { _id: 'cpu', category: 'CPU', name: 'AMD Ryzen 5 7600', price: 300, stock: 2, specs: { socket: 'AM5', tdpW: 65, cores: 6, threads: 12 } },
  { _id: 'board', category: 'MOTHERBOARD', name: 'AM5 board', price: 200, stock: 2, specs: { socket: 'AM5', memoryType: 'DDR5', formFactor: 'ATX' } },
  { _id: 'gpu', category: 'GPU', name: 'RTX 4060', price: 500, stock: 2, specs: { tdpW: 115, memoryGb: 8 } },
  { _id: 'ram', category: 'RAM', name: '32GB DDR5', price: 100, stock: 2, specs: { memoryType: 'DDR5', capacityGb: 32 } },
  { _id: 'storage', category: 'STORAGE', name: '1TB SSD', price: 50, stock: 2, specs: { capacityGb: 1000 } },
  { _id: 'psu', category: 'PSU', name: '650W PSU', price: 100, stock: 2, specs: { wattage: 650 } },
  { _id: 'case', category: 'CASE', name: 'ATX case', price: 100, stock: 2, specs: { formFactor: 'ATX' } },
];

test('returns only complete builds within the requested budget', () => {
  const result = createBuildRecommendations(completeCatalog, 1500);
  assert.equal(result.status, 'ready');
  assert.equal(result.builds.length, 1);
  assert.equal(result.builds[0].parts.length, 7);
  assert.ok(result.builds[0].total <= 1500);
});

test('explains when the cheapest complete build exceeds the budget', () => {
  const result = createBuildRecommendations(completeCatalog, 1000);
  assert.equal(result.status, 'over_budget');
  assert.equal(result.minimumTotal, 1350);
  assert.equal(result.shortfall, 350);
});

test('identifies required components that have no available stock', () => {
  const catalog = completeCatalog.map(product => product.category === 'GPU' ? { ...product, stock: 0 } : product);
  const result = createBuildRecommendations(catalog, 2000);
  assert.equal(result.status, 'out_of_stock');
  assert.deepEqual(result.outOfStockCategories, ['GPU']);
});

test('does not pair a CPU and motherboard with different sockets', () => {
  const catalog = completeCatalog.map(product => product.category === 'MOTHERBOARD'
    ? { ...product, specs: { ...product.specs, socket: 'AM4' } }
    : product);
  const result = createBuildRecommendations(catalog, 2000);
  assert.equal(result.status, 'no_compatible_build');
});

test('requires CPU and GPU power data before recommending a complete build', () => {
  const catalog = completeCatalog.map(product => {
    if (product.category === 'CPU' || product.category === 'GPU') {
      const specs = { ...product.specs };
      delete specs.tdpW;
      return { ...product, specs };
    }
    return product;
  });
  const result = createBuildRecommendations(catalog, 2000);
  assert.equal(result.status, 'compatibility_data_missing');
});

test('does not recommend a case that is too short for the selected GPU', () => {
  const catalog = completeCatalog.map(product => {
    if (product.category === 'GPU') return { ...product, specs: { ...product.specs, lengthMm: 300 } };
    if (product.category === 'CASE') return { ...product, specs: { ...product.specs, maxGpuLengthMm: 250 } };
    return product;
  });
  const result = createBuildRecommendations(catalog, 2000);
  assert.equal(result.status, 'no_compatible_build');
});

test('selects a larger case when the cheapest case cannot fit the GPU', () => {
  const catalog = [
    ...completeCatalog.map(product => {
      if (product.category === 'GPU') return { ...product, specs: { ...product.specs, lengthMm: 300 } };
      if (product.category === 'CASE') return { ...product, specs: { ...product.specs, maxGpuLengthMm: 250 } };
      return product;
    }),
    { _id: 'larger-case', category: 'CASE', name: 'Large ATX case', price: 150, stock: 2, specs: { formFactor: 'ATX', maxGpuLengthMm: 350 } },
  ];
  const result = createBuildRecommendations(catalog, 2000);
  assert.equal(result.status, 'ready');
  assert.ok(result.builds[0].parts.some(part => part.name === 'Large ATX case'));
});

test('does not pair a GPU with a PSU lacking its required connectors', () => {
  const catalog = completeCatalog.map(product => {
    if (product.category === 'GPU') return { ...product, specs: { ...product.specs, requiredPowerConnectors: ['2x8-pin'] } };
    if (product.category === 'PSU') return { ...product, specs: { ...product.specs, gpuConnectors: ['1x8-pin'] } };
    return product;
  });
  const result = createBuildRecommendations(catalog, 2000);
  assert.equal(result.status, 'no_compatible_build');
});

test('marks estimated prices and demo stock in the recommendation', () => {
  const catalog = completeCatalog.map(product => product.category === 'GPU'
    ? { ...product, priceIsEstimate: true, stockIsDemo: true }
    : product);
  const result = createBuildRecommendations(catalog, 1500);
  assert.equal(result.builds[0].hasEstimatedPrices, true);
  assert.equal(result.builds[0].hasDemoStock, true);

  const overBudget = createBuildRecommendations(catalog, 1000);
  assert.equal(overBudget.hasEstimatedPrices, true);
  assert.equal(overBudget.hasDemoStock, true);
});
