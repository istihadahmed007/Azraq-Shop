<?php
// AZRAQ Shop — Hostinger Native API Handler for /api/payments/verify
require_once __DIR__ . '/_paymently_common.php';
azraq_send_payment_cors_headers('GET, POST, OPTIONS');

$input = json_decode(file_get_contents('php://input'), true) ?: [];
$invoiceId = trim((string)($input['invoiceId'] ?? $input['invoice_id'] ?? ''));
$checkoutId = trim((string)($input['checkoutId'] ?? $input['checkout_id'] ?? ''));
$manualTrxId = trim((string)($input['manualTrxId'] ?? ''));
$checkoutSnapshot = is_array($input['checkoutSnapshot'] ?? null) ? $input['checkoutSnapshot'] : null;

$config = azraq_load_paymently_config();
$attempt = azraq_find_attempt($checkoutId ?: null, $invoiceId ?: null);

// 1. Idempotency: if already verified and paid, return the existing order immediately
if ($attempt && ($attempt['status'] ?? '') === 'PAID' && !empty($attempt['order_id'])) {
    $existingOrder = azraq_find_order_by_id($attempt['order_id']);
    if ($existingOrder) {
        echo json_encode([
            'success' => true,
            'verified' => true,
            'status' => 'PAID',
            'idempotent' => true,
            'order' => $existingOrder,
        ]);
        exit;
    }
}

// 2. Manual TrxID submission (recorded strictly as PENDING_VERIFICATION, never auto-marked PAID)
if ($manualTrxId !== '' && strlen($manualTrxId) >= 4) {
    $cleanTrx = strtoupper($manualTrxId);
    $orderId = 'AZQ-ORD-' . strtoupper(base_convert((string)time(), 10, 36)) . '-' . random_int(100, 999);
    $trackingToken = 'trk_' . bin2hex(random_bytes(16));

    $customer = $checkoutSnapshot['customer'] ?? [];
    $pricing = $checkoutSnapshot && !empty($checkoutSnapshot['items'])
        ? azraq_calculate_order_pricing(
            $checkoutSnapshot['items'],
            $checkoutSnapshot['deliveryArea'] ?? 'inside',
            $checkoutSnapshot['promoCode'] ?? null
        )
        : null;

    $totalAmount = $attempt['total_payable'] ?? ($pricing['total_payable'] ?? 0);
    $subtotal = $attempt['subtotal'] ?? ($pricing['subtotal'] ?? $totalAmount);
    $deliveryFee = $attempt['delivery_fee'] ?? ($pricing['delivery_fee'] ?? 0);
    $discount = $attempt['discount'] ?? ($pricing['discount'] ?? 0);
    $preferredChannel = $checkoutSnapshot['preferredChannel'] ?? ($attempt['preferred_channel'] ?? 'Paymently Portal');

    $order = [
        'id' => $orderId,
        'tracking_token' => $trackingToken,
        'customer_name' => trim((string)($attempt['customer_name'] ?? $customer['name'] ?? 'Valued Customer')),
        'customer_phone' => trim((string)($attempt['customer_phone'] ?? $customer['phone'] ?? '')),
        'customer_email' => trim((string)($attempt['customer_email'] ?? $customer['email'] ?? '')),
        'shipping_address' => trim((string)($attempt['shipping_address'] ?? $customer['address'] ?? '')),
        'city' => trim((string)($attempt['city'] ?? $customer['city'] ?? 'Dhaka')),
        'delivery_area' => $attempt['delivery_area'] ?? ($checkoutSnapshot['deliveryArea'] ?? 'inside'),
        'items' => $attempt['items_snapshot'] ?? ($pricing['items'] ?? []),
        'subtotal' => $subtotal,
        'delivery_fee' => $deliveryFee,
        'discount' => $discount,
        'total' => $totalAmount,
        'total_amount' => $totalAmount,
        'currency' => 'BDT',
        'payment_method' => 'PAYMENTLY_MANUAL_TRX',
        'preferred_channel' => $preferredChannel,
        'payment_status' => 'PENDING_VERIFICATION',
        'transaction_id' => $cleanTrx,
        'gateway_transaction_id' => $cleanTrx,
        'fulfillment_status' => 'Processing',
        'created_at' => date('c'),
    ];

    $transaction = [
        'id' => 'TXN-' . strtoupper(base_convert((string)time(), 10, 36)),
        'order_id' => $orderId,
        'transaction_id' => $cleanTrx,
        'amount' => $totalAmount,
        'currency' => 'BDT',
        'payment_method' => $preferredChannel,
        'status' => 'PENDING_VERIFICATION',
        'created_at' => date('c'),
    ];

    azraq_upsert_record('orders.json', 'id', $order);
    azraq_upsert_record('transactions.json', 'transaction_id', $transaction);
    if ($attempt) {
        azraq_upsert_record('checkout_attempts.json', 'id', [
            'id' => $attempt['id'],
            'status' => 'PENDING_VERIFICATION',
            'order_id' => $orderId,
        ]);
    }

    echo json_encode([
        'success' => true,
        'verified' => false,
        'status' => 'PENDING_VERIFICATION',
        'order' => $order,
        'transaction' => $transaction,
        'message' => 'Your Transaction ID has been recorded. Our merchant desk will verify it against the Paymently statement and dispatch your order.',
    ]);
    exit;
}

// 3. Authoritative Server-to-Server Verification with Paymently /api/verify-payment
$lookupInvoiceId = $invoiceId !== '' ? $invoiceId : ($attempt['gateway_invoice_id'] ?? '');
if ($config['has_api_key'] && $lookupInvoiceId !== '') {
    $verifyRes = azraq_call_paymently_verify($config, $lookupInvoiceId);

    if (is_array($verifyRes)) {
        $providerStatus = strtoupper((string)($verifyRes['status'] ?? ''));
        $providerAmount = (int)round((float)($verifyRes['amount'] ?? 0));
        $trxId = trim((string)($verifyRes['transaction_id'] ?? $verifyRes['trx_id'] ?? ''));

        if ($providerStatus === 'COMPLETED' || $providerStatus === 'PAID') {
            $expectedAmount = $attempt ? (int)round((float)($attempt['total_payable'] ?? 0)) : $providerAmount;
            if ($expectedAmount > 0 && $providerAmount !== $expectedAmount) {
                if ($attempt) {
                    azraq_upsert_record('checkout_attempts.json', 'id', [
                        'id' => $attempt['id'],
                        'status' => 'AMOUNT_MISMATCH',
                    ]);
                }
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'verified' => false,
                    'status' => 'AMOUNT_MISMATCH',
                    'error' => "Payment amount mismatch: Received ৳{$providerAmount}, expected ৳{$expectedAmount}.",
                ]);
                exit;
            }

            if (strlen($trxId) < 4) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'verified' => false,
                    'status' => 'INVALID_TRANSACTION',
                    'error' => 'Payment record missing valid provider transaction reference.',
                ]);
                exit;
            }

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
                'gateway_invoice_id' => $lookupInvoiceId,
                'fulfillment_status' => 'Confirmed',
                'created_at' => date('c'),
            ];

            $transaction = [
                'id' => 'TXN-' . strtoupper(base_convert((string)time(), 10, 36)),
                'order_id' => $orderId,
                'gateway_invoice_id' => $lookupInvoiceId,
                'transaction_id' => $trxId,
                'amount' => $providerAmount,
                'currency' => 'BDT',
                'payment_method' => $paidMethod,
                'sender_number' => $verifyRes['sender_number'] ?? '',
                'status' => 'PAID',
                'created_at' => date('c'),
            ];

            azraq_upsert_record('orders.json', 'id', $order);
            azraq_upsert_record('transactions.json', 'transaction_id', $transaction);
            if ($attempt) {
                azraq_upsert_record('checkout_attempts.json', 'id', [
                    'id' => $attempt['id'],
                    'status' => 'PAID',
                    'order_id' => $orderId,
                    'gateway_invoice_id' => $lookupInvoiceId,
                ]);
            }

            echo json_encode([
                'success' => true,
                'verified' => true,
                'status' => 'PAID',
                'order' => $order,
                'transaction' => $transaction,
            ]);
            exit;
        }

        if ($providerStatus === 'FAILED' || $providerStatus === 'CANCELLED') {
            if ($attempt) {
                azraq_upsert_record('checkout_attempts.json', 'id', [
                    'id' => $attempt['id'],
                    'status' => $providerStatus,
                ]);
            }
            echo json_encode([
                'success' => false,
                'verified' => false,
                'status' => $providerStatus,
                'message' => 'Payment was ' . strtolower($providerStatus) . ' by the customer or provider.',
            ]);
            exit;
        }
    }
}

echo json_encode([
    'success' => true,
    'verified' => false,
    'status' => 'PENDING',
    'gateway_invoice_id' => $lookupInvoiceId ?: ($checkoutId ?: null),
    'total_payable' => $attempt['total_payable'] ?? null,
    'message' => 'Payment has not yet cleared on Paymently. If you completed payment in your mobile wallet, please wait a moment and click Check Again, or submit your TrxID below.',
]);
