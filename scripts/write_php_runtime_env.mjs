// AZRAQ Shop — Secure Build-Time Bridge for Hostinger Environment Variables -> Server-Only PHP Config
// When Hostinger runs `npm run build` with hPanel Environment Variables configured,
// LiteSpeed PHP (lsphp) does not inherit Node build container env vars.
// This script writes a server-only, direct-access-blocked PHP file inside dist/api/payments/
// ONLY if PAYMENTLY_API_KEY (or alias) is present in process.env during the server build.
// NEVER writes secrets into frontend JS bundles or git-tracked files.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outFile = path.resolve(__dirname, '../dist/api/payments/_paymently_runtime_env.php');

const upperEnv = {};
for (const [k, v] of Object.entries(process.env || {})) {
  if (typeof k === 'string' && typeof v === 'string' && v.trim() !== '') {
    upperEnv[k.trim().toUpperCase()] = v.trim();
  }
}

const keyAliases = [
  'PAYMENTLY_API_KEY',
  'UDDOKTAPAY_API_KEY',
  'RT_UDDOKTAPAY_API_KEY',
  'PAYMENTLY_KEY',
  'PAYMENTLY_API',
  'PAYMENTLY_SECRET',
  'PAYMENTLY_TOKEN',
  'UDDOKTAPAY_KEY',
  'VITE_PAYMENTLY_API_KEY',
  'NEXT_PUBLIC_PAYMENTLY_API_KEY',
];

let apiKey = '';
for (const alias of keyAliases) {
  if (upperEnv[alias] && !/YOUR_.*PAYMENTLY/i.test(upperEnv[alias])) {
    apiKey = upperEnv[alias];
    break;
  }
}

const baseUrl = upperEnv.PAYMENTLY_BASE_URL || upperEnv.UDDOKTAPAY_BASE_URL || '';
const appBaseUrl = upperEnv.APP_BASE_URL || '';
const adminApiKey = upperEnv.ADMIN_API_KEY || upperEnv.ADMIN_SECRET || '';

if (!apiKey && !adminApiKey) {
  // Remove any stale generated file when building without live server env vars
  if (fs.existsSync(outFile)) {
    try { fs.unlinkSync(outFile); } catch {}
  }
  console.log('[write_php_runtime_env] No server PAYMENTLY_API_KEY/ADMIN_API_KEY in build env — skipping PHP runtime bridge.');
  process.exit(0);
}

const phpEscape = (val) => String(val).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

const phpContent = `<?php
// Auto-generated server-only runtime config from Hostinger build environment.
// Direct HTTP execution is strictly blocked.
if (basename(__FILE__) === basename($_SERVER['SCRIPT_FILENAME'] ?? '')) {
    http_response_code(403);
    exit;
}
return [
    'PAYMENTLY_API_KEY' => '${phpEscape(apiKey)}',
    'PAYMENTLY_BASE_URL' => '${phpEscape(baseUrl || 'https://azraq.paymently.io')}',
    'APP_BASE_URL' => '${phpEscape(appBaseUrl || 'https://azraq.azraqtrips.com')}',
    'ADMIN_API_KEY' => '${phpEscape(adminApiKey)}',
];
`;

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, phpContent, { encoding: 'utf8', mode: 0o600 });
console.log('[write_php_runtime_env] Generated server-only PHP runtime config for Paymently.');
