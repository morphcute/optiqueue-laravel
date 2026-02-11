<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class ResetQueueCredits extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'credits:reset {--credits=5}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Reset queue credits for all students';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        Log::info('Starting daily credit reset job...');
        $credits = (int) $this->option('credits');
        $credits = max(1, min(999, $credits));

        // Logic matched from Next.js:
        // Reset credits for all students who are NOT suspended
        // OR are suspended but their suspension has expired.
        
        $count = User::where('role', 'Student')
            ->where(function ($query) {
                $query->where('is_suspended', false)
                      ->orWhere(function ($q) {
                          $q->where('is_suspended', true)
                            ->where('suspended_until', '<=', now());
                      });
            })
            ->update([
                'queue_credits' => $credits,
                'last_credit_reset' => now(),
            ]);

        $this->info("Successfully reset credits for {$count} students.");
        Log::info("Successfully reset credits for {$count} students.");
    }
}
