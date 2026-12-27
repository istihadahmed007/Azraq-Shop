<?php
// AZRAQ Shop — Hostinger Native API Handler for /api/payments/status (Hardened — Zero Internal Recon Exposure)
require_once __DIR__ . '/_paymently_common.php';
azraq_send_payment_cors_headers('GET, OPTIONS');

$config = azraq_load_paymently_config();

echo json_encode([
    'success' => true,
    'gateway' => [
        'gateway_name' => 'Paymently',
        'merchant_name' => $config['merchant_name'],
        'domain' => parse_url($config['base_url'], PHP_URL_HOST) ?: 'azraq.paymently.io',
        'currency' => $config['currency'],
        'has_api_key' => $config['has_api_key'],
        'dynamic_checkout_ready' => $config['has_api_key'],
        'supported_methods' => ['bKash', 'Nagad', 'Rocket', 'Upay', 'Visa', 'Mastercard', 'Cash on Delivery'],
    ],
]);
