<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class IssuedLicense extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'key',
        'client_email',
        'plan_type',
        'days_valid',
        'is_redeemed',
        'redeemed_at',
        'redeemed_by',
        'created_at',
    ];

    protected $casts = [
        'days_valid' => 'integer',
        'is_redeemed' => 'boolean',
        'redeemed_at' => 'datetime',
        'created_at' => 'datetime',
    ];
}

