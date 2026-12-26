<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BackupHistory extends Model
{
    protected $fillable = [
        'name',
        'kind',
        'status',
        'disk',
        'path',
        'size_bytes',
        'checksum',
        'encrypted',
        'sources',
        'telegram_file_id',
        'telegram_message_id',
        'started_at',
        'finished_at',
        'error',
        'meta',
    ];

    protected $casts = [
        'sources' => 'array',
        'meta' => 'array',
        'encrypted' => 'boolean',
        'started_at' => 'datetime',
        'finished_at' => 'datetime',
    ];
}
