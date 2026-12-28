<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Advocate extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'user_id',
        'reference',
        'name',
        'display_name',
        'phone',
        'address',
        'license_number',
        'initials',
        'specialization',
        'capacity',
        'is_active',
        'avatar_url',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'capacity' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function matters(): HasMany
    {
        return $this->hasMany(Matter::class);
    }

    public function consultationRequests(): HasMany
    {
        return $this->hasMany(ConsultationRequest::class);
    }
}
