<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = (string) env('ADMIN_SEED_EMAIL', 'admin@optiqueue.online');
        $username = (string) env('ADMIN_SEED_USERNAME', 'admin');
        $password = (string) env('ADMIN_SEED_PASSWORD', '');

        if ($password === '') {
            if (app()->environment(['local', 'testing'])) {
                $password = 'password123';
            } else {
                throw new \RuntimeException('ADMIN_SEED_PASSWORD is required to seed the admin account.');
            }
        }

        User::query()->updateOrCreate(
            ['email' => $email],
            [
                'name' => 'Administrator',
                'username' => $username,
                'email_verified_at' => now(),
                'password' => Hash::make($password),
                'role' => 'Administrator',
                'status' => 'Active',
                'logged_in' => false,
                'queue_credits' => 5,
            ]
        );

        // Seed Staff
        User::query()->updateOrCreate(
            ['email' => 'staff@optiqueue.online'],
            [
                'name' => 'Staff Member',
                'username' => 'staff',
                'email_verified_at' => now(),
                'password' => Hash::make('password123'),
                'role' => 'Staff',
                'status' => 'Active',
                'logged_in' => false,
                'queue_credits' => 5,
            ]
        );

        // Seed Student
        User::query()->updateOrCreate(
            ['email' => 'student@optiqueue.online'],
            [
                'name' => 'Student User',
                'username' => 'student',
                'email_verified_at' => now(),
                'password' => Hash::make('password123'),
                'role' => 'Student',
                'status' => 'Active',
                'logged_in' => false,
                'queue_credits' => 5,
                'student_id' => '2024-0001',
            ]
        );
    }
}
