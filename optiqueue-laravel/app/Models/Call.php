<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Call extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'queue_id',
        'counter_id',
        'user_id',
        'called_datetime',
        'announced_datetime',
    ];

    protected $casts = [
        'called_datetime' => 'datetime',
        'announced_datetime' => 'datetime',
    ];

    public function queue(): BelongsTo
    {
        return $this->belongsTo(Queue::class);
    }
}

