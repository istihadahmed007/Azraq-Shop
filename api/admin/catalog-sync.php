<?php
// AZRAQ Shop — Hardened Hostinger Native API Handler for POST /api/admin/catalog-sync
// Synchronizes catalog additions, price/stock updates, and automatic out-of-stock / discontinued removal.
require_once __DIR__ . '/../admin_check.php';
sendTrustedAdminCors('POST, OPTIONS');

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method Not Allowed']);
    exit;
}

// Strict server-side ADMIN_API_KEY verification (zero backdoors)
checkAdminAuth();

$maxBytes = 10 * 1024 * 1024; // 10 MB safety cap
$raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
if ($raw === false || strlen($raw) > $maxBytes) {
    http_response_code(413);
    echo json_encode(['success' => false, 'code' => 'PAYLOAD_TOO_LARGE', 'error' => 'Sync payload exceeds 10 MB limit.']);
    exit;
}

$payload = json_decode($raw, true);
if (!is_array($payload) || !isset($payload['products']) || !is_array($payload['products'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'code' => 'INVALID_PAYLOAD', 'error' => 'JSON body must include a products array.']);
    exit;
}

$mode = (($payload['mode'] ?? 'delta') === 'full') ? 'full' : 'delta';
$allowLargeDrop = !empty($payload['allow_large_drop']);
$dryRun = !empty($payload['dry_run']);
$incoming = $payload['products'];

$docRoot = realpath(__DIR__ . '/../../');
$dataDir = $docRoot . '/data';
$centralPath = $dataDir . '/central_products.json';
$productsDir = $dataDir . '/products';

if (!file_exists($centralPath)) {
    http_response_code(500);
    echo json_encode(['success' => false, 'code' => 'CATALOG_MISSING', 'error' => 'Canonical catalog file not found on server.']);
    exit;
}

$centralRaw = json_decode((string)file_get_contents($centralPath), true);
$existingProducts = is_array($centralRaw['products'] ?? null) ? $centralRaw['products'] : [];

$keyToExisting = [];
$maxAzqNum = 0;
foreach ($existingProducts as $p) {
    $id = (string)($p['id'] ?? '');
    if (preg_match('/^AZQ-(\d+)$/i', $id, $m)) {
        $maxAzqNum = max($maxAzqNum, (int)$m[1]);
        $keyToExisting['azq:' . strtoupper($id)] = $p;
    }
    if (isset($p['easydrop_id']) && $p['easydrop_id'] !== null && $p['easydrop_id'] !== '') {
        $keyToExisting['ed:' . trim((string)$p['easydrop_id'])] = $p;
    }
    if (!empty($p['sku'])) {
        $keyToExisting['sku:' . strtoupper(trim((string)$p['sku']))] = $p;
    }
    if (!empty($p['name'])) {
        $keyToExisting['name:' . strtolower(trim((string)$p['name']))] = $p;
    }
}

$syncedById = [];
if ($mode === 'delta') {
    foreach ($existingProducts as $p) {
        if (!empty($p['id'])) $syncedById[$p['id']] = $p;
    }
}

$nowIso = gmdate('Y-m-d\TH:i:s\Z');
$matchedIds = [];
$addedCount = 0;
$updatedCount = 0;
$removedOutOfStock = 0;
$removedDiscontinued = 0;
$skippedInvalid = 0;

foreach ($incoming as $item) {
    if (!is_array($item)) {
        $skippedInvalid++;
        continue;
    }

    $existing = null;
    $edId = $item['easydrop_id'] ?? $item['supplier_id'] ?? (is_int($item['id'] ?? null) ? $item['id'] : null);
    if ($edId !== null && $edId !== '' && isset($keyToExisting['ed:' . trim((string)$edId)])) {
        $existing = $keyToExisting['ed:' . trim((string)$edId)];
    } elseif (!empty($item['sku']) && isset($keyToExisting['sku:' . strtoupper(trim((string)$item['sku']))])) {
        $existing = $keyToExisting['sku:' . strtoupper(trim((string)$item['sku']))];
    } elseif (!empty($item['id']) && is_string($item['id']) && isset($keyToExisting['azq:' . strtoupper(trim($item['id']))])) {
        $existing = $keyToExisting['azq:' . strtoupper(trim($item['id']))];
    } elseif (!empty($item['name'] ?? $item['title'] ?? '') && isset($keyToExisting['name:' . strtolower(trim((string)($item['name'] ?? $item['title'])))])) {
        $existing = $keyToExisting['name:' . strtolower(trim((string)($item['name'] ?? $item['title'])))];
    }

    if ($existing) {
        $matchedIds[$existing['id']] = true;
    }

    $stockNum = isset($item['stock']) ? (int)$item['stock'] : (isset($item['quantity']) ? (int)$item['quantity'] : null);
    $explicitOut =
        ($item['stock_out'] ?? false) === true ||
        ($item['in_stock'] ?? true) === false ||
        in_array(strtolower((string)($item['status'] ?? '')), ['out_of_stock', 'inactive', 'deleted'], true);

    $isOutOfStock = $explicitOut || ($stockNum !== null && $stockNum <= 0);
    if ($isOutOfStock) {
        if ($existing) {
            unset($syncedById[$existing['id']]);
            $removedOutOfStock++;
        } else {
            $skippedInvalid++;
        }
        continue;
    }

    $name = trim((string)($item['name'] ?? $item['title'] ?? ($existing['name'] ?? '')));
    $price = (int)round((float)($item['price'] ?? $item['supplier_retail_price'] ?? $item['retail_price'] ?? ($existing['price'] ?? 0)));
    if ($name === '' || $price <= 0) {
        $skippedInvalid++;
        continue;
    }

    $id = $existing ? $existing['id'] : sprintf('AZQ-%04d', ++$maxAzqNum);
    $categoryName = trim((string)($item['category'] ?? ($existing['category'] ?? 'Gadgets & IT Accessories')));
    $categoryId = isset($item['category_id']) ? (int)$item['category_id'] : (int)($existing['category_id'] ?? 2);
    $images = is_array($item['images'] ?? null) ? array_values(array_filter(array_map('strval', $item['images']))) : ($existing['images'] ?? []);
    $mainImg = trim((string)($item['main_image'] ?? $item['image'] ?? ($images[0] ?? ($existing['main_image'] ?? ''))));
    if ($mainImg !== '' && !in_array($mainImg, $images, true)) {
        array_unshift($images, $mainImg);
    }

    $record = array_merge($existing ?? [], [
        'id' => $id,
        'easydrop_id' => $edId !== null ? (int)$edId : ($existing['easydrop_id'] ?? null),
        'sku' => trim((string)($item['sku'] ?? ($existing['sku'] ?? ($edId ? 'ED-SKU-' . $edId : '')))) ?: null,
        'name' => $name,
        'category_id' => $categoryId,
        'collection_ids' => [$categoryId],
        'primary_collection_id' => $categoryId,
        'primary_collection_name' => $categoryName,
        'collection_names' => [$categoryName],
        'category' => $categoryName,
        'price' => $price,
        'supplier_retail_price' => $price,
        'supplier_buying_price' => (int)round((float)($item['supplier_buying_price'] ?? $item['buying_price'] ?? ($existing['supplier_buying_price'] ?? ($price * 0.8)))),
        'supplier_resell_price' => (int)round((float)($item['supplier_resell_price'] ?? $item['resell_price'] ?? ($existing['supplier_resell_price'] ?? ($price * 0.9)))),
        'description' => (string)($item['description'] ?? ($existing['description'] ?? '')),
        'main_image' => $mainImg,
        'main_image_index' => 0,
        'images' => $images,
        'variants' => is_array($item['variants'] ?? null) ? $item['variants'] : ($existing['variants'] ?? []),
        'in_stock' => true,
        'stock_out' => false,
        'stock' => $stockNum !== null ? max(1, $stockNum) : (int)($existing['stock'] ?? 25),
        'last_verified_at' => $nowIso,
    ]);

    if (!$existing) {
        $addedCount++;
    } elseif (
        ($existing['price'] ?? null) !== $record['price'] ||
        ($existing['stock'] ?? null) !== $record['stock'] ||
        ($existing['name'] ?? null) !== $record['name']
    ) {
        $updatedCount++;
    }

    $syncedById[$id] = $record;
}

if ($mode === 'full') {
    foreach ($existingProducts as $p) {
        if (!isset($matchedIds[$p['id']])) {
            $removedDiscontinued++;
        }
    }
    $totalRemoved = $removedOutOfStock + $removedDiscontinued;
    $existingCount = count($existingProducts);
    if (!$allowLargeDrop && $existingCount >= 20 && ($totalRemoved / $existingCount) > 0.35) {
        http_response_code(422);
        echo json_encode([
            'success' => false,
            'code' => 'CATALOG_SYNC_SAFETY_GUARD',
            'error' => "Safety guard blocked sync: would remove {$totalRemoved}/{$existingCount} products (>35%). Set allow_large_drop=true to override."
        ]);
        exit;
    }
}

$finalProducts = array_values($syncedById);

if (!$dryRun) {
    $newCentral = [
        'total_unique' => count($finalProducts),
        'synced_at' => $nowIso,
        'products' => $finalProducts,
    ];
    file_put_contents($centralPath, json_encode($newCentral, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), LOCK_EX);

    if (is_dir($productsDir)) {
        $activeIds = [];
        foreach ($finalProducts as $p) {
            $uid = strtoupper((string)$p['id']);
            $activeIds[$uid] = true;
            file_put_contents($productsDir . '/' . $uid . '.json', json_encode($p, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), LOCK_EX);
        }
        foreach (glob($productsDir . '/*.json') ?: [] as $f) {
            $base = strtoupper(basename($f, '.json'));
            if ($base === 'MANIFEST') continue;
            if (!isset($activeIds[$base])) {
                @unlink($f);
            }
        }
        $manifest = array_map(static function ($p) {
            return [
                'id' => $p['id'],
                'name' => $p['name'],
                'sku' => $p['sku'] ?? null,
                'category' => $p['category'] ?? null,
                'price' => $p['price'],
                'main_image' => $p['main_image'] ?? '',
            ];
        }, $finalProducts);
        file_put_contents($productsDir . '/manifest.json', json_encode($manifest, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), LOCK_EX);
    }
}

echo json_encode([
    'success' => true,
    'dry_run' => $dryRun,
    'mode' => $mode,
    'synced_at' => $nowIso,
    'metrics' => [
        'total_active_products' => count($finalProducts),
        'added' => $addedCount,
        'updated' => $updatedCount,
        'removed_out_of_stock' => $removedOutOfStock,
        'removed_discontinued' => $removedDiscontinued,
        'skipped_invalid' => $skippedInvalid,
    ]
]);
