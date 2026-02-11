<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Service extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'department_id',
        'name',
        'default_number',
        'prefix',
        'status',
        'instructions',
        'datecreated',
    ];

    protected $casts = [
        'default_number' => 'integer',
        'datecreated' => 'datetime',
    ];

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }
}

