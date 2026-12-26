<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Matter extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'reference',
        'client_id',
        'advocate_id',
        'status',
        'progress_percent',
        'last_update',
        'next_step',
    ];

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function advocate(): BelongsTo
    {
        return $this->belongsTo(Advocate::class);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(Document::class);
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    public function messages(): HasMany
    {
        return $this->hasMany(ClientMessage::class);
    }
}
