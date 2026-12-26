<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Service extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'slug',
        'title',
        'description',
        'category',
        'price_from',
        'popular',
        'status',
    ];

    protected $casts = [
        'popular' => 'boolean',
        'price_from' => 'decimal:2',
    ];
}
