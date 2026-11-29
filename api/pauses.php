<?php
require_once '_db.php';
require_once '_auth.php';
require_once '_rules.php';

$user = require_login();

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET': // ?subscription_id=1
        $sub = get_subscription_or_fail($pdo, (int)($_GET['subscription_id'] ?? 0), $user);
        $st = $pdo->prepare('SELECT * FROM pauses WHERE subscription_id=? ORDER BY pause_date');
        $st->execute([$sub['id']]);
        respond(200, $st->fetchAll());

    case 'POST': // body: {"subscription_id":1,"pause_date":"2026-12-05"}
        require_role('subscriber');
        $b = body();
        $sub = get_subscription_or_fail($pdo, (int)($b['subscription_id'] ?? 0), $user); // 403 if not yours
        if ($sub['status'] !== 'active') respond(409, ['error' => 'Subscription is not active']);
        check_pause_date($b['pause_date'] ?? ''); // 422 if less than one day ahead
        try {
            $pdo->prepare('INSERT INTO pauses (subscription_id, pause_date) VALUES (?,?)')
                ->execute([$sub['id'], $b['pause_date']]);
        } catch (PDOException $e) {
            respond(409, ['error' => 'That date is already paused']);
        }
        $newId = (int)$pdo->lastInsertId();
        // If tomorrow's list was already made, remove the pending row so the driver skips this house
        $pdo->prepare("DELETE FROM deliveries WHERE subscription_id=? AND delivery_date=? AND status='pending'")
            ->execute([$sub['id'], $b['pause_date']]);
        respond(201, ['id' => $newId]);

    case 'DELETE': // ?id=5  (unpause; only future dates)
        require_role('subscriber');
        $st = $pdo->prepare('SELECT * FROM pauses WHERE id=?');
        $st->execute([(int)($_GET['id'] ?? 0)]);
        $pause = $st->fetch();
        if (!$pause) respond(404, ['error' => 'Pause not found']);
        get_subscription_or_fail($pdo, $pause['subscription_id'], $user);
        check_pause_date($pause['pause_date']); // too late to change a pause for today or the past
        $pdo->prepare('DELETE FROM pauses WHERE id=?')->execute([$pause['id']]);
        respond(200, ['message' => 'Pause removed']);

    default:
        respond(405, ['error' => 'Method not allowed']);
}