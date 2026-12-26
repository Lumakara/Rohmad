<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SystemHealthLog extends Model
{
    protected $fillable = [
        'check',
        'status',
        'value',
        'detail',
        'checked_at',
    ];

    protected $casts = [
        'detail' => 'array',
        'checked_at' => 'datetime',
    ];
}
