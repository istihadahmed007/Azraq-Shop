<?php
// AZRAQ Shop — Hostinger Native API Handler for /api/payments/webhook (Paymently IPN)
require_once __DIR__ . '/_paymently_common.php';
azraq_send_payment_cors_headers('POST, OPTIONS');

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method Not Allowed']);
    exit;
}

$config = azraq_load_paymently_config();
$payload = json_decode(file_get_contents('php://input'), true) ?: [];
$invoiceId = trim((string)($payload['invoice_id'] ?? $payload['invoice'] ?? ''));

if ($invoiceId === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invoice ID missing from webhook payload.']);
    exit;
}

// Verify gateway header when API key is configured
if ($config['has_api_key']) {
    $incomingKey = trim((string)(
        $_SERVER['HTTP_RT_UDDOKTAPAY_API_KEY']
        ?? $_SERVER['HTTP_PAYMENTLY_API_KEY']
        ?? $_SERVER['HTTP_X_API_KEY']
        ?? ''
    ));
    if ($incomingKey === '' || !hash_equals($config['api_key'], $incomingKey)) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Unauthorized webhook request.']);
        exit;
    }
}

$attempt = azraq_find_attempt($payload['metadata']['checkout_id'] ?? null, $invoiceId);
if ($attempt && ($attempt['status'] ?? '') === 'PAID') {
    echo json_encode(['success' => true, 'idempotent' => true, 'message' => 'Already fulfilled.']);
    exit;
}

// Independently verify with Paymently /api/verify-payment before marking PAID
$verifyRes = azraq_call_paymently_verify($config, $invoiceId);
$providerStatus = strtoupper((string)($verifyRes['status'] ?? ''));

if (is_array($verifyRes) && ($providerStatus === 'COMPLETED' || $providerStatus === 'PAID')) {
    $providerAmount = (int)round((float)($verifyRes['amount'] ?? 0));
    $trxId = trim((string)($verifyRes['transaction_id'] ?? $verifyRes['trx_id'] ?? ''));
    $expectedAmount = $attempt ? (int)round((float)($attempt['total_payable'] ?? 0)) : $providerAmount;

    if ($expectedAmount > 0 && $providerAmount !== $expectedAmount) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Amount mismatch on webhook verification.']);
        exit;
    }

    if (strlen($trxId) >= 4) {
        $meta = is_array($verifyRes['metadata'] ?? null) ? $verifyRes['metadata'] : [];
        $orderId = 'AZQ-ORD-' . strtoupper(base_convert((string)time(), 10, 36)) . '-' . random_int(100, 999);
        $trackingToken = 'trk_' . bin2hex(random_bytes(16));
        $paidMethod = trim((string)($verifyRes['payment_method'] ?? $meta['preferred_channel'] ?? 'Paymently'));

        $order = [
            'id' => $orderId,
            'tracking_token' => $trackingToken,
            'customer_name' => trim((string)($attempt['customer_name'] ?? $verifyRes['full_name'] ?? 'Valued Customer')),
            'customer_phone' => trim((string)($attempt['customer_phone'] ?? $meta['customer_phone'] ?? $verifyRes['sender_number'] ?? '')),
            'customer_email' => trim((string)($attempt['customer_email'] ?? $verifyRes['email'] ?? '')),
            'shipping_address' => trim((string)($attempt['shipping_address'] ?? '')),
            'city' => trim((string)($attempt['city'] ?? 'Dhaka')),
            'delivery_area' => $attempt['delivery_area'] ?? ($meta['delivery_area'] ?? 'inside'),
            'items' => $attempt['items_snapshot'] ?? [],
            'subtotal' => $attempt['subtotal'] ?? $providerAmount,
            'delivery_fee' => $attempt['delivery_fee'] ?? 0,
            'discount' => $attempt['discount'] ?? 0,
            'total' => $providerAmount,
            'total_amount' => $providerAmount,
            'currency' => 'BDT',
            'payment_method' => $paidMethod,
            'payment_status' => 'PAID',
            'transaction_id' => $trxId,
            'gateway_transaction_id' => $trxId,
            'gateway_invoice_id' => $invoiceId,
            'fulfillment_status' => 'Confirmed',
            'created_at' => date('c'),
        ];

        azraq_upsert_record('orders.json', 'id', $order);
        azraq_upsert_record('transactions.json', 'transaction_id', [
            'id' => 'TXN-' . strtoupper(base_convert((string)time(), 10, 36)),
            'order_id' => $orderId,
            'gateway_invoice_id' => $invoiceId,
            'transaction_id' => $trxId,
            'amount' => $providerAmount,
            'currency' => 'BDT',
            'payment_method' => $paidMethod,
            'status' => 'PAID',
            'created_at' => date('c'),
        ]);
        if ($attempt) {
            azraq_upsert_record('checkout_attempts.json', 'id', [
                'id' => $attempt['id'],
                'status' => 'PAID',
                'order_id' => $orderId,
                'gateway_invoice_id' => $invoiceId,
            ]);
        }

        echo json_encode(['success' => true, 'verified' => true, 'order_id' => $orderId]);
        exit;
    }
}

echo json_encode(['success' => true, 'verified' => false, 'status' => $providerStatus ?: 'PENDING']);
