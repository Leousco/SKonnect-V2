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

require_once __DIR__ . '/../../backend/config/database.php';
require_once __DIR__ . '/../../backend/models/ThreadModel.php';

$db   = new Database();
$conn = $db->getConnection();


$threadModel = new ThreadModel($conn);
$threads     = $threadModel->getFeedThreads(0);

$cat_labels = [
    'inquiry'        => 'Inquiry',
    'complaint'      => 'Complaint',
    'suggestion'     => 'Suggestion',
    'event_question' => 'Event',
    'other'          => 'Other',
];
?>
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SKonnect | Community Feed</title>
    <script>document.documentElement.classList.add('js');</script>
    <link rel="stylesheet" href="../../styles/global.css">
    <link rel="stylesheet" href="../../styles/public/community.css">
    <link rel="stylesheet" href="../../styles/public/header.css">
    <link rel="stylesheet" href="../../styles/public/footer.css">
    <link rel="icon" type="image/svg+xml" href="../../assets/img/favicon.svg">
</head>

<body>

    <?php include __DIR__ . '/../../components/public/navbar.php'; ?>

    <main class="community-feed-page">

        <section class="feed-header card-animating" style="animation-delay:0ms;">
            <div class="feed-header-text">
                <h1>Community Concerns &amp; Discussions</h1>
                <p>View and track concerns from all members of the SK community.</p>
            </div>
            <button class="new-thread-btn" onclick="window.location.href='../auth/login.php'">
                Post a Thread
            </button>
        </section>

        
        <section class="community-controls card-animating" style="animation-delay:55ms;">
            <div class="community-search-wrap">
                <svg xmlns="http://www.w3.org/2000/svg" class="community-search-icon" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
                <input type="text" id="pub-search" placeholder="Search threads…" class="community-search-input">
            </div>
            <div class="community-filters">
                <select id="pub-category" class="community-select">
                    <option value="all">All Categories</option>
                    <option value="inquiry">Inquiry</option>
                    <option value="complaint">Complaint</option>
                    <option value="suggestion">Suggestion</option>
                    <option value="event_question">Event Question</option>
                    <option value="other">Other</option>
                </select>
                <select id="pub-status" class="community-select">
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="responded">Responded</option>
                    <option value="resolved">Resolved</option>
                </select>
                <select id="pub-sort" class="community-select">
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="comments">Most Comments</option>
                    <option value="supports">Most Supported</option>
                </select>
            </div>
        </section>

        
        <section class="community-feed" id="pub-feed-grid">

            <?php if (empty($threads)) : ?>
                <div class="pub-no-results" id="pub-no-results" style="display:block;">
                    <p>No threads yet. Be the first to post one!</p>
                </div>
            <?php else : ?>
                <?php foreach ($threads as $t) :
                    $cat_key   = $t['category'];
                    $cat_label = $cat_labels[$cat_key] ?? 'Other';
                    $date_fmt  = date('M j, Y', strtotime($t['created_at']));
                ?>
                    <article class="thread-card pub-feed-card" data-category="<?= htmlspecialchars($cat_key) ?>" data-status="<?= htmlspecialchars($t['status']) ?>" data-date="<?= $t['created_at'] ?>" data-comments="<?= (int)$t['comment_count'] ?>" data-supports="<?= (int)$t['support_count'] ?>" data-pinned="<?= !empty($t['is_pinned']) ? '1' : '0' ?>" onclick="window.location.href='public_thread_view.php?id=<?= (int)$t['id'] ?>'" style="cursor:pointer;">

                        <div class="thread-header">
                            <?php if (!empty($t['is_pinned'])) : ?>
                                <span class="pub-pin-badge">📌 Pinned</span>
                            <?php endif; ?>
                            <span class="category-badge <?= $cat_key ?>"><?= $cat_label ?></span>
                            <span class="status-badge <?= $t['status'] ?>"><?= ucfirst($t['status']) ?></span>
                        </div>

                        <h3 class="thread-title"><?= htmlspecialchars($t['subject']) ?></h3>
                        <p class="thread-snippet"><span class="thread-snippet-inner"><?= htmlspecialchars(mb_substr($t['message'], 0, 800)) ?></span></p>

                        <div class="thread-meta">
                            <span class="thread-meta-author" title="<?= htmlspecialchars($t['author_name'], ENT_QUOTES, 'UTF-8') ?>">By: <?= htmlspecialchars($t['author_name']) ?></span>
                            <time datetime="<?= $t['created_at'] ?>"><?= $date_fmt ?></time>
                            <span class="thread-meta-comments" aria-label="<?= (int)$t['comment_count'] ?> comments">
                                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-1-4.5a7.5 7.5 0 1 1 16-3Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
                                    <path d="M8 11.5h8M8 14.5h5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
                                </svg>
                                <span><?= (int)$t['comment_count'] ?></span>
                            </span>
                        </div>

                        <button class="view-thread-btn" onclick="event.stopPropagation(); window.location.href='public_thread_view.php?id=<?= (int)$t['id'] ?>'">
                            Read More
                        </button>
                    </article>
                <?php endforeach; ?>
            <?php endif; ?>

        </section>

        <div class="pub-no-results" id="pub-no-results-filter" style="display:none;">
            <p>No threads found matching your search.</p>
        </div>

        
        <div class="pagination-wrapper">
            <section class="pagination">
                <button class="page-btn" id="pub-prev-btn" disabled>&#8249; Previous</button>
                <div id="pub-page-numbers"></div>
                <button class="page-btn" id="pub-next-btn">Next &#8250;</button>
            </section>
        </div>

    </main>

    <?php include __DIR__ . '/../../components/public/footer.php'; ?>

    <script src="../../scripts/pagination.js"></script>
    <script src="../../scripts/public/main.js"></script>
    <script src="../../scripts/public/community.js"></script>

</body>

</html>
