<?php
require_once __DIR__ . '/../../../backend/middleware/RoleMiddleware.php';
RoleMiddleware::requireOfficerOrAbove();

$answerDeskAsset = static function (string $relative): string {
    $path = __DIR__ . '/' . $relative;
    return $relative . (is_file($path) ? '?v=' . filemtime($path) : '');
};
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SKonnect | SK Answer Desk</title>
    <link rel="stylesheet" href="<?= $answerDeskAsset('../../../styles/management/officer_mgmt.css') ?>">
    <link rel="stylesheet" href="<?= $answerDeskAsset('../../../styles/management/officer/officer_sidebar.css') ?>">
    <link rel="stylesheet" href="<?= $answerDeskAsset('../../../styles/management/officer/officer_topbar.css') ?>">
    <link rel="stylesheet" href="<?= $answerDeskAsset('../../../styles/management/answer_desk.css') ?>">
    <link rel="icon" type="image/svg+xml" href="../../../assets/img/favicon.svg">
</head>
<body>
<div class="off-layout">
    <?php include __DIR__ . '/../../../components/management/officer/officer_sidebar.php'; ?>
    <main class="off-content answer-desk-page">
        <?php
        $pageTitle = 'SK Answer Desk';
        $pageBreadcrumb = [['Home', '#'], ['Operations', null], ['SK Answer Desk', null]];
        $officerName = $_SESSION['user_name'] ?? 'SK Officer';
        $officerRole = 'SK Officer';
        $notifCount = 0;
        include __DIR__ . '/../../../components/management/officer/officer_topbar.php';
        ?>
        <section class="answer-desk" id="answer-desk" data-endpoint="../../../backend/routes/admin_answer_desk.php" data-filter="pending">
            <header class="qa-desk-hero">
                <div class="qa-desk-hero-icon" aria-hidden="true">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.6" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 0 1-.825-.242m9.345-8.334a2.126 2.126 0 0 0-.476-.095 48.64 48.64 0 0 0-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0 0 11.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
                    </svg>
                </div>
                <div class="qa-desk-hero-copy">
                    <p class="qa-desk-eyebrow">Kaya &middot; Community Assistant</p>
                    <h2 class="qa-desk-hero-title">Teach Kaya new answers</h2>
                    <p class="qa-desk-hero-text">Questions Kaya could not answer yet are collected here. Write an approved answer, and Kaya will use it the next time a resident asks.</p>
                </div>
                <button class="qa-desk-btn qa-desk-btn--primary qa-desk-btn--lg qa-desk-hero-action" type="button" id="answer-desk-add-toggle" aria-expanded="false" aria-controls="answer-desk-manual-form">
                    <svg class="qa-desk-btn-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                    Add manual FAQ
                </button>
            </header>

            <form class="qa-desk-form qa-desk-manual-form" id="answer-desk-manual-form" hidden>
                <h2>Add a community answer</h2>
                <label>Question <input name="question" type="text" maxlength="300" required></label>
                <label>Answer <textarea name="answer" maxlength="1500" rows="4" required></textarea></label>
                <div class="qa-desk-form-row">
                    <label>Keywords or aliases <input name="keywords" type="text" maxlength="500"></label>
                    <label>Review by <input name="review_by" type="date"></label>
                </div>
                <div class="qa-desk-form-actions">
                    <button class="qa-desk-btn qa-desk-btn--primary" type="submit">Save FAQ</button>
                    <button class="qa-desk-btn qa-desk-btn--ghost" type="button" id="answer-desk-add-cancel">Cancel</button>
                </div>
            </form>

            <div class="qa-desk-controls">
                <div class="qa-desk-tabs" role="tablist" aria-label="Answer Desk views">
                    <button type="button" class="qa-desk-tab is-selected" role="tab" aria-selected="true" aria-controls="answer-desk-panel" data-filter="pending">
                        <span class="qa-desk-tab-dot" aria-hidden="true"></span>
                        <span class="qa-desk-tab-label">Pending</span>
                        <span class="qa-desk-tab-count" data-count="pending">0</span>
                    </button>
                    <button type="button" class="qa-desk-tab" role="tab" aria-selected="false" aria-controls="answer-desk-panel" data-filter="answered" tabindex="-1">
                        <span class="qa-desk-tab-dot" aria-hidden="true"></span>
                        <span class="qa-desk-tab-label">Live</span>
                        <span class="qa-desk-tab-count" data-count="live">0</span>
                    </button>
                    <button type="button" class="qa-desk-tab" role="tab" aria-selected="false" aria-controls="answer-desk-panel" data-filter="taken_down" tabindex="-1">
                        <span class="qa-desk-tab-dot" aria-hidden="true"></span>
                        <span class="qa-desk-tab-label">Taken down</span>
                        <span class="qa-desk-tab-count" data-count="taken_down">0</span>
                    </button>
                    <button type="button" class="qa-desk-tab" role="tab" aria-selected="false" aria-controls="answer-desk-panel" data-filter="attention" tabindex="-1">
                        <span class="qa-desk-tab-dot" aria-hidden="true"></span>
                        <span class="qa-desk-tab-label">Needs attention</span>
                        <span class="qa-desk-tab-count" data-count="attention">0</span>
                    </button>
                </div>
                <div class="qa-desk-search">
                    <svg class="qa-desk-search-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
                    <input type="search" id="answer-desk-search" placeholder="Search questions, answers" aria-label="Search Answer Desk" autocomplete="off">
                </div>
            </div>

            <div class="qa-desk-panel" id="answer-desk-panel" role="tabpanel" aria-label="Answer Desk questions" aria-live="polite">
                <div class="qa-desk-list" id="answer-desk-list"></div>
                <div class="qa-desk-empty" id="answer-desk-empty" hidden>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"/></svg>
                    <p id="answer-desk-empty-text">No questions in this view.</p>
                </div>
            </div>

            <nav class="qa-desk-pagination" id="answer-desk-pagination" aria-label="Answer Desk pages" hidden>
                <button class="qa-desk-page-btn" type="button" id="answer-desk-prev">‹ Previous</button>
                <div class="qa-desk-page-numbers" id="answer-desk-pages"></div>
                <button class="qa-desk-page-btn" type="button" id="answer-desk-next">Next ›</button>
            </nav>
        </section>
    </main>
</div>
<div class="ad-toast" id="answer-desk-toast" role="status" aria-live="polite"></div>
<script src="<?= $answerDeskAsset('../../../scripts/management/answer_desk.js') ?>"></script>
</body>
</html>
