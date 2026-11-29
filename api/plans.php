<?php
require_once '_db.php';
require_once '_auth.php';
require_once '_rules.php';

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        require_login();
        respond(200, $pdo->query('SELECT * FROM plans ORDER BY id')->fetchAll());

    case 'POST': // Rule 1: staff only
        require_role('staff');
        $b = body();
        if (empty($b['name']) || ($b['bottles_per_day'] ?? 0) < 1 || ($b['price'] ?? -1) < 0) {
            respond(422, ['error' => 'name, bottles_per_day (>=1) and price (>=0) are required']);
        }
        $pdo->prepare('INSERT INTO plans (name, bottles_per_day, price) VALUES (?,?,?)')
            ->execute([$b['name'], $b['bottles_per_day'], $b['price']]);
        respond(201, ['id' => (int)$pdo->lastInsertId()]);

    case 'PUT':
        require_role('staff');
        $id = (int)($_GET['id'] ?? 0);
        $b = body();
        if (empty($b['name']) || ($b['bottles_per_day'] ?? 0) < 1 || ($b['price'] ?? -1) < 0) {
            respond(422, ['error' => 'name, bottles_per_day (>=1) and price (>=0) are required']);
        }
        $exists = $pdo->prepare('SELECT id FROM plans WHERE id=?');
        $exists->execute([$id]);
        if (!$exists->fetch()) respond(404, ['error' => 'Plan not found']);
        $pdo->prepare('UPDATE plans SET name=?, bottles_per_day=?, price=? WHERE id=?')
            ->execute([$b['name'], $b['bottles_per_day'], $b['price'], $id]);
        respond(200, ['message' => 'Plan updated']);

    case 'DELETE':
        require_role('staff');
        $id = (int)($_GET['id'] ?? 0);
        $used = $pdo->prepare('SELECT COUNT(*) FROM subscriptions WHERE plan_id=?');
        $used->execute([$id]);
        if ($used->fetchColumn() > 0) respond(409, ['error' => 'Plan is used by subscriptions and cannot be deleted']);
        $st = $pdo->prepare('DELETE FROM plans WHERE id=?');
        $st->execute([$id]);
        if (!$st->rowCount()) respond(404, ['error' => 'Plan not found']);
        respond(200, ['message' => 'Plan deleted']);

    default:
        respond(405, ['error' => 'Method not allowed']);
}
