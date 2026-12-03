<?php

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

$target = 'register.php';
if (!empty($_SESSION['verify_email'])) {
    $target .= '?step=verify';
    if (isset($_GET['email_error'])) {
        $target .= '&email_error=1';
    }
}

header('Location: ' . $target, true, 302);
exit;
