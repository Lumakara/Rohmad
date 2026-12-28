<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Article extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'slug',
        'title',
        'category',
        'excerpt',
        'body',
        'author_name',
        'status',
        'cover_url',
        'keywords',
        'reading_minutes',
        'published_at',
    ];

    protected $casts = [
        'body' => 'array',
        'keywords' => 'array',
        'published_at' => 'datetime',
    ];
}
