<?php
// AZRAQ Shop — Hostinger Native API Handler for /api/orders/track (Hardened against IDOR & Timing Attacks)
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET' && ($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method Not Allowed']);
    exit;
}

$input = [];
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $raw = file_get_contents('php://input', false, null, 0, 16384);
    $input = json_decode((string)$raw, true) ?: [];
} else {
    $input = $_GET;
}

$orderId = trim((string)($input['orderId'] ?? $input['order_id'] ?? $input['id'] ?? ''));
$phone = trim((string)($input['phone'] ?? $input['customerPhone'] ?? $input['customer_phone'] ?? ''));
$token = trim((string)($input['token'] ?? $input['trackingToken'] ?? $input['tracking_token'] ?? ''));

// Invariant: Order ID or Token is required
if ($orderId === '' && $token === '') {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'code' => 'MISSING_ORDER_ID',
        'error' => 'Order ID or tracking security token is required.'
    ]);
    exit;
}

// Invariant: Order ID alone is NEVER sufficient authorization
if ($orderId !== '' && $phone === '' && $token === '') {
    http_response_code(401);
    echo json_encode([
        'success' => false,
        'code' => 'AUTH_REQUIRED',
        'error' => 'Customer phone number or secure tracking token is required to view order status.'
    ]);
    exit;
}

function azraq_normalize_phone($p) {
    $digits = preg_replace('/\D/', '', (string)$p);
    return strlen($digits) >= 10 ? substr($digits, -11) : '';
}

$targetPhone = azraq_normalize_phone($phone);

$dataFile = __DIR__ . '/../../data/orders.json';
$orders = [];
if (is_file($dataFile) && is_readable($dataFile)) {
    $content = @file_get_contents($dataFile);
    $orders = $content ? (json_decode($content, true) ?: []) : [];
}

$matchedOrder = null;
if ($orderId !== '') {
    foreach ($orders as $ord) {
        if (!is_array($ord)) continue;
        if (($ord['id'] ?? '') === $orderId || ($ord['order_id'] ?? '') === $orderId) {
            $matchedOrder = $ord;
            break;
        }
    }
} elseif ($token !== '') {
    foreach ($orders as $ord) {
        if (!is_array($ord)) continue;
        $storedTok = (string)($ord['tracking_token'] ?? '');
        if ($storedTok !== '' && hash_equals($storedTok, $token)) {
            $matchedOrder = $ord;
            break;
        }
    }
}

if (!$matchedOrder) {
    http_response_code(404);
    echo json_encode([
        'success' => false,
        'code' => 'ORDER_NOT_FOUND',
        'error' => 'Unable to locate order with provided details.'
    ]);
    exit;
}

// STRICT AUTHORIZATION CHECK (Fixes IDOR bypass when fake token + valid orderId were sent together)
$authorized = false;
$storedToken = (string)($matchedOrder['tracking_token'] ?? '');
$orderPhone = azraq_normalize_phone($matchedOrder['customer']['phone'] ?? $matchedOrder['customer_phone'] ?? '');

if ($token !== '') {
    if ($storedToken !== '' && hash_equals($storedToken, $token)) {
        $authorized = true;
    }
} elseif ($targetPhone !== '') {
    if ($orderPhone !== '' && hash_equals($orderPhone, $targetPhone)) {
        $authorized = true;
    }
}

if (!$authorized) {
    http_response_code(403);
    echo json_encode([
        'success' => false,
        'code' => 'FORBIDDEN',
        'error' => 'Unauthorized: provided phone number or tracking token does not match order record.'
    ]);
    exit;
}

function azraq_mask_str($s) {
    $s = (string)$s;
    if (strlen($s) <= 4) return '***';
    return substr($s, 0, 2) . str_repeat('*', max(1, strlen($s) - 4)) . substr($s, -2);
}

$custName = $matchedOrder['customer']['name'] ?? $matchedOrder['customer_name'] ?? 'Customer';
$custPhone = $matchedOrder['customer']['phone'] ?? $matchedOrder['customer_phone'] ?? '01XXXXXXXXX';
$custAddr = $matchedOrder['customer']['address'] ?? $matchedOrder['shipping_address'] ?? 'Dhaka, Bangladesh';

echo json_encode([
    'success' => true,
    'order' => [
        'id' => $matchedOrder['id'],
        'fulfillment_status' => $matchedOrder['fulfillment_status'] ?? $matchedOrder['status'] ?? 'Processing',
        'payment_status' => $matchedOrder['payment_status'] ?? 'PENDING_COD',
        'payment_method' => $matchedOrder['payment_method'] ?? 'COD',
        'currency' => 'BDT',
        'total' => (float)($matchedOrder['total'] ?? $matchedOrder['total_amount'] ?? 0),
        'subtotal' => (float)($matchedOrder['subtotal'] ?? 0),
        'delivery_fee' => (float)($matchedOrder['delivery_fee'] ?? 0),
        'discount' => (float)($matchedOrder['discount'] ?? 0),
        'delivery_area' => $matchedOrder['customer']['area'] ?? $matchedOrder['delivery_area'] ?? 'inside',
        'city' => $matchedOrder['customer']['district'] ?? $matchedOrder['city'] ?? 'Dhaka',
        'customer_name_masked' => azraq_mask_str($custName),
        'customer_phone_masked' => azraq_mask_str($custPhone),
        'shipping_address_masked' => azraq_mask_str($custAddr),
        'courier_name' => $matchedOrder['courier_name'] ?? null,
        'courier_tracking_id' => $matchedOrder['courier_tracking_id'] ?? null,
        'created_at' => $matchedOrder['created_at'] ?? date('c'),
        'items' => $matchedOrder['items'] ?? []
    ]
]);
