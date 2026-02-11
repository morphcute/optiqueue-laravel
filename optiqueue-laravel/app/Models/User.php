<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'username',
        'email',
        'phone',
        'country',
        'city_state',
        'postal_code',
        'tax_id',
        'password',
        'role',
        'assigned_counter_id',
        'status',
        'logged_in',
        'reset_token',
        'student_id',
        'birthday',
        'total_queues_created',
        'total_no_shows',
        'total_canceled',
        'is_suspended',
        'suspended_until',
        'suspension_reason',
        'queue_credits',
        'last_credit_reset',
        'last_seen_at',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'logged_in' => 'boolean',
            'is_suspended' => 'boolean',
            'suspended_until' => 'datetime',
            'birthday' => 'date',
            'last_credit_reset' => 'datetime',
            'last_seen_at' => 'datetime',
        ];
    }
}
