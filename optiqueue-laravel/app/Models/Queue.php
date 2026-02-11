<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Queue extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'service_id',
        'transferred_service_id',
        'customer_id',
        'ticket_number',
        'called',
        'preferred_prefix',
        'transferred_ticket',
        'default_number',
        'missed',
        'created_datetime',
        'token',
        'user_id',
        'created_from',
        'was_no_show',
        'canceled_by_user',
    ];

    protected $casts = [
        'called' => 'boolean',
        'missed' => 'boolean',
        'transferred_ticket' => 'boolean',
        'was_no_show' => 'boolean',
        'canceled_by_user' => 'boolean',
        'default_number' => 'integer',
        'created_datetime' => 'datetime',
    ];

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function transferredService(): BelongsTo
    {
        return $this->belongsTo(Service::class, 'transferred_service_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function calls(): HasMany
    {
        return $this->hasMany(Call::class);
    }
}

