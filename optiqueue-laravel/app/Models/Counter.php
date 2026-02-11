<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Counter extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'name',
        'assigned_service_id',
        'assigned_service1_id',
        'assigned_service2_id',
        'assigned_service3_id',
        'assigned_service4_id',
        'status',
        'is_on_break',
        'break_start_time',
        'break_end_time',
        'break_reason',
    ];

    protected $casts = [
        'is_on_break' => 'boolean',
        'break_start_time' => 'datetime',
        'break_end_time' => 'datetime',
    ];

    /**
     * @return array<int, int>
     */
    public function assignedServiceIds(): array
    {
        $ids = [
            $this->assigned_service_id,
            $this->assigned_service1_id,
            $this->assigned_service2_id,
            $this->assigned_service3_id,
            $this->assigned_service4_id,
        ];

        return array_values(array_filter(array_map('intval', $ids), fn (int $v) => $v > 0));
    }
}

