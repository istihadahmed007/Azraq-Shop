<?php
// AZRAQ Shop — Hostinger Native API Handler for /api/payments/create
require_once __DIR__ . '/_paymently_common.php';
azraq_send_payment_cors_headers('GET, POST, OPTIONS');

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method Not Allowed']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid JSON payload']);
    exit;
}

$customer = $input['customer'] ?? null;
$items = $input['items'] ?? [];
$deliveryArea = ($input['deliveryArea'] ?? 'inside') === 'outside' ? 'outside' : 'inside';
$promoCode = $input['promoCode'] ?? null;
$paymentMethod = strtoupper(trim((string)($input['paymentMethod'] ?? 'PAYMENTLY')));
$preferredChannel = trim((string)($input['preferredChannel'] ?? 'bKash'));
$notes = trim((string)($input['notes'] ?? ''));

$cleanPhone = preg_replace('/[^0-9]/', '', (string)($customer['phone'] ?? ''));
if (!$customer || empty(trim((string)($customer['name'] ?? ''))) || strlen($cleanPhone) < 11) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Customer name and 11-digit phone number are required.']);
    exit;
}

$pricing = azraq_calculate_order_pricing($items, $deliveryArea, $promoCode);
$subtotal = $pricing['subtotal'];
$deliveryFee = $pricing['delivery_fee'];
$discount = $pricing['discount'];
$totalPayable = $pricing['total_payable'];

if (empty($pricing['items']) || $subtotal <= 0) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Shopping cart is empty or contains invalid items.']);
    exit;
}

$config = azraq_load_paymently_config();
$checkoutId = 'AZQ-CHK-' . strtoupper(base_convert((string)time(), 10, 36)) . '-' . random_int(100, 999);
$cancelToken = 'cct_' . bin2hex(random_bytes(16));

// 1. Handle Cash on Delivery (COD)
if ($paymentMethod === 'COD') {
    $orderId = 'AZQ-ORD-' . strtoupper(base_convert((string)time(), 10, 36)) . '-' . random_int(100, 999);
    $trackingToken = 'trk_' . bin2hex(random_bytes(16));
    $order = [
        'id' => $orderId,
        'tracking_token' => $trackingToken,
        'customer_name' => trim((string)$customer['name']),
        'customer_phone' => trim((string)$customer['phone']),
        'customer_email' => trim((string)($customer['email'] ?? '')),
        'shipping_address' => trim((string)($customer['address'] ?? '')),
        'city' => trim((string)($customer['city'] ?? 'Dhaka')),
        'thana' => trim((string)($customer['thana'] ?? '')),
        'delivery_area' => $deliveryArea,
        'notes' => $notes,
        'items' => $pricing['items'],
        'subtotal' => $subtotal,
        'delivery_fee' => $deliveryFee,
        'discount' => $discount,
        'total' => $totalPayable,
        'total_amount' => $totalPayable,
        'currency' => 'BDT',
        'payment_method' => 'COD',
        'payment_status' => 'PENDING_COD',
        'fulfillment_status' => 'Processing',
        'created_at' => date('c'),
    ];

    azraq_upsert_record('orders.json', 'id', $order);

    echo json_encode([
        'success' => true,
        'mode' => 'COD',
        'order' => $order,
        'items' => $pricing['items'],
    ]);
    exit;
}

// Save checkout attempt before gateway handoff
$attempt = [
    'id' => $checkoutId,
    'cancel_token' => $cancelToken,
    'customer_name' => trim((string)$customer['name']),
    'customer_phone' => trim((string)$customer['phone']),
    'customer_email' => trim((string)($customer['email'] ?? '')),
    'shipping_address' => trim((string)($customer['address'] ?? '')),
    'city' => trim((string)($customer['city'] ?? 'Dhaka')),
    'thana' => trim((string)($customer['thana'] ?? '')),
    'delivery_area' => $deliveryArea,
    'notes' => $notes,
    'preferred_channel' => $preferredChannel,
    'items_snapshot' => $pricing['items'],
    'subtotal' => $subtotal,
    'delivery_fee' => $deliveryFee,
    'discount' => $discount,
    'promo_code' => $pricing['promo_code'],
    'total_payable' => $totalPayable,
    'currency' => 'BDT',
    'payment_method' => 'PAYMENTLY',
    'status' => 'INITIATED',
    'created_at' => date('c'),
];
azraq_upsert_record('checkout_attempts.json', 'id', $attempt);

// 2. Dynamic Paymently / UddoktaPay Checkout Session (Pre-filled Name, Email & Locked BDT Amount)
$returnBase = azraq_resolve_return_base_url($input['returnBaseUrl'] ?? '', $config['app_base_url']);
$gatewayError = null;

if ($config['has_api_key']) {
    $apiUrl = $config['base_url'] . '/api/checkout-v2';
    $customerEmail = !empty(trim((string)($customer['email'] ?? '')))
        ? trim((string)$customer['email'])
        : ($cleanPhone . '@azraqshop.com');

    $payload = [
        'full_name' => trim((string)$customer['name']),
        'email' => $customerEmail,
        'phone' => trim((string)$customer['phone']),
        'amount' => (string)$totalPayable,
        'metadata' => [
            'checkout_id' => $checkoutId,
            'customer_phone' => trim((string)$customer['phone']),
            'preferred_channel' => $preferredChannel,
            'delivery_area' => $deliveryArea,
            'merchant_brand' => $config['merchant_name'],
        ],
        'redirect_url' => "{$returnBase}/?payment_status=verifying&checkout_id={$checkoutId}",
        'return_type' => 'GET',
        'cancel_url' => "{$returnBase}/?payment_status=cancelled&checkout_id={$checkoutId}",
        'webhook_url' => $config['app_base_url'] . '/api/payments/webhook',
    ];

    $ch = curl_init($apiUrl);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'Accept: application/json',
        'RT-UDDOKTAPAY-API-KEY: ' . $config['api_key'],
        'PAYMENTLY-API-KEY: ' . $config['api_key'],
    ]);
    curl_setopt($ch, CURLOPT_TIMEOUT, 12);

    $res = curl_exec($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    if ($res) {
        $jsonRes = json_decode($res, true);
        $paymentUrl = $jsonRes['payment_url'] ?? ($jsonRes['data']['payment_url'] ?? '');

        if (!empty($paymentUrl) && azraq_is_trusted_payment_url($paymentUrl, $config['base_url'])) {
            $invoiceId = $jsonRes['invoice_id'] ?? ($jsonRes['data']['invoice_id'] ?? '');
            if (empty($invoiceId) && preg_match('#/checkout/([^/?\#]+)#', $paymentUrl, $m)) {
                $invoiceId = $m[1];
            }
            if (empty($invoiceId)) {
                $invoiceId = $checkoutId;
            }

            azraq_upsert_record('checkout_attempts.json', 'id', [
                'id' => $checkoutId,
                'gateway_invoice_id' => $invoiceId,
                'gateway_payment_url' => $paymentUrl,
                'status' => 'AWAITING_PAYMENT',
            ]);

            echo json_encode([
                'success' => true,
                'checkout_id' => $checkoutId,
                'invoice_id' => $invoiceId,
                'cancel_token' => $cancelToken,
                'amount' => $totalPayable,
                'currency' => 'BDT',
                'payment_url' => $paymentUrl,
                'preferred_channel' => $preferredChannel,
                'merchant_name' => $config['merchant_name'],
                'is_fallback_link' => false,
                'pre_filled' => true,
            ]);
            exit;
        }
        $gatewayError = "HTTP {$httpCode}: " . ($jsonRes['message'] ?? 'Gateway rejected dynamic session');
    } else {
        $gatewayError = $curlErr ?: "HTTP {$httpCode}: Gateway connection failed";
    }
}

// 3. Official Paymently Merchant Portal Link Fallback (only when PAYMENTLY_API_KEY is missing or gateway unreachable)
azraq_upsert_record('checkout_attempts.json', 'id', [
    'id' => $checkoutId,
    'gateway_invoice_id' => $checkoutId,
    'gateway_payment_url' => $config['default_payment_url'],
    'payment_method' => 'MANUAL_PORTAL',
    'status' => 'AWAITING_PAYMENT',
]);

echo json_encode([
    'success' => true,
    'checkout_id' => $checkoutId,
    'invoice_id' => $checkoutId,
    'cancel_token' => $cancelToken,
    'amount' => $totalPayable,
    'currency' => 'BDT',
    'payment_url' => $config['default_payment_url'],
    'preferred_channel' => $preferredChannel,
    'merchant_name' => $config['merchant_name'],
    'is_fallback_link' => true,
    'fallback_reason' => $config['has_api_key'] ? 'GATEWAY_SESSION_UNAVAILABLE' : 'GATEWAY_API_KEY_NOT_CONFIGURED',
    'gateway_detail' => $gatewayError,
    'requires_manual_trx' => true,
]);
