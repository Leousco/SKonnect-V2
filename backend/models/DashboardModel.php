<?php
require_once __DIR__ . '/../config/database.php';

class DashboardModel
{
    private PDO $db;

    public function __construct()
    {
        $this->db = (new Database())->getConnection();
    }

    public function getWidgetStats(int $userId): array
    {
        $activeRequests = $this->db->prepare("
            SELECT COUNT(*) FROM service_applications
            WHERE resident_id = :uid AND status IN ('pending', 'action_required')
        ");
        $activeRequests->execute([':uid' => $userId]);

        $communityPosts = $this->db->prepare("
            SELECT COUNT(*) FROM threads
            WHERE author_id = :uid AND is_removed = FALSE
        ");
        $communityPosts->execute([':uid' => $userId]);

        $upcomingEvents = $this->db->prepare("
            SELECT COUNT(*) FROM events
            WHERE event_date >= CURRENT_DATE
        ");
        $upcomingEvents->execute();

        $unreadNotifs = $this->db->prepare("
            SELECT COUNT(*) FROM notifications
            WHERE user_id = :uid AND is_read = FALSE
        ");
        $unreadNotifs->execute([':uid' => $userId]);

        return [
            'active_requests'   => (int) $activeRequests->fetchColumn(),
            'community_posts'   => (int) $communityPosts->fetchColumn(),
            'upcoming_events'   => (int) $upcomingEvents->fetchColumn(),
            'unread_notifs'     => (int) $unreadNotifs->fetchColumn(),
        ];
    }

    public function getRecentActivity(int $userId, int $limit = 7): array
    {
        $activities = [];

        $stmt = $this->db->prepare("
            SELECT
                'thread' AS type,
                'You posted a thread' AS action_text,
                subject AS title,
                created_at AS activity_at,
                id AS ref_id
            FROM threads
            WHERE author_id = :uid AND is_removed = FALSE
            ORDER BY created_at DESC
            LIMIT 5
        ");
        $stmt->execute([':uid' => $userId]);
        $activities = array_merge($activities, $stmt->fetchAll(PDO::FETCH_ASSOC));

        $stmt = $this->db->prepare("
            SELECT
                'request_submitted' AS type,
                'You submitted a request for' AS action_text,
                sv.name AS title,
                sa.submitted_at AS activity_at,
                sa.id AS ref_id
            FROM service_applications sa
            INNER JOIN services sv ON sv.id = sa.service_id
            WHERE sa.resident_id = :uid
            ORDER BY sa.submitted_at DESC
            LIMIT 5
        ");
        $stmt->execute([':uid' => $userId]);
        $activities = array_merge($activities, $stmt->fetchAll(PDO::FETCH_ASSOC));

        $stmt = $this->db->prepare("
            SELECT
                'comment' AS type,
                'You commented on a thread' AS action_text,
                t.subject AS title,
                tc.created_at AS activity_at,
                tc.thread_id AS ref_id
            FROM thread_comments tc
            INNER JOIN threads t ON t.id = tc.thread_id
            WHERE tc.author_id = :uid AND tc.is_removed = FALSE
            ORDER BY tc.created_at DESC
            LIMIT 5
        ");
        $stmt->execute([':uid' => $userId]);
        $activities = array_merge($activities, $stmt->fetchAll(PDO::FETCH_ASSOC));

        $stmt = $this->db->prepare("
            SELECT
                'reply' AS type,
                'You replied to a comment' AS action_text,
                NULL AS title,
                cr.created_at AS activity_at,
                cr.id AS ref_id
            FROM comment_replies cr
            WHERE cr.author_id = :uid AND cr.is_removed = FALSE
            ORDER BY cr.created_at DESC
            LIMIT 5
        ");
        $stmt->execute([':uid' => $userId]);
        $activities = array_merge($activities, $stmt->fetchAll(PDO::FETCH_ASSOC));

        $stmt = $this->db->prepare("
            SELECT
                'thread_bookmark' AS type,
                'You bookmarked a thread' AS action_text,
                t.subject AS title,
                tb.created_at AS activity_at,
                tb.thread_id AS ref_id
            FROM thread_bookmarks tb
            INNER JOIN threads t ON t.id = tb.thread_id
            WHERE tb.user_id = :uid AND t.is_removed = FALSE
            ORDER BY tb.created_at DESC
            LIMIT 5
        ");
        $stmt->execute([':uid' => $userId]);
        $activities = array_merge($activities, $stmt->fetchAll(PDO::FETCH_ASSOC));

        $stmt = $this->db->prepare("
            SELECT
                'announcement_bookmark' AS type,
                'You bookmarked an announcement' AS action_text,
                a.title AS title,
                ab.created_at AS activity_at,
                ab.announcement_id AS ref_id
            FROM announcement_bookmarks ab
            INNER JOIN announcements a ON a.id = ab.announcement_id
            WHERE ab.user_id = :uid AND a.status <> 'deleted'
            ORDER BY ab.created_at DESC
            LIMIT 5
        ");
        $stmt->execute([':uid' => $userId]);
        $activities = array_merge($activities, $stmt->fetchAll(PDO::FETCH_ASSOC));

        usort($activities, fn($a, $b) => strtotime($b['activity_at']) - strtotime($a['activity_at']));

        return array_slice($activities, 0, $limit);
    }

    public function getLatestAnnouncements(): array
    {
        $stmt = $this->db->prepare("
            SELECT id, title, category, published_at, featured::int AS featured, featured_at
            FROM announcements
            WHERE status = 'active'
              AND (expired_at IS NULL OR expired_at >= CURRENT_DATE)
            ORDER BY featured DESC, featured_at DESC NULLS LAST, published_at DESC
        ");
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function getUpcomingEvents(): array
    {
        $stmt = $this->db->prepare("
            SELECT id, title, event_date, event_time, event_time_end, location, description
            FROM events
            ORDER BY event_date ASC
        ");
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function getLatestDiscussions(): array
    {
        $stmt = $this->db->prepare("
            SELECT
                t.id,
                t.category,
                t.subject,
                t.message,
                t.created_at,
                CONCAT(u.first_name, ' ', u.last_name) AS author_name,
                (SELECT COUNT(*) FROM thread_comments tc WHERE tc.thread_id = t.id AND tc.is_removed = FALSE) AS comment_count
            FROM threads t
            JOIN users u ON u.id = t.author_id
            WHERE t.is_removed = FALSE
            ORDER BY t.is_pinned DESC, t.created_at DESC
        ");
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function getAvailableServices(?int $limit = null): array
    {
        $sql = "
            SELECT id, name, category, service_type, eligibility
            FROM services
            WHERE status = 'active'
            ORDER BY created_at DESC
        ";

        if ($limit !== null) {
            $sql .= " LIMIT :lim";
        }

        $stmt = $this->db->prepare($sql);
        if ($limit !== null) {
            $stmt->bindValue(':lim', $limit, PDO::PARAM_INT);
        }
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}