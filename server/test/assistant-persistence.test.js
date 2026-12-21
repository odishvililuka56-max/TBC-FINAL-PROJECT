import test from 'node:test';
import assert from 'node:assert/strict';
import { assistantHistoryResult } from '../src/utils/assistantPersistence.js';

test('stored assistant history keeps renderable catalog data and omits unrelated product fields', () => {
  const result = assistantHistoryResult({
    status: 'ready',
    message: 'შერჩეული პროდუქტები',
    products: [{
      product: {
        _id: 'gpu-1',
        name: 'GPU',
        brand: 'Brand',
        category: 'GPU',
        price: 100,
        imageUrl: '/gpu.png',
        slug: 'gpu',
        stock: 2,
        internalNote: 'must not be stored',
      },
      reasons: ['მარაგშია'],
    }],
  });

  assert.equal(result.products[0].product.name, 'GPU');
  assert.equal(result.products[0].product.internalNote, undefined);
  assert.deepEqual(result.products[0].reasons, ['მარაგშია']);
});

test('stored build and comparison history keeps bounded product snapshots', () => {
  const product = {
    _id: 'gpu-1',
    name: 'GPU',
    brand: 'Brand',
    category: 'GPU',
    price: 100,
    slug: 'gpu',
    stock: 1,
  };
  const result = assistantHistoryResult({
    status: 'ready',
    message: 'შედარება',
    buildInput: { budget: 1000, useCase: 'gaming' },
    configuration: { parts: [{ role: 'GPU', product }], total: 100 },
    items: Array.from({ length: 5 }, () => ({
      product,
      specs: Array.from({ length: 35 }, (_, index) => ({ key: `spec${index}`, value: index })),
    })),
  });

  assert.equal(result.configuration.parts[0].product.slug, 'gpu');
  assert.deepEqual(result.buildInput, { budget: 1000, useCase: 'gaming' });
  assert.equal(result.items.length, 4);
  assert.equal(result.items[0].specs.length, 30);
});
