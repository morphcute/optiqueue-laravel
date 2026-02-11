<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Video extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'title',
        'url',
        'is_loop',
        'is_selected',
    ];

    protected $casts = [
        'is_loop' => 'boolean',
        'is_selected' => 'boolean',
    ];
}

