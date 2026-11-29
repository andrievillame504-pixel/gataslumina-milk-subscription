<?php
// Helper: business rules. Never called directly.

// Rule: pause date must be at least one day ahead
function check_pause_date($date) {
    $d = DateTime::createFromFormat('Y-m-d', (string)$date);
    if (!$d || $d->format('Y-m-d') !== $date) {
        respond(422, ['error' => 'pause_date must be YYYY-MM-DD']);
    }
    $tomorrow = (new DateTime('tomorrow'))->format('Y-m-d');
    if ($date < $tomorrow) {
        respond(422, ['error' => 'A pause date must be at least one day ahead']);
    }
}

// Rule 3: subscriber can only touch their OWN subscription (staff can see all)
function get_subscription_or_fail($pdo, $id, $user) {
    $st = $pdo->prepare('SELECT * FROM subscriptions WHERE id = ?');
    $st->execute([$id]);
    $sub = $st->fetch();
    if (!$sub) respond(404, ['error' => 'Subscription not found']);
    if ($user['role'] === 'subscriber' && (int)$sub['user_id'] !== (int)$user['id']) {
        respond(403, ['error' => 'This is not your subscription']);
    }
    return $sub;
}

// KEY FEATURE: build the day's list from ACTIVE subscriptions, leaving out paused dates
function generate_deliveries($pdo, $date) {
    $sql = "INSERT IGNORE INTO deliveries (subscription_id, delivery_date, bottles)
            SELECT s.id, :d, p.bottles_per_day
            FROM subscriptions s
            JOIN plans p ON p.id = s.plan_id
            WHERE s.status = 'active'
              AND s.start_date <= :d2
              AND NOT EXISTS (SELECT 1 FROM pauses pa
                              WHERE pa.subscription_id = s.id AND pa.pause_date = :d3)";
    $pdo->prepare($sql)->execute([':d' => $date, ':d2' => $date, ':d3' => $date]);
}

// KEY FEATURE: bill counts only bottles that were really delivered
function monthly_bill($pdo, $subscription_id, $month) {
    $sql = "SELECT COALESCE(SUM(d.bottles),0) AS bottles, p.price
            FROM subscriptions s
            JOIN plans p ON p.id = s.plan_id
            LEFT JOIN deliveries d ON d.subscription_id = s.id
                 AND d.status = 'delivered'
                 AND DATE_FORMAT(d.delivery_date, '%Y-%m') = :m
            WHERE s.id = :id
            GROUP BY p.price";
    $st = $pdo->prepare($sql);
    $st->execute([':m' => $month, ':id' => $subscription_id]);
    $r = $st->fetch();
    return [
        'month' => $month,
        'bottles_delivered' => (int)$r['bottles'],
        'price_per_bottle' => (float)$r['price'],
        'total' => round($r['bottles'] * $r['price'], 2),
    ];
}