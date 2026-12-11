<?php
require_once __DIR__ . '/../../vendor/autoload.php';
require_once __DIR__ . '/DeferredEmailQueue.php';
require_once __DIR__ . '/../config/paths.php';
require_once __DIR__ . '/AIConfig.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

class EmailService
{

    private $mail;

    public function __construct()
    {
        $this->mail = new PHPMailer(true);
    }

    private function configureSMTP(): void
    {
        $this->mail = new PHPMailer(true);
        $this->mail->SMTPDebug = 0;
        $this->mail->isSMTP();
        $host = AIConfig::get('SMTP_HOST', '');
        $username = AIConfig::get('SMTP_USERNAME', '');
        $password = AIConfig::get('SMTP_PASSWORD', '');
        if ($host === '' || $username === '' || $password === '') {
            throw new RuntimeException('Email delivery is not configured. Set SMTP_HOST, SMTP_USERNAME, and SMTP_PASSWORD.');
        }
        $this->mail->Host       = $host;
        $this->mail->SMTPAuth   = true;
        $this->mail->Username   = $username;
        $this->mail->Password   = $password;
        $encryption = strtolower(trim((string) AIConfig::get('SMTP_ENCRYPTION', PHPMailer::ENCRYPTION_STARTTLS)));
        $this->mail->SMTPSecure = match ($encryption) {
            'tls', 'starttls', 'smtp::encryption_starttls' => PHPMailer::ENCRYPTION_STARTTLS,
            'ssl', 'smtps', 'smtps://' => PHPMailer::ENCRYPTION_SMTPS,
            'none', 'off', '' => '',
            default => throw new RuntimeException('SMTP_ENCRYPTION must be tls, ssl, or none.'),
        };
        $this->mail->Port       = (int) AIConfig::get('SMTP_PORT', '587');
        $this->mail->Timeout    = 15;
        $this->mail->SMTPKeepAlive = false;
        $this->mail->setFrom(AIConfig::get('SMTP_FROM_EMAIL', $username), AIConfig::get('SMTP_FROM_NAME', 'SKonnect - Barangay Sauyo'));
    }

    private function config(string $key, string $default = ''): string
    {
        $value = (string) AIConfig::get($key, '');
        if ($value === '') {
            $env = getenv($key);
            $value = ($env !== false) ? (string) $env : $default;
        }
        return $value;
    }

    private function sendMail(string $email, string $name, string $subject, string $htmlBody, string $plainBody): void
    {
        $provider = strtolower(trim($this->config('EMAIL_PROVIDER', 'smtp')));

        // Render/Vercel drop outbound SMTP connections, so when a Brevo key is
        // present use the HTTPS API directly instead of waiting for a timeout.
        if ($provider === 'smtp' && $this->brevoIsConfigured() && $this->smtpIsLikelyBlocked()) {
            $provider = 'brevo';
        }

        if ($provider === 'brevo') {
            $this->sendViaBrevo($email, $name, $subject, $htmlBody, $plainBody);
            return;
        }

        try {
            $this->sendViaSmtp($email, $name, $subject, $htmlBody, $plainBody);
        } catch (Throwable $smtpError) {
            // Managed hosts such as Render and Vercel block outbound SMTP
            // (ports 25/465/587). When a Brevo key is available, deliver the
            // message over HTTPS instead so registration OTPs keep working.
            if (!$this->brevoIsConfigured()) {
                throw $smtpError;
            }

            error_log('EmailService: SMTP delivery failed (' . $smtpError->getMessage() . '). Retrying over the Brevo HTTP API.');
            $this->sendViaBrevo($email, $name, $subject, $htmlBody, $plainBody);
        }
    }

    private function sendViaSmtp(string $email, string $name, string $subject, string $htmlBody, string $plainBody): void
    {
        try {
            $this->configureSMTP();
            $this->mail->addAddress($email, $name);
            $this->mail->isHTML(true);
            $this->mail->Subject = $subject;
            $this->mail->Body    = $htmlBody;
            $this->mail->AltBody = $plainBody;
            $this->mail->send();
        } catch (Throwable $e) {
            // PHPMailer keeps the useful transport detail in ErrorInfo rather
            // than the exception message, so surface it for the fallback log.
            $detail = $this->mail->ErrorInfo ?: $e->getMessage();
            throw new RuntimeException('SMTP delivery failed: ' . $detail, 0, $e);
        }
    }

    private function brevoIsConfigured(): bool
    {
        return $this->config('BREVO_API_KEY') !== ''
            && $this->config('EMAIL_FROM', $this->config('SMTP_FROM_EMAIL')) !== '';
    }

    private function smtpIsLikelyBlocked(): bool
    {
        foreach (['RENDER', 'RENDER_SERVICE_ID', 'RENDER_EXTERNAL_HOSTNAME', 'VERCEL', 'VERCEL_ENV'] as $flag) {
            $value = getenv($flag);
            if ($value !== false && trim((string) $value) !== '') {
                return true;
            }
        }

        return false;
    }

    private function sendViaBrevo(string $email, string $name, string $subject, string $htmlBody, string $plainBody): void
    {
        $apiKey = $this->config('BREVO_API_KEY');
        $from   = $this->config('EMAIL_FROM', $this->config('SMTP_FROM_EMAIL'));
        if ($apiKey === '' || $from === '') {
            throw new RuntimeException('Brevo is not configured. Set BREVO_API_KEY and EMAIL_FROM.');
        }

        $recipient = ['email' => $email];
        if ($name !== '') {
            $recipient['name'] = $name;
        }

        $payload = [
            'sender'      => ['name' => $this->config('SMTP_FROM_NAME', 'SKonnect - Barangay Sauyo'), 'email' => $from],
            'to'          => [$recipient],
            'subject'     => $subject,
            'htmlContent' => $htmlBody,
            'textContent' => $plainBody,
        ];

        $ch = curl_init('https://api.brevo.com/v3/smtp/email');
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_HTTPHEADER     => [
                'accept: application/json',
                'content-type: application/json',
                'api-key: ' . $apiKey,
            ],
            CURLOPT_POSTFIELDS     => json_encode($payload),
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_TIMEOUT        => 15,
        ]);

        $response = curl_exec($ch);
        $status   = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error    = curl_error($ch);
        curl_close($ch);

        if ($response === false) {
            throw new RuntimeException("Brevo request failed: {$error}");
        }
        if ($status < 200 || $status >= 300) {
            $detail = $response;
            $decoded = json_decode((string) $response, true);
            if (is_array($decoded) && isset($decoded['message']) && is_string($decoded['message'])) {
                $detail = $decoded['message'];
            }
            if (stripos((string) $detail, 'ip address') !== false) {
                $detail .= ' (authorize this server\'s outbound IP in Brevo, or disable IP restrictions on the API key)';
            } elseif ($status === 403) {
                $detail .= ' (the Brevo API key is missing the transactional email permission)';
            }
            throw new RuntimeException("Brevo API error (HTTP {$status}): {$detail}");
        }
    }

    private function sendNotification(
        string $email,
        string $name,
        string $subject,
        string $badge,
        string $badgeColor,
        string $title,
        string $bodyHtml,
        string $bodyPlain,
        string $ctaLabel = 'View Thread',
        string $ctaUrl   = ''
    ): bool {
        $notification = compact(
            'email',
            'name',
            'subject',
            'badge',
            'badgeColor',
            'title',
            'bodyHtml',
            'bodyPlain',
            'ctaLabel',
            'ctaUrl'
        );
        if (DeferredEmailQueue::enqueue($notification)) {
            return true;
        }

        return $this->deliverQueuedNotification($notification);
    }

    public function deliverQueuedNotification(array $notification): bool
    {
        $required = [
            'email', 'name', 'subject', 'badge', 'badgeColor',
            'title', 'bodyHtml', 'bodyPlain', 'ctaLabel', 'ctaUrl',
        ];
        foreach ($required as $key) {
            if (!isset($notification[$key]) || !is_string($notification[$key])) {
                throw new InvalidArgumentException('Invalid queued email notification payload.');
            }
        }

        return $this->deliverNotification(...$notification);
    }

    private function deliverNotification(
        string $email,
        string $name,
        string $subject,
        string $badge,
        string $badgeColor,
        string $title,
        string $bodyHtml,
        string $bodyPlain,
        string $ctaLabel = 'View Thread',
        string $ctaUrl   = ''
    ): bool {
        if ($ctaLabel !== '' && $ctaUrl === '') {
            $ctaUrl = appAbsoluteUrl('views/portal/feed_page.php');
        }

        try {
            $ctaButton = $ctaLabel
                ? "<a href='{$ctaUrl}'
                      style='display:inline-block;background:#facc15;color:#0f2545;font-weight:700;
                             font-size:13px;padding:11px 22px;border-radius:8px;text-decoration:none;
                             margin-top:4px;'>
                       {$ctaLabel}
                   </a>"
                : '';

            $htmlBody = "
                <div style='font-family:Segoe UI,sans-serif;max-width:600px;margin:auto;
                            background:#f4f6f9;padding:24px;border-radius:12px;'>
                    <div style='background:linear-gradient(135deg,#0f2545,#1e5fa8);border-radius:10px;
                                padding:28px 32px;border-left:5px solid #facc15;'>
                        <p style='color:{$badgeColor};font-size:11px;font-weight:700;
                                  text-transform:uppercase;letter-spacing:1px;margin:0 0 8px;'>
                            {$badge}
                        </p>
                        <h2 style='color:#ffffff;font-size:20px;font-weight:800;
                                   margin:0 0 12px;line-height:1.3;'>
                            {$title}
                        </h2>
                        <div style='color:rgba(255,255,255,0.80);font-size:13.5px;
                                    line-height:1.7;margin:0 0 20px;'>
                            {$bodyHtml}
                        </div>
                        {$ctaButton}
                    </div>
                    <p style='color:#94a3b8;font-size:11px;text-align:center;margin-top:20px;'>
                        You received this because you are a registered resident of Barangay Sauyo.<br>
                        SKonnect &mdash; Sangguniang Kabataan Portal
                    </p>
                </div>
            ";
            $plainBody = "{$subject}\n\n{$bodyPlain}\n\nVisit: {$ctaUrl}";

            $this->sendMail($email, $name, $subject, $htmlBody, $plainBody);
            return true;
        } catch (Throwable $e) {
            error_log("EmailService error [{$subject}] for {$email}: " . $e->getMessage());
            return false;
        }
    }


    public function sendOTP(string $email, string $otp, string $name): bool
    {
        try {
            $this->sendMail(
                $email,
                $name,
                'SKonnect - Email Verification OTP',
                "Your SKonnect verification OTP is: <strong>{$otp}</strong><br><br>This code will expire in 10 minutes.",
                "Your SKonnect verification OTP is: {$otp}\n\nThis code will expire in 10 minutes."
            );
            return true;
        } catch (Throwable $e) {
            error_log('EmailService OTP error for ' . $email . ': ' . $e->getMessage());
            return false;
        }
    }

    public function sendAnnouncementNotification(string $email, string $name, array $announcement): bool
    {
        $title    = htmlspecialchars($announcement['title']);
        $category = ucfirst(htmlspecialchars($announcement['category']));
        $excerpt  = htmlspecialchars(mb_substr(strip_tags($announcement['content']), 0, 200));
        $date     = date('F j, Y', strtotime($announcement['published_at']));

        return $this->sendNotification(
            email: $email,
            name: $name,
            subject: "New Announcement: {$title}",
            badge: "New Announcement — {$category}",
            badgeColor: '#facc15',
            title: $title,
            bodyHtml: "<p>{$excerpt}...</p><p style='color:rgba(255,255,255,0.5);font-size:11.5px;'>Posted on {$date}</p>",
            bodyPlain: "{$excerpt}...\n\nPosted on {$date}",
            ctaLabel: 'View Announcement',
            ctaUrl: appAbsoluteUrl('views/public/announcement_view.php?id=' . (int) ($announcement['id'] ?? 0))
        );
    }

    public function sendModCommentNotification(
        string $email,
        string $name,
        string $threadSubject,
        string $commentSnippet
    ): bool {
        $subject = htmlspecialchars($threadSubject);
        $snippet = htmlspecialchars(mb_substr($commentSnippet, 0, 180));

        return $this->sendNotification(
            email: $email,
            name: $name,
            subject: "An SK Official commented on your thread",
            badge: 'SK Official Comment',
            badgeColor: '#60a5fa',
            title: "New comment on &ldquo;{$subject}&rdquo;",
            bodyHtml: "<p>An SK Official has left a comment on your thread:</p>
                         <blockquote style='border-left:3px solid #facc15;margin:12px 0;
                                            padding:8px 14px;color:rgba(255,255,255,0.7);
                                            font-style:italic;'>
                             &ldquo;{$snippet}&rdquo;
                         </blockquote>
                         <p>Log in to view the full comment and respond.</p>",
            bodyPlain: "An SK Official commented on your thread \"{$threadSubject}\":\n\n\"{$snippet}\"\n\nLog in to view and respond."
        );
    }

    public function sendModCommentRespondedNotification(
        string $email,
        string $name,
        string $threadSubject,
        string $commentSnippet
    ): bool {
        $subject = htmlspecialchars($threadSubject);
        $snippet = htmlspecialchars(mb_substr($commentSnippet, 0, 180));

        return $this->sendNotification(
            email: $email,
            name: $name,
            subject: "An SK Official responded to your thread",
            badge: 'SK Official · Thread Responded',
            badgeColor: '#60a5fa',
            title: "Your thread &ldquo;{$subject}&rdquo; has been responded to",
            bodyHtml: "<p>An SK Official has left a comment on your thread.</p>
                         <blockquote style='border-left:3px solid #facc15;margin:12px 0;
                                            padding:8px 14px;color:rgba(255,255,255,0.7);
                                            font-style:italic;'>
                             &ldquo;{$snippet}&rdquo;
                         </blockquote>
                         <p>Log in to view the full comment and follow the conversation.</p>",
            bodyPlain: "An SK Official responded to your thread \"{$threadSubject}\".\n\nComment:\n\"{$snippet}\"\n\nYour thread status has been updated to: Responded.\n\nLog in to view the full comment."
        );
    }

    public function sendModReplyNotification(
        string $email,
        string $name,
        string $threadSubject,
        string $replySnippet
    ): bool {
        $subject = htmlspecialchars($threadSubject);
        $snippet = htmlspecialchars(mb_substr($replySnippet, 0, 180));

        return $this->sendNotification(
            email: $email,
            name: $name,
            subject: "A moderator replied on your thread",
            badge: 'Moderator Reply',
            badgeColor: '#60a5fa',
            title: "New reply on &ldquo;{$subject}&rdquo;",
            bodyHtml: "<p>A moderator has replied to a comment on your thread:</p>
                         <blockquote style='border-left:3px solid #facc15;margin:12px 0;
                                            padding:8px 14px;color:rgba(255,255,255,0.7);
                                            font-style:italic;'>
                             &ldquo;{$snippet}&rdquo;
                         </blockquote>
                         <p>Log in to view the full reply and follow the conversation.</p>",
            bodyPlain: "A moderator replied on your thread \"{$threadSubject}\":\n\n\"{$snippet}\"\n\nLog in to view the full reply."
        );
    }

    public function sendStatusChangeNotification(
        string $email,
        string $name,
        string $threadSubject,
        string $newStatus
    ): bool {
        $subject       = htmlspecialchars($threadSubject);
        $statusLabels  = [
            'pending'    => ['label' => 'Pending',    'color' => '#94a3b8', 'note' => 'Your thread is under review by moderators.'],
            'responded'  => ['label' => 'Responded',  'color' => '#60a5fa', 'note' => 'A moderator has responded to your thread. Log in to view their response.'],
            'resolved'   => ['label' => 'Resolved',   'color' => '#4ade80', 'note' => 'Your thread has been marked as resolved by a moderator.'],
        ];
        $info = $statusLabels[$newStatus] ?? ['label' => ucfirst($newStatus), 'color' => '#facc15', 'note' => ''];

        return $this->sendNotification(
            email: $email,
            name: $name,
            subject: "Your thread status has been updated to \"{$info['label']}\"",
            badge: 'Thread Status Update',
            badgeColor: $info['color'],
            title: "&ldquo;{$subject}&rdquo; is now {$info['label']}",
            bodyHtml: "<p>{$info['note']}</p>",
            bodyPlain: "Your thread \"{$threadSubject}\" has been updated to status: {$info['label']}.\n\n{$info['note']}"
        );
    }

    public function sendPinStatusNotification(
        string $email,
        string $name,
        string $threadSubject,
        bool $isPinned
    ): bool {
        $subject = htmlspecialchars($threadSubject);
        $action  = $isPinned ? 'pinned' : 'unpinned';
        $note    = $isPinned
            ? 'Your thread has been pinned by a moderator and will appear at the top of the community feed.'
            : 'Your thread has been unpinned by a moderator and will appear in the regular feed order.';

        return $this->sendNotification(
            email: $email,
            name: $name,
            subject: "Your thread has been {$action}",
            badge: $isPinned ? '📌 Thread Pinned' : 'Thread Unpinned',
            badgeColor: $isPinned ? '#facc15' : '#94a3b8',
            title: "&ldquo;{$subject}&rdquo; has been {$action}",
            bodyHtml: "<p>{$note}</p>",
            bodyPlain: "Your thread \"{$threadSubject}\" has been {$action}.\n\n{$note}"
        );
    }

    







    public function sendRemovalStatusNotification(
        string $email,
        string $name,
        string $threadSubject,
        bool $isRemoved
    ): bool {
        $subject = htmlspecialchars($threadSubject);
        $action  = $isRemoved ? 'removed' : 'restored';
        $note    = $isRemoved
            ? 'Your thread has been temporarily hidden from the community feed by a moderator pending review. If you believe this is a mistake, please contact a moderator.'
            : 'Your thread has been restored to the community feed by a moderator and is now publicly visible again.';

        return $this->sendNotification(
            email: $email,
            name: $name,
            subject: "Your thread has been {$action}",
            badge: $isRemoved ? '⚠️ Thread Removed' : '✅ Thread Restored',
            badgeColor: $isRemoved ? '#f87171' : '#4ade80',
            title: "&ldquo;{$subject}&rdquo; has been {$action}",
            bodyHtml: "<p>{$note}</p>",
            bodyPlain: "Your thread \"{$threadSubject}\" has been {$action}.\n\n{$note}",
            ctaLabel: $isRemoved ? '' : 'View Thread',
        );
    }

    public function sendWarningNotification($email, $name, $reason, $threadSubject)
    {
        $subject = "Community Notice: Warning Regarding Your $threadSubject";
        $safeName = htmlspecialchars((string)$name);
        $safeReason = htmlspecialchars((string)$reason);
        $safeThread = htmlspecialchars((string)$threadSubject);

        return $this->sendNotification(
            email: (string)$email,
            name: (string)$name,
            subject: $subject,
            badge: '⚠️ Community Warning',
            badgeColor: '#fbbf24',
            title: 'A moderator has issued a warning',
            bodyHtml: "<p>Hello <strong>{$safeName}</strong>,</p>
                       <p>Your recent <strong>{$safeThread}</strong> was reviewed by our moderation team.</p>
                       <p><strong>Reason:</strong> {$safeReason}</p>
                       <p>Please review our community guidelines to avoid further sanctions.</p>",
            bodyPlain: "Hello {$name},\n\nYour recent \"{$threadSubject}\" was reviewed by our moderation team.\nReason: {$reason}\n\nPlease review our community guidelines.",
            ctaLabel: '',
            ctaUrl: ''
        );
    }

    public function sendSanctionNotification(
        string  $email,
        string  $name,
        int     $level,
        string  $reason          = '',   
        ?string $reportedContent = null, 
        ?string $threadSubject   = null  
    ): bool {
        $safeContent = $reportedContent
            ? htmlspecialchars(mb_substr($reportedContent, 0, 400))
            : null;

        $safeThread  = $threadSubject
            ? htmlspecialchars($threadSubject)
            : null;

        $safeReason  = $reason ? htmlspecialchars($reason) : null;

        $contentBlock = '';
        if ($safeContent) {
            $contextLine = $safeThread
                ? "<p style='color:rgba(255,255,255,0.55);font-size:11px;margin:0 0 6px;'>
                       From thread: <em>{$safeThread}</em>
                   </p>"
                : '';

            $contentBlock = "
                <p>The following message you posted was reviewed by a moderator and resulted in this sanction:</p>
                {$contextLine}
                <blockquote style='border-left:3px solid #fbbf24;margin:12px 0;
                                   padding:10px 14px;background:rgba(255,255,255,0.06);
                                   border-radius:0 6px 6px 0;
                                   color:rgba(255,255,255,0.85);font-style:italic;
                                   font-size:13.5px;line-height:1.6;'>
                    &ldquo;{$safeContent}&rdquo;
                </blockquote>";
        } else {
            $contentBlock = "<p>A moderator has reviewed your activity in the community feed.</p>";
        }

        $reasonBlock = $safeReason
            ? "<p style='margin-top:14px;font-size:12.5px;color:rgba(255,255,255,0.6);'>
                   <strong style='color:rgba(255,255,255,0.8);'>Moderator note:</strong>
                   {$safeReason}
               </p>"
            : '';

        $levelMeta = [
            1 => [
                'badge'      => '⚠️ Community Warning — Level 1',
                'badgeColor' => '#fbbf24',
                'title'      => 'You have received a warning',
                'bodyHtml'   => "{$contentBlock}
                                 <p style='margin-top:12px;'>Please review our community guidelines to avoid further sanctions.
                                 Continued violations may result in a posting ban.</p>
                                 {$reasonBlock}",
                'bodyPlain'  => "A Level 1 Warning has been issued on your account.\n\n"
                    . ($reportedContent ? "Reported message:\n\"{$reportedContent}\"\n\n" : "")
                    . ($threadSubject   ? "Thread: {$threadSubject}\n\n" : "")
                    . "Please review our community guidelines.\n"
                    . ($reason ? "Moderator note: {$reason}" : ""),
                'subject'    => 'SKonnect: Community Warning Issued',
            ],
            2 => [
                'badge'      => '🚫 7-Day Posting Ban — Level 2',
                'badgeColor' => '#fb923c',
                'title'      => 'Your posting privileges have been suspended for 7 days',
                'bodyHtml'   => "{$contentBlock}
                                 <p style='margin-top:12px;'>Due to this violation, your account has been issued a
                                 <strong>7-Day Posting Ban</strong>. During this period you can still
                                 <strong>view</strong> threads and posts, but you cannot create threads,
                                 comment, or reply.</p>
                                 <p>Your posting privileges will be automatically restored after 7 days.</p>
                                 {$reasonBlock}",
                'bodyPlain'  => "A 7-Day Posting Ban has been issued on your account.\n\n"
                    . ($reportedContent ? "Reported message:\n\"{$reportedContent}\"\n\n" : "")
                    . ($threadSubject   ? "Thread: {$threadSubject}\n\n" : "")
                    . "You may still view content but cannot post, comment, or reply for 7 days.\n"
                    . ($reason ? "Moderator note: {$reason}" : ""),
                'subject'    => 'SKonnect: 7-Day Posting Ban Issued',
            ],
            3 => [
                'badge'      => '⛔ Permanent Community Ban — Level 3',
                'badgeColor' => '#f87171',
                'title'      => 'Your account has been permanently banned from the community feed',
                'bodyHtml'   => "{$contentBlock}
                                 <p style='margin-top:12px;'>Due to serious and repeated violations of our community
                                 guidelines, your account has been issued a <strong>Permanent Community Ban</strong>.
                                 You are permanently restricted from creating threads, commenting, or replying.</p>
                                 <p>If you believe this is in error, please contact the barangay office directly.</p>
                                 {$reasonBlock}",
                'bodyPlain'  => "A Permanent Community Ban has been issued on your account.\n\n"
                    . ($reportedContent ? "Reported message:\n\"{$reportedContent}\"\n\n" : "")
                    . ($threadSubject   ? "Thread: {$threadSubject}\n\n" : "")
                    . "You are permanently restricted from interacting with the community feed.\n"
                    . ($reason ? "Moderator note: {$reason}" : ""),
                'subject'    => 'SKonnect: Permanent Community Ban Issued',
            ],
        ];

        $meta = $levelMeta[$level] ?? $levelMeta[1];

        return $this->sendNotification(
            email: $email,
            name: $name,
            subject: $meta['subject'],
            badge: $meta['badge'],
            badgeColor: $meta['badgeColor'],
            title: $meta['title'],
            bodyHtml: $meta['bodyHtml'],
            bodyPlain: $meta['bodyPlain'],
            ctaLabel: '',
            ctaUrl: ''
        );
    }

    public function sendRequestSubmitted(
        string $email,
        string $name,
        string $serviceName,
        int    $applicationId
    ): bool {
        $safe    = htmlspecialchars($serviceName);
        $appCode = str_pad((string)$applicationId, 6, '0', STR_PAD_LEFT);

        return $this->sendNotification(
            email:      $email,
            name:       $name,
            subject:    "SKonnect: Service Request Submitted — {$safe}",
            badge:      '✅ Request Submitted',
            badgeColor: '#4ade80',
            title:      "Your request has been received!",
            bodyHtml:   "<p>Hi <strong>{$name}</strong>,</p>
                         <p>We've successfully received your service request for <strong>{$safe}</strong>
                         (Ref&nbsp;#&nbsp;<strong>{$appCode}</strong>).</p>
                         <p>An SK Officer will review your application. You will be notified of any
                         updates via email. You can also track the status of your request anytime
                         through your SKonnect portal.</p>",
            bodyPlain:  "Hi {$name},\n\nYour service request for \"{$safe}\" (Ref # {$appCode}) has been received.\n\nAn SK Officer will review your application and you will be notified of any updates.",
            ctaLabel:   'Track My Request',
            ctaUrl: appAbsoluteUrl('views/portal/my_requests_page.php')
        );
    }

    public function sendRequestCancelled(
        string $email,
        string $name,
        string $serviceName,
        int    $applicationId
    ): bool {
        $safe    = htmlspecialchars($serviceName);
        $appCode = str_pad((string)$applicationId, 6, '0', STR_PAD_LEFT);

        return $this->sendNotification(
            email:      $email,
            name:       $name,
            subject:    "SKonnect: Service Request Cancelled — {$safe}",
            badge:      '🚫 Request Cancelled',
            badgeColor: '#f87171',
            title:      "Your request has been cancelled.",
            bodyHtml:   "<p>Hi <strong>{$name}</strong>,</p>
                         <p>This confirms that your service request for <strong>{$safe}</strong>
                         (Ref&nbsp;#&nbsp;<strong>{$appCode}</strong>) has been <strong>cancelled</strong>
                         as per your request.</p>
                         <p>If this was a mistake or you wish to apply again in the future, you may
                         submit a new request through your SKonnect portal.</p>",
            bodyPlain:  "Hi {$name},\n\nYour service request for \"{$safe}\" (Ref # {$appCode}) has been cancelled.\n\nIf this was a mistake, you may submit a new request through your SKonnect portal.",
            ctaLabel:   'Go to My Requests',
            ctaUrl:     appAbsoluteUrl('views/portal/my_requests_page.php')
        );
    }

    public function sendActionRequired(
        string $email,
        string $name,
        string $serviceName,
        int    $applicationId,
        string $officerNote
    ): bool {
        $safe     = htmlspecialchars($serviceName);
        $appCode  = str_pad((string)$applicationId, 6, '0', STR_PAD_LEFT);
        $safeNote = htmlspecialchars($officerNote);

        return $this->sendNotification(
            email:      $email,
            name:       $name,
            subject:    "SKonnect: Action Required — {$safe}",
            badge:      '⚠️ Action Required',
            badgeColor: '#fbbf24',
            title:      "Your application needs your attention.",
            bodyHtml:   "<p>Hi <strong>{$name}</strong>,</p>
                         <p>An SK Officer has reviewed your service request for <strong>{$safe}</strong>
                         (Ref&nbsp;#&nbsp;<strong>{$appCode}</strong>) and requires additional
                         action or information from you.</p>
                         <p><strong>Officer's Message:</strong></p>
                         <blockquote style='border-left:3px solid #fbbf24;margin:12px 0;
                                            padding:10px 14px;background:rgba(255,255,255,0.06);
                                            border-radius:0 6px 6px 0;
                                            color:rgba(255,255,255,0.85);font-style:italic;
                                            font-size:13.5px;line-height:1.6;'>
                             {$safeNote}
                         </blockquote>
                         <p>Please log in to your SKonnect portal to review and respond to this request.</p>",
            bodyPlain:  "Hi {$name},\n\nYour service request for \"{$safe}\" (Ref # {$appCode}) requires your attention.\n\nOfficer's message:\n\"{$officerNote}\"\n\nPlease log in to your SKonnect portal to respond.",
            ctaLabel:   'Respond Now',
            ctaUrl:     appAbsoluteUrl('views/portal/my_requests_page.php')
        );
    }

    public function sendRequestApproved(
        string $email,
        string $name,
        string $serviceName,
        int    $applicationId,
        string $approvalMessage,
        bool   $hasFulfillmentFile = false
    ): bool {
        $safe     = htmlspecialchars($serviceName);
        $appCode  = str_pad((string)$applicationId, 6, '0', STR_PAD_LEFT);
        $safeMsg  = htmlspecialchars($approvalMessage);

        $fileBlock = $hasFulfillmentFile
            ? "<p style='margin-top:14px;padding:10px 14px;background:rgba(250,204,21,0.12);
                          border-left:3px solid #facc15;border-radius:0 6px 6px 0;
                          font-size:13px;color:rgba(255,255,255,0.9);'>
                   📎 <strong>A file has been prepared for you.</strong> Please visit your
                   SKonnect portal to view and download your document.
               </p>"
            : '';

        $approvalBlock = $safeMsg
            ? "<p><strong>Message from the SK Officer:</strong></p>
               <blockquote style='border-left:3px solid #4ade80;margin:12px 0;
                                  padding:10px 14px;background:rgba(255,255,255,0.06);
                                  border-radius:0 6px 6px 0;
                                  color:rgba(255,255,255,0.85);font-style:italic;
                                  font-size:13.5px;line-height:1.6;'>
                   {$safeMsg}
               </blockquote>"
            : '';

        return $this->sendNotification(
            email:      $email,
            name:       $name,
            subject:    "SKonnect: Your Request Has Been Approved — {$safe}",
            badge:      '🎉 Request Approved',
            badgeColor: '#4ade80',
            title:      "Great news — your request has been approved!",
            bodyHtml:   "<p>Hi <strong>{$name}</strong>,</p>
                         <p>Your service request for <strong>{$safe}</strong>
                         (Ref&nbsp;#&nbsp;<strong>{$appCode}</strong>) has been
                         <strong>approved</strong> by an SK Officer.</p>
                         {$approvalBlock}
                         {$fileBlock}",
            bodyPlain:  "Hi {$name},\n\nYour service request for \"{$safe}\" (Ref # {$appCode}) has been APPROVED.\n\n"
                . ($approvalMessage ? "Officer's message:\n\"{$approvalMessage}\"\n\n" : "")
                . ($hasFulfillmentFile ? "A file has been prepared for you. Please visit your SKonnect portal to view and download it.\n" : ""),
            ctaLabel:   'View My Request',
            ctaUrl:     appAbsoluteUrl('views/portal/my_requests_page.php')
        );
    }

    public function sendRequestRejected(
        string $email,
        string $name,
        string $serviceName,
        int    $applicationId,
        string $reason
    ): bool {
        $safe       = htmlspecialchars($serviceName);
        $appCode    = str_pad((string)$applicationId, 6, '0', STR_PAD_LEFT);
        $safeReason = htmlspecialchars($reason);

        return $this->sendNotification(
            email:      $email,
            name:       $name,
            subject:    "SKonnect: Your Request Was Not Approved — {$safe}",
            badge:      '❌ Request Rejected',
            badgeColor: '#f87171',
            title:      "Your service request was not approved.",
            bodyHtml:   "<p>Hi <strong>{$name}</strong>,</p>
                         <p>After review, your service request for <strong>{$safe}</strong>
                         (Ref&nbsp;#&nbsp;<strong>{$appCode}</strong>) has been
                         <strong>declined</strong>.</p>
                         <p><strong>Reason:</strong></p>
                         <blockquote style='border-left:3px solid #f87171;margin:12px 0;
                                            padding:10px 14px;background:rgba(255,255,255,0.06);
                                            border-radius:0 6px 6px 0;
                                            color:rgba(255,255,255,0.85);font-style:italic;
                                            font-size:13.5px;line-height:1.6;'>
                             {$safeReason}
                         </blockquote>
                         <p>If you believe this decision was made in error, or if you would like
                         to apply again with the correct information, please visit your SKonnect
                         portal.</p>",
            bodyPlain:  "Hi {$name},\n\nYour service request for \"{$safe}\" (Ref # {$appCode}) has been DECLINED.\n\nReason:\n\"{$reason}\"\n\nPlease visit your SKonnect portal if you wish to reapply.",
            ctaLabel:   'Go to My Requests',
            ctaUrl:     appAbsoluteUrl('views/portal/my_requests_page.php')
        );
    }
 
    public function sendVerificationLinkEmail(
        string $email,
        string $name,
        string $role,
        string $verifyUrl
    ): bool {
        return $this->sendNotification(
            email:      $email,
            name:       $name,
            subject:    'Verify Your SKonnect Account',
            badge:      '✉️ Email Verification Required',
            badgeColor: '#facc15',
            title:      "Welcome to SKonnect, {$name}!",
            bodyHtml:   "<p>An administrator has created a <strong>{$role}</strong> account for you on the SKonnect portal.</p>
                         <p>To activate your account and gain access, please verify your email address by clicking the button below.</p>
                         <p style='color:rgba(255,255,255,0.55);font-size:12px;margin-top:16px;'>
                             This verification link does not expire. If you did not expect this email, please ignore it or contact the barangay office.
                         </p>",
            bodyPlain:  "An administrator created a {$role} account for you on SKonnect.\n\nVerify your account here: {$verifyUrl}",
            ctaLabel:   'Verify My Account',
            ctaUrl:     $verifyUrl
        );
    }

    public function sendAdminActionNotification(
        string $email,
        string $name,
        string $subject,
        string $badge,
        string $badgeColor,
        string $title,
        string $bodyHtml,
        string $bodyPlain
    ): bool {
        return $this->sendNotification(
            email:      $email,
            name:       $name,
            subject:    $subject,
            badge:      $badge,
            badgeColor: $badgeColor,
            title:      $title,
            bodyHtml:   $bodyHtml,
            bodyPlain:  $bodyPlain,
            ctaLabel:   'Go to SKonnect',
            ctaUrl:     appAbsoluteUrl('views/auth/login.php')
        );
    }
}