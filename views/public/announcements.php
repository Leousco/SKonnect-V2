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
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SKonnect | Announcements</title>
    <script>document.documentElement.classList.add('js');</script>

    <link rel="stylesheet" href="../../styles/global.css">
    <link rel="stylesheet" href="../../styles/public/announcements.css">
    <link rel="stylesheet" href="../../styles/public/header.css">
    <link rel="stylesheet" href="../../styles/public/footer.css">
    <link rel="icon" type="image/svg+xml" href="../../assets/img/favicon.svg">
</head>
<body>

<?php
require_once __DIR__ . '/../../backend/models/AnnouncementModel.php';
$annModel = new AnnouncementModel();
$annModel->archiveExpired();
$featured = $annModel->getFeatured();
$annList  = $annModel->getActive();
?>

<?php include __DIR__ . '/../../components/public/navbar.php'; ?>

<main class="announcements-page">

    <!-- HEADER SECTION -->
    <section class="announcements-header card-animating" style="animation-delay:0ms;">
        <div class="header-text">
            <h1>Community Announcements</h1>
            <p>Stay updated with official announcements from the SK of Barangay Sauyo.</p>
        </div>

        <div class="header-controls">
            <div class="search-wrap">
                <svg xmlns="http://www.w3.org/2000/svg" class="search-icon" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
                <input type="text" id="pub-search" placeholder="Search announcements..." class="search-input">
            </div>

            <select id="pub-category" class="filter-category">
                <option value="all">All Categories</option>
                <option value="program">Programs</option>
                <option value="event">Events</option>
                <option value="urgent">Urgent</option>
                <option value="meeting">Meetings</option>
                <option value="notice">Public Notices</option>
            </select>

            <select id="pub-sort" class="sort-order">
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
            </select>
        </div>
    </section>

    <!-- FEATURED ANNOUNCEMENT -->
    <?php if ($featured): ?>
    <?php
        $initials = '';
        $nameParts = explode(' ', trim($featured['author_name']));
        foreach (array_slice($nameParts, 0, 2) as $part) {
            $initials .= mb_strtoupper(mb_substr($part, 0, 1));
        }
    ?>
    <section class="featured-section card-animating" style="animation-delay:55ms;">
        <article class="featured-announcement">
            <div class="featured-body">
                <div class="featured-left">
                    <div class="featured-top-badges">
                        <span class="badge featured-badge">★ Featured</span>
                        <span class="badge featured-cat-badge <?= htmlspecialchars($featured['category']) ?>">
                            <?= ucfirst(htmlspecialchars($featured['category'])) ?>
                        </span>
                    </div>
                    <h2><?= htmlspecialchars($featured['title']) ?></h2>
                    <p><?= htmlspecialchars(mb_substr(strip_tags($featured['content']), 0, 180)) ?>…</p>
                    <div class="featured-meta">
                        <span class="featured-avatar"><?= htmlspecialchars($initials) ?></span>
                        <div class="featured-author-block">
                            <span class="featured-author-name"><?= htmlspecialchars($featured['author_name']) ?></span>
                            <time datetime="<?= date('Y-m-d', strtotime($featured['published_at'])) ?>">
                                <?= date('F j, Y', strtotime($featured['published_at'])) ?>
                            </time>
                        </div>
                    </div>
                </div>
                <div class="featured-right">
                    <a href="announcement_view.php?id=<?= (int)$featured['id'] ?>" class="btn-featured-view">
                        View Full Details
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                        </svg>
                    </a>
                </div>
            </div>
        </article>
    </section>
    <?php endif; ?>

    <!-- ANNOUNCEMENTS GRID -->
    <section class="announcements-list">
        <div class="announcements-grid" id="pub-grid">

            <?php if (empty($annList)): ?>
            <p class="no-results-msg" style="grid-column:1/-1;padding:2rem;text-align:center;color:#64748b;">
                No announcements available at this time.
            </p>
            <?php else: ?>

            <?php foreach ($annList as $ann): ?>
            <article class="announcement-card"
                     data-category="<?= htmlspecialchars($ann['category']) ?>"
                     data-title="<?= htmlspecialchars(strtolower($ann['title'])) ?>"
                     data-date="<?= htmlspecialchars($ann['published_at']) ?>">

                <div class="card-image">
                    <?php if ($ann['banner_img']): ?>
                        <img src="<?= htmlspecialchars($ann['banner_img']) ?>" alt="<?= htmlspecialchars($ann['title']) ?>">
                    <?php else: ?>
                        <div class="card-image-placeholder"></div>
                    <?php endif; ?>
                </div>

                <div class="card-content">
                    <div class="card-badges">
                        <span class="badge <?= htmlspecialchars($ann['category']) ?>">
                            <?= ucfirst(htmlspecialchars($ann['category'])) ?>
                        </span>
                        <?php if ($ann['featured']): ?>
                        <span class="badge featured-badge">Featured</span>
                        <?php endif; ?>
                    </div>

                    <h3><?= htmlspecialchars($ann['title']) ?></h3>

                    <p class="excerpt">
                        <?= htmlspecialchars(mb_substr(strip_tags($ann['content']), 0, 150)) ?>…
                    </p>

                    <div class="card-meta">
                        <span>By: <?= htmlspecialchars($ann['author_name']) ?></span>
                        <time datetime="<?= date('Y-m-d', strtotime($ann['published_at'])) ?>">
                            <?= date('M j, Y', strtotime($ann['published_at'])) ?>
                        </time>
                    </div>

                    <div class="card-actions">
                        <a href="announcement_view.php?id=<?= (int)$ann['id'] ?>" class="btn-secondary">Read More</a>
                    </div>
                </div>
            </article>
            <?php endforeach; ?>
            <?php endif; ?>

        </div>

        <!-- No results message -->
        <div id="pub-no-results" style="display:none; text-align:center; padding:2rem; color:#64748b;">
            No announcements match your search.
        </div>
    </section>

    <!-- PAGINATION -->
    <section class="pagination">
        <button class="page-btn" id="pub-prev" disabled>&#8249; Previous</button>
        <div id="pub-page-numbers" style="display:flex;gap:.5rem;align-items:center;"></div>
        <button class="page-btn" id="pub-next">Next &#8250;</button>
    </section>

</main>

<?php include __DIR__ . '/../../components/public/footer.php'; ?>

<script src="../../scripts/pagination.js"></script>
<script src="../../scripts/public/main.js"></script>
<script src="../../scripts/public/announcements.js"></script>
</body>
</html>
