<?php

return [

    /*
    |--------------------------------------------------------------------------
    | EmailJS — REST API (server-side)
    |--------------------------------------------------------------------------
    |
    | Dipanggil dari backend supaya service_id / template_id / public key tidak
    | pernah bocor ke bundle frontend. Endpoint publik EmailJS:
    |   POST https://api.emailjs.com/api/v1.0/email/send
    |
    | Bila kredensial kosong, pengiriman dilewati (status "skipped") dan dicatat
    | di notification_logs — tidak pernah dianggap sukses palsu.
    |
    */

    'enabled' => env('EMAILJS_ENABLED', true),

    'service_id' => env('EMAILJS_SERVICE_ID', ''),
    'public_key' => env('EMAILJS_PUBLIC_KEY', ''),
    'private_key' => env('EMAILJS_PRIVATE_KEY', ''),

    'templates' => [
        'welcome' => env('EMAILJS_TEMPLATE_WELCOME', ''),
        'consultation_received' => env('EMAILJS_TEMPLATE_CONSULTATION', ''),
        'consultation_status' => env('EMAILJS_TEMPLATE_CONSULTATION_STATUS', ''),
        'matter_created' => env('EMAILJS_TEMPLATE_MATTER', ''),
        'matter_status' => env('EMAILJS_TEMPLATE_MATTER_STATUS', ''),
        'password_reset' => env('EMAILJS_TEMPLATE_PASSWORD_RESET', ''),
    ],

    'api_base' => 'https://api.emailjs.com/api/v1.0/email',
    'timeout' => env('EMAILJS_TIMEOUT', 15),
    'reply_to' => env('EMAILJS_REPLY_TO', ''),

    'brand' => [
        'name' => env('APP_NAME', 'Rohmad'),
        'site_url' => env('FRONTEND_URL', 'http://localhost:1234'),
        'support_email' => env('EMAILJS_REPLY_TO', 'noreply@rohmad.local'),
    ],
];
