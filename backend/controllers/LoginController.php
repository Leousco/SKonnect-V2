<?php
require_once __DIR__ . '/../models/User.php';
require_once __DIR__ . '/../services/EmailService.php';

class LoginController {

    private const MAX_ATTEMPTS    = 3;
    private const MAX_LOCKOUT_MIN = 30;

    private $roleRedirects = [
        'resident'   => '../portal/dashboard.php',
        'moderator'  => '../management/moderator/mod_dashboard.php',
        'sk_officer' => '../management/officer/officer_dashboard.php',
        'admin'      => '../management/admin/admin_dashboard.php',
    ];

    public function login() {
        if (session_status() === PHP_SESSION_NONE) session_start();

        header('Content-Type: application/json');

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            echo json_encode(['status' => 'error', 'message' => 'Invalid request method.']);
            exit;
        }

        $email    = trim($_POST['email']    ?? '');
        $password = trim($_POST['password'] ?? '');

        if (!$email || !$password) {
            echo json_encode(['status' => 'error', 'message' => 'Email and password are required.']);
            exit;
        }

        $user        = new User();
        $user->email = $email;

        if (!$user->getUserByEmail() || $user->is_deleted) {
            echo json_encode(['status' => 'error', 'message' => 'Invalid email or password.']);
            exit;
        }

        if ($user->is_banned) {
            echo json_encode([
                'status'  => 'banned',
                'message' => 'Your account has been restricted.',
                'reason'  => $user->banned_reason ?: 'No reason provided.',
            ]);
            exit;
        }

        if ($user->lockout_until && strtotime($user->lockout_until) > time()) {
            $remaining = strtotime($user->lockout_until) - time();
            echo json_encode([
                'status'    => 'locked',
                'message'   => 'Account temporarily locked.',
                'remaining' => $remaining,
            ]);
            exit;
        }

        if (!password_verify($password, $user->password)) {
            $this->handleFailedAttempt($user);
            exit;
        }

        $user->login_attempts = 0;
        $user->lockout_until  = null;
        $user->lockout_level  = 0;
        $user->updateLockoutState();

        if (!$user->is_verified) {
            $_SESSION['verify_email'] = $user->email;
            $otp = (string) random_int(100000, 999999);
            $user->otp_code = $otp;
            $user->otp_expires = date('Y-m-d H:i:s', strtotime('+10 minutes'));

            $sent = $user->updateOTP()
                && (new EmailService())->sendOTP($user->email, $otp, (string) $user->first_name);

            if ($sent) $user->markOtpSent();

            echo json_encode([
                'status'   => 'unverified',
                'message'  => $sent
                    ? 'A new verification code was sent to your email.'
                    : 'Your account is not verified, and we could not send a new code. Please use Resend Code or check your email settings.',
                'redirect' => $sent
                    ? '../../views/auth/register.php?step=verify'
                    : '../../views/auth/register.php?step=verify&email_error=1',
            ]);
            exit;
        }

        $_SESSION['user_id']    = $user->id;
        $_SESSION['user_name']  = $user->first_name . ' ' . $user->last_name;
        $_SESSION['user_role']  = $user->role;
        $_SESSION['user_email'] = $user->email;

        $redirect = $this->roleRedirects[$user->role] ?? $this->roleRedirects['resident'];

        echo json_encode([
            'status'   => 'success',
            'message'  => 'Login successful.',
            'role'     => $user->role,
            'redirect' => $redirect,
        ]);
        exit;
    }

    private function handleFailedAttempt(User $user): void {
        $user->login_attempts++;

        if ($user->login_attempts >= self::MAX_ATTEMPTS) {

            $minutes = min(self::MAX_LOCKOUT_MIN, 5 + $user->lockout_level * 5);

            $user->lockout_until  = date('Y-m-d H:i:s', time() + $minutes * 60);
            $user->lockout_level  = $user->lockout_level + 1;
            $user->login_attempts = 0;
            $user->updateLockoutState();

            echo json_encode([
                'status'    => 'locked',
                'message'   => "Too many failed attempts. Try again in {$minutes} minute" . ($minutes !== 1 ? 's' : '') . ".",
                'remaining' => $minutes * 60,
            ]);
            return;
        }

        $user->updateLockoutState();

        $left = self::MAX_ATTEMPTS - $user->login_attempts;
        echo json_encode([
            'status'  => 'error',
            'message' => 'Invalid email or password.',
        ]);
    }
}
