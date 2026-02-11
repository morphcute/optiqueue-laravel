<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class CounterCallWindowApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_counter_assigned_services_and_queue_stats_endpoints_work(): void
    {
        $user = User::factory()->create();

        $departmentId = DB::table('departments')->insertGetId([
            'name' => 'Dept',
            'status' => 'Active',
            'datecreated' => now(),
        ]);

        $serviceId = DB::table('services')->insertGetId([
            'department_id' => $departmentId,
            'name' => 'Service A',
            'default_number' => 1000,
            'prefix' => 'A',
            'status' => 'Active',
            'datecreated' => now(),
        ]);

        $counterId = DB::table('counters')->insertGetId([
            'name' => 'Counter 1',
            'assigned_service_id' => $serviceId,
            'status' => 'Active',
            'is_on_break' => 0,
        ]);

        $customerId = DB::table('customers')->insertGetId([
            'phone_number' => '000',
        ]);

        $queueId = DB::table('queues')->insertGetId([
            'service_id' => $serviceId,
            'transferred_service_id' => null,
            'customer_id' => $customerId,
            'ticket_number' => '1001',
            'called' => 0,
            'preferred_prefix' => 'A',
            'transferred_ticket' => 0,
            'default_number' => 1000,
            'missed' => 0,
            'created_datetime' => now('UTC'),
            'token' => Str::random(32),
            'user_id' => $user->id,
            'created_from' => 'station',
            'was_no_show' => 0,
            'canceled_by_user' => 0,
        ]);

        $assigned = $this->getJson("/api/counters/{$counterId}/assigned-services");
        $assigned->assertOk();
        $assigned->assertJson([
            'status' => 'success',
            'data' => [
                [
                    'id' => $serviceId,
                    'name' => 'Service A',
                    'queueCount' => 1,
                ],
            ],
        ]);

        $stats = $this->getJson("/api/counters/{$counterId}/queue-stats?serviceId={$serviceId}");
        $stats->assertOk();
        $stats->assertJson([
            'status' => 'success',
            'totalQueue' => 1,
        ]);

        DB::table('queues')->where('id', $queueId)->update(['called' => 1]);
        DB::table('calls')->insert([
            'queue_id' => $queueId,
            'counter_id' => $counterId,
            'user_id' => $user->id,
            'called_datetime' => now('UTC'),
            'announced_datetime' => null,
        ]);

        $statsAfter = $this->getJson("/api/counters/{$counterId}/queue-stats?serviceId={$serviceId}");
        $statsAfter->assertOk();
        $statsAfter->assertJson([
            'status' => 'success',
            'totalQueue' => 0,
            'served' => 1,
        ]);
    }
}

