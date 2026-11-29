<?php

session_start();

function current_user() {
    return $_SESSION['user'] ?? null;
}

function require_login() {
    $u = current_user();
    if (!$u) respond(401, ['error' => 'Please log in first']);
    return $u;
}


function require_role($role) {
    $u = require_login();
    if ($u['role'] !== $role) respond(403, ['error' => "Only $role can do this"]);
    return $u;
}