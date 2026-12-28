<?php
// AZRAQ Shop — Hardened Hostinger Native API Handler for /api/payments/cancel
require_once __DIR__ . '/_paymently_common.php';
require_once __DIR__ . '/../admin_check.php';
azraq_send_payment_cors_headers('POST, OPTIONS');

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method Not Allowed']);
    exit;
}

$raw = file_get_contents('php://input', false, null, 0, 16384);
$input = json_decode((string)$raw, true) ?: [];
$checkoutId = trim((string)($input['checkoutId'] ?? $input['checkout_id'] ?? ''));
$invoiceId = trim((string)($input['invoiceId'] ?? $input['invoice_id'] ?? ''));
$cancelToken = trim((string)($input['cancelToken'] ?? $input['cancel_token'] ?? $_SERVER['HTTP_X_CANCEL_TOKEN'] ?? ''));
$customerPhone = trim((string)($input['customerPhone'] ?? $input['phone'] ?? $_SERVER['HTTP_X_CUSTOMER_PHONE'] ?? ''));

if ($checkoutId === '' && $invoiceId === '') {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'code' => 'MISSING_CHECKOUT_ID',
        'error' => 'Checkout ID or invoice reference is required.'
    ]);
    exit;
}

$attempt = azraq_find_attempt($checkoutId ?: null, $invoiceId ?: null);

// Check ownership against stored checkout attempt OR valid admin authorization
$isAdmin = false;
$adminKeyHeader = preg_replace('/^Bearer\s+/i', '', trim((string)($_SERVER['HTTP_X_ADMIN_KEY'] ?? $_SERVER['HTTP_AUTHORIZATION'] ?? '')));
$expectedAdmin = getConfiguredAdminKey();
if ($adminKeyHeader !== '' && $expectedAdmin !== '' && hash_equals($expectedAdmin, $adminKeyHeader)) {
    $isAdmin = true;
}

$authorized = $isAdmin;
if (!$authorized && $attempt) {
    $storedCancelToken = (string)($attempt['cancel_token'] ?? '');
    if ($cancelToken !== '' && $storedCancelToken !== '' && hash_equals($storedCancelToken, $cancelToken)) {
        $authorized = true;
    } else {
        $normInputPhone = substr(preg_replace('/\D/', '', $customerPhone), -11);
        $normStoredPhone = substr(preg_replace('/\D/', '', (string)($attempt['customer_phone'] ?? '')), -11);
        if (strlen($normInputPhone) >= 10 && $normStoredPhone !== '' && hash_equals($normStoredPhone, $normInputPhone)) {
            $authorized = true;
        }
    }
}

if (!$authorized) {
    http_response_code(401);
    echo json_encode([
        'success' => false,
        'code' => 'CANCELLATION_UNAUTHORIZED',
        'error' => 'Unauthorized cancellation attempt. Valid cancel token, matching customer phone, or administrator authorization is required.'
    ]);
    exit;
}

if ($attempt && ($attempt['status'] ?? '') !== 'PAID') {
    azraq_upsert_record('checkout_attempts.json', 'id', [
        'id' => $attempt['id'],
        'status' => 'CANCELLED',
        'updated_at' => date('c'),
    ]);
}

echo json_encode([
    'success' => true,
    'status' => 'CANCELLED',
    'checkout_id' => $attempt['id'] ?? ($checkoutId ?: $invoiceId),
    'message' => 'Checkout attempt marked cancelled. No order created.'
]);
