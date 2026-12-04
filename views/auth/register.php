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

if (($_GET['reset'] ?? '') === '1') {
    unset($_SESSION['verify_email']);
    header('Location: register.php', true, 303);
    exit;
}

$verificationEmail = (string) ($_SESSION['verify_email'] ?? '');
$showVerificationStep = $verificationEmail !== '' && ($_GET['step'] ?? '') === 'verify';
$emailDeliveryFailed = $showVerificationStep && isset($_GET['email_error']);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SKonnect | Register</title>
    <script>document.documentElement.classList.add('js');</script>
    <link rel="stylesheet" href="../../styles/global.css">
    <link rel="stylesheet" href="../../styles/auth/navbar.css">
    <link rel="stylesheet" href="../../styles/auth/login.css">
    <link rel="stylesheet" href="../../styles/auth/register.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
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
            <li><a href="../public/main.php">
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

        <!-- ── Registration card ── -->
        <div class="login-card reg-card" id="regCard" data-verification-email="<?= $showVerificationStep ? htmlspecialchars($verificationEmail, ENT_QUOTES, 'UTF-8') : '' ?>">

            <!-- Step indicator -->
            <div class="reg-steps">
                <button type="button" class="reg-step<?= $showVerificationStep ? ' done' : ' active' ?>" id="step-dot-1" data-step="1"<?= $showVerificationStep ? '' : ' aria-current="step"' ?> disabled>
                    <span class="step-num">1</span>
                    <span class="step-label">Personal info</span>
                </button>
                <div class="reg-step-line"></div>
                <button type="button" class="reg-step<?= $showVerificationStep ? ' done' : '' ?>" id="step-dot-2" data-step="2" disabled>
                    <span class="step-num">2</span>
                    <span class="step-label">Account details</span>
                </button>
                <div class="reg-step-line"></div>
                <button type="button" class="reg-step<?= $showVerificationStep ? ' active' : '' ?>" id="step-dot-3" data-step="3"<?= $showVerificationStep ? ' aria-current="step"' : '' ?> disabled>
                    <span class="step-num">3</span>
                    <span class="step-label">Verify email</span>
                </button>
            </div>

            <!-- ── Tab 1: Personal Information ── -->
            <div class="reg-tab" id="tab1"<?= $showVerificationStep ? ' hidden' : '' ?>>
                <h1 class="card-title">Create your account</h1>
                <p class="card-subtitle">Create your SKonnect account</p>

                <p class="reg-section-label">Personal Information</p>

                <div class="form-row three-col">
                    <div class="input-group">
                        <label for="first_name">First Name <span class="req">*</span></label>
                        <input type="text" id="first_name" name="first_name" class="input-field" placeholder="First name" autocomplete="off">
                    </div>
                    <div class="input-group">
                        <label for="last_name">Last Name <span class="req">*</span></label>
                        <input type="text" id="last_name" name="last_name" class="input-field" placeholder="Last name" autocomplete="off">
                    </div>
                    <div class="input-group">
                        <label for="middle_name">Middle Name <span class="opt">(optional)</span></label>
                        <input type="text" id="middle_name" name="middle_name" class="input-field" placeholder="Middle name" autocomplete="off">
                    </div>
                </div>

                <div class="form-row three-col">
                    <div class="input-group">
                        <label for="gender">Gender <span class="req">*</span></label>
                        <select id="gender" name="gender" class="input-field select-field" autocomplete="off">
                            <option value="" disabled selected>Select</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                        </select>
                    </div>
                    <div class="input-group">
                        <label for="birth_date">Birth Date <span class="req">*</span></label>
                        <input type="date" id="birth_date" name="birth_date" class="input-field" autocomplete="off" max="<?= date('Y-m-d') ?>">
                    </div>
                    <div class="input-group">
                        <label>Age</label>
                        <div class="age-display">
                            <span id="ageValue">—</span>
                            <span class="age-unit" id="ageUnit"></span>
                        </div>
                        <input type="hidden" id="age" name="age">
                    </div>
                </div>

                <button type="button" class="login-btn" id="btn-to-tab2" disabled>Continue</button>

                <p class="reg-footer-link">Already have an account? <a href="login.php" class="register-link">Login</a></p>
            </div>

            <!-- ── Tab 2: Account Details ── -->
            <div class="reg-tab" id="tab2" hidden>
                <h1 class="card-title">Create your account</h1>
                <p class="card-subtitle">Create your SKonnect account</p>

                <p class="reg-section-label">Account Details</p>

                <form id="registerForm" autocomplete="off">
                    <input type="hidden" name="action" value="register">
                    <!-- Personal info carried over as hidden fields -->
                    <input type="hidden" id="h_first_name"  name="first_name">
                    <input type="hidden" id="h_last_name"   name="last_name">
                    <input type="hidden" id="h_middle_name" name="middle_name">
                    <input type="hidden" id="h_gender"      name="gender">
                    <input type="hidden" id="h_birth_date"  name="birth_date">
                    <input type="hidden" id="h_age"         name="age">

                    <div class="input-group" style="margin-bottom:14px;">
                        <label for="email">Email Address <span class="req">*</span></label>
                        <div class="input-wrap">
                            <svg class="input-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
                            </svg>
                            <input type="email" id="email" name="email" class="input-field" placeholder="Enter your email address" autocomplete="off">
                        </div>
                    </div>

                    <div class="form-row two-col">
                        <div class="input-group">
                            <label for="password">Password <span class="req">*</span></label>
                            <div class="password-wrap input-wrap">
                                <svg class="input-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                                </svg>
                                <input type="password" id="password" name="password" class="input-field" placeholder="Create password" autocomplete="new-password">
                                <button type="button" class="toggle-pw" data-target="password" aria-label="Toggle password"><i class="fa-solid fa-eye"></i></button>
                            </div>
                        </div>
                        <div class="input-group">
                            <label for="confirm_password">Confirm Password <span class="req">*</span></label>
                            <div class="password-wrap input-wrap">
                                <svg class="input-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                                </svg>
                                <input type="password" id="confirm_password" name="confirm_password" class="input-field" placeholder="Repeat password" autocomplete="new-password">
                                <button type="button" class="toggle-pw" data-target="confirm_password" aria-label="Toggle password"><i class="fa-solid fa-eye"></i></button>
                            </div>
                            <span class="pw-match-msg" id="pwMatchMsg"></span>
                        </div>
                    </div>

                    <div class="privacy-policy-checkbox">
                        <label class="checkbox-container">
                            <input type="checkbox" id="privacyCheckbox" name="agree_to_terms">
                            <span class="checkmark"></span>
                            <span class="checkbox-text">
                                I have read and accept the
                                <a href="../public/privacy_policy.php" class="policy-link" id="privacyPolicyLink">Data Privacy Policy</a>
                                <span class="req">*</span>
                            </span>
                        </label>
                    </div>

                    <p id="loginMessage" class="form-message"></p>

                    <button type="submit" class="login-btn" id="submitBtn" disabled>Verify Account</button>
                </form>

                <p class="reg-footer-link" style="margin-top:12px;">Already have an account? <a href="login.php" class="register-link">Login</a></p>
            </div>

            <!-- ── Tab 3: OTP Verification ── -->
            <div class="reg-tab" id="tab3"<?= $showVerificationStep ? '' : ' hidden' ?>>
                <h1 class="card-title">Verify your email</h1>
                <p class="card-subtitle">
                    Enter the 6-digit code sent to<br>
                    <span class="email-highlight" id="otp-email-display"></span>
                </p>

                <form id="otpForm" autocomplete="off">
                    <input type="hidden" name="otp" id="otpValue">

                    <div class="otp-group">
                        <input type="text" class="otp-input" maxlength="1" inputmode="numeric" pattern="[0-9]">
                        <input type="text" class="otp-input" maxlength="1" inputmode="numeric" pattern="[0-9]">
                        <input type="text" class="otp-input" maxlength="1" inputmode="numeric" pattern="[0-9]">
                        <span class="otp-dash">—</span>
                        <input type="text" class="otp-input" maxlength="1" inputmode="numeric" pattern="[0-9]">
                        <input type="text" class="otp-input" maxlength="1" inputmode="numeric" pattern="[0-9]">
                        <input type="text" class="otp-input" maxlength="1" inputmode="numeric" pattern="[0-9]">
                    </div>

                    <p id="otpMessage" class="otp-status-msg" role="status" aria-live="polite"><?php if ($emailDeliveryFailed): ?>We couldn't send a code. Use Resend Code to try again.<?php endif; ?></p>

                    <button type="submit" class="login-btn" id="verifyBtn">Verify Code</button>
                </form>

                <div class="resend-block">
                    <p class="resend-text">Didn't receive a code?</p>
                    <button type="button" class="resend-btn" id="resendBtn">
                        Resend Code <span class="countdown" id="countdown"></span>
                    </button>
                </div>

                <p class="reg-footer-link"><a href="register.php?reset=1" class="register-link" id="startOverLink">Start over</a></p>
            </div>

        </div><!-- /reg-card -->
    </div><!-- /hero-inner -->
</main>

<script src="../../scripts/auth/register.js"></script>

</body>
</html>
