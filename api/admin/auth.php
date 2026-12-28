<?php
// AZRAQ Shop — Hardened Hostinger Native API Handler for /api/admin/auth
require_once __DIR__ . '/../admin_check.php';
sendTrustedAdminCors('POST, OPTIONS');

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method Not Allowed']);
    exit;
}

$raw = file_get_contents('php://input', false, null, 0, 8192);
$input = json_decode((string)$raw, true) ?: [];
$key = $_SERVER['HTTP_X_ADMIN_KEY'] ?? $_SERVER['HTTP_AUTHORIZATION'] ?? ($input['adminKey'] ?? '');

// Strictly validates against server-configured ADMIN_API_KEY / ADMIN_SECRET (zero hardcoded backdoors)
checkAdminAuth($key);

echo json_encode([
    'success' => true,
    'message' => 'Administrator session authenticated successfully.'
]);
