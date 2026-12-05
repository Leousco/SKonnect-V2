<?php

class AIConfig
{
    /**
     * Alternate names hosts or operators sometimes use for the same setting.
     * The canonical name from .env always wins.
     */
    private const ALIASES = [
        'GEMINI_API_KEY' => ['GOOGLE_API_KEY', 'GOOGLE_GEMINI_API_KEY', 'GEMINI_KEY'],
        'GROQ_API_KEY'   => ['GROQ_KEY'],
    ];

    public static function get(string $key, ?string $default = null): ?string
    {
        $names = array_merge([$key], self::ALIASES[$key] ?? []);

        // Read the process environment first. Deployed hosts (Render, Docker,
        // systemd, etc.) inject secrets this way instead of shipping a .env file.
        foreach ($names as $name) {
            $value = self::normalize(getenv($name));
            if ($value !== null) {
                return $value;
            }
        }

        foreach ([$_ENV, $_SERVER] as $source) {
            foreach ($names as $name) {
                $value = self::normalize($source[$name] ?? null);
                if ($value !== null) {
                    return $value;
                }
            }
        }

        $file = self::fileValues();
        foreach ($names as $name) {
            $value = self::normalize($file[$name] ?? null);
            if ($value !== null) {
                return $value;
            }
        }

        return $default;
    }

    /**
     * Normalize a raw environment value.
     *
     * Values pasted into a hosting dashboard frequently carry trailing
     * newlines, carriage returns, a UTF-8 BOM, or literal wrapping quotes.
     * Those invisible characters break API keys and headers, so strip them
     * consistently for every source (process env, .env file, secret file).
     */
    private static function normalize($raw): ?string
    {
        if (!is_string($raw)) {
            return null;
        }

        $value = str_replace("\0", '', $raw);

        if (strncmp($value, "\xEF\xBB\xBF", 3) === 0) {
            $value = substr($value, 3);
        }

        $value = trim($value);

        if (strlen($value) >= 2) {
            $first = $value[0];
            if (($first === '"' || $first === "'") && substr($value, -1) === $first) {
                $value = trim(substr($value, 1, -1));
            }
        }

        return $value === '' ? null : $value;
    }

    private static function fileValues(): array
    {
        static $values = null;
        if ($values !== null) {
            return $values;
        }

        $values = [];
        $root = dirname(__DIR__);

        $paths = [
            $root . '/.env',
            dirname($root) . '/.env',
            // Render (and similar hosts) can mount secret files here. A common
            // setup is uploading the project's .env as a "Secret File".
            '/etc/secrets/.env',
            '/etc/secrets/env',
            '/etc/secrets/skonnect.env',
        ];

        // Also accept any secret file that uses an .env-style name.
        foreach (['/etc/secrets/*.env', '/etc/secrets/*.env.local'] as $pattern) {
            foreach (glob($pattern) ?: [] as $secretPath) {
                $paths[] = $secretPath;
            }
        }

        $seen = [];
        foreach ($paths as $envPath) {
            $envPath = (string) $envPath;
            if ($envPath === '' || isset($seen[$envPath])) {
                continue;
            }
            $seen[$envPath] = true;

            if (!is_file($envPath) || !is_readable($envPath)) {
                continue;
            }

            // First file wins; later files only fill in keys that are missing.
            $values += self::parseEnvFile($envPath);
        }

        foreach ([$root . '/config/ai.local.php', '/etc/secrets/ai.local.php'] as $localPath) {
            if (!is_file($localPath) || !is_readable($localPath)) {
                continue;
            }
            $values = array_merge($values, (array) require $localPath);
        }

        return $values;
    }

    private static function parseEnvFile(string $path): array
    {
        $values = [];
        $lines = @file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);

        foreach ($lines ?: [] as $line) {
            $line = trim($line);
            if ($line === '' || $line[0] === '#' || strpos($line, '=') === false) {
                continue;
            }

            [$name, $val] = explode('=', $line, 2);
            $name = trim($name);
            if (strpos($name, 'export ') === 0) {
                $name = trim(substr($name, 7));
            }
            if ($name === '') {
                continue;
            }

            $parsed = self::normalize($val);
            if ($parsed !== null) {
                $values[$name] = $parsed;
            }
        }

        return $values;
    }
}
