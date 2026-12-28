#!/usr/bin/env node
/**
 * AZRAQ Shop — Automated Supplier Catalog Sync CLI
 *
 * Usage:
 *   node scripts/sync_catalog.mjs --file ./easydrop_export.json [--mode full|delta] [--dry-run] [--allow-large-drop]
 *   node scripts/sync_catalog.mjs --url https://supplier.example/feed.json [--mode full|delta] [--dry-run]
 *   CATALOG_FEED_URL=https://... CATALOG_FEED_API_KEY=... node scripts/sync_catalog.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  computeCatalogSync,
  parseCsvProducts,
  writeCatalogFiles,
} from '../server/catalogSyncEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = {
    file: '',
    url: process.env.CATALOG_FEED_URL || '',
    mode: process.env.CATALOG_SYNC_MODE || 'full',
    dryRun: false,
    allowLargeDrop: process.env.CATALOG_ALLOW_LARGE_DROP === 'true',
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--file' && argv[i + 1]) args.file = argv[++i];
    else if (a === '--url' && argv[i + 1]) args.url = argv[++i];
    else if (a === '--mode' && argv[i + 1]) args.mode = argv[++i];
    else if (a === '--dry-run') args.dryRun = true;
    else if (a === '--allow-large-drop') args.allowLargeDrop = true;
  }
  return args;
}

function extractProductsArray(parsed) {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && Array.isArray(parsed.products)) return parsed.products;
  if (parsed && Array.isArray(parsed.data)) return parsed.data;
  if (parsed && parsed.data && Array.isArray(parsed.data.products)) return parsed.data.products;
  if (parsed && Array.isArray(parsed.items)) return parsed.items;
  throw new Error('Could not find a products array in the supplied JSON payload.');
}

async function loadFeed(args) {
  if (args.file) {
    const absPath = path.resolve(process.cwd(), args.file);
    const content = fs.readFileSync(absPath, 'utf8');
    if (absPath.toLowerCase().endsWith('.csv')) {
      return { products: parseCsvProducts(content), sourceUrl: `file://${path.basename(absPath)}` };
    }
    return { products: extractProductsArray(JSON.parse(content)), sourceUrl: `file://${path.basename(absPath)}` };
  }

  if (args.url) {
    const parsedUrl = new URL(args.url);
    if (!['https:', 'http:'].includes(parsedUrl.protocol)) {
      throw new Error('CATALOG_FEED_URL must use http:// or https://');
    }

    const headers = { Accept: 'application/json, text/csv;q=0.9' };
    const apiKey = process.env.CATALOG_FEED_API_KEY || '';
    const authHeader = process.env.CATALOG_FEED_AUTH_HEADER || 'Authorization';
    if (apiKey) {
      headers[authHeader] = authHeader.toLowerCase() === 'authorization' && !/^Bearer\s+/i.test(apiKey)
        ? `Bearer ${apiKey}`
        : apiKey;
    }

    const resp = await fetch(args.url, { headers, signal: AbortSignal.timeout(30000) });
    if (!resp.ok) {
      throw new Error(`Supplier feed request failed with HTTP ${resp.status}`);
    }
    const contentType = resp.headers.get('content-type') || '';
    const text = await resp.text();
    if (contentType.includes('csv') || parsedUrl.pathname.toLowerCase().endsWith('.csv')) {
      return { products: parseCsvProducts(text), sourceUrl: args.url };
    }
    return { products: extractProductsArray(JSON.parse(text)), sourceUrl: args.url };
  }

  throw new Error(
    'No catalog source provided. Pass --file <path.json|csv>, --url <https://...>, or set CATALOG_FEED_URL.'
  );
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const { products: incomingProducts, sourceUrl } = await loadFeed(args);

  const centralRaw = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'src', 'data', 'central_products.json'), 'utf8')
  );
  const colsRaw = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'src', 'data', 'collections.json'), 'utf8')
  );

  const result = computeCatalogSync({
    existingProducts: centralRaw.products || [],
    existingCollections: colsRaw.collections || [],
    incomingProducts,
    mode: args.mode === 'delta' ? 'delta' : 'full',
    allowLargeDrop: args.allowLargeDrop,
    sourceUrl,
  });

  const m = result.report.metrics;
  console.log('=== AZRAQ Catalog Sync Summary ===');
  console.log(`Mode:                  ${args.mode}`);
  console.log(`Source:                ${sourceUrl}`);
  console.log(`Active Products:       ${m.total_unique_products}`);
  console.log(`Added (New):           +${m.added_count}`);
  console.log(`Updated (Price/Stock): ~${m.updated_count}`);
  console.log(`Removed (Out of Stock):-${m.removed_out_of_stock_count}`);
  console.log(`Removed (Discontinued):-${m.removed_discontinued_count}`);
  console.log(`Skipped (Invalid/OOS): ${m.skipped_invalid_count}`);

  if (args.dryRun) {
    console.log('[DRY RUN] No files were modified.');
    return;
  }

  writeCatalogFiles(rootDir, result);
  console.log('✅ Catalog files and standalone product records updated successfully.');
}

main().catch((err) => {
  console.error('❌ Catalog sync failed:', err.message);
  process.exit(1);
});
