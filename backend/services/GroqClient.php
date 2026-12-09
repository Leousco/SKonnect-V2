<?php

require_once __DIR__ . '/AIConfig.php';

class GroqClient
{
    private const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

    private $apiKey;
    private $model;

    public function __construct()
    {
        $this->apiKey = self::sanitizeKey((string) AIConfig::get('GROQ_API_KEY', ''));
        // Keep the application fallback aligned with the model already configured locally.
        $this->model = trim((string) AIConfig::get('GROQ_MODEL', 'openai/gpt-oss-20b'));
    }

    /**
     * API keys never contain whitespace. Removing it protects against values
     * pasted into a hosting dashboard with stray spaces or line breaks, which
     * would otherwise make libcurl reject the request header.
     */
    private static function sanitizeKey(string $key): string
    {
        return (string) preg_replace('/[\x00-\x20\x7F]+/', '', $key);
    }

    /**
     * @return array{ok: bool, text: string, error: string}
     *         error is one of: '', 'missing_credentials', 'transport',
     *         'rate_limited', 'server_error', 'client_error', 'upstream_error', 'empty'
     */
    public function generate(string $systemInstruction, string $input): array
    {
        if ($this->apiKey === '') {
            error_log('Groq request skipped: credentials are not configured.');
            return $this->fail('missing_credentials');
        }

        $body = json_encode([
            'model' => $this->model,
            'messages' => [
                ['role' => 'system', 'content' => $systemInstruction],
                ['role' => 'user', 'content' => $input],
            ],
            'temperature' => 0.2,
            'max_completion_tokens' => 1024,
            'response_format' => ['type' => 'json_object'],
            'stream' => false,
        ], JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);

        if ($body === false) {
            error_log('Groq request could not be encoded.');
            return $this->fail('upstream_error');
        }

        $ch = curl_init(self::ENDPOINT);
        if ($ch === false) {
            error_log('Groq request could not be initialized.');
            return $this->fail('transport');
        }

        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            // Slightly generous windows: a cold container on a hosting platform
            // can take longer than a warm localhost to resolve and connect.
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_TIMEOUT => 15,
            CURLOPT_TCP_KEEPALIVE => 1,
            CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4,
            CURLOPT_HTTPHEADER => [
                'Content-Type: application/json',
                'Accept: application/json',
                'Authorization: Bearer ' . $this->apiKey,
            ],
            CURLOPT_POSTFIELDS => $body,
        ]);

        $response = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        if (PHP_VERSION_ID < 80000) {
            curl_close($ch);
        }

        if ($response === false) {
            error_log('Groq transport failure.');
            return $this->fail('transport');
        }

        $errorData = json_decode((string) $response, true);
        $providerCode = is_array($errorData) ? (string) ($errorData['error']['code'] ?? '') : '';
        $providerMessage = is_array($errorData) ? (string) ($errorData['error']['message'] ?? '') : '';
        $providerMessage = $providerMessage !== ''
            ? substr(preg_replace('/[\r\n\t]+/', ' ', $providerMessage), 0, 240)
            : '';

        // Groq reports free-tier token-per-minute overruns as HTTP 413 with
        // code "rate_limit_exceeded", not just HTTP 429.
        if ($status === 429 || $status === 413 || $providerCode === 'rate_limit_exceeded') {
            error_log('Groq rate/token limit reached (HTTP ' . $status
                . ($providerMessage !== '' ? ': ' . $providerMessage : '') . ').');
            return $this->fail('rate_limited');
        }

        if ($status < 200 || $status >= 300) {
            error_log('Groq returned HTTP ' . $status
                . ($providerMessage !== '' ? ': ' . $providerMessage : '') . '.');
            if ($status >= 500) {
                return $this->fail('server_error');
            }
            if ($status >= 400) {
                return $this->fail('client_error');
            }
            return $this->fail('upstream_error');
        }

        $data = json_decode((string) $response, true);
        $text = '';
        if (is_array($data)) {
            $content = $data['choices'][0]['message']['content'] ?? '';
            if (is_string($content)) {
                $text = trim($content);
            }
        }

        if ($text === '') {
            error_log('Groq returned no usable text.');
            return $this->fail('empty');
        }

        return ['ok' => true, 'text' => $text, 'error' => ''];
    }

    private function fail(string $error): array
    {
        return ['ok' => false, 'text' => '', 'error' => $error];
    }
}
