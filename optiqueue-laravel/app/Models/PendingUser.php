<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PendingUser extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'name',
        'email',
        'username',
        'password',
        'birthday',
        'aid',
        'status',
        'rejection_reason',
        'reviewed_at',
        'reviewed_by',
        'created_at',
    ];

    protected $casts = [
        'birthday' => 'date',
        'reviewed_at' => 'datetime',
        'created_at' => 'datetime',
    ];
}

