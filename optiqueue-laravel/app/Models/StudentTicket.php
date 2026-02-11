<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentTicket extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'queue_id',
        'ticket_number',
        'service_name',
        'department_name',
        'status',
        'position',
        'created_at',
        'completed_at',
    ];

    protected $casts = [
        'position' => 'integer',
        'created_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    public function queue(): BelongsTo
    {
        return $this->belongsTo(Queue::class);
    }
}

