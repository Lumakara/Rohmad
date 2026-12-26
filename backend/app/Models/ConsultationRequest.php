<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class ConsultationRequest extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'reference',
        'client_id',
        'advocate_id',
        'contact_channel',
        'message',
        'status',
        'scheduled_at',
    ];

    protected $casts = [
        'scheduled_at' => 'datetime',
    ];

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function advocate(): BelongsTo
    {
        return $this->belongsTo(Advocate::class);
    }
}
