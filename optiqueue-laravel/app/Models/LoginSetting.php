<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LoginSetting extends Model
{
    public $timestamps = false;

    protected $table = 'login_settings';

    protected $fillable = [
        'settings',
        'updated_at',
    ];

    protected $casts = [
        'settings' => 'array',
        'updated_at' => 'datetime',
    ];
}

