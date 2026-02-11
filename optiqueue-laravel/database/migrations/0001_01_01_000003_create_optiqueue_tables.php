<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('status')->default('Active');
            $table->timestamp('datecreated')->useCurrent();
            $table->index('name');
        });

        Schema::create('services', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->constrained('departments');
            $table->string('name');
            $table->unsignedInteger('default_number')->default(0);
            $table->string('prefix');
            $table->string('status')->default('Active');
            $table->text('instructions')->nullable();
            $table->timestamp('datecreated')->useCurrent();
            $table->index('department_id');
        });

        Schema::create('counters', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->foreignId('assigned_service_id')->nullable()->constrained('services');
            $table->foreignId('assigned_service1_id')->nullable()->constrained('services');
            $table->foreignId('assigned_service2_id')->nullable()->constrained('services');
            $table->foreignId('assigned_service3_id')->nullable()->constrained('services');
            $table->foreignId('assigned_service4_id')->nullable()->constrained('services');
            $table->string('status')->default('Active');
            $table->boolean('is_on_break')->default(false);
            $table->timestamp('break_start_time')->nullable();
            $table->timestamp('break_end_time')->nullable();
            $table->text('break_reason')->nullable();
        });

        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->string('phone_number');
        });

        Schema::create('queues', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_id')->constrained('services');
            $table->foreignId('transferred_service_id')->nullable()->constrained('services');
            $table->foreignId('customer_id')->constrained('customers');
            $table->string('ticket_number');
            $table->boolean('called')->default(false);
            $table->string('preferred_prefix')->default('');
            $table->boolean('transferred_ticket')->default(false);
            $table->unsignedInteger('default_number')->default(0);
            $table->boolean('missed')->default(false);
            $table->timestamp('created_datetime')->useCurrent();
            $table->string('token')->unique();
            $table->foreignId('user_id')->nullable()->constrained('users');
            $table->string('created_from')->default('station');
            $table->boolean('was_no_show')->default(false);
            $table->boolean('canceled_by_user')->default(false);
            $table->index('service_id');
            $table->index('transferred_service_id');
            $table->index('customer_id');
            $table->index(['service_id', 'called', 'missed']);
            $table->index(['user_id', 'created_datetime']);
        });

        Schema::create('calls', function (Blueprint $table) {
            $table->id();
            $table->foreignId('queue_id')->constrained('queues');
            $table->foreignId('counter_id')->constrained('counters');
            $table->foreignId('user_id')->constrained('users');
            $table->timestamp('called_datetime')->useCurrent();
            $table->timestamp('announced_datetime')->nullable();
            $table->index('queue_id');
            $table->index('counter_id');
            $table->index('user_id');
        });

        Schema::create('qr_scans', function (Blueprint $table) {
            $table->id();
            $table->string('token')->unique();
            $table->boolean('scanned')->default(false);
            $table->timestamp('scanned_at')->nullable();
        });

        Schema::create('notice', function (Blueprint $table) {
            $table->id();
            $table->text('note')->nullable();
            $table->timestamp('date')->nullable();
        });

        Schema::create('videos', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('url');
            $table->boolean('is_loop')->default(false);
            $table->boolean('is_selected')->default(false);
        });

        Schema::create('user_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('action');
            $table->text('details')->nullable();
            $table->string('ip_address')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index('user_id');
            $table->index('action');
            $table->index('created_at');
        });

        Schema::create('abuse_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('queue_id')->nullable()->constrained('queues')->nullOnDelete();
            $table->string('abuse_type');
            $table->text('details')->nullable();
            $table->boolean('auto_detected')->default(true);
            $table->timestamp('created_at')->useCurrent();
            $table->index('user_id');
            $table->index('abuse_type');
        });

        Schema::create('login_settings', function (Blueprint $table) {
            $table->id();
            $table->json('settings')->nullable();
            $table->timestamp('updated_at')->useCurrent();
        });

        Schema::create('student_tickets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users');
            $table->foreignId('queue_id')->constrained('queues');
            $table->string('ticket_number');
            $table->string('service_name');
            $table->string('department_name');
            $table->string('status')->default('waiting');
            $table->unsignedInteger('position')->default(0);
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('completed_at')->nullable();
            $table->index('user_id');
            $table->index('queue_id');
        });

        Schema::create('chat_conversations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('service_id')->constrained('services')->cascadeOnDelete();
            $table->string('subject')->nullable();
            $table->string('status')->default('open')->index();
            $table->string('priority')->default('normal');
            $table->timestamp('last_message_at')->useCurrent();
            $table->timestamps();
            $table->index('student_id');
            $table->index('service_id');
        });

        Schema::create('chat_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->constrained('chat_conversations')->cascadeOnDelete();
            $table->foreignId('sender_id')->constrained('users')->cascadeOnDelete();
            $table->string('sender_type');
            $table->longText('message');
            $table->boolean('is_read')->default(false);
            $table->timestamp('read_at')->nullable();
            $table->json('attachments')->nullable();
            $table->json('reactions')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index('conversation_id');
            $table->index('sender_id');
            $table->index('is_read');
            $table->index(['conversation_id', 'is_read']);
            $table->index('created_at');
        });

        Schema::create('chat_participants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->constrained('chat_conversations')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('counter_id')->constrained('counters')->cascadeOnDelete();
            $table->timestamp('joined_at')->useCurrent();
            $table->timestamp('last_read_at')->useCurrent();
            $table->unique(['conversation_id', 'user_id']);
            $table->index('conversation_id');
            $table->index('user_id');
        });

        Schema::create('student_list', function (Blueprint $table) {
            $table->id();
            $table->string('full_name');
            $table->date('birthday');
            $table->string('aid')->unique();
            $table->string('status')->default('active');
            $table->timestamps();
            $table->index('aid');
            $table->index('full_name');
        });

        Schema::create('pending_users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('username')->unique();
            $table->string('password');
            $table->date('birthday')->nullable();
            $table->string('aid')->nullable()->index();
            $table->string('status')->default('pending');
            $table->text('rejection_reason')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('call_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->constrained('chat_conversations')->cascadeOnDelete();
            $table->foreignId('caller_id')->constrained('users')->cascadeOnDelete();
            $table->string('caller_type');
            $table->string('room_name')->unique();
            $table->string('status')->default('calling')->index();
            $table->unsignedInteger('duration')->nullable();
            $table->timestamp('started_at')->useCurrent();
            $table->timestamp('answered_at')->nullable();
            $table->foreignId('answered_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('ended_at')->nullable();
            $table->index('conversation_id');
            $table->index('caller_id');
            $table->index('answered_by');
            $table->index('room_name');
        });

        Schema::create('news_flash_items', function (Blueprint $table) {
            $table->id();
            $table->text('message');
            $table->boolean('active')->default(true);
            $table->integer('order')->default(0);
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('licenses', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->string('client_name');
            $table->string('email')->nullable();
            $table->string('plan_type')->default('TRIAL');
            $table->boolean('is_active')->default(true);
            $table->timestamp('activated_at')->useCurrent();
            $table->timestamp('expires_at')->nullable();
        });

        Schema::create('issued_licenses', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->string('client_email')->nullable();
            $table->string('plan_type')->default('TRIAL');
            $table->integer('days_valid')->default(30);
            $table->boolean('is_redeemed')->default(false);
            $table->timestamp('redeemed_at')->nullable();
            $table->string('redeemed_by')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('issued_licenses');
        Schema::dropIfExists('licenses');
        Schema::dropIfExists('news_flash_items');
        Schema::dropIfExists('call_logs');
        Schema::dropIfExists('pending_users');
        Schema::dropIfExists('student_list');
        Schema::dropIfExists('chat_participants');
        Schema::dropIfExists('chat_messages');
        Schema::dropIfExists('chat_conversations');
        Schema::dropIfExists('student_tickets');
        Schema::dropIfExists('login_settings');
        Schema::dropIfExists('abuse_logs');
        Schema::dropIfExists('user_logs');
        Schema::dropIfExists('videos');
        Schema::dropIfExists('notice');
        Schema::dropIfExists('qr_scans');
        Schema::dropIfExists('calls');
        Schema::dropIfExists('queues');
        Schema::dropIfExists('customers');
        Schema::dropIfExists('counters');
        Schema::dropIfExists('services');
        Schema::dropIfExists('departments');
    }
};

