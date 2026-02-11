<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NewsFlashItem extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'message',
        'active',
        'order',
        'created_at',
    ];

    protected $casts = [
        'active' => 'boolean',
        'order' => 'integer',
        'created_at' => 'datetime',
    ];
}

