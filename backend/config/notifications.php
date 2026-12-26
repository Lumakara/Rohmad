<?php

return [

    'enabled' => env('MONITORING_ENABLED', true),
    'timezone' => env('MONITORING_TIMEZONE', 'Asia/Jakarta'),

    'thresholds' => [
        'disk_warn_percent' => env('DISK_WARN_PERCENT', 80),
        'disk_crit_percent' => env('DISK_CRIT_PERCENT', 90),
        'ram_warn_percent' => env('RAM_WARN_PERCENT', 85),
        'cpu_warn_percent' => env('CPU_WARN_PERCENT', 90),
    ],

    'channels' => ['telegram'],
];
