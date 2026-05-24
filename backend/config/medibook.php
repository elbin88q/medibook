<?php

return [
    'jwt_secret' => env('JWT_SECRET') ?: env('APP_KEY'),
    'jwt_ttl' => (int) env('JWT_TTL', 3600),
    'jwt_refresh_ttl_days' => (int) env('JWT_REFRESH_TTL_DAYS', 7),
    'realtime_url' => env('REALTIME_URL', 'http://localhost:5001'),

    /** Medicare bulk-billing rebate used for revenue when patient gap fee is $0. */
    'bulk_rebate' => (float) env('MEDIBOOK_BULK_REBATE', 41.40),

    'company' => [
        'name' => 'MediBook GP Pty Ltd',
        'abn' => '12 345 678 901',
        'address' => 'Level 12, 100 George Street, Sydney NSW 2000',
        'phone' => '1300 633 426',
        'email' => 'billing@medibook.com.au',
        'bank_name' => 'Commonwealth Bank of Australia',
        'account_name' => 'MediBook GP Pty Ltd',
        'bsb' => '062-000',
        'account_number' => '1234 5678',
    ],
];
