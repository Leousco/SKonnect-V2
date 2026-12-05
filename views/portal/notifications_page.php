<?php


require_once __DIR__ . '/../../backend/middleware/RoleMiddleware.php';
RoleMiddleware::requireAuth();

require_once __DIR__ . '/../../backend/models/NotificationModel.php';

$notifModel = new NotificationModel();
$userId     = (int) $_SESSION['user_id'];

$stats         = $notifModel->getStats($userId);
$notifications = $notifModel->getByUser($userId);


$typeMap = [
    'service'      => ['ind' => 'type-service',      'icon' => 'icon-service',      'iconName' => 'service',          'tag' => 'tag-service',      'label' => 'Service Update'],
    'announcement' => ['ind' => 'type-announcement', 'icon' => 'icon-announcement', 'iconName' => 'announcement',     'tag' => 'tag-announcement', 'label' => 'Announcement'],
    'new_service'  => ['ind' => 'type-new-service',  'icon' => 'icon-new-service',  'iconName' => 'new-service',      'tag' => 'tag-new-service',  'label' => 'New Service'],
    'thread'       => ['ind' => 'type-thread',       'icon' => 'icon-thread',       'iconName' => 'thread',           'tag' => 'tag-thread',       'label' => 'Community Thread'],
    'system'       => ['ind' => 'type-system',       'icon' => 'icon-system',       'iconName' => 'system',           'tag' => 'tag-system',       'label' => 'System'],
];

/**
 * Inline stroke icon set for notification categories.
 * Keeps the markup free of emoji while inheriting the category color from CSS.
 */
function notifIconSvg(string $name): string {
    $strokeIcons = [
        'service' => '<rect x="8" y="2.5" width="8" height="4" rx="1"/>'
            . '<path d="M16 4.5h2a2 2 0 0 1 2 2V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2h2"/>'
            . '<path d="m9 14 2 2 4-4"/>',
        'announcement' => '<path d="m3 11 18-5v12L3 14v-3Z"/>'
            . '<path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
        'new-service' => '<circle cx="12" cy="12" r="9"/>'
            . '<path d="M12 8v8"/><path d="M8 12h8"/>',
        'thread' => '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/>',
        'system' => '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>'
            . '<path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
        'rejected' => '<circle cx="12" cy="12" r="9"/>'
            . '<path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
        'action-required' => '<circle cx="12" cy="12" r="9"/>'
            . '<path d="M12 8v4"/><path d="M12 16h.01"/>',
    ];

    if ($name === 'star') {
        return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'
            . '<path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5L2.6 9.4l6.5-.9L12 2.6Z"/>'
            . '</svg>';
    }

    $inner = $strokeIcons[$name] ?? $strokeIcons['system'];
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
        . 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' . $inner . '</svg>';
}

function getTypeCfg(array $typeMap, string $type, string $title): array {
    $cfg = $typeMap[$type] ?? $typeMap['system'];
    
    if ($type === 'service' && stripos($title, 'Declined') !== false) {
        $cfg['ind']      = 'type-service type-rejected';
        $cfg['icon']     = 'icon-rejected';
        $cfg['iconName'] = 'rejected';
    }
    
    if ($type === 'service' && stripos($title, 'Action Required') !== false) {
        $cfg['ind']      = 'type-service type-action-required';
        $cfg['icon']     = 'icon-action-required';
        $cfg['iconName'] = 'action-required';
    }
    return $cfg;
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SKonnect | Notifications</title>

    <link rel="stylesheet" href="../../styles/global.css">
    <link rel="stylesheet" href="../../styles/portal/sidebar.css">
    <link rel="stylesheet" href="../../styles/portal/topbar.css">
    <link rel="stylesheet" href="../../styles/portal/notifications_page.css">
    <link rel="icon" type="image/svg+xml" href="../../assets/img/favicon.svg">
</head>
<body>

<div class="dashboard-layout">

    <?php include __DIR__ . '/../../components/portal/sidebar.php'; ?>

    <main class="dashboard-content">

    <?php
    $pageTitle      = 'Notifications';
    $pageBreadcrumb = [['Home', '#'], ['Notifications', null]];
    $userName       = $_SESSION['user_name'] ?? 'Guest';
    $userRole       = 'Resident';
    include __DIR__ . '/../../components/portal/topbar.php';
    ?>

        
        <section class="dashboard-widgets">
            <div class="widget-card">
                <h3>Total</h3>
                <p class="widget-number"><?= $stats['total'] ?></p>
                <span class="widget-sub">All notifications</span>
            </div>
            <div class="widget-card">
                <h3>Unread</h3>
                <p class="widget-number"><?= $stats['unread'] ?></p>
                <span class="widget-sub">Needs your attention</span>
            </div>
            <div class="widget-card">
                <h3>This Week</h3>
                <p class="widget-number"><?= $stats['this_week'] ?></p>
                <span class="widget-sub">Last 7 days</span>
            </div>
            <div class="widget-card">
                <h3>Dismissed</h3>
                <p class="widget-number"><?= $stats['dismissed'] ?></p>
                <span class="widget-sub">Hidden notifications</span>
            </div>
        </section>

        
        <section class="announcements-controls">
            <div class="controls-left">
                <div class="search-wrap">
                    <svg xmlns="http://www.w3.org/2000/svg" class="search-icon" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                    </svg>
                    <input type="text" id="notif-search" placeholder="Search notifications..." class="ann-search-input">
                </div>
            </div>
            <div class="controls-right">
                <select id="notif-type" class="ann-select">
                    <option value="all">All Types</option>
                    <option value="service">Service Updates</option>
                    <option value="announcement">Announcements</option>
                    <option value="new_service">New Services</option>
                    <option value="thread">Community Threads</option>
                    <option value="system">System</option>
                </select>
                <select id="notif-read" class="ann-select">
                    <option value="all">All</option>
                    <option value="unread">Unread Only</option>
                    <option value="read">Read Only</option>
                </select>
                <button class="btn-secondary-portal" id="mark-all-btn" title="Mark all as read"><svg class="notif-mark-all-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>Mark All Read</button>
            </div>
        </section>

        
        <section class="announcements-section">
            <div class="notif-list-header">
                <h2 class="section-label">All Notifications</h2>
                <span class="notif-unread-count <?= $stats['unread'] === 0 ? 'is-zero' : '' ?>" id="unread-count-label">
                    <?= $stats['unread'] === 0 ? 'All read' : $stats['unread'] . ' unread' ?>
                </span>
            </div>

            <?php if (!empty($notifications)): ?>
            <div class="notif-list-wrap" id="notif-list">

                <?php foreach ($notifications as $notif):
                    $type      = $notif['type'];
                    $isUnread  = !(bool) $notif['is_read'];
                    $isOfficial = (bool) $notif['is_official'];
                    $cfg       = getTypeCfg($typeMap, $type, $notif['title']);

                    $titleSafe   = htmlspecialchars($notif['title'],   ENT_QUOTES);
                    $messageSafe = htmlspecialchars($notif['message'],  ENT_QUOTES);
                    $preview     = htmlspecialchars(mb_strimwidth($notif['message'], 0, 130, '…'), ENT_QUOTES);
                    $timeIso     = htmlspecialchars($notif['created_at']);
                    $timeDisplay = date('M j, Y · g:i A', strtotime($notif['created_at']));
                    $linkValue   = $notif['link'] ?? '';
                    $chatbotQuestionId = '';
                    $questionId  = filter_var($notif['ref_id'] ?? null, FILTER_VALIDATE_INT, [
                        'options' => ['min_range' => 1],
                    ]);
                    if ($type === 'chatbot_answer'
                        && ($notif['ref_type'] ?? '') === 'chatbot_question'
                        && $questionId !== false
                    ) {
                        $chatbotQuestionId = (string) (int) $questionId;
                        $linkValue = 'dashboard.php?chatbot_question_id=' . $chatbotQuestionId;
                    }
                    $link        = htmlspecialchars($linkValue, ENT_QUOTES, 'UTF-8');
                    $rowClass    = 'notif-item-row' . ($isUnread ? ' notif-unread' : '');
                ?>
                <div class="<?= $rowClass ?>"
                     data-type="<?= htmlspecialchars($type) ?>"
                     data-id="<?= (int) $notif['id'] ?>"
                     data-title="<?= $titleSafe ?>"
                     data-body="<?= $messageSafe ?>"
                     data-time="<?= $timeIso ?>"
                     data-chatbot-question-id="<?= $chatbotQuestionId ?>"
                     data-link="<?= $link ?>">

                    <div class="notif-type-indicator <?= $cfg['ind'] ?>"></div>

                    <div class="notif-icon-wrap <?= $cfg['icon'] ?>"><?= notifIconSvg($cfg['iconName']) ?></div>

                    <div class="notif-content-wrap">
                        <div class="notif-row-top">
                            <span class="notif-type-tag <?= $cfg['tag'] ?>"><?= $cfg['label'] ?></span>
                            <?php if ($isOfficial): ?>
                            <span class="notif-official-badge"><?= notifIconSvg('star') ?> Official Response</span>
                            <?php endif; ?>
                            <?php if ($isUnread): ?>
                            <span class="notif-unread-dot" aria-label="Unread"></span>
                            <?php endif; ?>
                        </div>
                        <p class="notif-title"><?= $titleSafe ?></p>
                        <p class="notif-preview"><?= $preview ?></p>
                        <div class="notif-meta">
                            <time class="notif-time" datetime="<?= $timeIso ?>"><?= $timeDisplay ?></time>
                            <?php if ($link): ?>
                            <a href="<?= $link ?>" class="notif-link">View →</a>
                            <?php endif; ?>
                        </div>
                    </div>

                    <div class="notif-actions">
                        <?php if ($isUnread): ?>
                        <button class="notif-action-btn mark-read-btn" title="Mark as read" data-id="<?= (int) $notif['id'] ?>">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                        </button>
                        <?php endif; ?>
                        <button class="notif-action-btn dismiss-btn" title="Dismiss" data-id="<?= (int) $notif['id'] ?>">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                        </button>
                    </div>
                </div>
                <?php endforeach; ?>

            </div>
            <?php endif; ?>

            
            <div class="notif-empty" id="notif-empty" <?= !empty($notifications) ? 'style="display:none;"' : '' ?>>
                <div class="notif-empty-icon" aria-hidden="true"><?= notifIconSvg('system') ?></div>
                <p class="notif-empty-title">No notifications found</p>
                <p class="notif-empty-sub">Try adjusting your filters or check back later.</p>
            </div>

            
            <?php if (!empty($notifications)): ?>
            <div class="pagination-section" style="margin-top: 24px;">
                <button class="page-btn" id="prev-btn" disabled>&#8249; Previous</button>
                <div class="page-numbers" id="page-numbers"></div>
                <button class="page-btn" id="next-btn">Next &#8250;</button>
            </div>
            <?php endif; ?>
        </section>

    </main>
</div>


<div class="modal-overlay" id="modal-overlay" style="display:none;" aria-modal="true" role="dialog" aria-labelledby="modal-notif-title">
    <div class="modal-box">

        <div class="modal-header">
            <div class="modal-header-left">
                <div class="modal-icon" id="modal-notif-icon" aria-hidden="true"><?= notifIconSvg('system') ?></div>
                <div>
                    <h3 id="modal-notif-title">Notification</h3>
                    <p class="modal-subtitle" id="modal-notif-time">—</p>
                </div>
            </div>
            <button class="modal-close" id="modal-close" aria-label="Close">&times;</button>
        </div>

        <div class="modal-body" style="padding: 24px;">
            <div class="notif-modal-tag-row">
                <span class="notif-type-tag" id="modal-type-tag">—</span>
                <span class="notif-official-badge" id="modal-official-badge" style="display:none; margin-left:8px;"><?= notifIconSvg('star') ?> Official Response</span>
            </div>
            <p class="notif-modal-body-text" id="modal-body-text">—</p>
        </div>

        <div class="modal-footer">
            <button class="btn-secondary-portal" id="modal-close-btn">Close</button>
            <a href="#" class="btn-primary-portal" id="modal-action-link">Go to Page →</a>
        </div>

    </div>
</div>

<script src="../../scripts/pagination.js"></script>
<script src="../../scripts/portal/notifications_page.js"></script>

</body>
</html>