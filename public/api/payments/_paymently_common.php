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
 * Parse a .env file into an associative array.
 */
function azraq_parse_env_file($path) {
    $vars = [];
    if (!$path || !is_file($path) || !is_readable($path)) {
        return $vars;
    }
    $lines = @file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if (!is_array($lines)) return $vars;

    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || strpos($trimmed, '#') === 0) continue;
        if (strpos($trimmed, 'export ') === 0) {
            $trimmed = trim(substr($trimmed, 7));
        }
        $parts = explode('=', $trimmed, 2);
        if (count($parts) !== 2) continue;
        $k = trim($parts[0]);
        $v = trim($parts[1], " \t\n\r\0\x0B\"'");
        if ($k !== '' && $v !== '') {
            $vars[$k] = $v;
        }
    }
    return $vars;
}

/**
 * Read a single config key from process env or .env files across common Hostinger locations.
 */
function azraq_get_env_value($key, $default = '') {
    static $envCache = null;

    $direct = getenv($key);
    if ($direct !== false && trim((string)$direct) !== '') {
        return trim((string)$direct);
    }
    if (!empty($_ENV[$key])) {
        return trim((string)$_ENV[$key]);
    }
    if (!empty($_SERVER[$key])) {
        return trim((string)$_SERVER[$key]);
    }

    if ($envCache === null) {
        $envCache = [];
        $docRoot = !empty($_SERVER['DOCUMENT_ROOT']) ? rtrim($_SERVER['DOCUMENT_ROOT'], '/') : '';
        $candidates = [
            __DIR__ . '/../../.env',
            __DIR__ . '/../../../.env',
            __DIR__ . '/../.env',
            $docRoot ? $docRoot . '/.env' : '',
            $docRoot ? dirname($docRoot) . '/.env' : '',
        ];
        foreach ($candidates as $file) {
            if ($file && is_file($file)) {
                $parsed = azraq_parse_env_file($file);
                foreach ($parsed as $k => $v) {
                    if (!isset($envCache[$k])) {
                        $envCache[$k] = $v;
                    }
                }
            }
        }
    }

    return isset($envCache[$key]) && $envCache[$key] !== '' ? $envCache[$key] : $default;
}

/**
 * Load normalized Paymently configuration.
 */
function azraq_load_paymently_config() {
    $baseUrl = rtrim(azraq_get_env_value('PAYMENTLY_BASE_URL', 'https://azraq.paymently.io'), '/');
    if (substr($baseUrl, -4) === '/api') {
        $baseUrl = substr($baseUrl, 0, -4);
    }
    $apiKey = azraq_get_env_value('PAYMENTLY_API_KEY', '');
    $defaultPaymentUrl = azraq_get_env_value('PAYMENTLY_DEFAULT_PAYMENT_URL', 'https://azraq.paymently.io/paymentlink/default/BDT');
    $appBaseUrl = rtrim(azraq_get_env_value('APP_BASE_URL', 'https://azraq.azraqtrips.com'), '/');

    return [
        'api_key' => $apiKey,
        'has_api_key' => strlen($apiKey) > 5,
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
        if (is_file($file) && is_readable($file)) {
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

    // Fallback to individual product record in public_html/data/products/{ID}.json
    if ($cleanId !== '' && preg_match('/^[A-Z0-9_-]+$/', $cleanId)) {
        $prodFile = __DIR__ . '/../../data/products/' . $cleanId . '.json';
        if (is_file($prodFile) && is_readable($prodFile)) {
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
    if (!is_file($path) || !is_readable($path)) return [];
    $raw = @file_get_contents($path);
    $data = $raw ? json_decode($raw, true) : [];
    return is_array($data) ? $data : [];
}

function azraq_write_json_store($filename, $data) {
    $path = azraq_store_path($filename);
    $dir = dirname($path);
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    if (!is_writable($dir) && (!is_file($path) || !is_writable($path))) {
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
