<?php

require_once __DIR__ . '/../models/User.php';
require_once __DIR__ . '/../services/EmailService.php';

class AuthController {

    private const OTP_MAX_ATTEMPTS   = 5;
    private const OTP_RESEND_COOLDOWN = 60;
    private const MIN_PASSWORD_LENGTH = 8;

    public function register() {

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->respondJson('error', 'Invalid request method.', 405);
        }

        if (session_status() === PHP_SESSION_NONE) session_start();

        $required = ['first_name','last_name','gender','birth_date','email','password','confirm_password'];
        foreach ($required as $field) {
            if (!isset($_POST[$field]) || trim((string) $_POST[$field]) === '') {
                $this->respondJson('error', 'Missing required field: ' . $field, 400);
            }
        }

        if (empty($_POST['agree_to_terms'])) {
            $this->respondJson('error', 'You must accept the Data Privacy Policy.', 400);
        }

        if ($_POST['password'] !== $_POST['confirm_password']) {
            $this->respondJson('error', 'Passwords do not match.', 400);
        }

        if (strlen($_POST['password']) < self::MIN_PASSWORD_LENGTH) {
            $this->respondJson('error', 'Password must be at least 8 characters.', 400);
        }

        if (!filter_var($_POST['email'], FILTER_VALIDATE_EMAIL)) {
            $this->respondJson('error', 'Invalid email address.', 400);
        }

        $user = new User();

        $user->first_name  = trim($_POST['first_name']);
        $user->last_name   = trim($_POST['last_name']);
        $user->middle_name = isset($_POST['middle_name']) ? trim($_POST['middle_name']) : null;
        $user->gender      = $_POST['gender'];
        $user->birth_date  = $_POST['birth_date'];

        $birthParsed = DateTime::createFromFormat('Y-m-d', $user->birth_date);
        if (!$birthParsed || $birthParsed->format('Y-m-d') !== $user->birth_date) {
            $this->respondJson('error', 'Invalid birth date.', 400);
        }
        try {
            $birth = $birthParsed;
        } catch (Throwable $e) {
            $this->respondJson('error', 'Invalid birth date.', 400);
        }
        $today = new DateTime('today', new DateTimeZone('Asia/Manila'));
        if ($birth > $today) {
            $this->respondJson('error', 'Invalid birth date.', 400);
        }
        $user->age = (new DateTime('today', new DateTimeZone('Asia/Manila')))->diff($birth)->y;

        $user->email    = trim($_POST['email']);
        $user->password = password_hash($_POST['password'], PASSWORD_DEFAULT);

        $emailCheck = $user->emailExists();
        if ($emailCheck['exists'] && $emailCheck['is_verified'] == 1) {
            $this->respondJson('error', 'Email already registered and verified.', 409);
        }

        $otp = random_int(100000, 999999);
        $user->otp_code = $otp;
        $user->otp_expires = date("Y-m-d H:i:s", strtotime("+10 minutes"));

        if ($emailCheck['exists'] && $emailCheck['is_verified'] == 0) {
            if (!$user->updatePendingRegistration()) {
                $this->respondJson('error', 'Unable to prepare email verification. Please try again.', 500);
            }
        } else {
            if (!$user->create()) {
                $this->respondJson('error', 'Unable to create your account. Please try again.', 500);
            }
        }

        $_SESSION['verify_email'] = $user->email;
        $emailService = new EmailService();
        if (!$emailService->sendOTP($user->email, (string)$otp, (string)$user->first_name)) {
            $this->respondJson(
                'error',
                "We couldn't send the verification code. Use Resend Code to try again.",
                200,
                ['verification_pending' => true]
            );
        }

        $user->markOtpSent();

        $this->respondJson(
            'success',
            'A verification code has been sent to your email.',
            200,
            ['verification_pending' => true]
        );
    }

    

    public function verifyOTP() {

        if (session_status() === PHP_SESSION_NONE) session_start();

        header('Content-Type: application/json');

        if (!isset($_SESSION['verify_email'])) {
            echo json_encode([
                "status" => "error",
                "message" => "Session expired. Please register again."
            ]);
            exit();
        }

        $email = $_SESSION['verify_email'];
        $otp   = $_POST['otp'] ?? null;

        if (!$otp || !preg_match('/^\d{6}$/', $otp)) {
            echo json_encode([
                "status" => "error",
                "message" => "Please enter a valid 6-digit OTP."
            ]);
            exit();
        }

        $user = new User();
        $user->email = $email;
        if (!$user->getUserByEmail() || $user->is_verified) {
            echo json_encode(["status" => "error", "message" => "This verification request is no longer valid. Please register again."]);
            exit();
        }

        if ($user->otp_attempts >= self::OTP_MAX_ATTEMPTS) {
            echo json_encode(["status" => "error", "message" => "Too many incorrect attempts. Please request a new code."]);
            exit();
        }

        $user->otp_code = $otp;

        if ($user->verifyUser()) {
            unset($_SESSION['verify_email']);

            echo json_encode([
                "status" => "success",
                "message" => "Email verified successfully."
            ]);
        } else {
            $user->incrementOtpAttempts();
            echo json_encode([
                "status" => "error",
                "message" => "Invalid or expired OTP."
            ]);
        }

        exit();
    }

    
    
    public function resendOTP() {

        if (session_status() === PHP_SESSION_NONE) session_start();

        header('Content-Type: application/json');

        if (!isset($_SESSION['verify_email'])) {
            echo json_encode([
                "status" => "error",
                "message" => "Session expired. Please register again."
            ]);
            exit();
        }

        $email = $_SESSION['verify_email'];

        $user = new User();
        $user->email = $email;

        if (!$user->getUserByEmail() || $user->is_verified) {
            echo json_encode(["status" => "error", "message" => "This verification request is no longer valid. Please register again."]);
            exit();
        }

        $elapsed = $user->secondsSinceOtpSent();
        if ($elapsed !== null && $elapsed < self::OTP_RESEND_COOLDOWN) {
            $wait = self::OTP_RESEND_COOLDOWN - $elapsed;
            echo json_encode(["status" => "error", "message" => "Please wait {$wait} seconds before requesting another code.", "retry_after" => $wait]);
            exit();
        }

        $otp = random_int(100000, 999999);
        $user->otp_code = $otp;
        $user->otp_expires = date("Y-m-d H:i:s", strtotime("+10 minutes"));
        if (!$user->updateOTP()) {
            echo json_encode(["status" => "error", "message" => "Could not generate a new code. Please try again."]);
            exit();
        }

        $emailService = new EmailService();
        if (!$emailService->sendOTP($user->email, (string)$otp, (string)$user->first_name)) {
            echo json_encode(["status" => "error", "message" => "Email delivery failed. Check the mail settings and try again."]);
            exit();
        }

        $user->markOtpSent();

        echo json_encode([
            "status" => "success",
            "message" => "A new OTP has been sent to your email."
        ]);

        exit();
    }

    private function respondJson(string $status, string $message, int $httpStatus = 200, array $extra = []): void {
        http_response_code($httpStatus);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(array_merge([
            'status' => $status,
            'message' => $message,
        ], $extra));
        exit();
    }
}
