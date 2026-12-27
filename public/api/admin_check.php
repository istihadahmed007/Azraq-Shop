<?php
// AZRAQ Shop — Shared Hardened PHP Admin Authentication Checker
require_once __DIR__ . '/payments/_paymently_common.php';

function sendTrustedAdminCors($methods = 'GET, POST, OPTIONS') {
    header('Content-Type: application/json; charset=utf-8');
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowed = [
        'https://azraq.azraqtrips.com',
        'https://www.azraq.azraqtrips.com',
        'https://istihadahmed007.github.io',
        'http://localhost:3000',
        'http://localhost:5173',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:5173',
    ];
    if (in_array($origin, $allowed, true)) {
        header("Access-Control-Allow-Origin: {$origin}");
        header('Access-Control-Allow-Credentials: true');
        header('Vary: Origin');
    }
    header('Access-Control-Allow-Methods: ' . $methods);
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Admin-Key');

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(200);
        exit;
    }
}

function getConfiguredAdminKey() {
    $src = 'none';
    $key = azraq_get_env_value(['ADMIN_API_KEY', 'ADMIN_SECRET'], '', $src);
    return strlen($key) >= 8 ? $key : '';
}

function checkAdminAuth($providedOverride = null) {
    $key = $providedOverride !== null
        ? trim((string)$providedOverride)
        : trim((string)($_SERVER['HTTP_X_ADMIN_KEY'] ?? $_SERVER['HTTP_AUTHORIZATION'] ?? ''));
    $key = preg_replace('/^Bearer\s+/i', '', $key);

    // Invariant: Unauthenticated requests MUST be rejected with 401 first
    if ($key === '') {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'code' => 'UNAUTHORIZED_ADMIN',
            'error' => 'Administrative authentication credentials are required.'
        ]);
        exit;
    }

    // Fail closed if ADMIN_API_KEY is not configured in server environment
    $expectedKey = getConfiguredAdminKey();
    if ($expectedKey === '') {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'code' => 'AUTH_NOT_CONFIGURED',
            'error' => 'Administrative authentication is not configured on the server.'
        ]);
        exit;
    }

    if (!hash_equals($expectedKey, $key)) {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'code' => 'UNAUTHORIZED_ADMIN',
            'error' => 'Invalid administrative credentials.'
        ]);
        exit;
    }

    return true;
}
