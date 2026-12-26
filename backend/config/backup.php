<?php

return [

    'enabled' => env('BACKUP_SCHEDULE_ENABLED', true),
    'schedule' => env('BACKUP_SCHEDULE_CRON', '0 2 * * *'),
    'timezone' => env('MONITORING_TIMEZONE', 'Asia/Jakarta'),

    'encryption_key' => env('BACKUP_ENCRYPTION_KEY', ''),
    'retention_days' => env('BACKUP_RETENTION_DAYS', 14),

    'directory' => env('BACKUP_DIR', 'storage/app/private/backups'),
    'disk' => 'local',

    'sources' => [
        'database' => true,
        'backend_app' => true,
        'config' => true,
        'public' => false,
        'docs' => true,
        'storage_private_documents' => true,
    ],

    'excludes' => [
        'vendor',
        'node_modules',
        '.git',
        'storage/logs/*.log',
        'bootstrap/cache/*.php',
        'vendor/*',
        'node_modules/*',
        '*.env',
        '.env*',
    ],

    'max_file_size_telegram' => 45 * 1024 * 1024, // under 50 MB bot limit
];
