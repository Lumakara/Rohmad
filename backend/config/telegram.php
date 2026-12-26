<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Telegram Monitoring Bot
    |--------------------------------------------------------------------------
    */

    'monitoring' => [
        'bot_token' => env('TELEGRAM_MONITORING_BOT_TOKEN', ''),
        'chat_id' => env('TELEGRAM_MONITORING_CHAT_ID', ''),
        'webhook_secret' => env('TELEGRAM_WEBHOOK_SECRET', ''),
    ],

    'backup' => [
        'bot_token' => env('TELEGRAM_BACKUP_BOT_TOKEN', ''),
        'chat_id' => env('TELEGRAM_BACKUP_CHAT_ID', ''),
    ],

    /*
    |--------------------------------------------------------------------------
    | Allowed chat IDs for administrative commands (comma separated)
    |--------------------------------------------------------------------------
    */

    'allowed_chat_ids' => array_filter(
        array_map('trim', explode(',', env('ALLOWED_TELEGRAM_CHAT_IDS', ''))),
        fn ($v) => $v !== ''
    ),

    /*
    |--------------------------------------------------------------------------
    | API
    |--------------------------------------------------------------------------
    */

    'api_base' => 'https://api.telegram.org/bot',
    'timeout' => 15,
    'parse_mode' => 'HTML',
    'max_message_length' => 4096,

    /*
    |--------------------------------------------------------------------------
    | Health check external hook (optional, e.g. healthchecks.io / UptimeRobot)
    |--------------------------------------------------------------------------
    */

    'health_webhook_url' => env('TELEGRAM_HEALTH_WEBHOOK_URL', ''),

];
