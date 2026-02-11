<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class QrScan extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'token',
        'scanned',
        'scanned_at',
    ];

    protected $casts = [
        'scanned' => 'boolean',
        'scanned_at' => 'datetime',
    ];
}

