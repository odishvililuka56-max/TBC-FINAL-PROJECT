import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPcConfiguration,
  compareCatalogProducts,
  parseAssistantPreferences,
  recommendCatalogProducts,
} from '../src/utils/assistantEngine.js';
import {
  assertAssistantBody,
  parseAssistantBuildInput,
  validateAssistantBudget,
  validateAssistantPreferences,
  validateComparisonIds,
  validateSavedBuildName,
} from '../src/utils/assistantValidation.js';

function product(_id, category, price, stock, specs = {}, extra = {}) {
  return {
    _id,
    name: `${extra.brand || 'Test'} ${category}`,
    brand: extra.brand || 'Test',
    category,
    price,
    stock,
    active: extra.active ?? true,
    slug: `${category.toLowerCase()}-${_id}`,
    specs,
    ...extra,
  };
}

function compatibleBuildProducts() {
  return [
    product('cpu', 'CPU', 500, 3, { socket: 'AM5', tdpW: 65, cores: 6, coolerIncluded: true }),
    product('board', 'MOTHERBOARD', 400, 2, { socket: 'AM5', memoryType: 'DDR5', formFactor: 'ATX', storageInterfaces: ['NVMe'] }),
    product('ram', 'RAM', 200, 4, { capacityGb: 32, memoryType: 'DDR5-5600', speedMhz: 5600 }),
    product('gpu', 'GPU', 1000, 2, { tdpW: 220, lengthMm: 250, requiredPowerConnectors: ['8-pin'] }),
    product('storage', 'STORAGE', 150, 2, { capacityGb: 1000, interface: 'NVMe' }),
    product('psu', 'PSU', 250, 2, { wattage: 750, gpuConnectors: ['8-pin'], formFactor: 'ATX' }),
    product('case', 'CASE', 300, 2, { maxGpuLengthMm: 300, maxCoolerHeightMm: 160, supportedMotherboardFormFactors: ['ATX'], supportedPsuFormFactors: ['ATX'] }),
  ];
}

test('Georgian category, usage and priority terms are detected', () => {
  const preferences = parseAssistantPreferences({ message: 'მირჩიე ვიდეობარათი 1500 ლარამდე gaming-ისთვის, იაფი ვარიანტი' });
  assert.equal(preferences.category, 'GPU');
  assert.equal(preferences.useCase, 'gaming');
  assert.equal(preferences.priority, 'price');
  assert.equal(preferences.budget, 1500);
});

test('recommendations use only active in-stock products that satisfy category and budget', () => {
  const products = [
    product('gpu-good', 'GPU', 1200, 2, { memoryGb: 12 }),
    product('gpu-price', 'GPU', 1600, 3, { memoryGb: 16 }),
    product('gpu-empty', 'GPU', 900, 0, { memoryGb: 8 }),
    product('gpu-inactive', 'GPU', 600, 5, {}, { active: false }),
    product('cpu-good', 'CPU', 300, 4),
  ];

  const result = recommendCatalogProducts(products, { message: 'gaming GPU under 1500 GEL' });
  assert.equal(result.status, 'ready');
  assert.deepEqual(result.products.map(item => item.product._id), ['gpu-good']);
});

test('brand filtering is case-insensitive and does not fall back to another brand', () => {
  const products = [
    product('nvidia', 'GPU', 1200, 2, { memoryGb: 12 }, { brand: 'NVIDIA' }),
    product('amd', 'GPU', 900, 2, { memoryGb: 8 }, { brand: 'AMD' }),
  ];
  const result = recommendCatalogProducts(products, { category: 'GPU', brand: 'nvidia' });
  assert.equal(result.status, 'ready');
  assert.deepEqual(result.products.map(item => item.product._id), ['nvidia']);
});

test('recommendations explain out-of-stock, missing-category and over-budget cases', () => {
  const outOfStock = recommendCatalogProducts([product('gpu', 'GPU', 900, 0)], { category: 'GPU' });
  assert.equal(outOfStock.status, 'out_of_stock');

  const missing = recommendCatalogProducts([product('cpu', 'CPU', 900, 1)], { category: 'GPU' });
  assert.equal(missing.status, 'category_empty');

  const overBudget = recommendCatalogProducts([product('gpu', 'GPU', 1600, 1)], { category: 'GPU', budget: 1500 });
  assert.equal(overBudget.status, 'over_budget');
  assert.equal(overBudget.alternatives[0].product.price, 1600);
});

test('an explicitly requested out-of-stock model is reported instead of replaced silently', () => {
  const requested = product('gpu-out', 'GPU', 900, 0, { memoryGb: 8 }, { name: 'NVIDIA GeForce RTX 4060 8GB', brand: 'NVIDIA' });
  const alternative = product('gpu-ready', 'GPU', 1000, 2, { memoryGb: 8 }, { name: 'NVIDIA GeForce RTX 4060 Ti 8GB', brand: 'NVIDIA' });
  const result = recommendCatalogProducts([requested, alternative], { message: 'Do you have NVIDIA GeForce RTX 4060 8GB for gaming?' });

  assert.equal(result.status, 'out_of_stock');
  assert.match(result.message, /NVIDIA GeForce RTX 4060 8GB/);
  assert.equal(result.products.length, 0);
  assert.equal(result.alternatives[0].product._id, 'gpu-ready');
});

test('builds do not exceed budget and verify known socket, memory and case compatibility', () => {
  const products = compatibleBuildProducts();
  const withinBudget = buildPcConfiguration(products, { budget: 3000, useCase: 'gaming' });
  assert.equal(withinBudget.status, 'ready');
  assert.equal(withinBudget.configuration.total, 2800);
  assert.equal(withinBudget.configuration.compatibilityVerified, true);
  assert.equal(withinBudget.configuration.remainingBudget, 200);

  const overBudget = buildPcConfiguration(products, { budget: 2500 });
  assert.equal(overBudget.status, 'over_budget');
  assert.equal(overBudget.alternative.total, 2800);
});

test('comparison reports real stock and available specifications without fabricated benchmarks', () => {
  const result = compareCatalogProducts([
    product('gpu1', 'GPU', 1200, 2, { memoryGb: 12 }),
    product('gpu2', 'GPU', 1400, 0, { memoryGb: 16 }),
  ]);
  assert.equal(result.status, 'ready');
  assert.equal(result.items[0].product.stockStatus, 'in-stock');
  assert.equal(result.items[1].product.stockStatus, 'out-of-stock');
  assert.ok(result.items[1].specs.some(spec => spec.key === 'memoryGb' && spec.value === 16));
  assert.match(result.message, /Benchmark/);
});

test('API validation rejects invalid budgets, oversized input and invalid comparison IDs', () => {
  assert.throws(() => validateAssistantBudget('NaN', { required: true }), { status: 400 });
  assert.throws(() => validateAssistantBudget(true), { status: 400 });
  assert.throws(() => validateAssistantPreferences({ requirements: new Array(11).fill('x') }), { status: 400 });
  assert.throws(() => validateComparisonIds(['bad', 'also-bad']), { status: 400 });
  assert.throws(() => assertAssistantBody([]), { status: 400 });
  assert.deepEqual(validateComparisonIds(['0123456789abcdef01234567', 'abcdef0123456789abcdef01']), [
    '0123456789abcdef01234567',
    'abcdef0123456789abcdef01',
  ]);
});

test('saved builds use normalized, validated backend build preferences and bounded names', () => {
  assert.deepEqual(parseAssistantBuildInput({
    budget: '3000',
    useCase: 'gaming',
    preferredCpu: '  Ryzen  ',
    ramGb: '32',
    storageGb: '1000',
  }), {
    budget: 3000,
    useCase: 'gaming',
    priority: 'balanced',
    preferredCpu: 'Ryzen',
    preferredGpu: '',
    ramGb: 32,
    storageGb: 1000,
  });
  assert.throws(() => parseAssistantBuildInput({ budget: -1 }), { status: 400 });
  assert.throws(() => validateSavedBuildName('x'.repeat(81)), { status: 400 });
});
