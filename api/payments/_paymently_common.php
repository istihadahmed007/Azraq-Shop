<?php
// AZRAQ Shop — Shared Paymently / UddoktaPay Configuration, Catalog Pricing & Durable File Store

/**
 * Send consistent CORS headers for both same-origin Hostinger and GitHub Pages mirror requests.
 */
function azraq_send_payment_cors_headers($methods = 'GET, POST, OPTIONS') {
    header('Content-Type: application/json; charset=utf-8');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: ' . $methods);
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Admin-Key, X-Cancel-Token, X-Customer-Phone, RT-UDDOKTAPAY-API-KEY, PAYMENTLY-API-KEY');

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(200);
        exit;
    }
}

/**
 * Parse a .env file into an associative array (handles UTF-8 BOM, CRLF, export prefix, quotes).
 */
function azraq_parse_env_file($path) {
    $vars = [];
    if (!$path || !@is_file($path) || !@is_readable($path)) {
        return $vars;
    }
    $raw = @file_get_contents($path);
    if (!is_string($raw) || $raw === '') return $vars;

    // Strip UTF-8 BOM if saved by Windows Notepad / File Manager editor
    $raw = preg_replace('/^\xEF\xBB\xBF/', '', $raw);
    $lines = preg_split('/\r\n|\r|\n/', $raw);
    if (!is_array($lines)) return $vars;

    $nonCommentLines = [];
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || strpos($trimmed, '#') === 0) continue;
        $nonCommentLines[] = $trimmed;

        if (stripos($trimmed, 'export ') === 0) {
            $trimmed = trim(substr($trimmed, 7));
        }

        $sepPos = strpos($trimmed, '=');
        if ($sepPos === false) {
            $sepPos = strpos($trimmed, ':');
        }
        if ($sepPos === false) continue;

        $k = trim(substr($trimmed, 0, $sepPos));
        $k = preg_replace('/^\xEF\xBB\xBF/', '', $k);
        $v = trim(substr($trimmed, $sepPos + 1));

        // Strip matching outer quotes
        if ((substr($v, 0, 1) === '"' && substr($v, -1) === '"') || (substr($v, 0, 1) === "'" && substr($v, -1) === "'")) {
            $v = substr($v, 1, -1);
        } else {
            // Strip trailing inline comment if unquoted
            $hashPos = strpos($v, ' #');
            if ($hashPos !== false) {
                $v = trim(substr($v, 0, $hashPos));
            }
        }
        $v = trim($v);

        if ($k !== '' && $v !== '') {
            $vars[strtoupper($k)] = $v;
        }
    }

    // Convenience fallback: if file contains a single raw API token line (no '=' sign)
    if (empty($vars) && count($nonCommentLines) === 1) {
        $single = trim($nonCommentLines[0], " \t\n\r\0\x0B\"'");
        if (preg_match('/^[A-Za-z0-9_\-\|]{24,160}$/', $single)) {
            $vars['PAYMENTLY_API_KEY'] = $single;
        }
    }

    return $vars;
}

/**
 * Scan candidate directories (up to 6 levels above __DIR__ and DOCUMENT_ROOT) for .env files.
 */
function azraq_load_all_env_cache() {
    static $cache = null;
    if ($cache !== null) return $cache;

    $vars = [];
    $filesFound = 0;
    $dirs = [];

    // Walk up 6 parent levels from __DIR__ (handles public_html/azraq/dist/api/payments -> public_html/.env)
    $curr = __DIR__;
    for ($i = 0; $i < 6; $i++) {
        $curr = dirname($curr);
        if ($curr && $curr !== '/' && !in_array($curr, $dirs, true)) {
            $dirs[] = $curr;
        }
    }

    // Also include DOCUMENT_ROOT and its parents
    $docRoot = !empty($_SERVER['DOCUMENT_ROOT']) ? rtrim($_SERVER['DOCUMENT_ROOT'], '/') : '';
    if ($docRoot !== '') {
        $curr = $docRoot;
        for ($i = 0; $i < 4; $i++) {
            if ($curr && $curr !== '/' && !in_array($curr, $dirs, true)) {
                $dirs[] = $curr;
            }
            $curr = dirname($curr);
        }
        // Hostinger subdomain fallback: if running under domains/azraq.azraqtrips.com/public_html,
        // also check sibling domains/azraqtrips.com/public_html in case .env was placed in main domain root
        $domainsDir = dirname(dirname($docRoot));
        foreach ([
            $domainsDir . '/azraqtrips.com/public_html',
            $domainsDir . '/azraqtrips.com',
            $domainsDir . '/azraq.azraqtrips.com/public_html',
            $domainsDir . '/azraq.azraqtrips.com',
        ] as $siblingDir) {
            if ($siblingDir && !in_array($siblingDir, $dirs, true)) {
                $dirs[] = $siblingDir;
            }
        }
    }

    $filenames = ['.env', '.env.local', '.env.production', '.env.txt', 'env', 'env.txt', 'paymently.env'];
    foreach ($dirs as $dir) {
        foreach ($filenames as $fname) {
            $candidate = $dir . '/' . $fname;
            if (@is_file($candidate) && @is_readable($candidate)) {
                $filesFound++;
                $parsed = azraq_parse_env_file($candidate);
                foreach ($parsed as $k => $v) {
                    if (!isset($vars[$k])) {
                        $vars[$k] = $v;
                    }
                }
            }
        }
    }

    // Safe non-sensitive relative label (last 2 segments of DOCUMENT_ROOT only, never exposing username)
    $safeFolderLabel = '';
    if ($docRoot !== '') {
        $parts = array_values(array_filter(explode('/', $docRoot)));
        $safeFolderLabel = implode('/', array_slice($parts, -2));
    }

    $cache = [
        'vars' => $vars,
        'files_found' => $filesFound,
        'app_folder' => $safeFolderLabel,
    ];
    return $cache;
}

/**
 * Collect all process/server environment variables normalized to UPPERCASE keys.
 */
function azraq_get_process_env_upper() {
    static $upperMap = null;
    if ($upperMap !== null) return $upperMap;

    $upperMap = [];
    $allSources = [];
    if (function_exists('getenv')) {
        $g = @getenv();
        if (is_array($g)) $allSources[] = $g;
    }
    if (is_array($_ENV)) $allSources[] = $_ENV;
    if (is_array($_SERVER)) $allSources[] = $_SERVER;

    foreach ($allSources as $src) {
        foreach ($src as $k => $v) {
            if (!is_string($k) || !is_scalar($v)) continue;
            $uk = strtoupper(trim($k));
            $sv = trim((string)$v);
            if ($uk !== '' && $sv !== '' && !isset($upperMap[$uk])) {
                $upperMap[$uk] = $sv;
            }
        }
    }
    return $upperMap;
}

/**
 * Detect obvious placeholder strings so they never shadow a real API key in another source.
 */
function azraq_is_placeholder_value($val) {
    if (!is_string($val)) return true;
    $v = trim($val);
    if ($v === '') return true;
    if (
        stripos($v, 'your_live_paymently') !== false ||
        stripos($v, 'your_paymently') !== false ||
        stripos($v, 'replace_with') !== false ||
        strpos($v, 'আপনার_') !== false
    ) {
        return true;
    }
    return false;
}

/**
 * Read a single config key from process env, runtime PHP config, or .env files (case-insensitive).
 * Automatically skips placeholder values so a real key in .env is never shadowed.
 */
function azraq_get_env_value($key, $default = '', &$sourceOut = null) {
    $keysToTry = is_array($key) ? $key : [$key];
    $sawPlaceholder = false;
    $procEnv = azraq_get_process_env_upper();

    foreach ($keysToTry as $k) {
        $upper = strtoupper($k);
        foreach ([$upper, 'REDIRECT_' . $upper, 'REDIRECT_REDIRECT_' . $upper, 'VITE_' . $upper] as $candidateKey) {
            if (isset($procEnv[$candidateKey]) && $procEnv[$candidateKey] !== '') {
                if (azraq_is_placeholder_value($procEnv[$candidateKey])) {
                    $sawPlaceholder = true;
                    continue;
                }
                $sourceOut = 'env_var';
                return $procEnv[$candidateKey];
            }
        }
    }

    // Also check server-only runtime PHP config generated during Hostinger build (if present)
    static $runtimePhpVars = null;
    if ($runtimePhpVars === null) {
        $runtimePhpVars = [];
        $rtFile = __DIR__ . '/_paymently_runtime_env.php';
        if (@is_file($rtFile) && @is_readable($rtFile)) {
            $rtData = @include $rtFile;
            if (is_array($rtData)) {
                foreach ($rtData as $rk => $rv) {
                    if (is_string($rk) && is_scalar($rv) && trim((string)$rv) !== '') {
                        $runtimePhpVars[strtoupper(trim($rk))] = trim((string)$rv);
                    }
                }
            }
        }
    }
    foreach ($keysToTry as $k) {
        $upper = strtoupper($k);
        foreach ([$upper, 'VITE_' . $upper] as $candidateKey) {
            if (isset($runtimePhpVars[$candidateKey]) && $runtimePhpVars[$candidateKey] !== '') {
                if (azraq_is_placeholder_value($runtimePhpVars[$candidateKey])) {
                    $sawPlaceholder = true;
                    continue;
                }
                $sourceOut = 'runtime_config';
                return $runtimePhpVars[$candidateKey];
            }
        }
    }

    $loaded = azraq_load_all_env_cache();
    foreach ($keysToTry as $k) {
        $upper = strtoupper($k);
        foreach ([$upper, 'VITE_' . $upper] as $candidateKey) {
            if (isset($loaded['vars'][$candidateKey]) && $loaded['vars'][$candidateKey] !== '') {
                if (azraq_is_placeholder_value($loaded['vars'][$candidateKey])) {
                    $sawPlaceholder = true;
                    continue;
                }
                $sourceOut = 'dotenv';
                return $loaded['vars'][$candidateKey];
            }
        }
    }

    $sourceOut = $sawPlaceholder ? 'placeholder' : 'none';
    return $default;
}

/**
 * Load normalized Paymently configuration.
 */
function azraq_load_paymently_config() {
    $baseUrl = rtrim(azraq_get_env_value(['PAYMENTLY_BASE_URL', 'UDDOKTAPAY_BASE_URL'], 'https://azraq.paymently.io'), '/');
    if (substr($baseUrl, -4) === '/api') {
        $baseUrl = substr($baseUrl, 0, -4);
    }

    $keySource = 'none';
    $apiKey = azraq_get_env_value(
        [
            'PAYMENTLY_API_KEY',
            'UDDOKTAPAY_API_KEY',
            'RT_UDDOKTAPAY_API_KEY',
            'PAYMENTLY_KEY',
            'PAYMENTLY_API',
            'PAYMENTLY_SECRET',
            'PAYMENTLY_TOKEN',
            'UDDOKTAPAY_KEY',
            'API_KEY',
        ],
        '',
        $keySource
    );

    $defaultPaymentUrl = azraq_get_env_value('PAYMENTLY_DEFAULT_PAYMENT_URL', 'https://azraq.paymently.io/paymentlink/default/BDT');
    $appBaseUrl = rtrim(azraq_get_env_value('APP_BASE_URL', 'https://azraq.azraqtrips.com'), '/');
    $envMeta = azraq_load_all_env_cache();

    // Safe non-secret diagnostic: list only matching env key NAMES (never values!)
    $procEnv = azraq_get_process_env_upper();
    $matchingNames = [];
    foreach (array_keys($procEnv) as $ek) {
        if (
            strpos($ek, 'PAYMENT') !== false ||
            strpos($ek, 'UDDOKTA') !== false ||
            strpos($ek, 'AZRAQ') !== false
        ) {
            if (strpos($ek, 'HTTP_') !== 0) {
                $matchingNames[] = $ek;
            }
        }
    }

    $docRoot = !empty($_SERVER['DOCUMENT_ROOT']) ? rtrim($_SERVER['DOCUMENT_ROOT'], '/') : '';
    $parentReadable = $docRoot !== '' ? @is_readable(dirname($docRoot)) : false;

    return [
        'api_key' => $apiKey,
        'has_api_key' => strlen($apiKey) > 5,
        'key_source' => $keySource,
        'env_files_found' => $envMeta['files_found'],
        'app_folder' => $envMeta['app_folder'] ?? '',
        'matching_env_names' => array_slice($matchingNames, 0, 10),
        'parent_dir_readable' => $parentReadable,
        'open_basedir_active' => !empty(ini_get('open_basedir')),
        'base_url' => $baseUrl,
        'default_payment_url' => $defaultPaymentUrl,
        'app_base_url' => $appBaseUrl,
        'currency' => 'BDT',
        'merchant_name' => 'AZRAQ',
    ];
}

/**
 * Validate that a Paymently payment URL uses HTTPS and belongs to a trusted host.
 */
function azraq_is_trusted_payment_url($url, $configBaseUrl = 'https://azraq.paymently.io') {
    if (!is_string($url) || trim($url) === '') return false;
    $parts = @parse_url($url);
    if (!$parts || strtolower($parts['scheme'] ?? '') !== 'https') return false;
    $host = strtolower($parts['host'] ?? '');
    if ($host === '') return false;
    if ($host === 'azraq.paymently.io' || substr($host, -13) === '.paymently.io') {
        return true;
    }
    $cfgHost = strtolower((string)(@parse_url($configBaseUrl, PHP_URL_HOST) ?? ''));
    return $cfgHost !== '' && $host === $cfgHost;
}

/**
 * Resolve a safe return base URL so customers coming from azraq.azraqtrips.com
 * or istihadahmed007.github.io/Azraq-Shop return cleanly to the same storefront.
 */
function azraq_resolve_return_base_url($requestedReturnBase, $defaultBaseUrl) {
    $candidate = is_string($requestedReturnBase) ? trim($requestedReturnBase) : '';
    if ($candidate === '' && !empty($_SERVER['HTTP_ORIGIN'])) {
        $candidate = trim($_SERVER['HTTP_ORIGIN']);
    }
    if ($candidate === '') {
        return rtrim($defaultBaseUrl, '/');
    }

    $parts = @parse_url($candidate);
    $scheme = strtolower($parts['scheme'] ?? '');
    $host = strtolower($parts['host'] ?? '');
    $path = rtrim($parts['path'] ?? '', '/');

    if (($scheme === 'https' || $scheme === 'http') && $host !== '') {
        $allowedHosts = [
            'azraq.azraqtrips.com',
            'www.azraq.azraqtrips.com',
            'istihadahmed007.github.io',
            'localhost',
            '127.0.0.1',
        ];
        if (in_array($host, $allowedHosts, true)) {
            $port = isset($parts['port']) ? ':' . $parts['port'] : '';
            if ($host === 'istihadahmed007.github.io' && $path === '') {
                $path = '/Azraq-Shop';
            }
            return "{$scheme}://{$host}{$port}{$path}";
        }
    }

    return rtrim($defaultBaseUrl, '/');
}

/**
 * Authoritative catalog lookup checking public_html/data/central_products.json first,
 * then src/data/central_products.json, then individual product JSON files.
 */
function azraq_load_catalog_index() {
    static $index = null;
    if ($index !== null) return $index;

    $index = ['by_id' => [], 'by_sku' => []];
    $candidates = [
        __DIR__ . '/../../data/central_products.json',
        __DIR__ . '/../../src/data/central_products.json',
    ];

    foreach ($candidates as $file) {
        if (@is_file($file) && @is_readable($file)) {
            $raw = @file_get_contents($file);
            $decoded = $raw ? json_decode($raw, true) : null;
            $products = $decoded['products'] ?? (is_array($decoded) ? $decoded : []);
            foreach ($products as $p) {
                if (!is_array($p)) continue;
                if (!empty($p['id'])) {
                    $index['by_id'][strtoupper((string)$p['id'])] = $p;
                }
                if (!empty($p['sku'])) {
                    $index['by_sku'][strtoupper((string)$p['sku'])] = $p;
                }
            }
            if (!empty($index['by_id'])) break;
        }
    }

    return $index;
}

/**
 * Look up a single product in the catalog or its individual JSON record.
 */
function azraq_find_catalog_product($productId, $sku = null) {
    $index = azraq_load_catalog_index();
    $cleanId = $productId ? strtoupper(trim((string)$productId)) : '';
    $cleanSku = $sku ? strtoupper(trim((string)$sku)) : '';

    if ($cleanId !== '' && isset($index['by_id'][$cleanId])) {
        return $index['by_id'][$cleanId];
    }
    if ($cleanSku !== '' && isset($index['by_sku'][$cleanSku])) {
        return $index['by_sku'][$cleanSku];
    }

    if ($cleanId !== '' && preg_match('/^[A-Z0-9_-]+$/', $cleanId)) {
        $prodFile = __DIR__ . '/../../data/products/' . $cleanId . '.json';
        if (@is_file($prodFile) && @is_readable($prodFile)) {
            $decoded = json_decode((string)@file_get_contents($prodFile), true);
            if (is_array($decoded) && isset($decoded['price'])) {
                return $decoded;
            }
        }
    }

    return null;
}

/**
 * Calculate authoritative BDT pricing matching server/paymentlyService.js exactly.
 * Inside Dhaka = 80 BDT (Free if subtotal >= 3000), Outside Dhaka = 150 BDT.
 */
function azraq_calculate_order_pricing($items, $deliveryArea = 'inside', $promoCode = null) {
    $subtotal = 0;
    $validatedItems = [];

    if (!is_array($items)) $items = [];

    foreach ($items as $item) {
        if (!is_array($item)) continue;
        $pId = $item['product']['id'] ?? $item['id'] ?? $item['product_id'] ?? null;
        $pSku = $item['product']['sku'] ?? $item['sku'] ?? null;
        $catalogItem = azraq_find_catalog_product($pId, $pSku);

        $unitPrice = 0.0;
        if ($catalogItem && isset($catalogItem['price'])) {
            $unitPrice = (float)$catalogItem['price'];
        } else {
            $unitPrice = (float)($item['product']['price'] ?? $item['price'] ?? 0);
        }

        $qty = max(1, min(100, (int)($item['quantity'] ?? 1)));
        $itemTotal = $unitPrice * $qty;
        $subtotal += $itemTotal;

        $validatedItems[] = [
            'id' => $catalogItem['id'] ?? ($pId ?: 'AZQ-ITEM'),
            'product_id' => $catalogItem['id'] ?? ($pId ?: 'AZQ-ITEM'),
            'sku' => $catalogItem['sku'] ?? $pSku,
            'name' => $catalogItem['name'] ?? ($item['product']['name'] ?? $item['name'] ?? 'AZRAQ Item'),
            'variant' => $item['variant'] ?? 'Standard',
            'unit_price' => $unitPrice,
            'quantity' => $qty,
            'total_price' => $itemTotal,
        ];
    }

    $subtotal = (int)round($subtotal);
    $deliveryFee = ($subtotal === 0 || $subtotal >= 3000) ? 0 : (($deliveryArea === 'outside') ? 150 : 80);

    $discount = 0;
    $validPromo = null;
    if (is_string($promoCode) && trim($promoCode) !== '') {
        $cleanPromo = strtoupper(trim($promoCode));
        if ($cleanPromo === 'AZRAQNEW' || $cleanPromo === 'DISCOVER200') {
            $discount = 200;
            $validPromo = $cleanPromo;
        } elseif ($cleanPromo === 'AZRAQ10') {
            $discount = (int)round($subtotal * 0.1);
            $validPromo = $cleanPromo;
        }
    }

    $totalPayable = max(10, (int)round($subtotal + $deliveryFee - $discount));

    return [
        'items' => $validatedItems,
        'subtotal' => $subtotal,
        'delivery_fee' => $deliveryFee,
        'discount' => $discount,
        'promo_code' => $validPromo,
        'total_payable' => $totalPayable,
    ];
}

/**
 * Safe JSON file store helpers under public_html/data/ (best-effort if writable).
 */
function azraq_store_path($filename) {
    return __DIR__ . '/../../data/' . basename($filename);
}

function azraq_read_json_store($filename) {
    $path = azraq_store_path($filename);
    if (!@is_file($path) || !@is_readable($path)) return [];
    $raw = @file_get_contents($path);
    $data = $raw ? json_decode($raw, true) : [];
    return is_array($data) ? $data : [];
}

function azraq_write_json_store($filename, $data) {
    $path = azraq_store_path($filename);
    $dir = dirname($path);
    if (!@is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    if (!@is_writable($dir) && (!@is_file($path) || !@is_writable($path))) {
        return false;
    }
    return @file_put_contents($path, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX) !== false;
}

function azraq_upsert_record($filename, $keyField, $record, $maxRecords = 500) {
    $list = azraq_read_json_store($filename);
    $found = false;
    foreach ($list as $idx => $existing) {
        if (is_array($existing) && isset($existing[$keyField]) && $existing[$keyField] === $record[$keyField]) {
            $list[$idx] = array_merge($existing, $record);
            $found = true;
            break;
        }
    }
    if (!$found) {
        array_unshift($list, $record);
    }
    if (count($list) > $maxRecords) {
        $list = array_slice($list, 0, $maxRecords);
    }
    azraq_write_json_store($filename, $list);
    return $record;
}

function azraq_find_attempt($checkoutId = null, $invoiceId = null) {
    $attempts = azraq_read_json_store('checkout_attempts.json');
    foreach ($attempts as $attempt) {
        if (!is_array($attempt)) continue;
        if ($checkoutId && ($attempt['id'] ?? '') === $checkoutId) return $attempt;
        if ($invoiceId && (($attempt['gateway_invoice_id'] ?? '') === $invoiceId || ($attempt['id'] ?? '') === $invoiceId)) {
            return $attempt;
        }
    }
    return null;
}

function azraq_find_order_by_id($orderId) {
    if (!$orderId) return null;
    $orders = azraq_read_json_store('orders.json');
    foreach ($orders as $order) {
        if (is_array($order) && ($order['id'] ?? '') === $orderId) return $order;
    }
    return null;
}

/**
 * Call Paymently / UddoktaPay verify-payment endpoint server-to-server.
 */
function azraq_call_paymently_verify($config, $invoiceId) {
    if (empty($config['api_key']) || strlen($config['api_key']) <= 5 || empty($invoiceId)) {
        return null;
    }
    $url = $config['base_url'] . '/api/verify-payment';
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode(['invoice_id' => $invoiceId]));
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'Accept: application/json',
        'RT-UDDOKTAPAY-API-KEY: ' . $config['api_key'],
        'PAYMENTLY-API-KEY: ' . $config['api_key'],
    ]);
    curl_setopt($ch, CURLOPT_TIMEOUT, 12);

    $raw = curl_exec($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if (!$raw) return null;
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) return null;
    $decoded['_http_code'] = $httpCode;
    return $decoded;
}
