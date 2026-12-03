<?php

if (session_status() === PHP_SESSION_NONE) session_start();



header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');

if (!empty($_SESSION['user_id'])) {
    $roleRedirects = [
        'resident'   => '../portal/dashboard.php',
        'moderator'  => '../management/moderator/mod_dashboard.php',
        'sk_officer' => '../management/officer/officer_dashboard.php',
        'admin'      => '../management/admin/admin_dashboard.php',
    ];
    $redirect = $roleRedirects[$_SESSION['user_role'] ?? ''] ?? $roleRedirects['resident'];
    header('Location: ' . $redirect);
    exit;
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SKonnect | Login</title>

    <link rel="stylesheet" href="../../styles/global.css">
    <link rel="stylesheet" href="../../styles/auth/navbar.css">
    <link rel="stylesheet" href="../../styles/auth/login.css">
    <link
      rel="stylesheet"
      href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css"
    />
    <link rel="icon" type="image/svg+xml" href="../../assets/img/favicon.svg">
</head>
<body>

<nav id="navbar" aria-label="Main navigation">
    <div class="navbar-container">
        <a href="../public/main.php" class="navbar-logo">
            <img src="../../assets/img/loger.jpg" alt="SK Logo">
            <span class="navbar-wordmark">
                <span class="navbar-name">SKonnect</span>
                <span class="navbar-sub">Barangay Sauyo, Quezon City</span>
            </span>
        </a>
        <ul class="navbar-menu" id="navbarMenu">
            <li><a href="../public/main.php" class="nav-link">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
                </svg>
                Back to Home
            </a></li>
        </ul>
    </div>
</nav>

<main class="hero">
    <div class="hero-bg"></div>
    <div class="hero-overlay"></div>
    <div class="hero-vignette-top"></div>
    <div class="hero-vignette-bottom"></div>

    <div class="hero-inner">

        <div class="hero-left">
            <h1 class="hero-headline">Smart Web-Based Youth<br>Engagement System</h1>
            <p class="hero-tagline">Sangguniang Kabataan &mdash; Barangay Sauyo</p>
        </div>

        <div class="login-card">
            <h1 class="card-title">Welcome back</h1>
            <p class="card-subtitle">Sign in to access portal services</p>

            <form id="loginForm" autocomplete="off">
                <div class="input-group">
                    <label for="email">Email <span class="required-star">*</span></label>
                    <div class="input-wrap">
                        <svg class="input-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
                        </svg>
                        <input type="email" id="email" name="email" class="input-field" placeholder="you@example.com" required>
                    </div>
                </div>

                <div class="input-group">
                    <label for="password">Password <span class="required-star">*</span></label>
                    <div class="password-wrap input-wrap">
                        <svg class="input-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                        </svg>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            class="input-field"
                            placeholder="Enter your password"
                            required
                        >
                        <i class="fa-solid fa-eye toggle-icon" onclick="togglePassword('password', this)"></i>
                    </div>
                </div>

                <p id="loginMessage" class="form-message"></p>

                <div id="lockout-notice" class="lockout-notice" hidden>
                    <i class="fa-solid fa-lock lockout-notice__icon"></i>
                    <div class="lockout-notice__body">
                        <span class="lockout-notice__label">Account temporarily locked</span>
                        <span class="lockout-notice__timer" id="lockout-timer">—</span>
                    </div>
                </div>

                <button type="submit" class="login-btn">Login</button>

                <div class="form-footer">
                    <a href="forgot_password.php" class="forgot-link">Forgot password?</a>
                    <p class="register-block">No account? <a href="register.php" class="register-link">Register</a></p>
                </div>
            </form>
        </div>

    </div>
</main>


<div class="ban-modal-overlay" id="ban-modal-overlay" aria-hidden="true">
    <div class="ban-modal" role="dialog" aria-modal="true" aria-labelledby="ban-modal-title">
        <div class="ban-modal-icon">⛔</div>
        <h2 class="ban-modal-title" id="ban-modal-title">Account Restricted</h2>
        <p class="ban-modal-body">Your account has been restricted by an administrator and cannot be accessed.</p>
        <div class="ban-modal-reason-wrap">
            <span class="ban-modal-reason-label">Reason</span>
            <p class="ban-modal-reason" id="ban-modal-reason">—</p>
        </div>
        <p class="ban-modal-contact">If you believe this is a mistake, please contact the barangay office.</p>
        <button class="ban-modal-btn" id="ban-modal-close">Okay</button>
    </div>
</div>

<script src="../../scripts/auth/login.js"></script>
<script src="../../scripts/public/navigation.js"></script>
</body>
</html>