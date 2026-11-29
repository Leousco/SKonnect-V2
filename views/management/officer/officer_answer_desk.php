<?php
require_once __DIR__ . '/../../../backend/middleware/RoleMiddleware.php';
RoleMiddleware::requireOfficerOrAbove();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SKonnect | SK Answer Desk</title>
    <link rel="stylesheet" href="../../../styles/management/officer_mgmt.css">
    <link rel="stylesheet" href="../../../styles/management/officer/officer_sidebar.css">
    <link rel="stylesheet" href="../../../styles/management/officer/officer_topbar.css">
    <link rel="stylesheet" href="../../../styles/management/answer_desk.css">
    <link rel="icon" type="image/svg+xml" href="../../../assets/img/favicon.svg">
</head>
<body>
<div class="off-layout">
    <?php include __DIR__ . '/../../../components/management/officer/officer_sidebar.php'; ?>
    <main class="off-content">
        <?php
        $pageTitle = 'SK Answer Desk';
        $pageBreadcrumb = [['Home', '#'], ['Operations', null], ['SK Answer Desk', null]];
        $officerName = $_SESSION['user_name'] ?? 'SK Officer';
        $officerRole = 'SK Officer';
        $notifCount = 0;
        include __DIR__ . '/../../../components/management/officer/officer_topbar.php';
        ?>
        <section class="answer-desk" id="answer-desk" data-endpoint="../../../backend/routes/admin_answer_desk.php">
            <div class="ad-toolbar">
                <p class="ad-subtitle">Questions Kaya could not answer yet, with approved answers ready to teach it.</p>
                <button class="ad-btn ad-btn--primary" type="button" id="answer-desk-add-toggle">Add manual FAQ</button>
            </div>

            <form class="ad-form ad-manual-form" id="answer-desk-manual-form" hidden>
                <h2>Add a community answer</h2>
                <label>Question <input name="question" type="text" maxlength="300" required></label>
                <label>Answer <textarea name="answer" maxlength="1500" rows="4" required></textarea></label>
                <div class="ad-form-row">
                    <label>Keywords or aliases <input name="keywords" type="text" maxlength="500"></label>
                    <label>Review by <input name="review_by" type="date"></label>
                </div>
                <div class="ad-form-actions">
                    <button class="ad-btn ad-btn--primary" type="submit">Save FAQ</button>
                    <button class="ad-btn ad-btn--ghost" type="button" id="answer-desk-add-cancel">Cancel</button>
                </div>
            </form>

            <div class="ad-controls">
                <div class="ad-tabs" role="tablist" aria-label="Answer Desk views">
                    <button type="button" class="ad-tab is-selected" role="tab" aria-selected="true" aria-controls="answer-desk-panel" data-filter="pending">Pending <span class="ad-tab-count" data-count="pending">0</span></button>
                    <button type="button" class="ad-tab" role="tab" aria-selected="false" aria-controls="answer-desk-panel" data-filter="answered" tabindex="-1">Live <span class="ad-tab-count" data-count="live">0</span></button>
                    <button type="button" class="ad-tab" role="tab" aria-selected="false" aria-controls="answer-desk-panel" data-filter="taken_down" tabindex="-1">Taken down <span class="ad-tab-count" data-count="taken_down">0</span></button>
                    <button type="button" class="ad-tab" role="tab" aria-selected="false" aria-controls="answer-desk-panel" data-filter="attention" tabindex="-1">Needs attention <span class="ad-tab-count" data-count="attention">0</span></button>
                </div>
                <div class="ad-search">
                    <svg class="ad-search-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
                    <input type="search" id="answer-desk-search" placeholder="Search questions, answers, keywords…" aria-label="Search Answer Desk" autocomplete="off">
                </div>
            </div>

            <div class="ad-panel" id="answer-desk-panel" role="tabpanel" aria-label="Answer Desk questions" aria-live="polite">
                <div class="ad-panel-head">
                    <h2 class="ad-panel-title" id="answer-desk-panel-title">Pending</h2>
                    <span class="ad-panel-count" id="answer-desk-panel-count">Showing 0 questions</span>
                </div>
                <div class="ad-table-wrap">
                    <table class="ad-table">
                        <thead>
                            <tr>
                                <th scope="col">Question</th>
                                <th scope="col">Status</th>
                                <th scope="col" class="ad-col-asks">Asks</th>
                                <th scope="col">Last updated</th>
                                <th scope="col" class="ad-col-actions">Actions</th>
                            </tr>
                        </thead>
                        <tbody id="answer-desk-list">
                            <tr><td colspan="5"><p class="ad-message">Loading questions…</p></td></tr>
                        </tbody>
                    </table>
                </div>
                <div class="ad-empty" id="answer-desk-empty" hidden>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"/></svg>
                    <p id="answer-desk-empty-text">No questions in this view.</p>
                </div>
            </div>

            <nav class="ad-pagination" id="answer-desk-pagination" aria-label="Answer Desk pages" hidden>
                <button class="ad-page-btn" type="button" id="answer-desk-prev">‹ Previous</button>
                <div class="ad-page-numbers" id="answer-desk-pages"></div>
                <button class="ad-page-btn" type="button" id="answer-desk-next">Next ›</button>
            </nav>
        </section>
    </main>
</div>
<script src="../../../scripts/management/answer_desk.js"></script>
</body>
</html>
