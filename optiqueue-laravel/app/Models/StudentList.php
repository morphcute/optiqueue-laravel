<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StudentList extends Model
{
    protected $table = 'student_list';

    protected $fillable = [
        'full_name',
        'birthday',
        'aid',
        'status',
    ];

    protected $casts = [
        'birthday' => 'date',
    ];
}

