<?php
require_once '_db.php';
require_once '_auth.php';
require_once '_rules.php';

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET': // ?date=2026-11-30  -> the day's delivery list (staff only)
        require_role('staff');
        $date = $_GET['date'] ?? date('Y-m-d');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) respond(422, ['error' => 'date must be YYYY-MM-DD']);
        generate_deliveries($pdo, $date);
        $st = $pdo->prepare('SELECT d.*, u.name AS customer
                             FROM deliveries d
                             JOIN subscriptions s ON s.id = d.subscription_id
                             JOIN users u ON u.id = s.user_id
                             WHERE d.delivery_date = ?
                             ORDER BY u.name');
        $st->execute([$date]);
        respond(200, $st->fetchAll());

    case 'PUT': // ?id=3  body: {"status":"delivered"}  (Rule 2: staff only)
        require_role('staff');
        $id = (int)($_GET['id'] ?? 0);
        $b = body();
        if (!in_array($b['status'] ?? '', ['delivered', 'missed'], true)) {
            respond(422, ['error' => 'status must be delivered or missed']);
        }
        $st = $pdo->prepare('SELECT * FROM deliveries WHERE id=?');
        $st->execute([$id]);
        $d = $st->fetch();
        if (!$d) respond(404, ['error' => 'Delivery not found']);
        if ($d['status'] !== 'pending') respond(409, ['error' => 'Delivery is already ' . $d['status']]);
        $pdo->prepare('UPDATE deliveries SET status=? WHERE id=?')->execute([$b['status'], $id]);
        respond(200, ['message' => 'Delivery marked ' . $b['status']]);

    default:
        respond(405, ['error' => 'Method not allowed']);
}