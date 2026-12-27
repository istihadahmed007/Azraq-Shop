<?php
// AZRAQ Shop — Hostinger Native API Handler for /api/products (Hardened against Path Traversal)
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method Not Allowed']);
    exit;
}

$id = trim((string)($_GET['id'] ?? ''));
$slug = trim((string)($_GET['slug'] ?? ''));

if ($id === '' && $slug === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'code' => 'MISSING_PARAM', 'error' => 'Product ID or slug is required.']);
    exit;
}

if (strlen($id) > 64 || strlen($slug) > 200) {
    http_response_code(400);
    echo json_encode(['success' => false, 'code' => 'INVALID_PARAM', 'error' => 'Invalid parameter length.']);
    exit;
}

// Strict allowlist + realpath boundary check to prevent directory/path traversal
if ($id !== '' && preg_match('/^[A-Z0-9_-]{1,64}$/i', $id)) {
    $cleanId = strtoupper($id);
    $productsDir = realpath(__DIR__ . '/../../data/products');
    if ($productsDir !== false) {
        $candidate = $productsDir . DIRECTORY_SEPARATOR . $cleanId . '.json';
        $resolved = realpath($candidate);
        if (
            $resolved !== false &&
            strpos($resolved, $productsDir . DIRECTORY_SEPARATOR) === 0 &&
            is_file($resolved)
        ) {
            $content = @file_get_contents($resolved);
            $prod = $content ? json_decode($content, true) : null;
            if (is_array($prod) && isset($prod['id'])) {
                echo json_encode(['success' => true, 'product' => $prod]);
                exit;
            }
        }
    }
}

// Fallback to central catalog (never resolves user input to arbitrary file paths)
$catalogFile = __DIR__ . '/../../data/central_products.json';
if (is_file($catalogFile)) {
    $content = @file_get_contents($catalogFile);
    $data = $content ? json_decode($content, true) : null;
    $products = $data['products'] ?? [];
    foreach ($products as $p) {
        if (!is_array($p)) continue;
        if ($id !== '' && strtoupper((string)($p['id'] ?? '')) === strtoupper($id)) {
            echo json_encode(['success' => true, 'product' => $p]);
            exit;
        }
        if ($slug !== '' && (string)($p['slug'] ?? '') === $slug) {
            echo json_encode(['success' => true, 'product' => $p]);
            exit;
        }
    }
}

http_response_code(404);
echo json_encode(['success' => false, 'code' => 'PRODUCT_NOT_FOUND', 'error' => 'Product not found.']);
