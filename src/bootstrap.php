<?php
declare(strict_types=1);

date_default_timezone_set('Asia/Karachi');

// Session cookie hardening
$https = !empty($_SERVER['HTTPS']) || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
session_set_cookie_params([
    'httponly' => true,
    'samesite' => 'Lax',
    'secure'   => $https,
]);
session_start();

require __DIR__ . '/../config/db.php';   // gives $conn

// One CSRF token per session
if (empty($_SESSION['csrf'])) {
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

// Short alias for HTML-encoding output
function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

// Send a JSON response and stop
function json_response(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data);
    exit;
}

// True when the current script lives in /api/
function is_api(): bool
{
    return str_contains(str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? ''), '/api/');
}

// Pages redirect to login; API calls get a 401 JSON error. Returns the user id.
function require_login(): int
{
    if (empty($_SESSION['user_id'])) {
        if (is_api()) {
            json_response(['error' => 'Not logged in'], 401);
        }
        header('Location: login.php');
        exit;
    }
    return (int) $_SESSION['user_id'];
}

// For POST/PUT/DELETE: token comes in the X-CSRF-Token header (fetch) or a form field
function check_csrf(): void
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['csrf'] ?? '');
    if (!is_string($token) || !hash_equals($_SESSION['csrf'], $token)) {
        if (is_api()) {
            json_response(['error' => 'Invalid CSRF token'], 403);
        }
        http_response_code(403);
        exit('Invalid CSRF token.');
    }
}

// Decode a JSON request body into an array (empty array if invalid)
function read_json_body(): array
{
    $data = json_decode(file_get_contents('php://input') ?: '', true);
    return is_array($data) ? $data : [];
}