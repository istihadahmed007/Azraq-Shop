/**
 * AZRAQ Shop — Automated Supplier Catalog Sync Engine Audit Tests
 */
import assert from 'assert';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  computeCatalogSync,
  parseCsvProducts,
  writeCatalogFiles,
} from '../server/catalogSyncEngine.js';

console.log('================================================================');
console.log('🧪 AZRAQ AUTOMATED CATALOG SYNC ENGINE AUDIT TESTS');
console.log('================================================================\n');

const baseCollections = [
  { id: 2, name: 'Gadgets & IT Accessories', slug: 'gadgets-it-accessories', product_count: 2 },
  { id: 3, name: 'Health & Beauty', slug: 'health-beauty', product_count: 1 },
];

const baseProducts = [
  {
    id: 'AZQ-0001',
    easydrop_id: 3727,
    sku: 'ED-SKU-3727',
    name: 'Baseus 20W Fast Charging Gift Box',
    category_id: 2,
    primary_collection_id: 2,
    primary_collection_name: 'Gadgets & IT Accessories',
    category: 'Gadgets & IT Accessories',
    price: 2800,
    supplier_retail_price: 2800,
    supplier_buying_price: 2350,
    supplier_resell_price: 2550,
    description: 'Original Baseus description',
    main_image: 'https://easydrop.asia/products/baseus.jpg',
    images: ['https://easydrop.asia/products/baseus.jpg'],
    in_stock: true,
    stock_out: false,
    stock: 20,
  },
  {
    id: 'AZQ-0002',
    easydrop_id: 3728,
    sku: 'ED-SKU-3728',
    name: 'Awei PD90-US 20W GAN Mini Adapter',
    category_id: 2,
    primary_collection_id: 2,
    primary_collection_name: 'Gadgets & IT Accessories',
    category: 'Gadgets & IT Accessories',
    price: 950,
    supplier_retail_price: 950,
    supplier_buying_price: 750,
    supplier_resell_price: 850,
    description: 'Original Awei description',
    main_image: 'https://easydrop.asia/products/awei.jpg',
    images: ['https://easydrop.asia/products/awei.jpg'],
    in_stock: true,
    stock_out: false,
    stock: 15,
  },
  {
    id: 'AZQ-0003',
    easydrop_id: 3729,
    sku: 'ED-SKU-3729',
    name: 'Vitamin C Glow Serum',
    category_id: 3,
    primary_collection_id: 3,
    primary_collection_name: 'Health & Beauty',
    category: 'Health & Beauty',
    price: 650,
    supplier_retail_price: 650,
    supplier_buying_price: 500,
    supplier_resell_price: 580,
    description: 'Original Serum description',
    main_image: 'https://easydrop.asia/products/serum.jpg',
    images: ['https://easydrop.asia/products/serum.jpg'],
    in_stock: true,
    stock_out: false,
    stock: 10,
  },
];

let passed = 0;
function test(label, fn) {
  process.stdout.write(`▶ ${label}: `);
  fn();
  passed++;
  console.log('✓ Passed');
}

test('TEST 1 — Adds new in-stock product with next sequential AZQ ID & updates price', () => {
  const result = computeCatalogSync({
    existingProducts: baseProducts,
    existingCollections: baseCollections,
    mode: 'full',
    incomingProducts: [
      { easydrop_id: 3727, name: 'Baseus 20W Fast Charging Gift Box', price: 2950, stock: 12, category_id: 2 },
      { easydrop_id: 3728, name: 'Awei PD90-US 20W GAN Mini Adapter', price: 950, stock: 15, category_id: 2 },
      { easydrop_id: 3729, name: 'Vitamin C Glow Serum', price: 650, stock: 10, category_id: 3 },
      {
        easydrop_id: 4100,
        name: 'Hoco EQ100 AI Translation Earbuds',
        price: 1850,
        stock: 30,
        category: 'Gadgets & IT Accessories',
        main_image: 'https://easydrop.asia/products/eq100.jpg',
      },
    ],
  });

  assert.strictEqual(result.centralPayload.total_unique, 4);
  assert.strictEqual(result.report.metrics.added_count, 1);
  assert.strictEqual(result.report.metrics.updated_count, 1);
  const addedItem = result.centralPayload.products.find((p) => p.easydrop_id === 4100);
  assert.strictEqual(addedItem.id, 'AZQ-0004');
  assert.strictEqual(addedItem.sku, 'ED-SKU-4100');
  const updatedItem = result.centralPayload.products.find((p) => p.id === 'AZQ-0001');
  assert.strictEqual(updatedItem.price, 2950);
  assert.strictEqual(updatedItem.stock, 12);
});

test('TEST 2 — Automatically removes products with stock=0 or stock_out=true', () => {
  const result = computeCatalogSync({
    existingProducts: baseProducts,
    existingCollections: baseCollections,
    mode: 'delta',
    incomingProducts: [
      { easydrop_id: 3727, stock: 0 },
      { sku: 'ED-SKU-3728', stock_out: true },
    ],
  });

  assert.strictEqual(result.centralPayload.total_unique, 1);
  assert.strictEqual(result.report.metrics.removed_out_of_stock_count, 2);
  assert.strictEqual(result.centralPayload.products[0].id, 'AZQ-0003');
  const gadgetCol = result.collectionsPayload.collections.find((c) => c.id === 2);
  assert.strictEqual(gadgetCol.product_count, 0);
});

test('TEST 3 — Full sync automatically removes discontinued products missing from supplier feed', () => {
  const result = computeCatalogSync({
    existingProducts: baseProducts,
    existingCollections: baseCollections,
    mode: 'full',
    incomingProducts: [
      { easydrop_id: 3727, price: 2800, stock: 20 },
      { easydrop_id: 3728, price: 950, stock: 15 },
    ],
  });

  assert.strictEqual(result.centralPayload.total_unique, 2);
  assert.strictEqual(result.report.metrics.removed_discontinued_count, 1);
  assert.ok(result.removedIds.includes('AZQ-0003'));
});

test('TEST 4 — Safety guard blocks accidental full-catalog wipe when >35% of catalog drops', () => {
  const twentyProducts = Array.from({ length: 25 }, (_, i) => ({
    ...baseProducts[0],
    id: `AZQ-${String(i + 1).padStart(4, '0')}`,
    easydrop_id: 5000 + i,
    sku: `ED-SKU-${5000 + i}`,
    name: `Product ${i + 1}`,
  }));

  assert.throws(
    () =>
      computeCatalogSync({
        existingProducts: twentyProducts,
        existingCollections: baseCollections,
        mode: 'full',
        incomingProducts: [{ easydrop_id: 5000, price: 2800, stock: 10 }],
      }),
    (err) => err.code === 'CATALOG_SYNC_SAFETY_GUARD'
  );
});

test('TEST 5 — CSV parser handles quoted fields and maps supplier exports cleanly', () => {
  const csv = [
    'easydrop_id,name,category,price,stock,main_image',
    '4201,"RM101 Raizel 3-in-1, Smart Desk Lamp",Gadgets & IT Accessories,1450,18,https://easydrop.asia/products/rm101.jpg',
    '4202,"Sold Out Item",Gadgets & IT Accessories,990,0,https://easydrop.asia/products/oos.jpg',
  ].join('\n');

  const parsed = parseCsvProducts(csv);
  assert.strictEqual(parsed.length, 2);
  assert.strictEqual(parsed[0].name, 'RM101 Raizel 3-in-1, Smart Desk Lamp');

  const result = computeCatalogSync({
    existingProducts: baseProducts,
    existingCollections: baseCollections,
    mode: 'delta',
    incomingProducts: parsed,
  });
  assert.strictEqual(result.report.metrics.added_count, 1);
  assert.strictEqual(result.report.metrics.skipped_invalid_count, 1);
});

test('TEST 6 — writeCatalogFiles persists updated JSONs and deletes pruned standalone product records', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'azraq-sync-test-'));
  try {
    const prodDir = path.join(tmpDir, 'public', 'data', 'products');
    fs.mkdirSync(prodDir, { recursive: true });
    fs.writeFileSync(path.join(prodDir, 'AZQ-0003.json'), JSON.stringify(baseProducts[2]));

    const result = computeCatalogSync({
      existingProducts: baseProducts,
      existingCollections: baseCollections,
      mode: 'delta',
      incomingProducts: [{ easydrop_id: 3729, stock: 0 }],
    });
    writeCatalogFiles(tmpDir, result);

    assert.strictEqual(fs.existsSync(path.join(prodDir, 'AZQ-0003.json')), false);
    assert.strictEqual(fs.existsSync(path.join(prodDir, 'AZQ-0001.json')), true);
    assert.strictEqual(fs.existsSync(path.join(tmpDir, 'src', 'data', 'reconciliation_report.json')), true);
    const writtenCentral = JSON.parse(
      fs.readFileSync(path.join(tmpDir, 'public', 'data', 'central_products.json'), 'utf8')
    );
    assert.strictEqual(writtenCentral.total_unique, 2);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

console.log(`\n🎉 ALL ${passed}/${passed} AUTOMATED CATALOG SYNC TESTS PASSED!`);
