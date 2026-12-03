<?php

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function chatbotAnswerResponse(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    header('Allow: GET');
    chatbotAnswerResponse(405, ['success' => false, 'message' => 'Method not allowed.']);
}

require_once __DIR__ . '/../middleware/RoleMiddleware.php';
RoleMiddleware::requireRole('resident');
require_once __DIR__ . '/../config/database.php';

$questionId = filter_var($_GET['question_id'] ?? null, FILTER_VALIDATE_INT, [
    'options' => ['min_range' => 1],
]);
if ($questionId === false) {
    chatbotAnswerResponse(400, ['success' => false, 'message' => 'A valid question is required.']);
}

$residentId = (int) ($_SESSION['user_id'] ?? 0);

try {
    $connection = (new Database())->getConnection();
    $stmt = $connection->prepare(
        "SELECT q.id, q.question, q.answer
         FROM chatbot_questions q
         INNER JOIN chatbot_question_askers qa ON qa.question_id = q.id
         WHERE q.id = :question_id
           AND qa.user_id = :resident_id
           AND q.status = 'answered'
           AND q.is_active = TRUE
           AND q.answer IS NOT NULL
           AND BTRIM(q.answer) <> ''
         LIMIT 1"
    );
    $stmt->execute([
        ':question_id' => (int) $questionId,
        ':resident_id' => $residentId,
    ]);
    $answer = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$answer) {
        chatbotAnswerResponse(404, [
            'success' => false,
            'message' => 'This answer is no longer available. You can ask Kaya your question again.',
        ]);
    }

    chatbotAnswerResponse(200, [
        'success' => true,
        'question_id' => (int) $answer['id'],
        'question' => $answer['question'],
        'answer' => $answer['answer'],
    ]);
} catch (Throwable $e) {
    error_log('Unable to load an approved Kaya answer.');
    chatbotAnswerResponse(500, [
        'success' => false,
        'message' => 'Unable to load this answer right now. Please try again later.',
    ]);
}
