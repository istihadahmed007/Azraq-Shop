<?php
// AZRAQ Shop — Hostinger Native API Handler for /api/payments/transactions
require_once __DIR__ . '/../admin_check.php';
sendTrustedAdminCors('GET, OPTIONS');
checkAdminAuth();

$dataFile = __DIR__ . '/../../data/transactions.json';
$transactions = [];
if (file_exists($dataFile)) {
    $content = file_get_contents($dataFile);
    $transactions = json_decode($content, true) ?: [];
}

echo json_encode([
    'success' => true,
    'transactions' => $transactions
]);
