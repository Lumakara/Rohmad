<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class NotificationLog extends Model
{
    public const STATUS_PENDING = 'pending';
    public const STATUS_SENT = 'sent';
    public const STATUS_FAILED = 'failed';
    public const STATUS_SKIPPED = 'skipped';

    protected $fillable = [
        'event',
        'channel',
        'target',
        'status',
        'subject',
        'error',
        'payload',
        'related_type',
        'related_id',
        'attempts',
        'sent_at',
    ];

    protected $casts = [
        'payload' => 'array',
        'sent_at' => 'datetime',
    ];

    public function related(): MorphTo
    {
        return $this->morphTo();
    }

    /** Cek duplikat lewat unique constraint; return null bila aman. */
    public static function alreadySent(string $event, string $channel, ?string $relatedType, ?int $relatedId): bool
    {
        return static::query()
            ->where('event', $event)
            ->where('channel', $channel)
            ->where('related_type', $relatedType)
            ->where('related_id', $relatedId)
            ->whereIn('status', [self::STATUS_SENT, self::STATUS_PENDING])
            ->exists();
    }
}
