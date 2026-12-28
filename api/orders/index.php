<?php
// AZRAQ Shop — Hostinger Native API Handler for /api/orders
require_once __DIR__ . '/../admin_check.php';
sendTrustedAdminCors('GET, OPTIONS');
checkAdminAuth();

// In static/Hostinger PHP environment, return orders from persistent JSON storage if available
$dataFile = __DIR__ . '/../../data/orders.json';
$orders = [];
if (file_exists($dataFile)) {
    $content = file_get_contents($dataFile);
    $orders = json_decode($content, true) ?: [];
}

echo json_encode([
    'success' => true,
    'orders' => $orders
]);
