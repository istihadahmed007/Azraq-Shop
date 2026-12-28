<?php
// AZRAQ Shop — Hostinger Native API Handler for /api/auth/register
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/common.php';

setAuthCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed.']);
    exit;
}

$rawInput = file_get_contents('php://input', false, null, 0, 16384);
$input = json_decode((string)$rawInput, true) ?: [];
$name = trim((string)($input['name'] ?? ''));
$identifier = trim((string)($input['identifier'] ?? ''));
$password = trim((string)($input['password'] ?? ''));

if ($name === '' || $identifier === '' || $password === '') {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'code' => 'INVALID_INPUT',
        'error' => 'Full name, email/phone, and password are required.'
    ]);
    exit;
}

if (strlen($name) > 100 || strlen($identifier) > 160 || strlen($password) > 128) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'code' => 'INPUT_TOO_LONG',
        'error' => 'Input exceeds maximum allowed length.'
    ]);
    exit;
}

if (strlen($password) < 8) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'code' => 'WEAK_PASSWORD',
        'error' => 'Password must be at least 8 characters long.'
    ]);
    exit;
}

$isValidEmail = filter_var($identifier, FILTER_VALIDATE_EMAIL) !== false;
$isValidPhone = preg_match('/^\+?[0-9]{10,15}$/', preg_replace('/[\s\-]/', '', $identifier)) === 1;
if (!$isValidEmail && !$isValidPhone) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'code' => 'INVALID_IDENTIFIER',
        'error' => 'Please enter a valid email address or mobile phone number.'
    ]);
    exit;
}

$existing = findCustomerByEmailOrPhone($identifier);
if ($existing) {
    http_response_code(409);
    echo json_encode([
        'success' => false,
        'code' => 'CUSTOMER_EXISTS',
        'error' => 'An account with this email or phone number already exists.'
    ]);
    exit;
}

$isEmail = strpos($identifier, '@') !== false;
$customerId = 'usr_' . bin2hex(random_bytes(10));
$passwordHash = password_hash($password, PASSWORD_DEFAULT);

$customer = [
    'id' => $customerId,
    'name' => $name,
    'email' => $isEmail ? strtolower($identifier) : null,
    'phone' => !$isEmail ? $identifier : null,
    'password_hash' => $passwordHash,
    'avatar' => null,
    'role' => 'customer',
    'is_verified' => false,
    'created_at' => date('c'),
    'last_login_at' => date('c')
];

saveCustomer($customer);

$sessionToken = createCustomerSession($customer['id']);
$sanitized = sanitizeCustomerUser($customer);

echo json_encode([
    'success' => true,
    'user' => $sanitized,
    'customer' => $sanitized,
    'token' => $sessionToken
]);
