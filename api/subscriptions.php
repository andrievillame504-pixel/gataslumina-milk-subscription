<?php
require_once '_db.php';
require_once '_auth.php';
require_once '_rules.php';

$user = require_login();

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET': // staff see all, subscriber sees only their own
        $sql = 'SELECT s.*, u.name AS user_name, p.name AS plan_name
                FROM subscriptions s
                JOIN users u ON u.id = s.user_id
                JOIN plans p ON p.id = s.plan_id';
        if ($user['role'] === 'subscriber') {
            $st = $pdo->prepare("$sql WHERE s.user_id = ?");
            $st->execute([$user['id']]);
        } else {
            $st = $pdo->query($sql);
        }
        respond(200, $st->fetchAll());

    case 'POST': // subscriber starts their own subscription
        require_role('subscriber');
        $b = body();
        $plan = $pdo->prepare('SELECT id FROM plans WHERE id=?');
        $plan->execute([$b['plan_id'] ?? 0]);
        if (!$plan->fetch()) respond(422, ['error' => 'Valid plan_id is required']);
        $start = $b['start_date'] ?? date('Y-m-d', strtotime('tomorrow'));
        $pdo->prepare('INSERT INTO subscriptions (user_id, plan_id, start_date) VALUES (?,?,?)')
            ->execute([$user['id'], $b['plan_id'], $start]);
        respond(201, ['id' => (int)$pdo->lastInsertId()]);

    case 'PUT': // change plan or cancel (own subscription only)
        $sub = get_subscription_or_fail($pdo, (int)($_GET['id'] ?? 0), $user);
        if ($user['role'] !== 'subscriber') respond(403, ['error' => 'Only the subscriber can change their subscription']);
        $b = body();
        $plan_id = $b['plan_id'] ?? $sub['plan_id'];
        $status = $b['status'] ?? $sub['status'];
        if (!in_array($status, ['active', 'cancelled'], true)) respond(422, ['error' => 'status must be active or cancelled']);
        $plan = $pdo->prepare('SELECT id FROM plans WHERE id=?');
        $plan->execute([$plan_id]);
        if (!$plan->fetch()) respond(422, ['error' => 'Valid plan_id is required']);
        $pdo->prepare('UPDATE subscriptions SET plan_id=?, status=? WHERE id=?')
            ->execute([$plan_id, $status, $sub['id']]);
        respond(200, ['message' => 'Subscription updated']);

    default:
        respond(405, ['error' => 'Method not allowed']);
}