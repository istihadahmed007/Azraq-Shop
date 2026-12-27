<?php
// AZRAQ Shop — Hostinger Native API Handler for /api/payments/status
require_once __DIR__ . '/_paymently_common.php';
azraq_send_payment_cors_headers('GET, OPTIONS');

$config = azraq_load_paymently_config();
$txns = azraq_read_json_store('transactions.json');
$orders = azraq_read_json_store('orders.json');

echo json_encode([
    'success' => true,
    'gateway' => [
        'gateway_name' => 'Paymently',
        'merchant_name' => $config['merchant_name'],
        'domain' => parse_url($config['base_url'], PHP_URL_HOST) ?: 'azraq.paymently.io',
        'base_url' => $config['base_url'],
        'currency' => $config['currency'],
        'has_api_key' => $config['has_api_key'],
        'dynamic_checkout_ready' => $config['has_api_key'],
        'key_source' => $config['key_source'],
        'env_files_found' => $config['env_files_found'],
        'app_folder' => $config['app_folder'],
        'matching_env_names' => $config['matching_env_names'],
        'parent_dir_readable' => $config['parent_dir_readable'],
        'open_basedir_active' => $config['open_basedir_active'],
        'has_database' => false,
        'total_real_transactions' => count($txns),
        'total_real_orders' => count($orders),
        'supported_methods' => ['bKash', 'Nagad', 'Rocket', 'Upay', 'Visa', 'Mastercard', 'Cash on Delivery'],
        'default_payment_url' => $config['default_payment_url'],
    ],
]);
