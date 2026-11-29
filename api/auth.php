<?php
require_once '_db.php';
require_once '_auth.php';

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET': // who am I?
        respond(200, require_login());
    case 'POST': // login
        $b = body();
        $st = $pdo->prepare('SELECT * FROM users WHERE email = ?');
        $st->execute([$b['email'] ?? '']);
        $u = $st->fetch();
        if (!$u || !password_verify($b['password'] ?? '', $u['password_hash'])) {
            respond(401, ['error' => 'Wrong email or password']);
        }
        $_SESSION['user'] = ['id' => (int)$u['id'], 'name' => $u['name'], 'email' => $u['email'], 'role' => $u['role']];
        respond(200, $_SESSION['user']);
    case 'DELETE': // logout
        session_destroy();
        respond(200, ['message' => 'Logged out']);
    default:
        respond(405, ['error' => 'Method not allowed']);
}