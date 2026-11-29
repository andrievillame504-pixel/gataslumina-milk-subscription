<?php
require_once '_db.php';
require_once '_auth.php';
require_once '_rules.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') respond(405, ['error' => 'Method not allowed']);
$user = require_login();

// ?subscription_id=1&month=2026-11
$sub = get_subscription_or_fail($pdo, (int)($_GET['subscription_id'] ?? 0), $user);
$month = $_GET['month'] ?? date('Y-m');
if (!preg_match('/^\d{4}-\d{2}$/', $month)) respond(422, ['error' => 'month must be YYYY-MM']);
respond(200, monthly_bill($pdo, $sub['id'], $month));